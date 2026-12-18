import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { beltNode, beltTravel, readBelt } from './belt.ts';

describe('sol qui défile (marche sur place)', () => {
	it('la vitesse écrite dans le nœud est relue', () => {
		const scene = new THREE.Scene();
		scene.add(beltNode(-0.42));
		expect(readBelt(scene)).toBeCloseTo(-0.42);
	});
	it('sans nœud : sol immobile', () => {
		expect(readBelt(new THREE.Scene())).toBe(0);
	});
	it('une vitesse invalide est ignorée', () => {
		const node = new THREE.Object3D();
		node.userData = { kinesuivi_belt: { speed: 'vite' } };
		expect(readBelt(node)).toBe(0);
	});
	it('le sol avance aussi quand le clip reboucle', () => {
		expect(beltTravel(-0.5, 1, 1.5, 3)).toBeCloseTo(-0.25);
		expect(beltTravel(-0.5, 2.9, 0.1, 3)).toBeCloseTo(-0.1);
		expect(beltTravel(0, 0, 1, 3)).toBe(0);
	});
});
