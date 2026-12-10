/**
 * Clip de test du lecteur (phase 3) : flexion de genou GAUCHE debout (« talon-fesse »).
 *
 * Ce n'est pas un exercice validé : il sert seulement à vérifier le lecteur (vitesse, vues,
 * et surtout le miroir, puisque le mouvement ne concerne qu'un côté). Le fichier
 * `static/3d/clip-test.glb` est fabriqué à partir de cette définition par
 * `web/scripts/make-test-assets.ts`.
 */
import * as THREE from 'three';
import { BONES } from './skeleton.ts';

export const TEST_CLIP_NAME = 'clip-test';
/** Une boucle = une répétition (charte : 2 à 4 s, même pose au début et à la fin). */
export const TEST_CLIP_DURATION = 3;
const FPS = 30;

/** Progression 0 → 1 → 0 : montée (0-40 %), tenue (40-60 %), retour (60-100 %), adoucie. */
export function testClipProgress(t: number): number {
	const p = (((t / TEST_CLIP_DURATION) % 1) + 1) % 1;
	const smooth = (x: number) => x * x * (3 - 2 * x);
	if (p < 0.4) return smooth(p / 0.4);
	if (p < 0.6) return 1;
	return smooth(1 - (p - 0.6) / 0.4);
}

const deg = THREE.MathUtils.degToRad;

/** Rotations (degrés, ordre XYZ) de chaque os animé en fonction de la progression k. */
function pose(k: number): Record<string, [number, number, number]> {
	return {
		thigh_l: [6 * k, 0, 0], // légère extension de hanche
		calf_l: [95 * k, 0, 0], // flexion du genou : le talon monte vers la fesse
		foot_l: [12 * k, 0, 0],
		spine_01: [0, 0, 2 * k], // léger transfert vers la jambe d'appui (droite)
		upperarm_l: [0, 0, 10],
		upperarm_r: [0, 0, -10],
		lowerarm_l: [-15, 0, 0],
		lowerarm_r: [-15, 0, 0]
	};
}

export function createTestClip(): THREE.AnimationClip {
	const frames = Math.round(TEST_CLIP_DURATION * FPS);
	const times: number[] = [];
	for (let i = 0; i <= frames; i++) times.push(i / FPS);

	const rotations = new Map<string, number[]>();
	const pelvis: number[] = [];
	const rest = BONES.find((b) => b.name === 'pelvis')!.offset;
	const q = new THREE.Quaternion();
	const e = new THREE.Euler();

	for (const t of times) {
		const k = testClipProgress(t);
		for (const [bone, [x, y, z]] of Object.entries(pose(k))) {
			q.setFromEuler(e.set(deg(x), deg(y), deg(z)));
			const values = rotations.get(bone) ?? [];
			values.push(q.x, q.y, q.z, q.w);
			rotations.set(bone, values);
		}
		// Le bassin se décale de 3 cm vers la jambe d'appui (droite = -X).
		pelvis.push(rest[0] - 0.03 * k, rest[1], rest[2]);
	}

	const tracks: THREE.KeyframeTrack[] = [
		new THREE.VectorKeyframeTrack('pelvis.position', times, pelvis)
	];
	for (const [bone, values] of rotations) {
		tracks.push(new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, values));
	}
	return new THREE.AnimationClip(TEST_CLIP_NAME, TEST_CLIP_DURATION, tracks);
}
