import { describe, expect, it } from 'vitest';
import { BONES, BONE_NAMES, checkClipBones, isUsableTrack, parseTrackName } from './skeleton.ts';

describe('squelette de référence', () => {
	it('a des noms uniques et chaque parent est déclaré avant ses enfants', () => {
		expect(new Set(BONE_NAMES).size).toBe(BONE_NAMES.length);
		const seen = new Set<string>();
		for (const bone of BONES) {
			if (bone.parent !== null) expect(seen.has(bone.parent), bone.name).toBe(true);
			seen.add(bone.name);
		}
		expect(BONES.filter((b) => b.parent === null).map((b) => b.name)).toEqual(['root']);
	});

	it('est symétrique : chaque os _l a son os _r en miroir', () => {
		for (const left of BONES.filter((b) => b.name.endsWith('_l'))) {
			const right = BONES.find((b) => b.name === left.name.replace(/_l$/, '_r'));
			expect(right, left.name).toBeDefined();
			expect(right!.offset[0]).toBeCloseTo(-left.offset[0]);
			expect(right!.offset.slice(1)).toEqual(left.offset.slice(1));
		}
	});

	it('met le côté gauche du personnage en +X (il regarde vers +Z)', () => {
		expect(BONES.find((b) => b.name === 'thigh_l')!.offset[0]).toBeGreaterThan(0);
	});
});

describe('pistes d’animation', () => {
	const known = new Set(BONE_NAMES);

	it('lit le nom de l’os et la propriété', () => {
		expect(parseTrackName('calf_l.quaternion')).toEqual({ bone: 'calf_l', property: 'quaternion' });
		expect(parseTrackName('sans_point')).toBeNull();
	});

	it('garde les rotations, et les positions seulement pour la racine et le bassin', () => {
		expect(isUsableTrack('calf_l.quaternion', known)).toBe(true);
		expect(isUsableTrack('pelvis.position', known)).toBe(true);
		expect(isUsableTrack('root.position', known)).toBe(true);
		expect(isUsableTrack('calf_l.position', known)).toBe(false);
		expect(isUsableTrack('calf_l.scale', known)).toBe(false);
		expect(isUsableTrack('mixamorigLeftLeg.quaternion', known)).toBe(false);
	});

	it('signale les os inconnus de l’avatar', () => {
		const report = checkClipBones(
			['calf_l.quaternion', 'calf_l.position', 'Index1_l.quaternion', 'pelvis.position'],
			known
		);
		expect(report).toEqual({ matched: ['calf_l', 'pelvis'], unknown: ['Index1_l'] });
	});
});
