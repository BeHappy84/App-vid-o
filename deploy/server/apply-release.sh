#!/usr/bin/env bash
# Met en ligne une nouvelle version de KinéSuivi (appelé par `bash scripts/vps.sh deploy`).
#
#   sudo /opt/kine-app/bin/apply-release.sh ~/kine-app-release.tgz
#
# Étapes : vérification de l'archive → version de PocketBase → arrêt → copie de sécurité des
# données → bascule vers la nouvelle version → démarrage → contrôle de santé.
# Si la nouvelle version ne démarre pas (migration en erreur…), RETOUR ARRIÈRE automatique :
# ancienne version + données d'avant le déploiement.
# Ce script ne touche qu'à /opt/kine-app et au service kine-app.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=deploy/server/lib.sh
source "$HERE/lib.sh"

ARCHIVE="${1:-}"
require_root
[[ -f "$ARCHIVE" ]] || die "Archive introuvable : $ARCHIVE"
load_app_env

STAMP="$(date '+%Y%m%d-%H%M%S')"
NEW="$APP_DIR/releases/$STAMP"
SNAPSHOT="$APP_DIR/backups/pre-deploy/$STAMP"

title "Déploiement $STAMP ($DOMAIN, mode $MODE)"

# --- 1. Archive ----------------------------------------------------------------------------
mkdir -p "$NEW"
tar -xzf "$ARCHIVE" -C "$NEW"
for required in pb_public/index.html pb_migrations pb_hooks VERSION; do
	[[ -e "$NEW/$required" ]] || {
		rm -rf "$NEW"
		die "Archive incomplète (manque $required)."
	}
done
# Fins de ligne Unix (archive préparée sous Windows) pour les scripts embarqués.
find "$NEW/server" -name '*.sh' -exec sed -i 's/\r$//' {} + 2>/dev/null || true
chown -R root:root "$NEW"
chmod -R u=rwX,go=rX "$NEW"
VERSION="$(tr -d '[:space:]' <"$NEW/VERSION")"
ok "Archive vérifiée (PocketBase attendu : $VERSION)."

# Mise à jour des scripts serveur livrés avec la version (sauf celui-ci, en cours d'exécution).
if [[ -d "$NEW/server" ]]; then
	for f in lib.sh backup-copy.sh restore-test.sh create-admin.sh publish-app-update.sh \
		update-lib.sh auto-update.sh auto-update-setup.sh; do
		[[ -f "$NEW/server/$f" ]] && install -o root -g root -m 0755 "$NEW/server/$f" "$APP_DIR/bin/$f"
	done
	# apply-release.sh lui-même : remplacé par copie atomique (ce processus garde l'ancien).
	if [[ -f "$NEW/server/apply-release.sh" ]]; then
		install -o root -g root -m 0755 "$NEW/server/apply-release.sh" "$APP_DIR/bin/.apply-release.new"
		mv -f "$APP_DIR/bin/.apply-release.new" "$APP_DIR/bin/apply-release.sh"
	fi
fi

# Mise à jour à chaud de l'app native (C7) : paquet signé + manifeste, et version.json.
# Un échec ici ne bloque jamais la mise en ligne du site : l'app native garde sa version.
if [[ -x "$APP_DIR/bin/publish-app-update.sh" ]]; then
	"$APP_DIR/bin/publish-app-update.sh" "$NEW" ||
		warn "Mise à jour de l'app native non publiée (voir le message ci-dessus)."
	rm -rf "$NEW/app-update"
fi
COMMIT_LINE="$(tr -d '[:space:]' <"$NEW/COMMIT" 2>/dev/null || echo inconnu)"
info "Commit de cette version : $COMMIT_LINE"

# --- 2. PocketBase -------------------------------------------------------------------------
install_pocketbase "$VERSION"

# --- 3. Arrêt + copie de sécurité des données ----------------------------------------------
PREVIOUS_RELEASE="$(readlink "$APP_DIR/current" 2>/dev/null || true)"
PREVIOUS_PB="$(readlink "$APP_DIR/bin/pocketbase" 2>/dev/null || true)"
if "$SYSTEMCTL" is-active --quiet "$SERVICE"; then
	info "Arrêt du service (quelques secondes d'interruption)…"
	"$SYSTEMCTL" stop "$SERVICE"
fi
mkdir -p "$SNAPSHOT"
cp -a "$APP_DIR/data/." "$SNAPSHOT/"
chown -R "$APP_USER:$APP_USER" "$SNAPSHOT"
ok "Copie des données : $SNAPSHOT"

# --- 4. Bascule + démarrage ----------------------------------------------------------------
ln -sfn "releases/$STAMP" "$APP_DIR/current.new" && mv -T "$APP_DIR/current.new" "$APP_DIR/current"
ln -sfn "pocketbase-$VERSION" "$APP_DIR/bin/pocketbase"
"$SYSTEMCTL" start "$SERVICE"

# Attente large (19/12/2026) : sur le VPS (2 vCPU partagés), les migrations d'une version qui en
# apporte beaucoup prennent du temps. Le contenu de référence, lui, n'est plus appliqué pendant
# le démarrage (pb_hooks/reference_content.pb.js : tâche planifiée APRÈS le démarrage) : il ne
# peut plus faire juger « ne répond pas » une version saine.
HEALTH_WAIT="${KINE_HEALTH_WAIT:-120}"
info "Attente de la réponse de la nouvelle version (jusqu'à ${HEALTH_WAIT} s)…"
if wait_healthy "$HEALTH_WAIT"; then
	ok "KinéSuivi répond. Version en ligne : $STAMP"
	info "Contenu de référence (fiches, modèles) : appliqué dans la minute, en tâche de fond"
	info "(journal : « [contenu de référence] », bash scripts/vps.sh logs)."
	keep_newest "$APP_DIR/releases" 5
	keep_newest "$APP_DIR/backups/pre-deploy" 3
	if [[ "$MODE" == direct ]]; then
		code="$(curl -s -o /dev/null -m 10 -w '%{http_code}' --resolve "$DOMAIN:443:${PUBLIC_IP:-127.0.0.1}" \
			"https://$DOMAIN/api/health" || true)"
		if [[ "$code" == 200 ]]; then
			ok "HTTPS OK (https://$DOMAIN)"
		else
			warn "HTTPS pas encore prêt (code $code). Au premier lancement, le certificat peut prendre"
			warn "une minute. Vérifie que le domaine pointe bien vers ce serveur (audit)."
		fi
	fi
	exit 0
fi

# --- 5. Retour arrière ---------------------------------------------------------------------
warn "La nouvelle version ne répond pas : retour arrière."
"$SYSTEMCTL" stop "$SERVICE" || true
if command -v journalctl >/dev/null; then
	journalctl -u "$SERVICE" -n 30 --no-pager || true
fi
if [[ -n "$PREVIOUS_RELEASE" ]]; then
	ln -sfn "$PREVIOUS_RELEASE" "$APP_DIR/current.new" && mv -T "$APP_DIR/current.new" "$APP_DIR/current"
	[[ -n "$PREVIOUS_PB" ]] && ln -sfn "$PREVIOUS_PB" "$APP_DIR/bin/pocketbase"
	# Les données d'avant (une migration a pu commencer à les modifier).
	find "$APP_DIR/data" -mindepth 1 -delete
	cp -a "$SNAPSHOT/." "$APP_DIR/data/"
	chown -R "$APP_USER:$APP_USER" "$APP_DIR/data"
	"$SYSTEMCTL" start "$SERVICE"
	if wait_healthy "$HEALTH_WAIT"; then
		warn "Ancienne version remise en ligne ($PREVIOUS_RELEASE)."
	else
		warn "L'ancienne version ne répond pas non plus : regarde « bash scripts/vps.sh logs »."
	fi
else
	warn "Premier déploiement : pas d'ancienne version à remettre."
fi
rm -rf "$NEW"
die "Déploiement annulé."
