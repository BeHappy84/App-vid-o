#!/usr/bin/env bash
# Mise à jour automatique : le VPS « tire » la dernière version de main et la met en ligne.
# Lancé par le timer systemd kine-app-update.timer (toutes les 15 min), en root :
#
#   /opt/kine-app/bin/auto-update.sh
#
# 1. verrou (jamais deux exécutions en même temps) ;
# 2. root récupère le dernier commit de main (clé de déploiement GitHub en LECTURE SEULE,
#    clé SSH de github.com épinglée) dans un dépôt que lui seul peut modifier ;
# 3. rien à faire si ce commit est déjà en ligne ; abandon après 2 échecs du même commit ;
# 4. l'utilisateur sans droits « kineupdate » construit l'interface (npm ci + builds), avec la
#    mémoire et le processeur limités par systemd (freqtrade passe avant) ;
# 5. root assemble la version : l'interface construite (vérifiée : fichiers ordinaires
#    seulement) + migrations, hooks et scripts serveur pris dans SON dépôt (jamais dans ce
#    qu'a produit le build), et le contenu de référence fabriqué depuis SON dépôt ; puis
#    apply-release.sh (sauvegarde pre-deploy, retour arrière).
# Journal : journalctl -u kine-app-update
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=deploy/server/lib.sh
source "$HERE/lib.sh"
# shellcheck source=deploy/server/update-lib.sh
source "$HERE/update-lib.sh"

UPD="${KINE_UPDATE_DIR:-$APP_DIR/updater}"
STATE="$UPD/state"          # root seul (0700) : dépôt de confiance, clé de déploiement, échecs
WORK="$UPD/work"            # utilisateur de build
BUILD_USER="${KINE_UPDATE_USER-kineupdate}" # vide = même utilisateur (tests seulement)
APPLY="${KINE_APPLY_RELEASE:-$APP_DIR/bin/apply-release.sh}"

require_root
load_app_env
[[ -f "$APP_DIR/updater.env" ]] || die "$APP_DIR/updater.env introuvable : lance « bash scripts/vps.sh auto-update-setup »."
# shellcheck disable=SC1091
source "$APP_DIR/updater.env"
: "${REPO_URL:?REPO_URL manquant dans updater.env}"
BRANCH="${BRANCH:-main}"
[[ "$BRANCH" =~ ^[A-Za-z0-9._/-]+$ ]] || die "BRANCH invalide : $BRANCH"

mkdir -p "$STATE"
chmod 0700 "$STATE"
exec 9>"$STATE/lock"
if ! flock -n 9; then
	info "Une mise à jour est déjà en cours : rien à faire."
	exit 0
fi
# Les commandes lancées ensuite ne gardent pas le verrou (« 9>&- ») : un programme qui leur
# survivrait (ex. un serveur démarré) bloquerait sinon toutes les mises à jour suivantes.

# --- 1. Dernier commit de main -----------------------------------------------------------------
# HOME dans l'état de root : ProtectHome=true cache /root au service.
export HOME="$STATE/home"
mkdir -p "$HOME"
GIT_SSH_COMMAND="ssh -i $STATE/deploy_key -o IdentitiesOnly=yes -o BatchMode=yes"
GIT_SSH_COMMAND+=" -o UserKnownHostsFile=$STATE/known_hosts -o StrictHostKeyChecking=yes"
export GIT_SSH_COMMAND
REPO="$STATE/repo.git"
if [[ ! -d "$REPO" ]]; then
	git init -q --bare "$REPO"
fi
git --git-dir="$REPO" fetch -q --depth=1 --no-tags "$REPO_URL" "+refs/heads/$BRANCH:refs/remotes/origin/$BRANCH" ||
	die "Impossible de lire $BRANCH sur GitHub (réseau, ou clé de déploiement pas encore ajoutée ?)."
REMOTE="$(git --git-dir="$REPO" rev-parse "refs/remotes/origin/$BRANCH")"
DEPLOYED="$(deployed_commit "$APP_DIR" "$STATE/online-commit")"
FAILURES="$(failure_count "$STATE/failures" "$REMOTE")"
decision="$(update_decision "$DEPLOYED" "$REMOTE" "$FAILURES" "$MAX_ATTEMPTS")" ||
	die "Commit distant invalide : $REMOTE"

case "$decision" in
up-to-date)
	info "Déjà en ligne : ${REMOTE:0:12} ($BRANCH). Rien à faire."
	exit 0
	;;
gave-up)
	warn "Le commit ${REMOTE:0:12} a échoué $FAILURES fois : il n'est plus retenté."
	warn "Un nouveau commit sur $BRANCH sera essayé normalement (ou : vps.sh auto-update-retry)."
	exit 0
	;;
esac

title "Nouvelle version sur $BRANCH : ${REMOTE:0:12} (en ligne : ${DEPLOYED:0:12})"
# État lu par l'espace kiné (C12) : hors des versions (survit au retour arrière), non secret.
STATUS_FILE="${KINE_UPDATE_STATUS_FILE:-$APP_DIR/status/update-status.json}"
fail() {
	record_failure "$STATE/failures" "$REMOTE"
	write_update_status "$STATUS_FILE" "$REMOTE" "$DEPLOYED" \
		"$(failure_count "$STATE/failures" "$REMOTE")" "$MAX_ATTEMPTS" "$*"
	die "$* — essai $(failure_count "$STATE/failures" "$REMOTE")/$MAX_ATTEMPTS pour ce commit."
}

# --- 2. Sources : une copie de confiance (root) et une copie de travail (build) ---------------
EPOCH="$(git --git-dir="$REPO" show -s --format=%ct "$REMOTE")"
APP_VERSION="$(app_version "$EPOCH" "$REMOTE")" || fail "Date du commit illisible"
TRUSTED="$STATE/src"
rm -rf "$TRUSTED"
mkdir -p "$TRUSTED"
git --git-dir="$REPO" archive "$REMOTE" | tar -x -C "$TRUSTED"

as_builder() {
	local env_vars=(
		HOME="$UPD/home" PATH="$NODE_DIR/bin:/usr/local/bin:/usr/bin:/bin"
		npm_config_cache="$UPD/home/.npm" npm_config_update_notifier=false
		NODE_OPTIONS=--max-old-space-size=900 UV_THREADPOOL_SIZE=2
		LANG=C.UTF-8 TZ=UTC
	)
	# Proxy HTTPS et autorité de certification, seulement s'ils existent (aucun sur le VPS :
	# systemd lance le service sans ; utile derrière un proxy d'entreprise ou pour l'essai à blanc).
	local v
	for v in HTTPS_PROXY https_proxy HTTP_PROXY http_proxy NO_PROXY no_proxy NODE_EXTRA_CA_CERTS \
		SSL_CERT_FILE npm_config_cafile; do
		[[ -n "${!v:-}" ]] && env_vars+=("$v=${!v}")
	done
	if [[ -n "$BUILD_USER" ]]; then
		setpriv --reuid="$BUILD_USER" --regid="$BUILD_USER" --init-groups --reset-env \
			env -i "${env_vars[@]}" "$@"
	else
		env -i "${env_vars[@]}" "$@"
	fi
}

NODE_DIR="${KINE_NODE_DIR:-$UPD/node-v$NODE_VERSION}"
[[ -x "$NODE_DIR/bin/node" ]] || fail "Node $NODE_VERSION absent ($NODE_DIR) : relance auto-update-setup"

# Copie de travail : node_modules gardé d'une fois sur l'autre (npm ci seulement si le
# lockfile change), tout le reste remplacé par le commit.
SRC="$WORK/src"
mkdir -p "$SRC" "$WORK/out"
find "$SRC" -mindepth 1 -maxdepth 1 ! -name web -exec rm -rf {} +
[[ -d "$SRC/web" ]] && find "$SRC/web" -mindepth 1 -maxdepth 1 ! -name node_modules -exec rm -rf {} +
cp -R "$TRUSTED/." "$SRC/"
rm -rf "$WORK/out"
mkdir -p "$WORK/out"
# Dossier personnel de l'utilisateur de build (cache npm) : créé s'il manque.
mkdir -p "$UPD/home"
chmod 0700 "$UPD/home"
if [[ -n "$BUILD_USER" ]]; then
	chown -R "$BUILD_USER:$BUILD_USER" "$WORK" "$UPD/home"
fi

# --- 3. Build (utilisateur sans droits) -------------------------------------------------------
info "Build de $APP_VERSION (utilisateur ${BUILD_USER:-courant}, mémoire limitée)…"
as_builder env DOMAIN="$DOMAIN" KINESUIVI_APP_VERSION="$APP_VERSION" \
	bash "$SRC/deploy/build-release.sh" "$WORK/out" 9>&- || fail "Échec du build"

# --- 4. Assemblage par root, puis mise en ligne -----------------------------------------------
safe_tree "$WORK/out" || fail "Résultat du build refusé (lien ou fichier spécial)"
[[ -f "$WORK/out/pb_public/index.html" ]] || fail "Résultat du build incomplet"
STAGE="$STATE/stage"
rm -rf "$STAGE"
mkdir -p "$STAGE/built"
cp -R --no-dereference "$WORK/out/." "$STAGE/built/"
chown -R root:root "$STAGE"
ARCHIVE="$STATE/release.tgz"
# Node épinglé (root:root, non modifiable par l'utilisateur de build), lancé par root sur la
# copie de confiance : fabrique le contenu de référence (exercices, clips, modèles).
KINE_NODE="$NODE_DIR/bin/node" bash "$TRUSTED/deploy/pack-release.sh" "$TRUSTED" "$STAGE/built" "$ARCHIVE" "$REMOTE" 9>&- ||
	fail "Échec de l'assemblage"
rm -rf "$STAGE"

"$APPLY" "$ARCHIVE" 9>&- || fail "Mise en ligne annulée par apply-release.sh (retour arrière fait)"
rm -f "$ARCHIVE"
clear_failures "$STATE/failures"
rm -f "$STATUS_FILE"
ok "Mise à jour automatique réussie : ${REMOTE:0:12} ($APP_VERSION)."
