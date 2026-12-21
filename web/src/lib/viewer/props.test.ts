import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
	BandUpdater,
	BIKE,
	createPropMesh,
	INCLINE,
	inclineTop,
	placeProp,
	propNode,
	readPropData
} from './props.ts';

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

	it('mise en place : la forme garde sa pose propre (serviette couchée, marche et mur sur le sol)', () => {
		const at = (spec: Parameters<typeof propNode>[0]) => {
			const node = propNode(spec);
			const holder = placeProp(node, createPropMesh(readPropData(node)!, mats));
			holder.updateMatrixWorld(true);
			return new THREE.Box3().setFromObject(holder);
		};
		// Serviette roulée de 9 cm, 36 cm de long : couchée en travers (axe Z), posée au sol.
		const towel = at({ kind: 'towel', position: [0.5, 0, 0.1], height: 0.09 });
		expect(towel.min.y).toBeCloseTo(0, 3);
		expect(towel.max.y).toBeCloseTo(0.09, 3);
		expect(towel.max.z - towel.min.z).toBeCloseTo(0.36, 3);
		expect((towel.max.x + towel.min.x) / 2).toBeCloseTo(0.5, 3);
		// Marche de 17 cm : dessus à 17 cm, rien sous le sol.
		const step = at({ kind: 'step', position: [0, 0, 0.3], height: 0.17 });
		expect(step.min.y).toBeCloseTo(0, 3);
		expect(step.max.y).toBeCloseTo(0.17, 3);
		// Mur : du sol à 1,8 m, même tourné.
		const wall = at({ kind: 'wall', position: [0, 0, 0.5], yaw: 90 });
		expect(wall.min.y).toBeCloseTo(0, 3);
		expect(wall.max.y).toBeCloseTo(1.8, 3);
	});

	it('planche inclinée (D3) : pente de 25°, posée au sol, dessus donné par inclineTop', () => {
		const board = new THREE.Box3().setFromObject(createPropMesh({ kind: 'incline' }, mats));
		expect(board.min.y).toBeCloseTo(0, 2);
		// Bord haut vers l'arrière (−Z) : longueur × sin 25° + épaisseur.
		const rise = INCLINE.length * Math.sin(THREE.MathUtils.degToRad(INCLINE.angle));
		expect(board.max.y).toBeGreaterThan(rise);
		expect(board.max.y).toBeLessThan(rise + 2 * INCLINE.thickness);
		// Le dessus descend de tan 25° par mètre vers l'avant.
		const slope = (inclineTop(0) - inclineTop(0.1)) / 0.1;
		expect(slope).toBeCloseTo(Math.tan(THREE.MathUtils.degToRad(25)), 6);
		// Au centre, le dessus de la vraie planche est à inclineTop(0).
		const ray = new THREE.Raycaster(new THREE.Vector3(0, 2, 0), new THREE.Vector3(0, -1, 0));
		const mesh = createPropMesh({ kind: 'incline' }, mats);
		mesh.updateMatrixWorld(true);
		const hit = ray.intersectObject(mesh, true)[0];
		expect(hit.point.y).toBeCloseTo(inclineTop(0), 3);
	});

	it('vélo d’appartement (D3) : selle à la hauteur demandée, guidon au-dessus, posé au sol', () => {
		const bike = createPropMesh({ kind: 'bike', height: 0.86 }, mats);
		const box = new THREE.Box3().setFromObject(bike);
		expect(box.min.y).toBeCloseTo(0, 2);
		expect(box.max.y).toBeCloseTo(0.86 + BIKE.barAbove + 0.016, 2);
		const ray = new THREE.Raycaster(
			new THREE.Vector3(0, 2, -BIKE.crankAhead - 0.04),
			new THREE.Vector3(0, -1, 0)
		);
		bike.updateMatrixWorld(true);
		expect(ray.intersectObject(bike, true)[0].point.y).toBeCloseTo(0.86, 3);
		expect(readPropData(propNode({ kind: 'bike', position: [0, 0, 0], height: 0.86 }))?.kind).toBe(
			'bike'
		);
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
