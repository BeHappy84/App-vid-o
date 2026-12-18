#!/usr/bin/env bash
# Mise en place, UNE FOIS, de la mise à jour automatique (main → VPS → app Android).
# Lancé par `bash scripts/vps.sh auto-update-setup` depuis le PC de Nathan (sudo, mot de passe).
# Chaque action est affichée puis attend « o ». Rien d'existant n'est modifié : tout est
# nouveau et à part (utilisateur kineupdate, /opt/kine-app/updater, /opt/kine-app/keys,
# deux unités kine-app-update.*). Peut être relancé sans risque.
#
# Variables : REPO_URL (dépôt GitHub en SSH), BRANCH (main par défaut).
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=deploy/server/lib.sh
source "$HERE/lib.sh"
# shellcheck source=deploy/server/update-lib.sh
source "$HERE/update-lib.sh"

REPO_URL="${REPO_URL:-git@github.com:BeHappy84/App-vid-o.git}"
BRANCH="${BRANCH:-main}"
# Commit de la version en ligne, si elle a été déployée avant que les archives ne portent
# leur commit (fichier COMMIT) : évite une reconstruction inutile au premier passage.
ONLINE_COMMIT="${ONLINE_COMMIT:-}"
UPD="$APP_DIR/updater"
STATE="$UPD/state"
KEYS="$APP_DIR/keys"
BUILD_USER="kineupdate"
UNIT_DIR="${KINE_UNIT_DIR:-/etc/systemd/system}"
NODE_DIR="$UPD/node-v$NODE_VERSION"

require_root
load_app_env
[[ "$REPO_URL" =~ ^(git@github\.com:|https://github\.com/)[A-Za-z0-9._/-]+$ ]] || die "REPO_URL invalide : $REPO_URL"

title "Mise à jour automatique de KinéSuivi"
info "Dépôt : $REPO_URL (branche $BRANCH) — vérifié toutes les 15 minutes."
info "Build : utilisateur $BUILD_USER, au plus 1,2 Go de mémoire et 1 processeur, priorité basse."

# --- 0. Vérifications (lecture seule) ------------------------------------------------------
title "0. Vérifications"
missing=()
for tool in git ssh ssh-keygen openssl python3 flock setpriv tar xz sha256sum curl base64; do
	command -v "$tool" >/dev/null || missing+=("$tool")
done
if ((${#missing[@]})); then
	warn "Outils manquants : ${missing[*]}"
	if [[ " ${missing[*]} " == *" git "* || " ${missing[*]} " == *" xz "* ]]; then
		step "Installer git et xz-utils (paquets Ubuntu ; ne change aucun service)" \
			apt-get install -y git xz-utils || die "git et xz sont nécessaires."
	else
		die "Installe d'abord : ${missing[*]}"
	fi
fi
[[ -d "$APP_DIR/current" ]] || warn "Aucune version en ligne : la première mise à jour en installera une."
ok "Prérequis présents."

# --- 1. Utilisateur de build ---------------------------------------------------------------
title "1. Utilisateur de build (sans mot de passe ni shell)"
if id "$BUILD_USER" >/dev/null 2>&1; then
	ok "L'utilisateur $BUILD_USER existe déjà."
else
	step "Créer l'utilisateur système $BUILD_USER" \
		useradd --system --home-dir "$UPD/home" --no-create-home --shell /usr/sbin/nologin "$BUILD_USER" ||
		die "Utilisateur nécessaire."
fi

# --- 2. Dossiers ---------------------------------------------------------------------------
title "2. Dossiers"
make_dirs() {
	install -d -o root -g root -m 0755 "$UPD"
	install -d -o root -g root -m 0700 "$STATE" "$KEYS"
	install -d -o "$BUILD_USER" -g "$BUILD_USER" -m 0750 "$UPD/work"
	install -d -o "$BUILD_USER" -g "$BUILD_USER" -m 0700 "$UPD/home"
}
info "$UPD (root), $STATE et $KEYS (root seul), $UPD/work et $UPD/home ($BUILD_USER)."
step "Créer les dossiers" make_dirs || die "Dossiers nécessaires."

# --- 3. Scripts ----------------------------------------------------------------------------
title "3. Scripts dans $APP_DIR/bin"
copy_scripts() {
	local f
	for f in lib.sh update-lib.sh apply-release.sh publish-app-update.sh auto-update.sh \
		auto-update-setup.sh backup-copy.sh restore-test.sh create-admin.sh; do
		sed 's/\r$//' "$HERE/$f" >"$APP_DIR/bin/.$f.new"
		chmod 0755 "$APP_DIR/bin/.$f.new"
		chown root:root "$APP_DIR/bin/.$f.new"
		mv -f "$APP_DIR/bin/.$f.new" "$APP_DIR/bin/$f"
	done
}
step "Copier les scripts (dont apply-release.sh à jour, qui publie la mise à jour de l'app)" copy_scripts ||
	die "Scripts nécessaires."

# --- 4. Node.js épinglé ------------------------------------------------------------------------
title "4. Node.js $NODE_VERSION (pour construire l'interface)"
install_node() {
	local arch sum file tmp
	arch="$(node_arch "$(uname -m)")"
	sum="$(node_sha256 "$(uname -m)")"
	[[ -n "$arch" && -n "$sum" ]] || die "Processeur non géré : $(uname -m)"
	file="node-v$NODE_VERSION-linux-$arch.tar.xz"
	tmp="$(mktemp -d)"
	curl -fsSL --retry 3 -o "$tmp/$file" "$NODE_DOWNLOAD_BASE/v$NODE_VERSION/$file"
	[[ "$(sha256sum "$tmp/$file" | awk '{print $1}')" == "$sum" ]] || {
		rm -rf "$tmp"
		die "Somme SHA-256 de $file invalide : fichier corrompu ou modifié."
	}
	mkdir -p "$tmp/x"
	tar -xJf "$tmp/$file" -C "$tmp/x"
	rm -rf "$NODE_DIR"
	mv "$tmp/x/node-v$NODE_VERSION-linux-$arch" "$NODE_DIR"
	chown -R root:root "$NODE_DIR"
	chmod -R go-w "$NODE_DIR"
	rm -rf "$tmp"
	ok "Node $("$NODE_DIR/bin/node" -v) installé dans $NODE_DIR."
}
if [[ -x "$NODE_DIR/bin/node" ]]; then
	ok "Node $NODE_VERSION déjà présent."
else
	step "Télécharger Node $NODE_VERSION depuis nodejs.org (SHA-256 vérifié) dans $NODE_DIR" install_node ||
		die "Node nécessaire au build."
fi

# --- 5. Clé de déploiement GitHub (lecture seule) ---------------------------------------------
title "5. Clé de déploiement GitHub"
make_deploy_key() {
	ssh-keygen -q -t ed25519 -N '' -C "kinesuivi-vps-lecture-seule" -f "$STATE/deploy_key"
	printf '%s\n' "$GITHUB_KNOWN_HOST" >"$STATE/known_hosts"
	chmod 0600 "$STATE/deploy_key" "$STATE/known_hosts"
}
if [[ -f "$STATE/deploy_key" ]]; then
	ok "Clé de déploiement déjà créée."
else
	step "Créer la clé de déploiement (privée : $STATE/deploy_key, root seul)" make_deploy_key ||
		die "Clé nécessaire."
fi
printf '%s\n' "$GITHUB_KNOWN_HOST" >"$STATE/known_hosts"
[[ "$REPO_URL" == https://* ]] ||
	{
		info ""
		info "${BOLD}À ajouter sur GitHub${RESET} : dépôt → Settings → Deploy keys → Add deploy key"
		info "  Title : VPS KinéSuivi (lecture seule) — NE COCHE PAS « Allow write access »"
		info "  Key   :"
		sed 's/^/    /' "$STATE/deploy_key.pub"
		info ""
		confirm "  Clé ajoutée sur GitHub (lecture seule) ?" || warn "Sans elle, la mise à jour automatique échouera (rien d'autre n'est gêné)."
	}

# --- 6. Clé de signature des mises à jour de l'app ----------------------------------------------
title "6. Clé de signature de l'app native (mise à jour à chaud)"
make_signing_key() {
	(umask 077 && openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out "$KEYS/live-update-private.pem")
	openssl pkey -in "$KEYS/live-update-private.pem" -pubout -out "$APP_DIR/live-update-public.pem"
	chmod 0600 "$KEYS/live-update-private.pem"
	chmod 0644 "$APP_DIR/live-update-public.pem"
}
if [[ -f "$KEYS/live-update-private.pem" ]]; then
	ok "Clé de signature déjà créée (elle ne change jamais : sinon les apps installées refuseraient les mises à jour)."
else
	step "Créer la clé de signature RSA 3072 (privée : $KEYS/live-update-private.pem, root seul, jamais copiée)" \
		make_signing_key || warn "Sans clé, l'app native ne reçoit aucune mise à jour à chaud."
fi
if [[ -f "$APP_DIR/live-update-public.pem" ]]; then
	info ""
	info "${BOLD}Clé PUBLIQUE à mettre dans le dépôt${RESET}, fichier web/live-update-public.pem (voir docs/DEPLOIEMENT.md) :"
	sed 's/^/    /' "$APP_DIR/live-update-public.pem"
	info ""
fi

# --- 6 bis. Commit de la version en ligne (facultatif) --------------------------------------
current_release="$(readlink "$APP_DIR/current" 2>/dev/null || true)"
if [[ -n "$current_release" && ! -f "$APP_DIR/current/COMMIT" ]]; then
	if is_commit_sha "$ONLINE_COMMIT"; then
		note_online() { printf '%s %s\n' "$current_release" "$ONLINE_COMMIT" >"$STATE/online-commit"; }
		step "Noter que la version en ligne ($current_release) est le commit ${ONLINE_COMMIT:0:12}" note_online || true
	else
		info "Version en ligne sans commit connu : la première vérification remettra $BRANCH en ligne"
		info "(une reconstruction de plus, avec copie des données avant : sans risque)."
	fi
fi

# --- 7. Réglages + services systemd ---------------------------------------------------------
title "7. Réglages et services (nouveaux fichiers kine-app-update.*)"
UPDATER_ENV="# KinéSuivi — mise à jour automatique (auto-update-setup.sh, $(date '+%Y-%m-%d %H:%M')).
REPO_URL=$REPO_URL
BRANCH=$BRANCH"
printf '%s\n' "$UPDATER_ENV" | sed 's/^/  │ /'
write_updater_env() {
	printf '%s\n' "$UPDATER_ENV" >"$APP_DIR/updater.env"
	chmod 0644 "$APP_DIR/updater.env"
}
step "Écrire $APP_DIR/updater.env" write_updater_env || die "Réglages nécessaires."

UPDATE_SERVICE="[Unit]
Description=KinéSuivi — mise à jour automatique depuis GitHub (main)
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=$APP_DIR/bin/auto-update.sh
# Ne gêne pas les autres services (freqtrade) : priorité basse, 1 processeur sur 2,
# mémoire plafonnée (build mesuré à ~0,8 Go le 18/12/2026 ; le VPS n'a pas de swap).
Nice=19
IOSchedulingClass=idle
CPUQuota=100%
MemoryHigh=1000M
MemoryMax=1200M
MemorySwapMax=0
TimeoutStartSec=45min
# Protections : n'écrit que dans /opt/kine-app.
ProtectSystem=strict
ReadWritePaths=$APP_DIR
ProtectHome=true
PrivateTmp=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true"
UPDATE_TIMER="[Unit]
Description=KinéSuivi — vérifie main toutes les 15 minutes

[Timer]
# 1 min après l'activation, 5 min après un redémarrage, puis 15 min après la fin de chaque essai.
OnActiveSec=1min
OnBootSec=5min
OnUnitInactiveSec=15min
RandomizedDelaySec=60

[Install]
WantedBy=timers.target"
printf '%s\n' "$UPDATE_SERVICE" | sed 's/^/  │ /'
write_units() {
	printf '%s\n' "$UPDATE_SERVICE" >"$UNIT_DIR/kine-app-update.service"
	printf '%s\n' "$UPDATE_TIMER" >"$UNIT_DIR/kine-app-update.timer"
	chmod 0644 "$UNIT_DIR/kine-app-update.service" "$UNIT_DIR/kine-app-update.timer"
}
step "Écrire $UNIT_DIR/kine-app-update.service et .timer" write_units || die "Services nécessaires."
step "Recharger systemd (prise en compte des nouveaux fichiers)" "$SYSTEMCTL" daemon-reload || true
step "Activer la mise à jour automatique (première vérification dans 1 minute)" \
	"$SYSTEMCTL" enable --now kine-app-update.timer || warn "Timer non activé : rien ne se fera tout seul."

title "Mise en place terminée"
info "Suivre :     bash scripts/vps.sh auto-update-status"
info "Lancer :     bash scripts/vps.sh auto-update-now"
info "Désactiver : bash scripts/vps.sh auto-update-off"
