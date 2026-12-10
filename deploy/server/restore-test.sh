#!/usr/bin/env bash
# Test de restauration (critère de validation de la phase 6) : la sauvegarde est-elle
# vraiment utilisable ? On la restaure dans un dossier TEMPORAIRE, on y démarre un PocketBase
# à part (port local 8099), on compte les données, puis on efface tout.
# Le service en ligne et ses données ne sont pas touchés.
#
#   sudo /opt/kine-app/bin/restore-test.sh [fichier.zip]   (par défaut : la plus récente)
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=deploy/server/lib.sh
source "$HERE/lib.sh"

PORT="${RESTORE_TEST_PORT:-8099}"
ZIP="${1:-}"
if [[ -z "$ZIP" ]]; then
	ZIP="$(find "$APP_DIR/backups/daily" "$APP_DIR/data/backups" -maxdepth 1 -name '*.zip' \
		-printf '%T@ %p\n' 2>/dev/null | sort -rn | sed -n 1p | cut -d' ' -f2-)"
fi
[[ -n "$ZIP" && -f "$ZIP" ]] || die "Aucune sauvegarde trouvée. Crée-en une : admin PocketBase › Settings › Backups."

TMP="$(mktemp -d)"
PID=""
cleanup() {
	[[ -n "$PID" ]] && kill "$PID" 2>/dev/null && wait "$PID" 2>/dev/null
	rm -rf "$TMP"
}
trap cleanup EXIT

title "Test de restauration : $(basename "$ZIP")"
extract_zip "$ZIP" "$TMP/data"
[[ -f "$TMP/data/data.db" ]] || die "La sauvegarde ne contient pas data.db."
ok "Archive lisible ($(du -sh "$TMP/data" | cut -f1))."

PB="$APP_DIR/bin/pocketbase"
CURRENT="$APP_DIR/current"
# Compte admin jetable, seulement dans la copie temporaire.
TEST_PASS="$(random_password 24)"
"$PB" superuser upsert restore-test@kinesuivi.invalid "$TEST_PASS" --dir="$TMP/data" \
	--migrationsDir="$CURRENT/pb_migrations" >/dev/null
"$PB" serve --http="127.0.0.1:$PORT" --dir="$TMP/data" --migrationsDir="$CURRENT/pb_migrations" \
	--hooksDir="$CURRENT/pb_hooks" >"$TMP/pb.log" 2>&1 &
PID=$!

for _ in $(seq 1 30); do
	curl -sf -o /dev/null "http://127.0.0.1:$PORT/api/health" && break
	sleep 1
done
curl -sf -o /dev/null "http://127.0.0.1:$PORT/api/health" || {
	cat "$TMP/pb.log" >&2
	die "La copie restaurée ne démarre pas."
}
ok "PocketBase démarre sur la copie restaurée."

TOKEN="$(curl -sf -X POST "http://127.0.0.1:$PORT/api/collections/_superusers/auth-with-password" \
	-H 'content-type: application/json' \
	-d "{\"identity\":\"restore-test@kinesuivi.invalid\",\"password\":\"$TEST_PASS\"}" |
	sed -n 's/.*"token":"\([^"]*\)".*/\1/p')"
[[ -n "$TOKEN" ]] || die "Connexion admin impossible sur la copie."

total=0
for collection in users patients programs program_items exercises sessions session_items alerts; do
	count="$(curl -sf -H "Authorization: $TOKEN" \
		"http://127.0.0.1:$PORT/api/collections/$collection/records?perPage=1&fields=id" |
		sed -n 's/.*"totalItems":\([0-9]*\).*/\1/p')"
	[[ -n "$count" ]] || die "Lecture impossible : $collection"
	printf '  %-14s %s\n' "$collection" "$count"
	total=$((total + count))
done
[[ $total -gt 0 ]] || die "La copie est vide."
ok "Restauration réussie : $total enregistrements relus. (Copie temporaire effacée.)"
