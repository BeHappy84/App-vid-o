#!/usr/bin/env bash
# Assemble l'archive d'une version pour apply-release.sh (PC de Nathan et VPS).
#
#   bash deploy/pack-release.sh <racine-du-dépôt> <dossier-construit> <archive.tgz> <commit>
#
# Prend dans le dossier construit (build-release.sh) : pb_public/ et, s'il existe, app-update/.
# Prend dans le dépôt : migrations, hooks, version de PocketBase, scripts serveur, et fabrique
# le paquet de contenu de référence pb_content/ (scripts/make-reference-content.js).
# Écrit COMMIT (le commit en ligne, lu par la mise à jour automatique).
set -euo pipefail

SRC="${1:-}" BUILT="${2:-}" ARCHIVE="${3:-}" COMMIT="${4:-}"
[[ -d "$SRC" && -d "$BUILT" && -n "$ARCHIVE" && -n "$COMMIT" ]] || {
	echo "Usage : bash deploy/pack-release.sh <dépôt> <dossier-construit> <archive.tgz> <commit>" >&2
	exit 2
}
[[ "$COMMIT" =~ ^[0-9a-f]{40}(-dirty)?$ ]] || {
	echo "✗ Commit invalide : $COMMIT" >&2
	exit 2
}
[[ -f "$BUILT/pb_public/index.html" ]] || {
	echo "✗ $BUILT/pb_public/index.html introuvable : lance d'abord build-release.sh." >&2
	exit 1
}

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/release/server"
cp -R "$BUILT/pb_public" "$tmp/release/pb_public"
[[ -d "$BUILT/app-update" ]] && cp -R "$BUILT/app-update" "$tmp/release/app-update"
cp -R "$SRC/pb/pb_migrations" "$SRC/pb/pb_hooks" "$tmp/release/"
cp "$SRC/pb/VERSION" "$tmp/release/VERSION"
cp "$SRC"/deploy/server/*.sh "$tmp/release/server/"
printf '%s\n' "$COMMIT" >"$tmp/release/COMMIT"
# Contenu de référence (fiches d'exercices, clips, vignettes, dosages, programmes modèles) :
# appliqué au démarrage de PocketBase par pb_hooks/reference_content.pb.js (jamais les données
# des kinés ni des patients). Node : KINE_NODE (VPS : le Node épinglé de la mise à jour auto).
#
# Quel Node (correctif du 20/12/2026) : la mise à jour automatique lance CE script depuis le
# dépôt, mais avec l'auto-update.sh DÉJÀ INSTALLÉ sur le VPS (celui de la version en ligne).
# Celui d'avant C14 ne donne pas KINE_NODE, et root n'a pas de `node` dans son PATH : chaque
# assemblage échouait (« Échec de l'assemblage », commit abandonné après 2 essais). D'où, dans
# l'ordre : KINE_NODE ; le Node épinglé de la mise à jour automatique (root:root, version de
# update-lib.sh) ; `node` du PATH (PC de Nathan, essais).
find_node() {
	if [[ -n "${KINE_NODE:-}" ]]; then
		echo "$KINE_NODE"
		return 0
	fi
	local version pinned
	version="$(sed -n 's/^NODE_VERSION="\([0-9.]*\)".*/\1/p' "$SRC/deploy/server/update-lib.sh" 2>/dev/null | head -1)"
	pinned="${KINE_UPDATE_DIR:-${KINE_APP_DIR:-/opt/kine-app}/updater}/node-v$version/bin/node"
	if [[ -n "$version" && -x "$pinned" ]]; then
		echo "$pinned"
		return 0
	fi
	command -v node || {
		echo "✗ Node introuvable (ni KINE_NODE, ni $pinned, ni node dans le PATH)." >&2
		return 1
	}
}
if [[ -f "$SRC/scripts/make-reference-content.js" ]]; then
	NODE_BIN="$(find_node)"
	echo "Contenu de référence : $NODE_BIN $("$NODE_BIN" --version 2>/dev/null || true)"
	"$NODE_BIN" "$SRC/scripts/make-reference-content.js" "$tmp/release/pb_content"
	[[ -f "$tmp/release/pb_content/manifest.json" ]] || {
		echo "✗ Contenu de référence non fabriqué (pb_content/manifest.json absent)." >&2
		exit 1
	}
fi
# Pas de types.d.ts ni de fichiers de dev dans l'archive.
rm -f "$tmp/release/pb_hooks/types.d.ts"
# L'archive est écrite À CÔTÉ du dossier archivé : le tar de Git Bash refuse d'archiver un
# dossier qui change pendant la lecture (« file changed as we read it »).
tar -czf "$tmp/release.tgz" -C "$tmp/release" .
mv -f "$tmp/release.tgz" "$ARCHIVE"
echo "✓ Archive prête : $ARCHIVE"
