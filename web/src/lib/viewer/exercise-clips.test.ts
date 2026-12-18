/**
 * Clips des exercices de démo : chaque clip doit être lisible par le lecteur et
 * physiquement plausible (au sol, sans traverser le sol, extrémités bloquées immobiles,
 * boucle sans saut). Ces tests protègent les retouches de poses.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { EXERCISE_LIBRARY } from '../../../../scripts/exercise-library.js';
import { bodyScale, buildClip, type Effector } from './clip-builder.ts';
import { EXERCISE_CLIPS } from './exercise-clips.ts';
import { BONE_NAMES, isUsableTrack } from './skeleton.ts';

const known = new Set(BONE_NAMES);
const built = EXERCISE_CLIPS.map((spec) => ({ spec, ...buildClip(spec) }));

describe('clips des exercices de démo', () => {
	it('chaque clip correspond à une fiche de la bibliothèque (un seul clip par fiche)', () => {
		const clipSlugs = EXERCISE_CLIPS.map((c) => c.slug);
		const librarySlugs = EXERCISE_LIBRARY.map((e) => e.slug);
		expect(new Set(clipSlugs).size).toBe(clipSlugs.length);
		for (const slug of clipSlugs) expect(librarySlugs).toContain(slug);
		// Les 15 premières fiches (bibliothèque de base) sont toutes animées.
		for (const slug of librarySlugs.slice(0, 15)) expect(clipSlugs).toContain(slug);
	});

	describe.each(built)('$spec.slug', ({ spec, clip, samples, props }) => {
		it('une répétition de 2 à 7 s, pistes utilisables par le lecteur', () => {
			expect(spec.duration).toBeGreaterThanOrEqual(2);
			expect(spec.duration).toBeLessThanOrEqual(7);
			expect(clip.duration).toBe(spec.duration);
			for (const track of clip.tracks) {
				expect(isUsableTrack(track.name, known), track.name).toBe(true);
				expect([...track.values].every(Number.isFinite), track.name).toBe(true);
			}
		});

		it('boucle sans saut : la dernière image reprend la première', () => {
			const first = samples[0].positions;
			const last = samples.at(-1)!.positions;
			for (const [bone, pos] of first)
				expect(pos.distanceTo(last.get(bone)!), bone).toBeLessThan(1e-6);
		});

		it('posé au sol (ou sur la marche), sans le traverser (tolérance 2,5 cm)', () => {
			const floor = spec.floor ?? (() => 0);
			expect(Math.abs(samples[0].minY - floor(0))).toBeLessThan(0.005);
			for (const s of samples) {
				const p = s.time >= spec.duration - 1e-9 ? 0 : s.time / spec.duration;
				expect(s.minY, `t = ${s.time.toFixed(2)} s`).toBeGreaterThan(-0.025);
				expect(s.minY, `t = ${s.time.toFixed(2)} s`).toBeLessThan(floor(p) + 0.025);
			}
		});

		it('les mains et pieds bloqués restent en place (tolérance 1,5 cm)', () => {
			for (const s of samples) {
				const p = s.time >= spec.duration - 1e-9 ? 0 : s.time / spec.duration;
				const lock = spec.frame(p).lock ?? {};
				for (const [name, offset] of Object.entries(lock) as [Effector, readonly number[]][]) {
					const expected = samples[0].positions
						.get(name)!
						.clone()
						.add(new THREE.Vector3(offset[0], offset[1], offset[2]).multiplyScalar(bodyScale));
					expect(s.positions.get(name)!.distanceTo(expected), `${name} à ${s.time}`).toBeLessThan(
						0.015
					);
				}
			}
		});

		it('le matériel de la fiche est montré (chaise, tapis, élastique, marche, haltère)', () => {
			const sheet = EXERCISE_LIBRARY.find((e) => e.slug === spec.slug)!;
			const kinds = new Set(props.map((p) => p.kind));
			if (sheet.equipment.includes('chaise')) expect(kinds).toContain('chair');
			if (sheet.equipment.includes('tapis')) expect(kinds).toContain('mat');
			if (sheet.equipment.includes('elastique')) expect(kinds).toContain('band');
			if (sheet.equipment.includes('step')) expect(kinds).toContain('step');
			if (sheet.equipment.includes('poids')) expect(kinds).toContain('dumbbell');
		});
	});
});

describe('repères des exercices unilatéraux', () => {
	const at = (slug: string, bone: string, frac: number) => {
		const b = built.find((x) => x.spec.slug === slug)!;
		return b.samples[Math.round(frac * (b.samples.length - 1))].positions.get(bone)!;
	};

	it('élévation jambe tendue : c’est la jambe GAUCHE qui monte', () => {
		expect(at('elevation-jambe-tendue', 'foot_l', 0.45).y).toBeGreaterThan(0.3);
		expect(at('elevation-jambe-tendue', 'foot_r', 0.45).y).toBeLessThan(0.15);
	});

	it('rotation externe : la main gauche part vers l’extérieur (+X)', () => {
		expect(at('rotation-externe-epaule-elastique', 'hand_l', 0.4).x).toBeGreaterThan(
			at('rotation-externe-epaule-elastique', 'hand_l', 0).x + 0.3
		);
	});

	it('montée sur pointe : le corps monte, l’avant du pied reste au sol', () => {
		expect(at('elevation-talons-debout', 'pelvis', 0.4).y).toBeGreaterThan(
			at('elevation-talons-debout', 'pelvis', 0).y + 0.04
		);
		expect(
			at('elevation-talons-debout', 'ball_l', 0.4).distanceTo(
				at('elevation-talons-debout', 'ball_l', 0)
			)
		).toBeLessThan(0.005);
	});

	it('glissement du talon : le talon glisse au sol vers les fesses', () => {
		const start = at('glissement-talon', 'foot_l', 0);
		const mid = at('glissement-talon', 'foot_l', 0.4);
		expect(Math.abs(mid.y - start.y)).toBeLessThan(0.015);
		expect(mid.x - start.x).toBeGreaterThan(0.3);
	});

	it('flexion du genou debout : la cuisse reste verticale (le genou n’avance pas)', () => {
		// Fractions de la répétition (4 s) : montée, et tenue.
		for (const t of [0.05, 0.1, 0.15, 0.2, 0.3]) {
			const knee = at('flexion-genou-debout-elastique', 'calf_l', t);
			const hip = at('flexion-genou-debout-elastique', 'thigh_l', t);
			expect(Math.abs(knee.z - hip.z)).toBeLessThan(0.1);
		}
		const heel = at('flexion-genou-debout-elastique', 'foot_l', 0.33);
		expect(heel.y).toBeGreaterThan(0.45);
	});

	it('livre ouvert : le corps reste posé sur le tapis (il ne flotte pas)', () => {
		const b = built.find((x) => x.spec.slug === 'livre-ouvert-couche-cote')!;
		const y0 = b.samples[0].positions.get('spine_03')!.y;
		for (const s of b.samples) {
			expect(
				Math.abs(s.positions.get('pelvis')!.y - b.samples[0].positions.get('pelvis')!.y)
			).toBeLessThan(0.02);
			expect(Math.abs(s.positions.get('spine_03')!.y - y0)).toBeLessThan(0.03);
		}
	});

	it('abduction et extension de hanche debout : la jambe reste presque tendue', () => {
		for (const slug of ['abduction-hanche-debout', 'extension-hanche-debout']) {
			const b = built.find((x) => x.spec.slug === slug)!;
			let worst = 0;
			for (const s of b.samples) {
				const hip = s.positions.get('thigh_l')!;
				const knee = s.positions.get('calf_l')!;
				const ankle = s.positions.get('foot_l')!;
				const a = knee.clone().sub(hip).angleTo(ankle.clone().sub(knee));
				worst = Math.max(worst, (a * 180) / Math.PI);
			}
			// Genou plié 25° au plus, un instant, pour décoller le pied (avant : 55°).
			expect(worst).toBeLessThan(30);
		}
	});

	it('étirement du quadriceps : la main gauche tient le pied pendant la tenue', () => {
		const hand = at('etirement-quadriceps-debout', 'hand_l', 0.42);
		const foot = at('etirement-quadriceps-debout', 'foot_l', 0.42);
		// Paume (17 cm sous le poignet) le long du bord externe du pied.
		expect(Math.hypot(hand.x - foot.x, hand.z - foot.z)).toBeLessThan(0.09);
		expect(hand.y - foot.y).toBeGreaterThan(0);
		expect(hand.y - foot.y).toBeLessThan(0.17);
		const knee = at('etirement-quadriceps-debout', 'calf_l', 0.1);
		const hip = at('etirement-quadriceps-debout', 'thigh_l', 0.1);
		expect(Math.abs(knee.z - hip.z)).toBeLessThan(0.1);
	});
});
