/**
 * Où sont les fichiers 3D des exercices de démo, et lequel utiliser.
 *
 * Deux dossiers, deux origines :
 * - `assets-3d/exercices/<slug>.glb` : clips GÉNÉRÉS par le code (`npm run make:clips`),
 *   réécrits à chaque génération. Les vignettes `<slug>.jpg` y sont aussi rangées.
 * - `assets-3d/exercices-blender/<slug>.glb` : clips faits ou retouchés À LA MAIN dans
 *   Blender (export_clips.py). Aucun script ne les écrit : make:clips n'y touche jamais.
 *
 * Règle : quand un clip Blender existe, c'est lui qui est utilisé (seed, vignettes) ; le clip
 * généré reste en secours.
 *
 * Utilisé par scripts/seed.js, web/scripts/make-exercise-clips.ts et make-thumbnails.mjs.
 * JavaScript simple (JSDoc) pour être lu aussi bien par Node que par Vitest.
 */
import { existsSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Clips générés par le code (et vignettes). */
export const GENERATED_DIR = resolve(root, 'assets-3d/exercices');
/** Clips faits dans Blender : jamais écrits par un script. */
export const BLENDER_DIR = resolve(root, 'assets-3d/exercices-blender');

/**
 * Identifiants des exercices qui ont un clip Blender (fichiers `<slug>.glb` du dossier).
 * @param {string} [blenderDir]
 * @returns {string[]}
 */
export function blenderSlugs(blenderDir = BLENDER_DIR) {
	if (!existsSync(blenderDir)) return [];
	return readdirSync(blenderDir)
		.filter((name) => name.endsWith('.glb'))
		.map((name) => name.slice(0, -'.glb'.length))
		.sort();
}

/**
 * Animation à utiliser pour un exercice : la version Blender si elle existe, sinon la version
 * générée, sinon `null` (exercice sans animation).
 * @param {string} slug
 * @param {{ generatedDir?: string, blenderDir?: string }} [dirs] (dossiers, pour les tests)
 * @returns {{ path: string, source: 'blender' | 'generated' } | null}
 */
export function animationFile(slug, dirs = {}) {
	const blender = resolve(dirs.blenderDir ?? BLENDER_DIR, `${slug}.glb`);
	if (existsSync(blender)) return { path: blender, source: 'blender' };
	const generated = resolve(dirs.generatedDir ?? GENERATED_DIR, `${slug}.glb`);
	if (existsSync(generated)) return { path: generated, source: 'generated' };
	return null;
}

/**
 * Vignette d'un exercice (une seule, quelle que soit l'origine du clip), ou `null`.
 * @param {string} slug
 * @param {string} [generatedDir]
 * @returns {string | null}
 */
export function thumbnailFile(slug, generatedDir = GENERATED_DIR) {
	const file = resolve(generatedDir, `${slug}.jpg`);
	return existsSync(file) ? file : null;
}
