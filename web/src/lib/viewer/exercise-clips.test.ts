/**
 * Clips des exercices de démo : chaque clip doit être lisible par le lecteur et
 * physiquement plausible (au sol, sans traverser le sol, extrémités bloquées immobiles,
 * boucle sans saut). Ces tests protègent les retouches de poses.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { EXERCISE_LIBRARY } from '../../../../scripts/exercise-library.js';
import { buildClip, type Effector } from './clip-builder.ts';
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
		expect(clipSlugs.sort()).toEqual(librarySlugs.slice(0, 15).sort());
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

		it('posé au sol, sans le traverser (tolérance 2,5 cm)', () => {
			expect(Math.abs(samples[0].minY)).toBeLessThan(0.005);
			for (const s of samples) {
				expect(s.minY, `t = ${s.time.toFixed(2)} s`).toBeGreaterThan(-0.025);
				expect(s.minY, `t = ${s.time.toFixed(2)} s`).toBeLessThan(0.025);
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
						.add(new THREE.Vector3(offset[0], offset[1], offset[2]));
					expect(s.positions.get(name)!.distanceTo(expected), `${name} à ${s.time}`).toBeLessThan(
						0.015
					);
				}
			}
		});

		it('le matériel de la fiche est montré (chaise, tapis, élastique)', () => {
			const sheet = EXERCISE_LIBRARY.find((e) => e.slug === spec.slug)!;
			const kinds = new Set(props.map((p) => p.kind));
			if (sheet.equipment.includes('chaise')) expect(kinds).toContain('chair');
			if (sheet.equipment.includes('tapis')) expect(kinds).toContain('mat');
			if (sheet.equipment.includes('elastique')) expect(kinds).toContain('band');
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
});
