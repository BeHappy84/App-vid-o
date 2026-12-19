// @ts-check
/**
 * Contenu de RÉFÉRENCE de KinéSuivi : ce que le dépôt fournit à tous les kinés, par opposition
 * aux données de démo (comptes, patients, programmes, séances) du seed.
 *
 * - fiches d'exercices de la bibliothèque (scripts/exercise-library.js), au statut « à valider »
 *   avec la note de relecture ; leur clip .glb et leur vignette (scripts/exercise-assets.js) ;
 * - repères de dosage (collection exercise_dosages, kinés seulement) ;
 * - programmes modèles (scripts/program-templates/).
 *
 * Deux utilisateurs, mêmes valeurs :
 * - scripts/seed.js (développement, `vps.sh seed`) ;
 * - le paquet `pb_content/` d'une version (scripts/make-reference-content.js, appelé par
 *   deploy/pack-release.sh), appliqué au démarrage par pb_hooks/reference_content.pb.js.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { animationFile, thumbnailFile } from './exercise-assets.js';
import { EXERCISE_LIBRARY } from './exercise-library.js';
import { PROGRAM_TEMPLATES } from './program-templates/index.js';

/** Format du paquet : doit être égal à SYNC_FORMAT de pb_hooks/lib/reference-sync-rules.js. */
export const CONTENT_FORMAT = 1;

export const REVIEW_NOTE =
	'⚠️ Texte de démonstration rédigé automatiquement : à relire et valider par un kiné diplômé.';

/** Identifiant PocketBase fixe : 15 caractères [a-z0-9] (même règle que le seed). */
export const sid = (/** @type {string} */ prefix, /** @type {number} */ n) =>
	(prefix + String(n).padStart(15 - prefix.length, '0')).slice(0, 15);

/**
 * Exercices sourcés, tous au statut « a_valider » : le kiné diplômé relit, corrige et valide.
 * Le repère de dosage est rangé à part (collection `exercise_dosages`, lisible par les kinés
 * seulement) : il est retiré ici.
 */
export const REFERENCE_EXERCISES = EXERCISE_LIBRARY.map(({ dosage_reference: _dosage, ...e }) => ({
	...e,
	sources: e.sources.join('\n'),
	status: /** @type {const} */ ('a_valider'),
	validated_by: '',
	precautions: `${e.precautions}\n\n${REVIEW_NOTE}`
}));

/** @param {Uint8Array} bytes */
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/**
 * Paquet de contenu : description JSON + liste des fichiers à copier à côté.
 * `fingerprint` change dès qu'un texte, un dosage, un modèle ou un fichier change.
 * @returns {{ manifest: Record<string, unknown>, files: Array<{ from: string, to: string }> }}
 */
export function buildReferencePackage() {
	/** @type {Array<{ from: string, to: string }>} */
	const files = [];
	const exercises = REFERENCE_EXERCISES.map((ex, i) => {
		const { status: _s, validated_by: _v, ...fields } = ex;
		const anim = animationFile(ex.slug);
		const thumb = thumbnailFile(ex.slug);
		/** @param {string | null} from @param {string} ext */
		const asset = (from, ext) => {
			if (!from) return null;
			const to = `files/${ex.slug}.${ext}`;
			files.push({ from, to });
			return { file: to, sha256: sha256(readFileSync(from)) };
		};
		return {
			id: sid('seedexer', i + 1),
			slug: ex.slug,
			fields,
			animation: asset(anim ? anim.path : null, 'glb'),
			thumbnail: asset(thumb, 'jpg'),
			dosage: {
				id: sid('seeddosa', i + 1),
				dosage_reference: EXERCISE_LIBRARY[i].dosage_reference
			}
		};
	});
	const templates = PROGRAM_TEMPLATES.map((t, i) => {
		const { status, ...fields } = t;
		return { id: sid('seedtmpl', i + 1), slug: t.slug, status, fields };
	});
	const body = { format: CONTENT_FORMAT, exercises, templates };
	const fingerprint = sha256(Buffer.from(JSON.stringify(body)));
	return { manifest: { ...body, fingerprint }, files };
}
