import { describe, expect, it } from 'vitest';
import { contactEllipse } from './contact-shadow.ts';

describe('ombre de contact', () => {
	it('aucun os près du sol : pas d’ombre', () => {
		expect(
			contactEllipse([
				[0, 0.9, 0],
				[0, 1.6, 0]
			])
		).toBeNull();
		expect(contactEllipse([])).toBeNull();
	});

	it('debout : petite tache centrée entre les pieds, le reste du corps ignoré', () => {
		const e = contactEllipse([
			[-0.1, 0.08, 0],
			[0.1, 0.08, 0],
			[0, 0.95, 0],
			[0, 1.6, 0]
		])!;
		expect(e.x).toBeCloseTo(0);
		expect(e.z).toBeCloseTo(0);
		expect(e.length).toBeCloseTo(0.4, 2); // écart des pieds (2 × 0,1) + marge
		expect(Math.abs(Math.cos(e.angle))).toBeCloseTo(1); // grand axe le long de X
	});

	it('allongé le long de Z : ellipse allongée et orientée dans l’axe du corps', () => {
		const body = [0, 0.3, 0.6, 0.9, 1.2, 1.5].map((z) => [0.05, 0.1, z] as const);
		const e = contactEllipse(body)!;
		expect(e.z).toBeCloseTo(0.75);
		expect(e.length).toBeGreaterThan(1);
		expect(e.width).toBeLessThan(0.3);
		expect(Math.abs(Math.sin(e.angle))).toBeCloseTo(1); // grand axe le long de Z
		expect(e.strength).toBe(1);
	});

	it('un os plus haut pèse moins : le centre penche vers l’appui', () => {
		const e = contactEllipse([
			[0, 0.0, 0],
			[1, 0.25, 0]
		])!;
		expect(e.x).toBeLessThan(0.2);
		expect(e.strength).toBeLessThan(1);
	});
});
