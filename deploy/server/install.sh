#!/usr/bin/env bash
# Installation de KinéSuivi sur le VPS (cahier des charges, section 12, étapes 2 à 9).
#
#   sudo DOMAIN=kine.exemple.fr MODE=direct bash install.sh
#   (lancé pour toi par `bash scripts/vps.sh install` depuis ton PC)
#
# Principe : tout est installé À PART, sans toucher à l'existant :
#   - un utilisateur système dédié « kineapp » (sans mot de passe, sans shell) ;
#   - un dossier /opt/kine-app ;
#   - deux unités systemd nouvelles (kine-app.service, kine-app-backup.timer).
# Chaque étape affiche ce qu'elle va faire et attend ton accord (« o »). Les configurations
# existantes (nginx, Caddy, pare-feu, SSH) ne sont JAMAIS modifiées par ce script : il prépare
# seulement les blocs à ajouter et t'affiche les commandes, à lancer toi-même si tu es d'accord.
#
# Variables : DOMAIN (obligatoire), MODE = direct | proxy, PB_PORT (mode proxy, 8090 par défaut),
# SSH_PORT (pour le pare-feu, 22 par défaut), PUBLIC_IP (mode direct, facultatif : PocketBase
# n'écoute alors que sur cette adresse IPv4, utile quand un autre programme, par ex. Tailscale,
# occupe déjà le port 443 sur une AUTRE interface).
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=deploy/server/lib.sh
source "$HERE/lib.sh"

DOMAIN="${DOMAIN:-}"
MODE="${MODE:-direct}"
PB_PORT="${PB_PORT:-8090}"
SSH_PORT="${SSH_PORT:-22}"
PUBLIC_IP="${PUBLIC_IP:-}"
UNIT_DIR="${KINE_UNIT_DIR:-/etc/systemd/system}"

require_root
[[ -n "$DOMAIN" ]] || die "DOMAIN manquant (ex. kine.mondomaine.fr)."
[[ "$MODE" == direct || "$MODE" == proxy ]] || die "MODE doit valoir direct ou proxy."
[[ "$DOMAIN" =~ ^[a-zA-Z0-9.-]+$ ]] || die "DOMAIN invalide : $DOMAIN"
[[ "$PB_PORT" =~ ^[0-9]+$ ]] || die "PB_PORT invalide : $PB_PORT"
[[ -z "$PUBLIC_IP" || "$PUBLIC_IP" =~ ^[0-9]{1,3}(\.[0-9]{1,3}){3}$ ]] || die "PUBLIC_IP invalide (IPv4 attendue) : $PUBLIC_IP"
VERSION="$(tr -d '[:space:]' <"$HERE/VERSION")"

title "Installation de KinéSuivi"
# Déjà installé ? Une mise à jour se fait avec « vps.sh deploy », pas en réinstallant. Relancer
# install.sh reste possible (changer de domaine ou de mode), mais seulement si Nathan le confirme.
if is_installed "$UNIT_DIR"; then
	warn "KinéSuivi est DÉJÀ installé sur ce serveur ($APP_DIR, service $SERVICE)."
	info "  Pour mettre à jour l'app : bash scripts/vps.sh deploy (ou la mise à jour automatique)."
	info "  Relancer l'installation ne sert qu'à changer de domaine ou de mode."
	confirm "  Continuer quand même l'installation ?" || {
		info "Rien n'a été modifié."
		exit 0
	}
fi
info "Domaine : $DOMAIN — mode : $MODE$([[ $MODE == proxy ]] && echo " (port local $PB_PORT)")$([[ $MODE == direct && -n $PUBLIC_IP ]] && echo " (écoute seulement sur $PUBLIC_IP)")"
info "Dossier : $APP_DIR — utilisateur : $APP_USER — PocketBase $VERSION"

# --- 0. Vérifications (lecture seule) ------------------------------------------------------
title "Vérifications"
command -v "$SYSTEMCTL" >/dev/null || die "systemd est nécessaire."
for tool in curl tar sha256sum useradd install; do
	command -v "$tool" >/dev/null || die "Outil manquant : $tool"
done
command -v unzip >/dev/null || command -v python3 >/dev/null || die "Installe unzip (apt install unzip)."
# (grep lit une substitution de processus, pas un tube : avec pipefail, « … | grep -q » peut
# échouer à tort quand grep s'arrête avant la fin, SC2337.)
port_used() { command -v ss >/dev/null && grep -Eq "[:.]$1\$" < <(ss -tln | awk '{print $4}'); }
# Port pris d'une façon qui gênerait une écoute sur PUBLIC_IP : sur toutes les interfaces
# (0.0.0.0, [::], *) ou sur PUBLIC_IP elle-même. Une écoute sur une autre adresse précise
# (Tailscale 100.x, 127.x…) ne gêne pas.
port_used_on_ip() {
	command -v ss >/dev/null &&
		grep -Eq "^(0\.0\.0\.0|\*|\[::\]|${1//./\\.}):$2\$" < <(ss -tln | awk '{print $4}')
}
# Port tenu par NOTRE PocketBase (réinstallation) : ce n'est pas un conflit.
held_by_kine() {
	command -v ss >/dev/null && "$SYSTEMCTL" is-active --quiet "$SERVICE" &&
		grep -q '"pocketbase"' < <(ss -tlnpH "( sport = :$1 )" 2>/dev/null)
}
port_conflict_on_ip() { port_used_on_ip "$1" "$2" && ! held_by_kine "$2"; }
if [[ $MODE == direct && -n $PUBLIC_IP ]]; then
	if port_conflict_on_ip "$PUBLIC_IP" 80 || port_conflict_on_ip "$PUBLIC_IP" 443; then
		die "Ports 80/443 déjà utilisés sur $PUBLIC_IP : choisis MODE=proxy (voir l'audit)."
	fi
	grep -qx "$PUBLIC_IP" < <(hostname -I 2>/dev/null | tr ' ' '\n') ||
		die "PUBLIC_IP ($PUBLIC_IP) n'est pas une adresse de ce serveur (voir « hostname -I »)."
elif [[ $MODE == direct ]]; then
	if { port_used 80 && ! held_by_kine 80; } || { port_used 443 && ! held_by_kine 443; }; then
		die "Ports 80/443 déjà utilisés : choisis MODE=proxy, ou renseigne PUBLIC_IP si l'audit le propose."
	fi
elif port_used "$PB_PORT" && ! "$SYSTEMCTL" is-active --quiet "$SERVICE"; then
	die "Le port $PB_PORT est déjà pris par un autre programme : choisis un autre PB_PORT."
fi
ok "Prérequis présents."

# --- 1. Utilisateur système dédié ----------------------------------------------------------
title "1. Utilisateur système"
if id "$APP_USER" >/dev/null 2>&1; then
	ok "L'utilisateur $APP_USER existe déjà."
else
	step "Créer l'utilisateur système $APP_USER (sans mot de passe ni shell)" \
		useradd --system --home-dir "$APP_DIR" --no-create-home --shell /usr/sbin/nologin "$APP_USER" ||
		die "Impossible de continuer sans cet utilisateur."
fi

# --- 2. Dossiers ---------------------------------------------------------------------------
title "2. Dossiers"
make_dirs() {
	install -d -o root -g root -m 0755 "$APP_DIR" "$APP_DIR/bin" "$APP_DIR/releases" "$APP_DIR/proxy"
	install -d -o "$APP_USER" -g "$APP_USER" -m 0750 "$APP_DIR/data" "$APP_DIR/backups" \
		"$APP_DIR/backups/daily" "$APP_DIR/backups/pre-deploy"
}
info "Création de $APP_DIR/{bin,releases,proxy} (root) et {data,backups} (accès $APP_USER seul)."
step "Créer les dossiers de $APP_DIR" make_dirs || die "Dossiers nécessaires."

# --- 3. Scripts et PocketBase --------------------------------------------------------------
title "3. Scripts de KinéSuivi et PocketBase"
copy_scripts() {
	local f
	for f in lib.sh apply-release.sh backup-copy.sh restore-test.sh create-admin.sh; do
		# Fins de ligne Unix forcées (au cas où les fichiers viennent d'un PC Windows).
		sed 's/\r$//' "$HERE/$f" >"$APP_DIR/bin/$f"
		chmod 0755 "$APP_DIR/bin/$f"
		chown root:root "$APP_DIR/bin/$f"
	done
}
step "Copier les scripts dans $APP_DIR/bin" copy_scripts || die "Scripts nécessaires."
link_pb() { ln -sfn "pocketbase-$VERSION" "$APP_DIR/bin/pocketbase"; }
step "Télécharger PocketBase $VERSION (somme SHA-256 vérifiée)" install_pocketbase "$VERSION" ||
	die "PocketBase nécessaire."
link_pb

# --- 4. Configuration ----------------------------------------------------------------------
title "4. Configuration ($APP_DIR/app.env)"
if [[ $MODE == direct && -n $PUBLIC_IP ]]; then
	# Écoute limitée à l'IP publique : le domaine garde le HTTPS automatique (Let's Encrypt).
	listen="--http=$PUBLIC_IP:80 --https=$PUBLIC_IP:443 $DOMAIN"
	behind=0
elif [[ $MODE == direct ]]; then
	listen="$DOMAIN"
	behind=0
else
	listen="--http=127.0.0.1:$PB_PORT"
	behind=1
fi
APP_ENV_CONTENT="# KinéSuivi — généré par install.sh le $(date '+%Y-%m-%d %H:%M'). Relancer install.sh pour changer.
MODE=$MODE
DOMAIN=$DOMAIN
PB_PORT=$PB_PORT
PUBLIC_IP=$PUBLIC_IP
# Arguments d'écoute de PocketBase (mode direct : le domaine → HTTPS automatique sur 80/443).
# Entre guillemets : systemd et bash les lisent tous les deux.
PB_LISTEN=\"$listen\"
# Origines autorisées (CORS) : le site + les apps Capacitor (phase 7).
PB_ORIGINS=https://$DOMAIN,capacitor://localhost,https://localhost,http://localhost
KINESUIVI_ENV=production
KINESUIVI_APP_URL=https://$DOMAIN
KINESUIVI_BEHIND_PROXY=$behind
TZ=Europe/Paris"
printf '%s\n' "$APP_ENV_CONTENT" | sed 's/^/  │ /'
write_app_env() {
	printf '%s\n' "$APP_ENV_CONTENT" >"$APP_DIR/app.env"
	chown root:"$APP_USER" "$APP_DIR/app.env"
	chmod 0640 "$APP_DIR/app.env"
}
step "Écrire $APP_DIR/app.env" write_app_env || die "Configuration nécessaire."

# --- 5. Services systemd -------------------------------------------------------------------
title "5. Services systemd (nouveaux fichiers kine-app*, rien d'existant)"
SERVICE_UNIT="[Unit]
Description=KinéSuivi (PocketBase, prototype)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$APP_USER
Group=$APP_USER
EnvironmentFile=$APP_DIR/app.env
WorkingDirectory=$APP_DIR
ExecStart=$APP_DIR/bin/pocketbase serve \$PB_LISTEN --dir=$APP_DIR/data --migrationsDir=$APP_DIR/current/pb_migrations --hooksDir=$APP_DIR/current/pb_hooks --publicDir=$APP_DIR/current/pb_public --origins=\${PB_ORIGINS}
Restart=on-failure
RestartSec=5
LimitNOFILE=4096
# Ports 80/443 sans être root (mode direct).
AmbientCapabilities=CAP_NET_BIND_SERVICE
CapabilityBoundingSet=CAP_NET_BIND_SERVICE
# Protections : le service ne peut écrire que dans ses données et ses sauvegardes.
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=$APP_DIR/data $APP_DIR/backups
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictSUIDSGID=true
LockPersonality=true

[Install]
WantedBy=multi-user.target"
BACKUP_SERVICE="[Unit]
Description=KinéSuivi — copie quotidienne des sauvegardes (7 gardées)

[Service]
Type=oneshot
User=$APP_USER
Group=$APP_USER
ExecStart=$APP_DIR/bin/backup-copy.sh
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=$APP_DIR/backups
ProtectHome=true
PrivateTmp=true"
BACKUP_TIMER="[Unit]
Description=KinéSuivi — copie quotidienne des sauvegardes

[Timer]
# Après la sauvegarde intégrée de PocketBase (3 h).
OnCalendar=*-*-* 04:00:00
Persistent=true

[Install]
WantedBy=timers.target"
printf '%s\n' "$SERVICE_UNIT" | sed 's/^/  │ /'
write_units() {
	printf '%s\n' "$SERVICE_UNIT" >"$UNIT_DIR/$SERVICE.service"
	printf '%s\n' "$BACKUP_SERVICE" >"$UNIT_DIR/$SERVICE-backup.service"
	printf '%s\n' "$BACKUP_TIMER" >"$UNIT_DIR/$SERVICE-backup.timer"
	chmod 0644 "$UNIT_DIR/$SERVICE.service" "$UNIT_DIR/$SERVICE-backup.service" "$UNIT_DIR/$SERVICE-backup.timer"
}
step "Écrire $UNIT_DIR/$SERVICE.service, $SERVICE-backup.service et $SERVICE-backup.timer" write_units ||
	die "Services nécessaires."
step "Recharger systemd (prise en compte des nouveaux fichiers)" "$SYSTEMCTL" daemon-reload || true
step "Activer KinéSuivi au démarrage du serveur (il sera lancé au premier déploiement)" \
	"$SYSTEMCTL" enable "$SERVICE" || true
step "Activer la copie quotidienne des sauvegardes" "$SYSTEMCTL" enable --now "$SERVICE-backup.timer" || true

# --- 6. Pare-feu (facultatif, jamais automatique) ------------------------------------------
title "6. Pare-feu"
if command -v ufw >/dev/null && grep -q "Status: active" < <(ufw status 2>/dev/null); then
	if [[ $MODE == direct ]]; then
		info "ufw est actif : il faut ouvrir 80 et 443 pour PocketBase (rien d'autre n'est changé)."
		step "Autoriser HTTP (80/tcp) dans ufw" ufw allow 80/tcp || true
		step "Autoriser HTTPS (443/tcp) dans ufw" ufw allow 443/tcp || true
	else
		ok "ufw actif ; en mode proxy, aucun port nouveau à ouvrir (PocketBase reste en local)."
	fi
else
	warn "Pas de pare-feu actif détecté. Conseil (à faire toi-même, après avoir lu docs/DEPLOIEMENT.md) :"
	info "  sudo apt install ufw"
	info "  sudo ufw allow $SSH_PORT/tcp     # D'ABORD SSH, sinon tu perds l'accès au serveur"
	info "  sudo ufw allow 80/tcp && sudo ufw allow 443/tcp"
	info "  sudo ufw enable"
fi

# --- 7. Mode proxy : blocs à ajouter (jamais appliqués par ce script) ----------------------
if [[ $MODE == proxy ]]; then
	title "7. Reverse proxy existant"
	cat >"$APP_DIR/proxy/nginx-kine-app.conf" <<NGINX
# KinéSuivi — bloc nginx à AJOUTER (ne modifie pas les autres sites).
# Copie : sudo cp $APP_DIR/proxy/nginx-kine-app.conf /etc/nginx/sites-available/kine-app
#         sudo ln -s /etc/nginx/sites-available/kine-app /etc/nginx/sites-enabled/kine-app
#         sudo nginx -t && sudo systemctl reload nginx
# HTTPS : sudo certbot --nginx -d $DOMAIN
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;

    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:$PB_PORT;
        proxy_http_version 1.1;
        proxy_set_header Connection '';
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 360s;
        proxy_buffering off;
    }
}
NGINX
	cat >"$APP_DIR/proxy/Caddyfile-kine-app" <<CADDY
# KinéSuivi — bloc Caddy à AJOUTER à la fin de /etc/caddy/Caddyfile (HTTPS automatique).
# Puis : sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
$DOMAIN {
	request_body {
		max_size 10MB
	}
	reverse_proxy 127.0.0.1:$PB_PORT
}
CADDY
	ok "Blocs prêts : $APP_DIR/proxy/nginx-kine-app.conf et $APP_DIR/proxy/Caddyfile-kine-app"
	info "Ils ne sont PAS appliqués. Relis-les, puis lance toi-même les commandes en tête de fichier."
fi

title "Installation terminée"
info "Suite (depuis ton PC) :"
info "  bash scripts/vps.sh deploy   # envoie l'app et la démarre"
info "  bash scripts/vps.sh admin    # crée le compte admin PocketBase"
