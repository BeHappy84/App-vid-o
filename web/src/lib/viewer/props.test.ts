import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BandUpdater, createPropMesh, propNode, readPropData } from './props.ts';

const mats = {
	accent: new THREE.MeshBasicMaterial(),
	soft: new THREE.MeshBasicMaterial(),
	glass: new THREE.MeshBasicMaterial()
};

describe('accessoires des clips', () => {
	it('aller-retour nœud ↔ réglages', () => {
		const node = propNode({ kind: 'chair', position: [0, 0, -0.05], yaw: 90, height: 0.44 });
		expect(node.name).toBe('prop_chair');
		expect(node.rotation.y).toBeCloseTo(Math.PI / 2);
		expect(readPropData(node)).toEqual({
			kind: 'chair',
			height: 0.44,
			attach: undefined,
			from: undefined
		});
	});

	it('ignore les nœuds inconnus ou mal formés', () => {
		const node = new THREE.Object3D();
		expect(readPropData(node)).toBeNull();
		node.userData = { kinesuivi_prop: { kind: 'trampoline' } };
		expect(readPropData(node)).toBeNull();
		node.userData = { kinesuivi_prop: { kind: 'towel', height: 'grand', attach: 3 } };
		expect(readPropData(node)).toEqual({ kind: 'towel', height: undefined, attach: undefined });
	});

	it('un simple nœud nommé prop_<type> suffit (Empty Blender)', () => {
		const node = new THREE.Object3D();
		node.name = 'prop_chair.001';
		expect(readPropData(node)).toEqual({ kind: 'chair' });
		node.name = 'prop_mat';
		expect(readPropData(node)).toEqual({ kind: 'mat' });
		node.name = 'prop_fusee';
		expect(readPropData(node)).toBeNull();
		node.name = 'chair';
		expect(readPropData(node)).toBeNull();
	});

	it('chaise : l’assise est à la hauteur demandée (bornée)', () => {
		const chair = createPropMesh({ kind: 'chair', height: 0.42 }, mats);
		const top = new THREE.Box3().setFromObject(chair);
		expect(top.min.y).toBeCloseTo(0, 2);
		expect(top.max.y).toBeCloseTo(0.42 + 0.42, 2); // haut du dossier
		const tall = new THREE.Box3().setFromObject(createPropMesh({ kind: 'chair', height: 5 }, mats));
		expect(tall.max.y).toBeLessThan(1.2);
	});

	it('élastique : le brin relie l’attache à la main', () => {
		const space = new THREE.Group();
		const anchor = new THREE.Object3D();
		anchor.position.set(-0.4, 1, 0);
		const hand = new THREE.Object3D();
		hand.position.set(0.2, 1, 0.3);
		space.add(anchor, hand);
		const band = new BandUpdater(anchor, hand, space, mats.accent);
		space.add(band.mesh);
		space.updateMatrixWorld(true);
		band.update();
		band.mesh.updateMatrixWorld(true);
		const end = new THREE.Vector3(0, 1, 0).applyMatrix4(band.mesh.matrixWorld);
		expect(end.distanceTo(hand.position)).toBeLessThan(1e-6);
	});
});
