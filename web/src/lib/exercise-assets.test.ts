/**
 * Choix du fichier 3D d'un exercice : le clip fait dans Blender passe avant le clip généré,
 * et les deux dossiers ne se confondent jamais (make:clips ne peut pas écraser Blender).
 */
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
	animationFile,
	BLENDER_DIR,
	blenderSlugs,
	GENERATED_DIR,
	thumbnailFile
} from '../../../scripts/exercise-assets.js';

describe('fichiers 3D des exercices', () => {
	let base = '';
	let dirs = { generatedDir: '', blenderDir: '' };

	beforeEach(() => {
		base = mkdtempSync(join(tmpdir(), 'kinesuivi-assets-'));
		dirs = { generatedDir: join(base, 'exercices'), blenderDir: join(base, 'exercices-blender') };
		mkdirSync(dirs.generatedDir);
	});
	afterEach(() => rmSync(base, { recursive: true, force: true }));

	it('prend le clip généré quand il n’y a pas de version Blender', () => {
		writeFileSync(join(dirs.generatedDir, 'pont-fessier.glb'), 'g');
		expect(animationFile('pont-fessier', dirs)).toEqual({
			path: join(dirs.generatedDir, 'pont-fessier.glb'),
			source: 'generated'
		});
	});

	it('prend la version Blender quand elle existe', () => {
		mkdirSync(dirs.blenderDir);
		writeFileSync(join(dirs.generatedDir, 'pont-fessier.glb'), 'g');
		writeFileSync(join(dirs.blenderDir, 'pont-fessier.glb'), 'b');
		expect(animationFile('pont-fessier', dirs)).toEqual({
			path: join(dirs.blenderDir, 'pont-fessier.glb'),
			source: 'blender'
		});
	});

	it('prend la version Blender même sans clip généré (exercice créé dans Blender)', () => {
		mkdirSync(dirs.blenderDir);
		writeFileSync(join(dirs.blenderDir, 'se-relever-du-sol.glb'), 'b');
		expect(animationFile('se-relever-du-sol', dirs)?.source).toBe('blender');
	});

	it('renvoie null pour un exercice sans animation', () => {
		expect(animationFile('marche-en-huit', dirs)).toBeNull();
	});

	it('liste les clips Blender (fichiers .glb seulement)', () => {
		expect(blenderSlugs(dirs.blenderDir)).toEqual([]); // dossier absent
		mkdirSync(dirs.blenderDir);
		mkdirSync(join(dirs.blenderDir, 'sources'));
		writeFileSync(join(dirs.blenderDir, 'pont-fessier.glb'), 'b');
		writeFileSync(join(dirs.blenderDir, 'assis-debout-chaise.glb'), 'b');
		writeFileSync(join(dirs.blenderDir, 'notes.txt'), 'x');
		expect(blenderSlugs(dirs.blenderDir)).toEqual(['assis-debout-chaise', 'pont-fessier']);
	});

	it('la vignette reste dans le dossier des clips générés', () => {
		expect(thumbnailFile('pont-fessier', dirs.generatedDir)).toBeNull();
		writeFileSync(join(dirs.generatedDir, 'pont-fessier.jpg'), 'j');
		expect(thumbnailFile('pont-fessier', dirs.generatedDir)).toBe(
			join(dirs.generatedDir, 'pont-fessier.jpg')
		);
	});

	it('make:clips ne peut pas écrire dans le dossier Blender (dossiers distincts, non imbriqués)', () => {
		const inside = (dir: string, parent: string) => {
			const rel = relative(parent, dir);
			return rel === '' || (!rel.startsWith('..') && !rel.startsWith(sep));
		};
		expect(inside(BLENDER_DIR, GENERATED_DIR)).toBe(false);
		expect(inside(GENERATED_DIR, BLENDER_DIR)).toBe(false);
		expect(BLENDER_DIR.endsWith(join('assets-3d', 'exercices-blender'))).toBe(true);
	});

	it('make:clips écrit seulement dans le dossier des clips générés', () => {
		const script = readFileSync(
			new URL('../../scripts/make-exercise-clips.ts', import.meta.url),
			'utf8'
		);
		expect(script).toContain('const outDir = GENERATED_DIR;');
		expect(script).not.toContain('BLENDER_DIR');
		expect(script).not.toMatch(/resolve\([^)]*exercices-blender/);
		// Un seul endroit où un fichier est écrit, dans outDir.
		expect(script.match(/writeFileSync\(/g)).toHaveLength(1);
		expect(script).toMatch(/resolve\(outDir, `\$\{spec\.slug\}\.glb`\)/);
	});
});
