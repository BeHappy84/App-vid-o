// @ts-check
/**
 * Fabrique le paquet de contenu de référence d'une version (appelé par deploy/pack-release.sh) :
 *
 *   node scripts/make-reference-content.js <dossier-de-sortie>
 *
 * Écrit <dossier>/manifest.json et <dossier>/files/<slug>.glb|.jpg. Le dossier est vidé
 * d'abord. Appliqué au démarrage de PocketBase par pb_hooks/reference_content.pb.js.
 * Aucune dépendance : Node seul (sur le VPS, c'est root qui le lance, sur la copie de
 * confiance du dépôt).
 */
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildReferencePackage } from './reference-content.js';

const out = process.argv[2];
if (!out) {
	console.error('Usage : node scripts/make-reference-content.js <dossier-de-sortie>');
	process.exit(2);
}
const dir = resolve(out);
rmSync(dir, { recursive: true, force: true });
mkdirSync(join(dir, 'files'), { recursive: true });

const { manifest, files } = buildReferencePackage();
for (const f of files) copyFileSync(f.from, join(dir, f.to));
writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest));
const m = /** @type {{ exercises: unknown[], templates: unknown[], fingerprint: string }} */ (
	/** @type {unknown} */ (manifest)
);
console.log(
	`✓ Contenu de référence : ${m.exercises.length} exercices, ${m.templates.length} modèles, ` +
		`${files.length} fichiers (empreinte ${m.fingerprint.slice(0, 12)})`
);
