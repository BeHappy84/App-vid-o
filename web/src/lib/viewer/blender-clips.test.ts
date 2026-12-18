/**
 * Clips faits dans Blender (`assets-3d/exercices-blender/<slug>.glb`) : mêmes exigences que
 * les clips générés par le code (exercise-clips.test.ts), vérifiées sur le fichier exporté,
 * tel que le lecteur le joue (mannequin aux mêmes os que l'avatar).
 *
 * Sans aucun clip Blender, seul le test de garde s'exécute.
 */
import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { animationFile, blenderSlugs } from '../../../../scripts/exercise-assets.js';
import { EXERCISE_LIBRARY } from '../../../../scripts/exercise-library.js';
import { prepareClip } from './clip.ts';
import { createRigidMannequin } from './mannequin.ts';
import type { PropKind } from './clip-builder.ts';
import { readPropData } from './props.ts';
import { BONE_NAMES } from './skeleton.ts';

/** Matériel posé au sol sur lequel le corps peut s'appuyer plus haut que le sol. */
const RAISED: readonly PropKind[] = ['chair', 'step', 'table'];
const FPS = 30;

async function load(path: string) {
	const buf = readFileSync(path);
	return new GLTFLoader().parseAsync(
		buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
		''
	);
}

/** Joue le clip sur le mannequin rigide : positions des os et point le plus bas, image par image. */
function sample(gltf: Awaited<ReturnType<typeof load>>) {
	const { object, bones } = createRigidMannequin(new THREE.MeshBasicMaterial());
	const { clip, report } = prepareClip(gltf.animations, gltf.scene, bones);
	const mixer = new THREE.AnimationMixer(bones.get('root')!);
	mixer.clipAction(clip).play();
	const frames: { time: number; minY: number; positions: Map<string, THREE.Vector3> }[] = [];
	const count = Math.max(1, Math.round(clip.duration * FPS));
	for (let i = 0; i <= count; i++) {
		const time = (clip.duration * i) / count;
		// Dernière image : juste avant la fin (à la fin exacte, le mélangeur reboucle sur 0).
		mixer.setTime(i === count ? clip.duration - 1e-6 : time);
		object.updateMatrixWorld(true);
		const positions = new Map(
			[...bones].map(([n, b]) => [n, new THREE.Vector3().setFromMatrixPosition(b.matrixWorld)])
		);
		frames.push({ time, minY: new THREE.Box3().setFromObject(object, true).min.y, positions });
	}
	return { clip, report, frames };
}

const slugs = blenderSlugs();

describe('clips faits dans Blender', () => {
	it('le dossier ne contient que des clips d’exercices de la bibliothèque', () => {
		const library = new Set(EXERCISE_LIBRARY.map((e) => e.slug));
		for (const slug of slugs) expect(library, `${slug}.glb`).toContain(slug);
		for (const slug of slugs) expect(animationFile(slug)?.source).toBe('blender');
	});

	describe.each(slugs)('%s', (slug) => {
		const path = animationFile(slug)!.path;
		const ready = load(path).then((gltf) => ({ gltf, ...sample(gltf) }));

		it('fichier léger (< 3 Mo), tous les os reconnus, une seule animation', async () => {
			const { gltf, report } = await ready;
			expect(statSync(path).size).toBeLessThan(3 * 1024 * 1024);
			expect(gltf.animations).toHaveLength(1);
			for (const bone of BONE_NAMES) expect(report.matched, bone).toContain(bone);
		});

		it('une répétition de 1,5 à 7 s', async () => {
			const { clip } = await ready;
			expect(clip.duration).toBeGreaterThanOrEqual(1.5);
			expect(clip.duration).toBeLessThanOrEqual(7);
		});

		it('boucle sans saut (moins de 5 mm entre la première et la dernière image)', async () => {
			const { frames } = await ready;
			const first = frames[0].positions;
			const last = frames.at(-1)!.positions;
			for (const [bone, pos] of first)
				expect(pos.distanceTo(last.get(bone)!), bone).toBeLessThan(0.005);
		});

		it('ne traverse pas le sol, ne flotte pas (tolérance 2,5 cm)', async () => {
			const { gltf, frames } = await ready;
			const kinds: PropKind[] = [];
			gltf.scene.traverse((o) => {
				const data = readPropData(o);
				if (data) kinds.push(data.kind);
			});
			for (const f of frames) expect(f.minY, `t = ${f.time.toFixed(2)} s`).toBeGreaterThan(-0.025);
			// Debout sur une marche, assis sur une chaise… : le corps peut ne jamais toucher le sol.
			if (!kinds.some((k) => RAISED.includes(k))) {
				for (const f of frames) expect(f.minY, `t = ${f.time.toFixed(2)} s`).toBeLessThan(0.025);
			}
		});

		it('le matériel de la fiche est montré (chaise, tapis, élastique, marche, haltère)', async () => {
			const { gltf } = await ready;
			const kinds = new Set<PropKind>();
			gltf.scene.traverse((o) => {
				const data = readPropData(o);
				if (data) kinds.add(data.kind);
			});
			const sheet = EXERCISE_LIBRARY.find((e) => e.slug === slug)!;
			if (sheet.equipment.includes('chaise')) expect(kinds).toContain('chair');
			if (sheet.equipment.includes('tapis')) expect(kinds).toContain('mat');
			if (sheet.equipment.includes('elastique')) expect(kinds).toContain('band');
			if (sheet.equipment.includes('step')) expect(kinds).toContain('step');
			if (sheet.equipment.includes('poids')) expect(kinds).toContain('dumbbell');
		});
	});
});
