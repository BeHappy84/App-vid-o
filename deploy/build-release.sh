#!/usr/bin/env bash
# Construit l'interface d'une version de KinéSuivi (même script sur le PC de Nathan et sur le VPS).
#
#   DOMAIN=kine.exemple.fr bash deploy/build-release.sh <dossier-de-sortie>
#
# Produit dans le dossier de sortie :
#   pb_public/   la PWA (build web, PUBLIC_PB_URL vide : même adresse que PocketBase) ;
#   app-update/  le paquet de l'interface native pour la mise à jour à chaud (C7) :
#                bundle-<version>.zip + bundle-meta.json (NON signé : la signature est faite
#                sur le VPS par publish-app-update.sh, la clé privée ne le quitte jamais).
#
# Variables : DOMAIN (obligatoire, adresse HTTPS de l'app native) ;
#   KINE_NPM_CI = auto (défaut : seulement si package-lock.json a changé) | always ;
#   KINE_NO_APP_BUNDLE=1 : pas de paquet natif (ex. arbre de travail modifié) ;
#   KINESUIVI_APP_VERSION : version imposée (VPS : calculée depuis le commit, pas de .git).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${1:-}"
DOMAIN="${DOMAIN:-}"
[[ -n "$OUT" ]] || {
	echo "Usage : DOMAIN=… bash deploy/build-release.sh <dossier-de-sortie>" >&2
	exit 2
}
[[ "$DOMAIN" =~ ^[a-zA-Z0-9.-]+$ ]] || {
	echo "✗ DOMAIN manquant ou invalide : « $DOMAIN »" >&2
	exit 2
}
mkdir -p "$OUT"
OUT="$(cd "$OUT" && pwd)"
WEB="$ROOT/web"

# Dépendances : réinstallées (exactement les versions du lockfile) si node_modules manque ou
# si package-lock.json a changé depuis la dernière installation (empreinte gardée à côté).
# --ignore-scripts : aucun script d'installation de paquet n'est exécuté (sécurité ; le build
# n'en a pas besoin, vérifié le 18/12/2026).
lock_sum="$(sha256sum "$WEB/package-lock.json" | awk '{print $1}')"
stamp="$WEB/node_modules/.kinesuivi-lock.sha256"
if [[ "${KINE_NPM_CI:-auto}" == always || ! -f "$stamp" || "$(cat "$stamp")" != "$lock_sum" ]]; then
	echo "· Installation des dépendances (npm ci)…"
	(cd "$WEB" && npm ci --ignore-scripts --no-audit --no-fund)
	printf '%s\n' "$lock_sum" >"$stamp"
fi

echo "· Build de la PWA…"
(cd "$WEB" && PUBLIC_PB_URL='' npx vite build)
[[ -f "$ROOT/pb/pb_public/index.html" ]] || {
	echo "✗ Build introuvable dans pb/pb_public." >&2
	exit 1
}
rm -rf "$OUT/pb_public"
cp -R "$ROOT/pb/pb_public" "$OUT/pb_public"

rm -rf "$OUT/app-update"
if [[ "${KINE_NO_APP_BUNDLE:-0}" == 1 ]]; then
	echo "· Pas de paquet pour l'app native (KINE_NO_APP_BUNDLE=1)."
else
	echo "· Build de l'interface native (https://$DOMAIN) et paquet de mise à jour…"
	(cd "$WEB" && PUBLIC_PB_URL="https://$DOMAIN" npx vite build --mode native)
	(cd "$WEB" && node scripts/make-app-bundle.mjs "$OUT/app-update")
fi
echo "✓ Interface prête dans $OUT"
