import { describe, expect, it } from 'vitest';
import { cameraPosition, easeInOut, fitDistance } from './views.ts';

const dist = (a: readonly number[], b: readonly number[]) =>
	Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('vues prédéfinies', () => {
	const target = [0, 0.9, 0] as const;

	it('face = devant le personnage (+Z), profil = à sa gauche (+X)', () => {
		const front = cameraPosition('front', target, 5);
		expect(front[2]).toBeGreaterThan(4.5);
		expect(Math.abs(front[0])).toBeLessThan(1e-9);
		const side = cameraPosition('side', target, 5);
		expect(side[0]).toBeGreaterThan(4.5);
		expect(Math.abs(side[2])).toBeLessThan(1e-9);
	});

	it('garde toujours la même distance (même cadrage pour toutes les vues)', () => {
		for (const view of ['front', 'side', 'three_quarter'] as const) {
			expect(dist(cameraPosition(view, target, 4.2), target)).toBeCloseTo(4.2);
		}
	});

	it('recule la caméra sur un écran étroit (téléphone en portrait)', () => {
		const wide = fitDistance(1.75, 0.8, 30, 16 / 9);
		const narrow = fitDistance(1.75, 0.8, 30, 0.3);
		expect(narrow).toBeGreaterThan(wide);
		// Le corps entier tient en hauteur : demi-hauteur visible ≥ demi-taille.
		expect(Math.tan((15 * Math.PI) / 180) * wide).toBeGreaterThan(1.75 / 2);
	});

	it('plongée supplémentaire pour un exercice près du sol, même distance', () => {
		const target = [0, 0.3, 0] as const;
		const normal = cameraPosition('front', target, 4);
		const low = cameraPosition('front', target, 4, 18);
		expect(low[1]).toBeGreaterThan(normal[1]);
		const dist = (p: readonly number[]) =>
			Math.hypot(p[0] - target[0], p[1] - target[1], p[2] - target[2]);
		expect(dist(low)).toBeCloseTo(4);
	});

	it('transition douce de 0 à 1', () => {
		expect(easeInOut(0)).toBe(0);
		expect(easeInOut(1)).toBe(1);
		expect(easeInOut(0.5)).toBeCloseTo(0.5);
		expect(easeInOut(2)).toBe(1);
	});
});
