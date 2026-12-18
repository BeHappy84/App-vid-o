/**
 * Décor « salle de sport » (essai, style `salle` de style.ts) : deux murs anthracite avec une
 * bande orange, un tableau blanc, un espalier, un râtelier d'haltères, deux kettlebells et un
 * ballon. Dessiné par le code (formes simples) : aucun fichier à télécharger, hors ligne et
 * en app native.
 *
 * Repère : le personnage est à l'origine et regarde vers +Z ; son côté gauche est vers +X.
 * Mur du fond derrière lui (z = −2,94), mur de côté à sa droite (x = −3,44).
 *
 * Murs « maison de poupée » : un mur (et tout ce qui y est accroché) se cache quand la caméra
 * passe derrière lui, sinon il boucherait la vue (`updateGymRoom`). Le décor ne projette pas
 * d'ombre et n'est jamais retourné par le miroir (il n'est pas dans le pivot du personnage).
 */
import * as THREE from 'three';
import { GYM_ROOM_COLORS as C } from './style.ts';

/** Faces intérieures des murs (mètres). */
const BACK_WALL_Z = -2.94;
const SIDE_WALL_X = -3.44;
const WALL_HEIGHT = 3;
const ROOM_HALF_WIDTH = 3.5;
const ROOM_HALF_DEPTH = 3;

export interface GymRoom {
	object: THREE.Group;
	/** Murs à cacher selon la caméra : plan intérieur (point + normale vers la pièce). */
	walls: { group: THREE.Group; point: THREE.Vector3; normal: THREE.Vector3 }[];
}

function material(color: number, roughness = 0.8, metalness = 0): THREE.MeshStandardMaterial {
	return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function box(
	mat: THREE.Material,
	[w, h, d]: [number, number, number],
	[x, y, z]: [number, number, number]
): THREE.Mesh {
	const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
	mesh.position.set(x, y, z);
	return mesh;
}

/** Cylindre (ou prisme si peu de côtés) couché selon l'axe Z. */
function bar(
	mat: THREE.Material,
	radius: number,
	length: number,
	[x, y, z]: [number, number, number],
	sides = 16
): THREE.Mesh {
	const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, sides), mat);
	mesh.rotation.x = Math.PI / 2;
	mesh.position.set(x, y, z);
	return mesh;
}

/** Mur du fond : plan + bande orange + plinthe + tableau blanc + râtelier. */
function backWall(m: Record<string, THREE.Material>): THREE.Group {
	const g = new THREE.Group();
	const wall = new THREE.Mesh(new THREE.PlaneGeometry(2 * ROOM_HALF_WIDTH, WALL_HEIGHT), m.wall);
	wall.position.set(0, WALL_HEIGHT / 2, BACK_WALL_Z);
	g.add(wall);
	g.add(box(m.accent, [2 * ROOM_HALF_WIDTH, 0.06, 0.02], [0, 1.1, BACK_WALL_Z + 0.01]));
	g.add(box(m.baseboard, [2 * ROOM_HALF_WIDTH, 0.1, 0.03], [0, 0.05, BACK_WALL_Z + 0.015]));
	// Tableau blanc encadré, devant la bande orange.
	g.add(box(m.frame, [2.5, 1.5, 0.02], [1.6, 1.25, BACK_WALL_Z + 0.025]));
	g.add(box(m.board, [2.4, 1.4, 0.02], [1.6, 1.25, BACK_WALL_Z + 0.04]));
	// Râtelier : plateau à rebord, deux montants, une traverse ; haltères posés dessus, axe
	// vers le mur, du plus léger au plus lourd.
	const rx = -0.6;
	const rz = -2.62;
	const top = 0.6;
	g.add(box(m.metal, [1.3, 0.04, 0.42], [rx, top - 0.02, rz]));
	g.add(box(m.metal, [1.3, 0.05, 0.02], [rx, top + 0.005, rz + 0.2]));
	for (const dx of [-0.6, 0.6])
		g.add(box(m.metal, [0.05, top - 0.04, 0.38], [rx + dx, (top - 0.04) / 2, rz]));
	g.add(box(m.metal, [1.2, 0.04, 0.04], [rx, 0.12, rz - 0.15]));
	[0.045, 0.045, 0.055, 0.055, 0.065, 0.065].forEach((r, i) => {
		const x = rx - 0.52 + i * 0.21;
		// Disques hexagonaux posés à plat : centre à l'apothème (r·cos 30°) du plateau.
		const y = top + r * Math.cos(Math.PI / 6);
		g.add(bar(m.metal, 0.014, 0.3, [x, y, rz]));
		for (const dz of [-0.105, 0.105]) {
			const disc = bar(m.dumbbell, r, 0.06, [x, y, rz + dz], 6);
			disc.rotateY(Math.PI / 6); // un plat de l'hexagone vers le bas
			g.add(disc);
		}
	});
	// Kettlebells : corps arrondi sur un socle, anse en arc.
	for (const [x, z, s] of [
		[0.85, -2.55, 1],
		[1.18, -2.6, 0.85]
	]) {
		const r = 0.1 * s;
		const body = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m.castIron);
		body.scale.y = 0.9;
		body.position.set(x, r * 0.9, z);
		g.add(body);
		const handle = new THREE.Mesh(
			new THREE.TorusGeometry(0.062 * s, 0.013 * s, 10, 32, Math.PI),
			m.castIron
		);
		handle.position.set(x, r * 0.9 + 0.035 * s, z);
		g.add(handle);
	}
	return g;
}

/** Mur de côté (à droite du personnage) : plan + bande orange + plinthe + espalier. */
function sideWall(m: Record<string, THREE.Material>): THREE.Group {
	const g = new THREE.Group();
	const wall = new THREE.Mesh(new THREE.PlaneGeometry(2 * ROOM_HALF_DEPTH, WALL_HEIGHT), m.wall);
	wall.rotation.y = Math.PI / 2;
	wall.position.set(SIDE_WALL_X, WALL_HEIGHT / 2, 0);
	g.add(wall);
	g.add(box(m.accent, [0.02, 0.06, 2 * ROOM_HALF_DEPTH], [SIDE_WALL_X + 0.01, 1.1, 0]));
	g.add(box(m.baseboard, [0.03, 0.1, 2 * ROOM_HALF_DEPTH], [SIDE_WALL_X + 0.015, 0.05, 0]));
	// Espalier en bois : deux montants contre le mur, 14 barreaux.
	const x = SIDE_WALL_X + 0.06;
	for (const z of [0.9, 1.7]) g.add(box(m.wood, [0.06, 2.4, 0.08], [x, 1.2, z]));
	for (let i = 0; i < 14; i++) {
		const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.8, 12), m.wood);
		rung.rotation.x = Math.PI / 2;
		rung.position.set(x, 0.25 + i * 0.155, 1.3);
		g.add(rung);
	}
	return g;
}

export function createGymRoom(): GymRoom {
	const m = {
		wall: new THREE.MeshStandardMaterial({ color: C.wall, roughness: 0.9 }),
		accent: material(C.accent, 0.7),
		baseboard: material(C.baseboard, 0.6),
		frame: material(C.metal, 0.5),
		board: material(C.board, 0.35),
		metal: material(C.metal, 0.55, 0.3),
		dumbbell: material(C.dumbbell, 0.5, 0.2),
		castIron: material(C.metal, 0.45, 0.5),
		wood: material(C.wood, 0.7),
		ball: material(C.ball, 0.4)
	};
	// Les murs ne se voient que de l'intérieur de la pièce.
	m.wall.side = THREE.FrontSide;
	const object = new THREE.Group();
	object.name = 'salle';
	const back = backWall(m);
	const side = sideWall(m);
	object.add(back, side);
	const ball = new THREE.Mesh(new THREE.SphereGeometry(0.33, 32, 20), m.ball);
	ball.position.set(2.3, 0.33, -2.2);
	object.add(ball);
	return {
		object,
		walls: [
			{
				group: back,
				point: new THREE.Vector3(0, 0, BACK_WALL_Z),
				normal: new THREE.Vector3(0, 0, 1)
			},
			{
				group: side,
				point: new THREE.Vector3(SIDE_WALL_X, 0, 0),
				normal: new THREE.Vector3(1, 0, 0)
			}
		]
	};
}

/** Cache chaque mur (avec ce qui y est accroché) quand la caméra est derrière lui. */
export function updateGymRoom(room: GymRoom, camera: THREE.Camera): void {
	const offset = new THREE.Vector3();
	for (const wall of room.walls) {
		wall.group.visible = offset.subVectors(camera.position, wall.point).dot(wall.normal) > 0;
	}
}
