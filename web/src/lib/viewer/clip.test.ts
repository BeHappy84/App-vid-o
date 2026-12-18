import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ClipBonesError, prepareClip } from './clip.ts';
import { createBones, createParts } from './mannequin.ts';
import { BONE_NAMES, BONES } from './skeleton.ts';
import { createTestClip, TEST_CLIP_DURATION, testClipProgress } from './test-clip.ts';

function restPose(lift = 0) {
	const bones = createBones();
	return new Map(
		[...bones].map(([name, b]) => [
			name,
			{ position: b.position.clone().add(new THREE.Vector3(0, name === 'pelvis' ? lift : 0, 0)) }
		])
	);
}

describe('clip de test', () => {
	const clip = createTestClip();

	it('dure 2 à 4 s et boucle sans à-coup (même pose au début et à la fin)', () => {
		expect(TEST_CLIP_DURATION).toBeGreaterThanOrEqual(2);
		expect(TEST_CLIP_DURATION).toBeLessThanOrEqual(4);
		expect(testClipProgress(0)).toBe(0);
		expect(testClipProgress(TEST_CLIP_DURATION)).toBe(0);
		for (const track of clip.tracks) {
			const size = track.getValueSize();
			const first = Array.from(track.values.slice(0, size));
			const last = Array.from(track.values.slice(-size));
			first.forEach((v, i) => expect(last[i], track.name).toBeCloseTo(v, 6));
		}
	});

	it("n'anime que des os du squelette de référence", () => {
		for (const track of clip.tracks) expect(BONE_NAMES).toContain(track.name.split('.')[0]);
	});

	it('le fichier static/3d/clip-test.glb est à jour (npm run make:test-assets)', async () => {
		const buf = readFileSync(new URL('../../../static/3d/clip-test.glb', import.meta.url));
		const gltf = await new GLTFLoader().parseAsync(
			buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
			''
		);
		const fromFile = gltf.animations[0];
		expect(fromFile.duration).toBeCloseTo(clip.duration, 3);
		expect(fromFile.tracks.map((t) => t.name).sort()).toEqual(
			clip.tracks.map((t) => t.name).sort()
		);
	});
});

describe('prepareClip', () => {
	const clip = createTestClip();
	const scene = new THREE.Group();
	scene.add(createBones().get('root')!);

	it('ignore les positions et échelles des membres, garde les rotations', () => {
		const extra = clip.clone();
		extra.tracks.push(
			new THREE.VectorKeyframeTrack('calf_l.position', [0, 1], [0, 0, 0, 0, 1, 0]),
			new THREE.VectorKeyframeTrack('calf_l.scale', [0, 1], [1, 1, 1, 2, 2, 2])
		);
		const { clip: prepared } = prepareClip([extra], scene, restPose());
		const names = prepared.tracks.map((t) => t.name);
		expect(names).toContain('calf_l.quaternion');
		expect(names).not.toContain('calf_l.position');
		expect(names).not.toContain('calf_l.scale');
	});

	it('applique le déplacement du bassin relativement à la taille de l’avatar', () => {
		// Avatar plus grand : bassin 10 cm plus haut que celui du mannequin.
		const { clip: prepared } = prepareClip([clip], scene, restPose(0.1));
		const pelvis = prepared.tracks.find((t) => t.name === 'pelvis.position')!;
		const restY = BONES.find((b) => b.name === 'pelvis')!.offset[1];
		expect(pelvis.values[1]).toBeCloseTo(restY + 0.1, 5); // hauteur de repos de l'avatar
		const original = clip.tracks.find((t) => t.name === 'pelvis.position')!;
		const mid = Math.floor(original.times.length / 2);
		const shift = original.values[mid * 3] - original.values[0];
		// Même décalage latéral que dans le clip d'origine, à la même date.
		const sampled = new THREE.LinearInterpolant(
			pelvis.times,
			pelvis.values,
			3,
			new Float32Array(3)
		).evaluate(original.times[mid]);
		expect(sampled[0] - pelvis.values[0]).toBeCloseTo(shift, 4);
	});

	it('refuse un clip fait sur un autre squelette', () => {
		const foreign = new THREE.AnimationClip('x', 1, [
			new THREE.QuaternionKeyframeTrack(
				'mixamorigLeftLeg.quaternion',
				[0, 1],
				[0, 0, 0, 1, 0, 0, 0, 1]
			)
		]);
		expect(() => prepareClip([foreign], null, restPose())).toThrow(ClipBonesError);
		expect(() => prepareClip([], null, restPose())).toThrow(ClipBonesError);
	});
});

describe('mannequin provisoire', () => {
	it('accroche chaque pièce à un os existant', () => {
		for (const part of createParts()) expect(BONE_NAMES).toContain(part.bone);
	});
});
