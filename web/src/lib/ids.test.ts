import { describe, expect, it } from 'vitest';
import { newRecordId } from './ids.ts';
import { slugify } from './slug.ts';

describe('identifiants', () => {
	it('génère des ids PocketBase valides et différents', () => {
		const ids = new Set(Array.from({ length: 200 }, newRecordId));
		expect(ids.size).toBe(200);
		for (const id of ids) expect(id).toMatch(/^[a-z0-9]{15}$/);
	});

	it('crée des slugs propres', () => {
		expect(slugify('Rotation externe d’épaule à l’élastique')).toBe(
			'rotation-externe-d-epaule-a-l-elastique'
		);
		expect(slugify('  Pont   fessier !! ')).toBe('pont-fessier');
		expect(slugify('a'.repeat(100))).toHaveLength(80);
	});
});
