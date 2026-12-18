#!/usr/bin/env bash
# Pilotage du VPS depuis ton PC (sous Windows : dans « Git Bash », installé avec Git).
#
#   bash scripts/vps.sh audit        audit en LECTURE SEULE (rien n'est modifié)
#   bash scripts/vps.sh install      installation (chaque étape demande ton accord)
#   bash scripts/vps.sh deploy       build de l'interface + mise en ligne (retour arrière si échec)
#   bash scripts/vps.sh admin        crée le compte admin PocketBase (mot de passe fort affiché)
#   bash scripts/vps.sh seed         données de démo FICTIVES sur le VPS
#   bash scripts/vps.sh backup-test  test de restauration de la dernière sauvegarde
#   bash scripts/vps.sh pull-backup  rapatrie la dernière sauvegarde sur ton PC (backups-vps/)
#   bash scripts/vps.sh status       état du service
#   bash scripts/vps.sh logs         dernières lignes du journal
#
# Configuration : deploy/vps.env (copie de deploy/vps.env.example).
# Guide pas à pas : docs/DEPLOIEMENT.md
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONFIG="$ROOT/deploy/vps.env"

die() {
	echo "✗ $*" >&2
	exit 1
}

[[ -f "$CONFIG" ]] || die "deploy/vps.env manquant : copie deploy/vps.env.example et remplis-le."
# shellcheck disable=SC1090
source <(sed 's/\r$//' "$CONFIG")
: "${VPS_HOST:?VPS_HOST manquant dans deploy/vps.env}"
: "${VPS_USER:?VPS_USER manquant dans deploy/vps.env}"
VPS_SSH_PORT="${VPS_SSH_PORT:-22}"
MODE="${MODE:-direct}"
PB_PORT="${PB_PORT:-8090}"
PUBLIC_IP="${PUBLIC_IP:-}"

TARGET="$VPS_USER@$VPS_HOST"
SSH=(ssh -p "$VPS_SSH_PORT" -o ServerAliveInterval=30)
SCP=(scp -P "$VPS_SSH_PORT" -q)
# Sans terminal (déploiement lancé par le pilote) : pas de pseudo-terminal, aucune question
# (BatchMode), et `sudo -n` échoue tout de suite au lieu d'attendre un mot de passe.
# Il faut alors la règle sudoers sans mot de passe pour apply-release.sh (docs/DEPLOIEMENT.md).
if [[ -t 0 ]]; then
	TTY=(-t)
	SUDO_DEPLOY="sudo"
else
	TTY=(-o BatchMode=yes)
	SUDO_DEPLOY="sudo -n"
	SCP+=(-o BatchMode=yes)
fi

need_domain() { [[ -n "${DOMAIN:-}" ]] || die "DOMAIN manquant dans deploy/vps.env."; }

# Envoie le contenu de deploy/server (+ pb/VERSION) dans ~/kine-app-setup sur le VPS.
upload_setup() {
	local tmp
	tmp="$(mktemp -d)"
	mkdir -p "$tmp/setup"
	cp "$ROOT"/deploy/server/*.sh "$tmp/setup/"
	cp "$ROOT/pb/VERSION" "$tmp/setup/VERSION"
	# L'archive est écrite À CÔTÉ du dossier archivé : le tar de Git Bash refuse d'archiver un
	# dossier qui change pendant la lecture (« file changed as we read it »).
	tar -czf "$tmp/setup.tgz" -C "$tmp/setup" .
	"${SCP[@]}" "$tmp/setup.tgz" "$TARGET:kine-app-setup.tgz"
	rm -rf "$tmp"
	"${SSH[@]}" "$TARGET" 'rm -rf ~/kine-app-setup && mkdir -p ~/kine-app-setup && tar -xzf ~/kine-app-setup.tgz -C ~/kine-app-setup && rm ~/kine-app-setup.tgz && sed -i "s/\r$//" ~/kine-app-setup/*.sh'
}

cmd="${1:-}"
case "$cmd" in
audit)
	echo "Audit en lecture seule de $VPS_HOST (le mot de passe sudo peut être demandé)…"
	# Le script voyage dans la commande elle-même (encodé) : aucun fichier n'est créé sur le VPS.
	payload="$(sed 's/\r$//' "$ROOT/deploy/audit.sh" | base64 | tr -d '\n')"
	"${SSH[@]}" -t "$TARGET" "sudo bash -c \"\$(echo '$payload' | base64 -d)\" audit '${DOMAIN:-}'" |
		tee "$ROOT/deploy/audit-$(date '+%Y%m%d-%H%M').txt"
	echo "Rapport enregistré dans deploy/ (non commité)."
	;;
install)
	need_domain
	upload_setup
	"${SSH[@]}" -t "$TARGET" "sudo DOMAIN='$DOMAIN' MODE='$MODE' PB_PORT='$PB_PORT' PUBLIC_IP='$PUBLIC_IP' SSH_PORT='$VPS_SSH_PORT' bash ~/kine-app-setup/install.sh"
	;;
deploy)
	need_domain
	# Dépendances à jour avant le build : npm écrit node_modules/.package-lock.json à chaque
	# installation. Si package-lock.json est plus récent (paquet ajouté depuis, reçu par git pull)
	# ou si node_modules manque, on réinstalle exactement les versions du lockfile.
	if [[ ! -f "$ROOT/web/node_modules/.package-lock.json" ||
		"$ROOT/web/package-lock.json" -nt "$ROOT/web/node_modules/.package-lock.json" ]]; then
		echo "0/3 Installation des dépendances (package-lock.json a changé)…"
		(cd "$ROOT/web" && npm ci)
	fi
	echo "1/3 Build de l'interface (même adresse que PocketBase : PUBLIC_PB_URL vide)…"
	(cd "$ROOT/web" && PUBLIC_PB_URL='' npm run build)
	[[ -f "$ROOT/pb/pb_public/index.html" ]] || die "Build introuvable dans pb/pb_public."
	echo "2/3 Préparation et envoi de l'archive…"
	tmp="$(mktemp -d)"
	mkdir -p "$tmp/release/server"
	cp -R "$ROOT/pb/pb_public" "$ROOT/pb/pb_migrations" "$ROOT/pb/pb_hooks" "$tmp/release/"
	cp "$ROOT/pb/VERSION" "$tmp/release/VERSION"
	cp "$ROOT"/deploy/server/*.sh "$tmp/release/server/"
	# Pas de types.d.ts ni de fichiers de dev dans l'archive.
	rm -f "$tmp/release/pb_hooks/types.d.ts"
	tar -czf "$tmp/release.tgz" -C "$tmp/release" .
	"${SCP[@]}" "$tmp/release.tgz" "$TARGET:kine-app-release.tgz"
	rm -rf "$tmp"
	echo "3/3 Mise en ligne…"
	# \$HOME et \$status sont évalués sur le VPS, pas ici.
	"${SSH[@]}" "${TTY[@]}" "$TARGET" "$SUDO_DEPLOY /opt/kine-app/bin/apply-release.sh \$HOME/kine-app-release.tgz; status=\$?; rm -f \$HOME/kine-app-release.tgz; exit \$status"
	echo "En ligne : https://$DOMAIN"
	;;
admin)
	[[ -n "${ADMIN_EMAIL:-}" ]] || die "ADMIN_EMAIL manquant dans deploy/vps.env."
	"${SSH[@]}" -t "$TARGET" "sudo /opt/kine-app/bin/create-admin.sh '$ADMIN_EMAIL'"
	echo "Recopie ce mot de passe dans deploy/vps.env (PB_SUPERUSER_PASSWORD) pour pouvoir lancer le seed."
	;;
seed)
	need_domain
	[[ -n "${ADMIN_EMAIL:-}" && -n "${PB_SUPERUSER_PASSWORD:-}" ]] ||
		die "ADMIN_EMAIL et PB_SUPERUSER_PASSWORD nécessaires dans deploy/vps.env."
	[[ -n "${SEED_PASSWORD:-}" && "$SEED_PASSWORD" != demo-kinesuivi && ${#SEED_PASSWORD} -ge 12 ]] ||
		die "Choisis un SEED_PASSWORD d'au moins 12 caractères, différent de demo-kinesuivi (l'app est sur Internet)."
	echo "Données de démo FICTIVES sur https://$DOMAIN…"
	(cd "$ROOT/web" && PB_URL="https://$DOMAIN" PB_SUPERUSER_EMAIL="$ADMIN_EMAIL" \
		PB_SUPERUSER_PASSWORD="$PB_SUPERUSER_PASSWORD" SEED_PASSWORD="$SEED_PASSWORD" \
		node ../scripts/seed.js)
	;;
backup-test)
	"${SSH[@]}" -t "$TARGET" "sudo /opt/kine-app/bin/restore-test.sh"
	;;
pull-backup)
	mkdir -p "$ROOT/backups-vps"
	# 1) Session interactive (-t) : sudo peut demander ton mot de passe. La dernière copie
	#    quotidienne est recopiée dans ton dossier personnel sur le VPS, lisible par toi seul.
	#    (Pas de « sudo cat » sans terminal : il échouerait si sudo demande un mot de passe,
	#    et avec -t le fichier binaire serait abîmé par le terminal.)
	# shellcheck disable=SC2016 # variables évaluées sur le VPS, pas ici
	"${SSH[@]}" -t "$TARGET" 'f="$(sudo ls -1t /opt/kine-app/backups/daily/ 2>/dev/null | head -1)"
		[ -n "$f" ] || { echo "Pas encore de sauvegarde quotidienne sur le VPS."; exit 3; }
		sudo install -m 600 -o "$(id -un)" "/opt/kine-app/backups/daily/$f" ~/kine-app-backup.zip &&
		echo "$f" >~/kine-app-backup.name' || die "Copie impossible sur le VPS."
	# 2) Téléchargement par scp, puis effacement de la copie temporaire sur le VPS.
	latest="$("${SSH[@]}" "$TARGET" 'cat ~/kine-app-backup.name' | tr -d '\r')"
	[[ "$latest" =~ ^[A-Za-z0-9._-]+$ ]] || die "Nom de sauvegarde inattendu : $latest"
	"${SCP[@]}" "$TARGET:kine-app-backup.zip" "$ROOT/backups-vps/$latest"
	"${SSH[@]}" "$TARGET" 'rm -f ~/kine-app-backup.zip ~/kine-app-backup.name'
	echo "Sauvegarde copiée : backups-vps/$latest (non commitée)."
	;;
status)
	"${SSH[@]}" -t "$TARGET" "systemctl status kine-app --no-pager; systemctl list-timers 'kine-app*' --no-pager"
	;;
logs)
	"${SSH[@]}" -t "$TARGET" "sudo journalctl -u kine-app -n 80 --no-pager"
	;;
*)
	sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'
	exit 1
	;;
esac
