#!/usr/bin/env bash
# Essai à blanc LOCAL de la mise à jour automatique (Linux, root), sans aucun faux pour ce qui
# compte : vrai `npm ci`, vrais builds, vrai apply-release.sh (copie pre-deploy, bascule,
# contrôle de santé), vrai PocketBase, vraie signature du paquet de l'app native.
# Seuls systemd (remplacé par un petit script qui lance PocketBase) et GitHub (remplacé par ce
# dépôt local) sont simulés. Rien n'est écrit hors d'un dossier temporaire.
#
#   sudo bash deploy/dry-run-auto-update.sh [--from <commit>] [--user <utilisateur>] [--keep]
#
#   --from COMMIT  d'abord une base « de l'époque » : migrations, hooks et seed de ce commit
#                  (ex. 85fd164, version en ligne depuis le 12/12/2026) → la mise à jour doit
#                  appliquer toutes les migrations suivantes sur des données réelles (fictives).
#   --user NOM     construit sous cet utilisateur existant (comme kineupdate sur le VPS).
#   --keep         garde le dossier temporaire pour l'inspecter.
#   --installed COMMIT  scripts serveur déjà installés dans /opt/kine-app/bin pris à ce commit
#                  (ex. 12be523) : comme sur le VPS, c'est l'auto-update.sh EN PLACE qui tourne
#                  la première fois, avec le PATH de systemd (sans le Node de l'essai). Panne du
#                  19/12 : l'auto-update.sh d'avant C14 ne donnait pas de Node à pack-release.sh.
#   --slow         PocketBase sur UN cœur partagé avec un processus qui prend tout le CPU
#                  (VPS à 2 vCPU lents avec freqtrade à côté).
# Prérequis : Node 24 dans le PATH, pb/pocketbase (scripts/get-pocketbase.sh), openssl, python3.
# La branche essayée est la branche courante, telle qu'elle est COMMITÉE.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FROM="" BUILD_USER="" KEEP=0 INSTALLED="" SLOW=0
while (($#)); do
	case "$1" in
	--from) FROM="$2" && shift 2 ;;
	--user) BUILD_USER="$2" && shift 2 ;;
	--keep) KEEP=1 && shift ;;
	--installed) INSTALLED="$2" && shift 2 ;;
	--slow) SLOW=1 && shift ;;
	*) echo "Option inconnue : $1" >&2 && exit 2 ;;
	esac
done
say() { printf '\n\033[1m## %s\033[0m\n' "$*"; }
fail() {
	printf '\033[31m✗ %s\033[0m\n' "$*" >&2
	exit 1
}

[[ $EUID -eq 0 ]] || fail "À lancer en root (auto-update.sh et apply-release.sh le vérifient)."
[[ -x "$ROOT/pb/pocketbase" ]] || fail "pb/pocketbase manquant : lance scripts/get-pocketbase.sh."
[[ "$(node -v 2>/dev/null)" == v24.* ]] || fail "Node 24 attendu dans le PATH (trouvé : $(node -v 2>/dev/null || echo aucun))."
BRANCH="$(git -C "$ROOT" rev-parse --abbrev-ref HEAD)"
HEAD_SHA="$(git -C "$ROOT" rev-parse HEAD)"
PB_VERSION="$(tr -d '[:space:]' <"$ROOT/pb/VERSION")"
PORT=$((18000 + RANDOM % 1000))

W="$(mktemp -d)"
chmod 0755 "$W"
APP="$W/opt/kine-app"
cleanup() {
	[[ -f "$W/pb.pid" ]] && kill "$(cat "$W/pb.pid")" 2>/dev/null || true
	[[ -f "$W/burn.pid" ]] && kill "$(cat "$W/burn.pid")" 2>/dev/null || true
	if ((KEEP)); then echo "Dossier gardé : $W"; else rm -rf "$W"; fi
}
trap cleanup EXIT

say "VPS simulé dans $W (branche $BRANCH, ${HEAD_SHA:0:12}, PocketBase $PB_VERSION, port $PORT)"
mkdir -p "$APP/bin" "$APP/releases" "$APP/data" "$APP/backups/pre-deploy" "$APP/keys"
if [[ -n "$INSTALLED" ]]; then
	mkdir -p "$W/installed"
	git -C "$ROOT" archive "$INSTALLED" deploy/server | tar -x -C "$W/installed"
	cp "$W/installed/deploy/server/"*.sh "$APP/bin/"
	echo "Scripts serveur en place : ceux de $INSTALLED"
else
	cp "$ROOT"/deploy/server/*.sh "$APP/bin/"
fi
# PATH de systemd pour root (sans le Node 24 de l'essai ni /usr/local/bin/node).
mkdir -p "$W/sysbin"
for f in /usr/local/bin/*; do
	case "$(basename "$f")" in node | npm | npx | corepack) ;; *) ln -s "$f" "$W/sysbin/" ;; esac
done
SYS_PATH="$W/sysbin:/usr/sbin:/usr/bin:/sbin:/bin"
PB_PREFIX=""
if ((SLOW)); then
	taskset -c 0 nice -n -5 sh -c 'while :; do :; done' &
	echo $! >"$W/burn.pid"
	PB_PREFIX="taskset -c 0"
	echo "Serveur lent : PocketBase sur le cœur 0, partagé avec un processus qui le sature."
fi
cp "$ROOT/pb/pocketbase" "$APP/bin/pocketbase-$PB_VERSION"
ln -s "pocketbase-$PB_VERSION" "$APP/bin/pocketbase"
cat >"$APP/app.env" <<EOF
MODE=proxy
DOMAIN=kine.test
PB_PORT=$PORT
PUBLIC_IP=
TZ=Europe/Paris
EOF
printf 'REPO_URL=%s\nBRANCH=%s\n' "$ROOT" "$BRANCH" >"$APP/updater.env"
# Node « épinglé » à sa place sur le VPS (auto-update.sh et pack-release.sh l'y cherchent).
PINNED_NODE="$APP/updater/node-v$(sed -n 's/^NODE_VERSION="\([0-9.]*\)".*/\1/p' "$ROOT/deploy/server/update-lib.sh")"
mkdir -p "$APP/updater"
cp -R "$(dirname "$(dirname "$(command -v node)")")" "$PINNED_NODE"
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out "$APP/keys/live-update-private.pem" 2>/dev/null
chmod 0600 "$APP/keys/live-update-private.pem"

# « systemctl » : lance / arrête le vrai PocketBase sur la version courante.
cat >"$W/systemctl" <<EOF
#!/usr/bin/env bash
pidf="$W/pb.pid"
case "\$1" in
is-active) [[ -f "\$pidf" ]] && kill -0 "\$(cat "\$pidf")" 2>/dev/null ;;
stop) if [[ -f "\$pidf" ]]; then kill "\$(cat "\$pidf")" 2>/dev/null; while kill -0 "\$(cat "\$pidf")" 2>/dev/null; do sleep 0.2; done; rm -f "\$pidf"; fi ;;
start) $PB_PREFIX "$APP/bin/pocketbase" serve --http=127.0.0.1:$PORT --dir="$APP/data" \\
	--migrationsDir="$APP/current/pb_migrations" --hooksDir="$APP/current/pb_hooks" \\
	--publicDir="$APP/current/pb_public" >>"$W/pocketbase.log" 2>&1 &
	echo \$! >"\$pidf" ;;
*) exit 0 ;;
esac
EOF
chmod 0755 "$W/systemctl"
export KINE_APP_DIR="$APP" KINE_APP_USER=root KINE_SYSTEMCTL="$W/systemctl"
# Derrière un proxy à certificat maison : copie lisible par l'utilisateur de build.
for v in NODE_EXTRA_CA_CERTS SSL_CERT_FILE; do
	if [[ -n "${!v:-}" && -f "${!v}" ]]; then
		cp "${!v}" "$W/ca-$v.pem" && chmod 0644 "$W/ca-$v.pem" && export "$v=$W/ca-$v.pem"
	fi
done

health() { curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/api/health" || true; }
wait_up() {
	local _
	for _ in $(seq 1 60); do
		if [[ "$(health)" == 200 ]]; then return 0; fi
		sleep 0.5
	done
	tail -20 "$W/pocketbase.log" >&2
	fail "PocketBase ne répond pas."
}

ADMIN_EMAIL="essai@exemple.test"
ADMIN_PASSWORD="essai-$(date +%s)-motdepasse"
if [[ -n "$FROM" ]]; then
	say "Base de l'époque : migrations, hooks et seed de $FROM"
	OLD="$APP/releases/ancienne"
	mkdir -p "$W/old" "$OLD"
	git -C "$ROOT" archive "$FROM" | tar -x -C "$W/old"
	cp -R "$W/old/pb/pb_migrations" "$W/old/pb/pb_hooks" "$OLD/"
	mkdir -p "$OLD/pb_public" && echo '<!doctype html>ancienne' >"$OLD/pb_public/index.html"
	ln -sfn releases/ancienne "$APP/current"
	"$APP/bin/pocketbase" superuser upsert "$ADMIN_EMAIL" "$ADMIN_PASSWORD" --dir="$APP/data" \
		--migrationsDir="$OLD/pb_migrations" >/dev/null
	"$W/systemctl" start && wait_up
	(cd "$W/old/web" 2>/dev/null || cd "$W/old"
	PB_URL="http://127.0.0.1:$PORT" PB_SUPERUSER_EMAIL="$ADMIN_EMAIL" PB_SUPERUSER_PASSWORD="$ADMIN_PASSWORD" \
		SEED_PASSWORD=essai-demo-kinesuivi node "$W/old/scripts/seed.js" >"$W/seed.log" 2>&1) ||
		{ tail -20 "$W/seed.log" >&2; fail "Seed de $FROM en échec."; }
	echo "Seed de $FROM : $(tail -1 "$W/seed.log")"
fi

say "1er passage de auto-update.sh (build réel${BUILD_USER:+ sous $BUILD_USER})"
start=$(date +%s)
env PATH="$SYS_PATH" KINE_UPDATE_USER="$BUILD_USER" KINE_NODE_DIR="$PINNED_NODE" \
	bash "$APP/bin/auto-update.sh" 2>&1 | tee "$W/run1.log"
echo "Durée : $(($(date +%s) - start)) s"
[[ "$(cat "$APP/current/COMMIT")" == "$HEAD_SHA" ]] || fail "Le commit en ligne n'est pas $HEAD_SHA."
[[ "$(health)" == 200 ]] || fail "PocketBase ne répond pas après la mise à jour."
[[ -n "$(ls "$APP/backups/pre-deploy")" ]] || fail "Pas de copie pre-deploy des données."
echo "✓ En ligne : ${HEAD_SHA:0:12} ; copie pre-deploy : $(ls "$APP/backups/pre-deploy")"

say "Ce que verra le téléphone"
curl -fsS "http://127.0.0.1:$PORT/app-update/manifest.json" -o "$W/manifest.json" ||
	fail "Manifeste absent."
python3 - "$W/manifest.json" "$W/sig.bin" <<'PY'
import json, sys, base64
m = json.load(open(sys.argv[1]))
open(sys.argv[2], "wb").write(base64.b64decode(m["signature"]))
print("Manifeste :", m["version"], "APK minimale", m["minNativeVersion"], "taille", m["size"])
PY
file="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["file"])' "$W/manifest.json")"
curl -fsS -D "$W/headers.txt" "http://127.0.0.1:$PORT/app-update/$file" -o "$W/bundle.zip"
grep -i '^cache-control' "$W/headers.txt" || true
openssl dgst -sha256 -verify "$APP/live-update-public.pem" -signature "$W/sig.bin" "$W/bundle.zip" ||
	fail "Signature du paquet invalide."
python3 -c 'import sys, zipfile; z = zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; assert "index.html" in z.namelist(); print("Zip valide :", len(z.namelist()), "fichiers")' "$W/bundle.zip"
curl -fsS -H 'Origin: https://localhost' -D - -o /dev/null "http://127.0.0.1:$PORT/app-update/manifest.json" |
	grep -i 'access-control-allow-origin' || echo "(pas d'en-tête CORS : PocketBase lancé ici sans --origins)"
echo "version.json : $(curl -fsS "http://127.0.0.1:$PORT/version.json")"

if [[ -n "$FROM" ]]; then
	say "Données de l'époque après les migrations"
	token="$(curl -fsS -X POST -H 'Content-Type: application/json' \
		-d "{\"identity\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}" \
		"http://127.0.0.1:$PORT/api/collections/_superusers/auth-with-password" |
		python3 -c 'import json,sys; print(json.load(sys.stdin)["token"])')"
	count() {
		curl -fsS -H "Authorization: $token" "http://127.0.0.1:$PORT/api/collections/$1/records?perPage=1" |
			python3 -c 'import json,sys; print(json.load(sys.stdin)["totalItems"])'
	}
	# Contenu de référence : appliqué APRÈS le démarrage par la tâche planifiée (chaque minute),
	# le serveur répond avant (correctif du 20/12) ; on attend son résumé dans le journal.
	for _ in $(seq 1 150); do
		grep -q '\[contenu de référence\] {' "$W/pocketbase.log" && break
		sleep 1
	done
	grep -q '\[contenu de référence\] {' "$W/pocketbase.log" || fail "Pas de synchronisation du contenu en 150 s."
	grep -n 'Server started\|contenu de référence' "$W/pocketbase.log" | tail -4 | cut -c1-160
	for c in users patients exercises exercise_dosages program_templates programs sessions; do
		echo "  $c : $(count "$c")"
	done
	# Contenu de référence (pb_content/, appliqué au démarrage) : sans seed, tous les modèles et
	# toutes les fiches de la bibliothèque doivent être là.
	want_tpl="$(cd "$ROOT" && node -e 'import("./scripts/program-templates/index.js").then(m => console.log(m.PROGRAM_TEMPLATES.length))')"
	want_ex="$(cd "$ROOT" && node -e 'import("./scripts/exercise-library.js").then(m => console.log(m.EXERCISE_LIBRARY.length))')"
	[[ "$(count program_templates)" == "$want_tpl" ]] || fail "Modèles en ligne : $(count program_templates) au lieu de $want_tpl."
	(($(count exercises) >= want_ex)) || fail "Exercices en ligne : $(count exercises), $want_ex attendus au moins."
	echo "✓ Contenu de référence en ligne : $want_tpl modèles, $want_ex fiches de la bibliothèque."
	grep '\[contenu de référence\] {' "$W/pocketbase.log" | python3 -c '
import json, sys
for line in sys.stdin:
    j = json.loads(line[line.index("{"):])
    print("  synchro :", j["status"], "| créés", j.get("created"), "| mis à jour", j.get("updated"),
          "| inchangés", j.get("unchanged"), "| gardés", len(j.get("kept", [])), "| erreurs", j.get("errors"))
    for k in j.get("kept", [])[:10]:
        print("    gardé :", k)' || true
fi

say "2e passage : rien à faire"
env PATH="$SYS_PATH" KINE_UPDATE_USER="$BUILD_USER" KINE_NODE_DIR="$PINNED_NODE" bash "$APP/bin/auto-update.sh" 2>&1 | tee "$W/run2.log"
grep -q 'Déjà en ligne' "$W/run2.log" || fail "Le 2e passage aurait dû ne rien faire."
say "Essai à blanc réussi"
