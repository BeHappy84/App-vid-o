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
# Mise à jour automatique (main → VPS → app Android, docs/DEPLOIEMENT.md) :
#   bash scripts/vps.sh auto-update-setup    mise en place, une fois (chaque étape demande ton accord)
#   bash scripts/vps.sh auto-update-status   état, dernier commit en ligne, journal
#   bash scripts/vps.sh auto-update-now      vérifier main tout de suite (sans attendre 15 min)
#   bash scripts/vps.sh auto-update-retry    retenter un commit abandonné après 2 échecs
#   bash scripts/vps.sh auto-update-off      désactiver (réactiver : auto-update-on)
#   bash scripts/vps.sh signing-key          afficher la clé PUBLIQUE de signature de l'app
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
	# Déjà installé ? Prévenir AVANT d'envoyer quoi que ce soit (install.sh redemande aussi).
	if "${SSH[@]}" "$TARGET" 'test -e /opt/kine-app/current || test -f /etc/systemd/system/kine-app.service'; then
		echo "⚠ KinéSuivi est déjà installé sur $VPS_HOST."
		echo "  Pour mettre l'app à jour : bash scripts/vps.sh deploy (depuis main)."
		read -r -p "  Relancer quand même l'installation (changer de domaine ou de mode) ? [o/N] " answer
		[[ "$answer" =~ ^([oO]|[oO][uU][iI])$ ]] || {
			echo "Rien n'a été modifié."
			exit 0
		}
	fi
	upload_setup
	"${SSH[@]}" -t "$TARGET" "sudo DOMAIN='$DOMAIN' MODE='$MODE' PB_PORT='$PB_PORT' PUBLIC_IP='$PUBLIC_IP' SSH_PORT='$VPS_SSH_PORT' bash ~/kine-app-setup/install.sh"
	;;
deploy)
	need_domain
	# On ne déploie que main (consigne du 18/12/2026) : une autre branche mettrait en ligne un
	# travail pas encore vérifié. KINE_DEPLOY_ANY_BRANCH=1 pour passer outre en connaissance de cause.
	branch="$(git -C "$ROOT" rev-parse --abbrev-ref HEAD)"
	if [[ "$branch" != main && "${KINE_DEPLOY_ANY_BRANCH:-0}" != 1 ]]; then
		die "Tu es sur la branche « $branch », pas sur main. Fais : git checkout main && git pull"
	fi
	commit="$(git -C "$ROOT" rev-parse HEAD)"
	no_bundle=0
	# Arbre modifié : la version de l'interface serait celle du commit sans l'être vraiment.
	# On met le site en ligne, mais pas de paquet pour l'app native (elle le prendrait pour le commit).
	if [[ -n "$(git -C "$ROOT" status --porcelain --untracked-files=no)" ]]; then
		echo "⚠ Fichiers modifiés non commités : site mis en ligne, mais pas de mise à jour pour l'app native." >&2
		commit="$commit-dirty"
		no_bundle=1
	fi
	tmp="$(mktemp -d)"
	trap 'rm -rf "$tmp"' EXIT
	echo "1/3 Build de l'interface (PWA + app native)…"
	DOMAIN="$DOMAIN" KINE_NO_APP_BUNDLE="$no_bundle" bash "$ROOT/deploy/build-release.sh" "$tmp/built"
	echo "2/3 Préparation et envoi de l'archive…"
	bash "$ROOT/deploy/pack-release.sh" "$ROOT" "$tmp/built" "$tmp/release.tgz" "$commit"
	"${SCP[@]}" "$tmp/release.tgz" "$TARGET:kine-app-release.tgz"
	echo "3/3 Mise en ligne…"
	# \$HOME et \$status sont évalués sur le VPS, pas ici.
	"${SSH[@]}" "${TTY[@]}" "$TARGET" "$SUDO_DEPLOY /opt/kine-app/bin/apply-release.sh \$HOME/kine-app-release.tgz; status=\$?; rm -f \$HOME/kine-app-release.tgz; exit \$status"
	echo "En ligne : https://$DOMAIN (commit ${commit:0:12})"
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
auto-update-setup)
	upload_setup
	repo_url="${AUTO_UPDATE_REPO:-git@github.com:BeHappy84/App-vid-o.git}"
	online="${ONLINE_COMMIT:-}"
	[[ -z "$online" || "$online" =~ ^[0-9a-f]{40}$ ]] || die "ONLINE_COMMIT doit être un commit complet (40 caractères)."
	"${SSH[@]}" -t "$TARGET" "sudo REPO_URL='$repo_url' BRANCH=main ONLINE_COMMIT='$online' bash ~/kine-app-setup/auto-update-setup.sh"
	;;
auto-update-status)
	# shellcheck disable=SC2016 # évalué sur le VPS
	"${SSH[@]}" -t "$TARGET" 'echo "Commit en ligne : $(cat /opt/kine-app/current/COMMIT 2>/dev/null || echo inconnu)";
		systemctl list-timers kine-app-update.timer --no-pager; echo;
		sudo journalctl -u kine-app-update -n 40 --no-pager'
	;;
auto-update-now)
	"${SSH[@]}" -t "$TARGET" "sudo systemctl start --no-block kine-app-update.service && echo 'Lancé. Suivi en direct (Ctrl+C pour quitter, la mise à jour continue) :' && sudo journalctl -u kine-app-update -f -n 5"
	;;
auto-update-retry)
	"${SSH[@]}" -t "$TARGET" "sudo rm -f /opt/kine-app/updater/state/failures && sudo systemctl start --no-block kine-app-update.service && echo 'Compteur d’échecs remis à zéro, vérification lancée.'"
	;;
auto-update-off)
	"${SSH[@]}" -t "$TARGET" "sudo systemctl disable --now kine-app-update.timer && echo 'Mise à jour automatique désactivée (rien d’autre n’est changé).'"
	;;
auto-update-on)
	"${SSH[@]}" -t "$TARGET" "sudo systemctl enable --now kine-app-update.timer && echo 'Mise à jour automatique activée.'"
	;;
signing-key)
	"${SSH[@]}" "$TARGET" "cat /opt/kine-app/live-update-public.pem" >"$ROOT/web/live-update-public.pem"
	grep -q 'BEGIN PUBLIC KEY' "$ROOT/web/live-update-public.pem" ||
		die "Clé publique introuvable sur le VPS : lance d'abord auto-update-setup."
	echo "Clé publique copiée dans web/live-update-public.pem : commite-la sur main (voir docs/DEPLOIEMENT.md)."
	;;
*)
	sed -n '2,23p' "$0" | sed 's/^# \{0,1\}//'
	exit 1
	;;
esac
