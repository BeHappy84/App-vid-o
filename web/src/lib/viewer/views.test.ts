import { describe, expect, it } from 'vitest';
import { bodyYaw, cameraPosition, easeInOut, fitDistance, startView } from './views.ts';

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

describe('vue de départ choisie par le kiné (A3)', () => {
	it('valeur du champ, sinon trois-quarts', () => {
		expect(startView('side')).toBe('side');
		expect(startView('front')).toBe('front');
		expect(startView('')).toBe('three_quarter');
		expect(startView(undefined)).toBe('three_quarter');
		expect(startView('dessus')).toBe('three_quarter');
	});

	it('en miroir (côté droit), la caméra passe de l’autre côté : profil = côté qui travaille', () => {
		const target: [number, number, number] = [0, 1, 0];
		const left = cameraPosition('side', target, 4);
		const right = cameraPosition('side', target, 4, 0, true);
		expect(left[0]).toBeGreaterThan(3.9);
		expect(right[0]).toBeCloseTo(-left[0]);
		expect(right[1]).toBeCloseTo(left[1]);
		expect(right[2]).toBeCloseTo(left[2]);
		// La vue de face ne change pas.
		const front = cameraPosition('front', target, 4, 0, true);
		expect(front[0]).toBeCloseTo(0);
	});
});

describe('orientation du corps (vues d’un exercice allongé)', () => {
	it('debout ou assis : aucune rotation', () => {
		expect(bodyYaw([0, 0.95, 0], [0, 1.6, 0.05])).toBe(0);
		expect(bodyYaw([0, 0.5, 0], [0, 1.1, 0.2])).toBe(0);
	});

	it('à quatre pattes (bassin à 70 cm), tête vers -X : « Face » côté tête, « Profil » sur le côté', () => {
		const yaw = bodyYaw([0, 0.7, 0], [-0.55, 0.6, 0]);
		expect(yaw).toBeCloseTo(-90);
		const t: [number, number, number] = [0, 0.5, 0];
		expect(cameraPosition('front', t, 4, 0, false, yaw)[0]).toBeLessThan(-3.5); // côté tête
		expect(cameraPosition('side', t, 4, 0, false, yaw)[2]).toBeGreaterThan(3.5);
		// Tête vers +Z (comme debout) : rien ne change.
		expect(bodyYaw([0, 0.7, 0], [0, 0.6, 0.55])).toBeCloseTo(0);
	});

	it('allongé tête vers +X : « Face » côté pieds (-X), « Profil » sur le côté (+Z)', () => {
		const yaw = bodyYaw([0, 0.12, 0], [0.6, 0.15, 0]);
		expect(yaw).toBeCloseTo(-90);
		const target: [number, number, number] = [0, 0.2, 0];
		const front = cameraPosition('front', target, 4, 0, false, yaw);
		const side = cameraPosition('side', target, 4, 0, false, yaw);
		expect(front[0]).toBeLessThan(-3.5); // du côté des pieds
		expect(Math.abs(side[0])).toBeLessThan(0.01); // perpendiculaire au corps
		expect(side[2]).toBeGreaterThan(3.5);
	});

	it('allongé et en miroir : image miroir exacte de la vue normale', () => {
		const yaw = bodyYaw([0, 0.12, 0], [0.6, 0.15, 0]);
		const t: [number, number, number] = [0, 0.2, 0];
		const a = cameraPosition('three_quarter', t, 4, 0, false, yaw);
		const b = cameraPosition('three_quarter', t, 4, 0, true, yaw);
		expect(b[0]).toBeCloseTo(-a[0]);
		expect(b[2]).toBeCloseTo(a[2]);
	});
});
