import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createGymRoom, updateGymRoom } from './gym-room.ts';
import { AVATAR_FILES } from './style.ts';

/** JSON d'un .glb de `static/`. */
function glbJson(file: string) {
	const b = readFileSync(resolve(import.meta.dirname, '../../../static', file));
	const n = b.readUInt32LE(12);
	return {
		size: b.length,
		json: JSON.parse(b.subarray(20, 20 + n).toString('utf8')),
		bin: b.subarray(28 + n)
	};
}

describe('style « salle » : avatar grise', () => {
	const ref = glbJson(AVATAR_FILES.studio);
	const grey = glbJson(AVATAR_FILES.salle);

	it('même squelette que avatar.glb (noms, positions et rotations de repos)', () => {
		const bones = (g: typeof ref) =>
			g.json.skins[0].joints.map((j: number) => {
				const { name, translation, rotation, children } = g.json.nodes[j];
				return { name, translation, rotation, children };
			});
		expect(bones(grey)).toEqual(bones(ref));
	});

	it('mêmes matrices de liaison (les clips se jouent à l’identique)', () => {
		const ibm = (g: typeof ref) => {
			const a = g.json.accessors[g.json.skins[0].inverseBindMatrices];
			const v = g.json.bufferViews[a.bufferView];
			const start = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
			return [
				...new Float32Array(
					g.bin.buffer.slice(g.bin.byteOffset + start, g.bin.byteOffset + start + a.count * 64)
				)
			];
		};
		expect(ibm(grey)).toEqual(ibm(ref));
	});

	it('gris uni avec bracelets (couleur par sommet), sans texture ni cheveux, léger', () => {
		expect(grey.json.images ?? []).toHaveLength(0);
		expect(grey.json.meshes).toHaveLength(1);
		expect(grey.json.meshes[0].primitives[0].attributes.COLOR_0).toBeDefined();
		expect(grey.size).toBeLessThan(2 * 1024 * 1024);
	});
});

describe('style « salle » : décor', () => {
	it('chaque mur se cache quand la caméra passe derrière lui', () => {
		const room = createGymRoom();
		const camera = new THREE.PerspectiveCamera();
		camera.position.set(1.5, 1.2, 3);
		updateGymRoom(room, camera);
		expect(room.walls.map((w) => w.group.visible)).toEqual([true, true]);
		camera.position.set(0.5, 1.2, -4); // derrière le mur du fond
		updateGymRoom(room, camera);
		expect(room.walls.map((w) => w.group.visible)).toEqual([false, true]);
		camera.position.set(-5, 1.2, 1); // derrière le mur de côté
		updateGymRoom(room, camera);
		expect(room.walls.map((w) => w.group.visible)).toEqual([true, false]);
	});

	it('rien à moins de 2 m du personnage (tapis, chaise et bras toujours dégagés)', () => {
		const room = createGymRoom();
		room.object.updateMatrixWorld(true);
		room.object.traverse((o) => {
			if (!(o instanceof THREE.Mesh) || o.geometry instanceof THREE.PlaneGeometry) return;
			const box = new THREE.Box3().setFromObject(o);
			const nearest = box.clampPoint(new THREE.Vector3(0, box.min.y, 0), new THREE.Vector3());
			expect(Math.hypot(nearest.x, nearest.z), o.name || o.type).toBeGreaterThan(2);
		});
	});

	it('tout repose au sol ou sur un support (rien sous le sol)', () => {
		const room = createGymRoom();
		room.object.updateMatrixWorld(true);
		room.object.traverse((o) => {
			if (o instanceof THREE.Mesh)
				expect(new THREE.Box3().setFromObject(o).min.y).toBeGreaterThanOrEqual(-1e-6);
		});
	});
});
