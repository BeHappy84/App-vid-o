#!/usr/bin/env bash
# Publie la mise à jour à chaud de l'app native (C7) dans une version en cours d'installation.
# Appelé par apply-release.sh (root), AVANT la bascule :
#
#   publish-app-update.sh /opt/kine-app/releases/<version>
#
# - Lit app-update/bundle-meta.json et le zip préparés par build-release.sh ;
# - vérifie le SHA-256 du zip, le SIGNE avec la clé privée du VPS (SHA256withRSA, format du
#   plugin @capawesome/capacitor-live-update), vérifie la signature avec la clé publique ;
# - écrit pb_public/app-update/manifest.json + le zip (servis en HTTPS par PocketBase) ;
# - écrit aussi pb_public/version.json (commit et version en ligne, pour vérifier un déploiement).
# Sans clé de signature : rien n'est publié pour l'app native (elle refuse tout paquet non
# signé), la mise en ligne continue normalement.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=deploy/server/lib.sh
source "$HERE/lib.sh"

REL="${1:-}"
[[ -d "$REL/pb_public" ]] || die "Version introuvable : $REL"
KEY_DIR="$APP_DIR/keys"
PRIVATE_KEY="$KEY_DIR/live-update-private.pem"
PUBLIC_KEY="$APP_DIR/live-update-public.pem"

commit="$(tr -d '[:space:]' <"$REL/COMMIT" 2>/dev/null || true)"
src="$REL/app-update"
dest="$REL/pb_public/app-update"

# Petit fichier public : quel commit est en ligne (lu par Nathan ou par le pilote).
write_version_json() {
	python3 - "$REL/pb_public/version.json" "$commit" "${1:-}" <<'PY'
import json, sys, datetime
path, commit, version = sys.argv[1:4]
with open(path, "w", encoding="utf-8") as f:
    json.dump({"commit": commit or None, "appVersion": version or None,
               "deployedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")}, f)
    f.write("\n")
PY
}

if [[ ! -f "$src/bundle-meta.json" ]]; then
	info "Pas de paquet pour l'app native dans cette version."
	write_version_json ""
	exit 0
fi

# Lecture de bundle-meta.json (python3 : présent sur Ubuntu, jq ne l'est pas toujours).
read -r version file size checksum min_native < <(python3 - "$src/bundle-meta.json" <<'PY'
import json, re, sys
m = json.load(open(sys.argv[1], encoding="utf-8"))
ok = (m.get("format") == 1 and re.fullmatch(r"\d{14}-[0-9a-f]{7}", str(m.get("version")))
      and m.get("file") == "bundle-%s.zip" % m.get("version")
      and isinstance(m.get("size"), int) and m["size"] > 0
      and re.fullmatch(r"[0-9a-f]{64}", str(m.get("checksum")))
      and isinstance(m.get("minNativeVersion"), int) and m["minNativeVersion"] >= 1)
print(m["version"], m["file"], m["size"], m["checksum"], m["minNativeVersion"]) if ok else print("invalid")
PY
)
if [[ "${version:-invalid}" == invalid || ! -f "$src/${file:-}" ]]; then
	warn "bundle-meta.json invalide : pas de mise à jour pour l'app native."
	rm -rf "$src"
	write_version_json ""
	exit 0
fi
actual="$(sha256sum "$src/$file" | awk '{print $1}')"
actual_size="$(stat -c %s "$src/$file")"
if [[ "$actual" != "$checksum" || "$actual_size" != "$size" ]]; then
	warn "Le paquet de l'app native ne correspond pas à sa description : non publié."
	rm -rf "$src"
	write_version_json ""
	exit 0
fi
if [[ ! -f "$PRIVATE_KEY" ]]; then
	warn "Pas de clé de signature ($PRIVATE_KEY) : pas de mise à jour pour l'app native."
	warn "Elle se crée une fois avec « bash scripts/vps.sh auto-update-setup » (docs/DEPLOIEMENT.md)."
	rm -rf "$src"
	write_version_json "$version"
	exit 0
fi

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
openssl dgst -sha256 -sign "$PRIVATE_KEY" -out "$tmp/sig.bin" "$src/$file"
# Contre-vérification avec la clé publique (celle que l'APK embarque).
openssl pkey -in "$PRIVATE_KEY" -pubout -out "$tmp/pub.pem"
openssl dgst -sha256 -verify "$tmp/pub.pem" -signature "$tmp/sig.bin" "$src/$file" >/dev/null ||
	die "Signature du paquet invalide (clé abîmée ?)."
signature="$(base64 -w0 <"$tmp/sig.bin")"

mkdir -p "$dest"
mv -f "$src/$file" "$dest/$file"
python3 - "$dest/manifest.json" "$version" "$file" "$size" "$checksum" "$signature" "$min_native" "$commit" <<'PY'
import json, sys, datetime
path, version, file, size, checksum, signature, min_native, commit = sys.argv[1:9]
manifest = {"format": 1, "version": version, "minNativeVersion": int(min_native), "file": file,
            "size": int(size), "checksum": checksum, "signature": signature,
            "commit": commit,
            "publishedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")}
with open(path, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=1)
    f.write("\n")
PY
rm -rf "$src"
chmod -R u=rwX,go=rX "$dest"
# Clé publique à côté (lisible par tous) : Nathan la recopie dans web/live-update-public.pem.
if [[ ! -f "$PUBLIC_KEY" ]] || ! cmp -s "$tmp/pub.pem" "$PUBLIC_KEY"; then
	install -m 0644 "$tmp/pub.pem" "$PUBLIC_KEY"
fi
write_version_json "$version"
ok "Mise à jour de l'app native publiée : $version (APK minimale : $min_native)."
