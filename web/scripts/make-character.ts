/**
 * Fabrique les personnages stylisés (style « film d'animation ») : une femme et un homme,
 * `static/3d/avatar-femme.glb` et `static/3d/avatar-homme.glb`.
 *
 * Lancement (outil ponctuel, les fichiers produits sont commités) :
 *   cd web && node scripts/make-character.ts <dossier du dépôt makehuman> [femme|homme] [--out f]
 *
 * Étapes :
 * 1. corps MakeHuman (CC0) calé sur notre squelette (`avatar-makehuman.ts`) : les 148
 *    animations restent justes. Morphologie sportive, visage stylisé (yeux agrandis, tête un peu
 *    plus grosse, traits adoucis, léger sourire : unités d'expression MakeHuman) ;
 * 2. tenue de sport PEINTE sur le corps (texture, `avatar-paint.ts`) : comme elle est moulante,
 *    elle suit parfaitement les mouvements ; sourcils et lèvres peints de la même façon ;
 * 3. yeux : globes avec iris et pupille (couleurs par sommet), à la place des globes MakeHuman ;
 * 4. cheveux et baskets : formes faites par le code (`avatar-sdf.ts`) ;
 * 5. export glTF binaire, poids de peau sur un octet (fichier léger, < 2 Mo pour le cache PWA).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { BONES } from '#lib/viewer/skeleton.ts';
import { addTexture, encodePng } from './avatar-fibers.ts';
import {
	buildBody,
	exportSkinned,
	neighbourLists,
	smoothstep,
	splitSeams,
	taubinSmooth,
	vertexNormals,
	type Body
} from './avatar-makehuman.ts';
import { mix, paintTexture, type Texel } from './avatar-paint.ts';
import {
	ellipsoid,
	gradient,
	roundCone,
	smax,
	smin,
	surfaceNets,
	type Box,
	type Surface,
	type V3
} from './avatar-sdf.ts';

// ---------------------------------------------------------------------------------------------
// Les deux personnages
// ---------------------------------------------------------------------------------------------

type Sex = 'femme' | 'homme';

interface Character {
	morph: { gender: number; muscle: number; weight: number };
	cup: number;
	/** Retouches propres au personnage (cibles MakeHuman, poids). */
	details: [string, number][];
	/** Coiffure : chignon haut ou cheveux courts. */
	hair: 'chignon' | 'court';
	colors: {
		/** Baskets : dessus (la semelle est blanche). */
		shoe: number;
		skin: number;
		lips: number;
		brows: number;
		iris: number;
		hair: number;
		/** Tenue : couleur principale, bandes (ceinture, dessous de brassière), second vêtement. */
		cloth: number;
		band: number;
		cloth2: number;
	};
}

/** Stylisation commune : yeux plus grands, tête un peu plus grosse, nez plus fin, sourire. */
const STYLE: [string, number][] = [
	['eyes/{s}-eye-scale-incr', 1],
	['head/head-scale-vert-incr', 0.35],
	['head/head-scale-horiz-incr', 0.3],
	['head/head-scale-depth-incr', 0.15],
	['nose/nose-scale-horiz-decr', 0.4],
	['nose/nose-scale-vert-decr', 0.3],
	['nose/nose-volume-decr', 0.3],
	['chin/chin-prominent-decr', 0.2],
	// Visage expressif (unités d'expression MakeHuman, moyenne des trois groupes d'origine) :
	// sourire, paupières bien ouvertes, sourcils un peu relevés (air attentif et souriant).
	...(
		[
			['mouth-corner-puller', 1],
			['eye-left-opened-up', 1],
			['eye-right-opened-up', 1],
			['eyebrows-left-inner-up', 0.6],
			['eyebrows-right-inner-up', 0.6],
			['eyebrows-left-extern-up', 0.5],
			['eyebrows-right-extern-up', 0.5]
		] as [string, number][]
	).flatMap(([unit, amount]) =>
		['african', 'asian', 'caucasian'].map(
			(race) => [`expression/units/${race}/${unit}`, amount / 3] as [string, number]
		)
	)
];

const CHARACTERS: Record<Sex, Character> = {
	femme: {
		morph: { gender: 0, muscle: 0.7, weight: 0.4 },
		cup: 0,
		hair: 'chignon',
		details: [
			['stomach/stomach-tone-incr', 0.6],
			['breast/breast-point-decr', 1],
			['mouth/mouth-lowerlip-volume-decr', 1],
			['mouth/mouth-upperlip-volume-decr', 0.8],
			['mouth/mouth-scale-horiz-decr', 0.2]
		],
		colors: {
			shoe: 0x8c92ab,
			skin: 0xe2b494,
			lips: 0xc68a80,
			brows: 0x4a3020,
			iris: 0x5b3a1e,
			hair: 0x5a3a22,
			cloth: 0x3b3f4a,
			band: 0x93405f,
			cloth2: 0x3b3f4a
		}
	},
	homme: {
		morph: { gender: 1, muscle: 0.75, weight: 0.4 },
		cup: 0,
		hair: 'court',
		details: [['stomach/stomach-tone-incr', 0.4]],
		colors: {
			shoe: 0x7d8792,
			skin: 0xc99474,
			lips: 0xb07a6c,
			brows: 0x2e2018,
			iris: 0x3c5a3a,
			hair: 0x2e2018,
			cloth: 0x2f5d7c,
			band: 0x1f3e54,
			cloth2: 0x33363d
		}
	}
};

// ---------------------------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------------------------

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const outArg = args.indexOf('--out');
const outFile = outArg >= 0 ? args.splice(outArg, 2)[1] : null;
const [mhRoot, only] = args;
if (!mhRoot || (only && only !== 'femme' && only !== 'homme')) {
	console.error(
		'Usage : node scripts/make-character.ts <dossier makehuman> [femme|homme] [--out f]'
	);
	process.exit(1);
}

// ---------------------------------------------------------------------------------------------
// Construction
// ---------------------------------------------------------------------------------------------

async function buildCharacter(sex: Sex, c: Character): Promise<Buffer> {
	console.log(`— ${sex}`);
	const body = buildBody({
		mhRoot,
		morph: c.morph,
		cup: c.cup,
		details: [...STYLE, ...c.details],
		keptGroups: new Set(['body', 'helper-l-eye', 'helper-r-eye'])
	});
	const count = body.position.length / 3;
	const bodyTris = trianglesOf(body, 'body');
	enlargeEyes(body, EYE_GROWTH);

	// Visage adouci (traits moins « réalistes »), poitrine lissée.
	const face = body.share(
		/^(head|jaw|levator|oris|orbicularis|risorius|special0[1-5]|temporalis|oculi)/
	);
	const breast = body.share(/^breast/);
	const neighbours = neighbourLists(count, bodyTris);
	taubinSmooth(
		body.position,
		neighbours,
		face.map((f, i) => 0.6 * f + 3 * breast[i]),
		25
	);
	const normal = vertexNormals(body.position, bodyTris);

	// Attributs pour la peinture : part du bras, part des lèvres.
	const arm = body.share(/^(shoulder01|upperarm|lowerarm|wrist|metacarpal|finger)/);
	const lips = body.share(/^oris/);
	const extra = new Float32Array(count * 2);
	for (let i = 0; i < count; i++) extra.set([arm[i], lips[i]], i * 2);

	const eyes = (['l', 'r'] as const).map((s) => eyeOf(body, s));
	const landmarks = { eyes, neck: neckAxis(body) };

	// Baskets et cheveux : formes posées sur les pieds et le crâne.
	const shoes = (['l', 'r'] as const).map((side) => shoe(body, bodyTris, normal, side));
	const hair = hairPiece(body, bodyTris, normal, c.hair, eyes);

	// Corps : sans la peau cachée dans les baskets ; sommets dédoublés aux coutures de texture.
	const hidden = new Uint8Array(count);
	for (let i = 0; i < count; i++) {
		const p: V3 = [body.position[i * 3], body.position[i * 3 + 1], body.position[i * 3 + 2]];
		// Pied : caché s'il est dans la basket ou juste sous sa semelle.
		hidden[i] = +shoes.some((sh) => p[1] < 0.15 && sh.field(p) < (p[1] < 0.02 ? 0.006 : -0.002));
	}
	const visible: number[] = [];
	const visibleUvs: number[] = [];
	const allUvs = filterBy(body, 'body', body.triangleUvs);
	for (let t = 0; t < bodyTris.length; t += 3) {
		if (hidden[bodyTris[t]] && hidden[bodyTris[t + 1]] && hidden[bodyTris[t + 2]]) continue;
		visible.push(bodyTris[t], bodyTris[t + 1], bodyTris[t + 2]);
		visibleUvs.push(allUvs[t], allUvs[t + 1], allUvs[t + 2]);
	}
	const bodyOnly = { ...body, triangles: visible, triangleUvs: visibleUvs };
	const seams = splitSeams(bodyOnly);
	const skin = seams.splitSkin();
	const positions = seams.split3(body.position);
	const normals = seams.split3(normal);
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
	geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
	geometry.setAttribute('uv', new THREE.BufferAttribute(seams.uv, 2));
	setSkin(geometry, skin.index, skin.weight);
	geometry.setIndex(seams.index);
	const bodyMesh = new THREE.SkinnedMesh(
		geometry,
		new THREE.MeshStandardMaterial({ name: 'corps', color: 0xffffff, roughness: 0.62 })
	);
	bodyMesh.name = 'corps';

	const meshes = [
		bodyMesh,
		...eyes.map((e) => eyeMesh(e, c.colors.iris)),
		sdfMesh('cheveux', hair, () => c.colors.hair, 0.5),
		...shoes.map((sh, k) =>
			sdfMesh(`basket_${k ? 'r' : 'l'}`, sh, (p) => shoeColor(p, c.colors.shoe, sh.laces), 0.55)
		)
	];
	const glb = await exportSkinned(meshes);

	// Texture : peau, tenue, sourcils, lèvres.
	const SIZE = 2048;
	const rgb = paintTexture(
		{
			positions,
			normals,
			uvs: seams.uv,
			indices: seams.index,
			extra: { values: seams.splitN(extra, 2), width: 2 },
			size: SIZE
		},
		(t) => paintBody(sex, c, t, landmarks)
	);
	const png = encodePng(rgb, SIZE, SIZE);
	console.log(
		`Sommets ${positions.length / 3}, triangles ${seams.index.length / 3}, texture ${(png.length / 1024).toFixed(0)} Ko`
	);
	return addTexture(glb, png, { material: 0, slot: 'baseColor' });
}

/** Triangles d'un groupe de l'OBJ. */
function trianglesOf(body: Body, group: string): number[] {
	return filterBy(body, group, body.triangles);
}
function filterBy(body: Body, group: string, perCorner: number[]): number[] {
	const out: number[] = [];
	body.triangleGroups.forEach((g, t) => {
		if (g === group) out.push(perCorner[t * 3], perCorner[t * 3 + 1], perCorner[t * 3 + 2]);
	});
	return out;
}

/** Os sur un octet et poids « normalisés » 0–255 (glTF standard) : fichier plus léger. */
function setSkin(
	geometry: THREE.BufferGeometry,
	index: ArrayLike<number>,
	weight: ArrayLike<number>
) {
	const w8 = new Uint8Array(weight.length);
	for (let v = 0; v < w8.length; v += 4) {
		const w = [0, 1, 2, 3].map((j) => weight[v + j]);
		const order = [0, 1, 2, 3].sort((a, b) => w[b] - w[a]);
		const total = w.reduce((a, b) => a + b, 0) || 1;
		let rest = 255;
		for (const j of order.slice(1)) rest -= w8[v + j] = Math.round((w[j] / total) * 255);
		w8[v + order[0]] = rest; // le plus fort absorbe l'arrondi : somme = 255
	}
	geometry.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(Uint8Array.from(index), 4));
	geometry.setAttribute('skinWeight', new THREE.Uint8BufferAttribute(w8, 4, true));
}

// ---------------------------------------------------------------------------------------------
// Repères du visage et du cou
// ---------------------------------------------------------------------------------------------

interface Eye {
	centre: THREE.Vector3;
	radius: number;
	side: 'l' | 'r';
}

/** Agrandissement des yeux (globe et paupières) au-delà des réglages MakeHuman. */
const EYE_GROWTH = 1.18;

/**
 * Agrandit la région de chaque œil autour du centre du globe, avec un fondu (les paupières
 * suivent, le reste du visage ne bouge pas) : regard « dessin animé ».
 */
function enlargeEyes(body: Body, factor: number): void {
	for (const side of ['l', 'r'] as const) {
		const { centre, radius } = eyeOf(body, side);
		const reach = radius * 2.6;
		for (let i = 0; i < body.position.length / 3; i++) {
			const p = vec(body.position, i);
			const d = p.distanceTo(centre);
			if (d >= reach) continue;
			const w = 1 - smoothstep(radius * 1.2, reach, d);
			p.sub(centre)
				.multiplyScalar(1 + (factor - 1) * w)
				.add(centre);
			body.position.set([p.x, p.y, p.z], i * 3);
		}
	}
}

/** Globe de l'œil MakeHuman : centre et rayon (en position calée). */
function eyeOf(body: Body, side: 'l' | 'r'): Eye {
	const verts = [...new Set(trianglesOf(body, `helper-${side}-eye`))];
	const centre = new THREE.Vector3();
	for (const v of verts) centre.add(vec(body.position, v));
	centre.divideScalar(verts.length);
	const radius =
		verts.reduce((s, v) => s + vec(body.position, v).distanceTo(centre), 0) / verts.length;
	return { centre, radius, side };
}

/** Axe du cou (x, z au milieu du cou) : pour l'encolure du tee-shirt. */
function neckAxis(body: Body): { x: number; z: number } {
	const neck = body.share(/^neck0[1-3]$/);
	let x = 0;
	let z = 0;
	let n = 0;
	for (let i = 0; i < neck.length; i++)
		if (neck[i] > 0.8) {
			x += body.position[i * 3];
			z += body.position[i * 3 + 2];
			n++;
		}
	return { x: x / n, z: z / n };
}

const BONE_HEAD = BONES.findIndex((b) => b.name === 'head');
const vec = (a: ArrayLike<number>, i: number) =>
	new THREE.Vector3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);

// ---------------------------------------------------------------------------------------------
// Yeux : blanc, iris, pupille (couleurs par sommet, dégradé doux au bord de l'iris)
// ---------------------------------------------------------------------------------------------

function eyeMesh(eye: Eye, iris: number): THREE.SkinnedMesh {
	const geo = new THREE.SphereGeometry(eye.radius, 40, 28);
	// Regard droit devant (+Z), très légèrement vers l'extérieur.
	geo.rotateX(Math.PI / 2);
	const pos = geo.getAttribute('position');
	const colors = new Float32Array(pos.count * 3);
	const sclera = new THREE.Color(0xf4f1ec);
	const irisC = new THREE.Color(iris);
	const irisDark = new THREE.Color(iris).multiplyScalar(0.55);
	const pupil = new THREE.Color(0x111111);
	const out = new THREE.Color();
	for (let i = 0; i < pos.count; i++) {
		const d = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
		const angle = Math.acos(THREE.MathUtils.clamp(d.z, -1, 1));
		// Iris : grand (style dessin animé), bord sombre, pupille au centre.
		const IRIS = 0.75;
		const PUPIL = 0.3;
		if (angle < PUPIL) out.copy(pupil);
		else if (angle < IRIS) out.copy(irisC).lerp(irisDark, smoothstep(IRIS - 0.18, IRIS, angle));
		else out.copy(irisDark).lerp(sclera, smoothstep(IRIS, IRIS + 0.06, angle));
		colors.set([out.r, out.g, out.b], i * 3);
		pos.setXYZ(
			i,
			pos.getX(i) + eye.centre.x,
			pos.getY(i) + eye.centre.y,
			pos.getZ(i) + eye.centre.z
		);
	}
	geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
	geo.computeVertexNormals();
	const head = BONE_HEAD;
	setSkin(
		geo,
		new Uint8Array(pos.count * 4).map((_, k) => (k % 4 === 0 ? head : 0)),
		new Float32Array(pos.count * 4).map((_, k) => (k % 4 === 0 ? 1 : 0))
	);
	const mesh = new THREE.SkinnedMesh(
		geo,
		new THREE.MeshStandardMaterial({ name: 'yeux', vertexColors: true, roughness: 0.15 })
	);
	mesh.name = `oeil_${eye.side}`;
	return mesh;
}

// ---------------------------------------------------------------------------------------------
// Peinture : peau, tenue de sport, sourcils, lèvres
// ---------------------------------------------------------------------------------------------

interface Landmarks {
	eyes: Eye[];
	neck: { x: number; z: number };
}

function paintBody(sex: Sex, c: Character, t: Texel, m: Landmarks): number {
	const [x, y, z] = t.p;
	const [armShare, lipShare] = t.extra;
	const ax = Math.abs(x);
	const col = c.colors;
	const onArm = armShare > 0.5;

	// Visage : lèvres et sourcils.
	if (y > 1.5) {
		const eye = x >= 0 ? m.eyes[0] : m.eyes[1];
		if (lipShare > 0.6 && t.n[2] > -0.2)
			return mix(col.skin, col.lips, smoothstep(0.6, 0.85, lipShare));
		const brow = browAmount(x, y, z, eye);
		if (brow > 0) return mix(col.skin, col.brows, brow);
		return col.skin;
	}

	if (sex === 'femme') {
		// Legging 7/8 taille haute, ceinture et bas de jambe contrastés.
		if (!onArm && y < 0.985 && y > 0.2) {
			if (y > 0.935) return col.band;
			if (y < 0.235) return 0x24262c;
			return col.cloth;
		}
		// Brassière : bandeau sous la poitrine, bretelles croisées dans le dos.
		if (!onArm && y > 1.15) {
			const front = z > 0.0;
			const strap = front ? ax > 0.055 && ax < 0.088 : ax > 0.035 && ax < 0.07;
			// Devant : décolleté arrondi ; côtés : sous l'aisselle ; dos : dos nageur.
			let top = front ? 1.29 - 0.015 * (1 - smoothstep(0.01, 0.035, ax)) : 1.25;
			if (strap) top = 1.62;
			else if (front && ax > 0.1) top = 1.29 - 0.04 * smoothstep(0.1, 0.13, ax);
			if (y < top) return y < 1.19 ? col.band : col.cloth;
		}
		return col.skin;
	}

	// Homme : short de sport, tee-shirt ajusté (col rond).
	if (!onArm && y < 0.99 && y > 0.6) return y > 0.95 ? col.band : y < 0.625 ? col.band : col.cloth2;
	const neckDist = Math.hypot(x - m.neck.x, z - m.neck.z);
	const collar = y > 1.36 && neckDist < 0.075;
	if (!onArm && y > 0.95 && !collar) {
		if (y < 0.975 || (y > 1.3 && neckDist < 0.088)) return col.band; // bas et col côtelé
		return col.cloth;
	}
	if (onArm && y > 1.24) return y < 1.26 ? col.band : col.cloth;
	return col.skin;
}

/** Intensité d'un sourcil (0 → 1) au point (x, y, z), au-dessus de l'œil `eye`. */
function browAmount(x: number, y: number, z: number, eye: Eye): number {
	if (z < eye.centre.z - 0.005) return 0;
	const r = eye.radius;
	// Position le long du sourcil : de l'intérieur (−1) vers l'extérieur (+1).
	const along = ((x - eye.centre.x) * Math.sign(eye.centre.x)) / (1.5 * r);
	if (along < -0.9 || along > 1.15) return 0;
	// Arc : plus haut au tiers externe, puis retombe.
	const mid = eye.centre.y + 1.35 * r + 0.3 * r * Math.cos((along - 0.25) * 1.6);
	// Épais à l'intérieur, fin à l'extérieur.
	const half = r * (0.24 - 0.1 * (along + 1) * 0.5);
	const d = Math.abs(y - mid) / half;
	const ends = smoothstep(-0.9, -0.7, along) * (1 - smoothstep(0.95, 1.15, along));
	return (1 - smoothstep(0.75, 1, d)) * ends;
}

// ---------------------------------------------------------------------------------------------
// Cheveux et baskets : distance lissée à la peau (crâne, pied), découpée, puis maillée
// ---------------------------------------------------------------------------------------------

/**
 * Distance à un nuage de points serré posé sur la peau (les points sont espacés de 3 mm : à
 * quelques millimètres de là, la surface décalée est lisse). Recherche par grille de cases.
 */
class PointCloud {
	readonly ids: number[];
	readonly pts: V3[];
	readonly normals: V3[];
	readonly reach: number;
	readonly cell = 0.012;
	readonly grid = new Map<number, number[]>();
	constructor(ids: number[], pts: V3[], normals: V3[], reach: number) {
		this.ids = ids;
		this.pts = pts;
		this.normals = normals;
		this.reach = reach;
		pts.forEach((p, i) => {
			const key = this.key(...this.cellOf(p));
			const list = this.grid.get(key);
			if (list) list.push(i);
			else this.grid.set(key, [i]);
		});
	}
	private cellOf(p: V3): V3 {
		return [
			Math.floor(p[0] / this.cell),
			Math.floor(p[1] / this.cell),
			Math.floor(p[2] / this.cell)
		];
	}
	private key(i: number, j: number, k: number): number {
		return (i + 512) * 1048576 + (j + 512) * 1024 + (k + 512);
	}
	/** Point le plus proche (indice dans le nuage) et sa distance, dans la limite `reach`. */
	private closest(p: V3): [number, number] {
		const [ci, cj, ck] = this.cellOf(p);
		let best = -1;
		let bestD = Infinity;
		const maxRing = Math.ceil(this.reach / this.cell);
		for (let r = 0; r <= maxRing; r++) {
			for (let i = ci - r; i <= ci + r; i++)
				for (let j = cj - r; j <= cj + r; j++)
					for (let k = ck - r; k <= ck + r; k++) {
						// Seulement la « coquille » de l'anneau r (l'intérieur est déjà vu).
						if (Math.max(Math.abs(i - ci), Math.abs(j - cj), Math.abs(k - ck)) !== r) continue;
						for (const n of this.grid.get(this.key(i, j, k)) ?? []) {
							const q = this.pts[n];
							const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
							if (d < bestD) [best, bestD] = [n, d];
						}
					}
			// Tout point non encore vu est à plus de r cases : on peut s'arrêter.
			if (bestD <= r * this.cell) break;
		}
		return [best, bestD];
	}
	/**
	 * Distance signée approchée : positive à l'extérieur de la peau (côté de la normale du
	 * point le plus proche), négative dedans. Seule la face extérieure d'une coque est donc
	 * maillée.
	 */
	distance(p: V3): number {
		const [n, d] = this.closest(p);
		if (n < 0) return this.reach;
		const q = this.pts[n];
		const nn = this.normals[n];
		const side = (p[0] - q[0]) * nn[0] + (p[1] - q[1]) * nn[1] + (p[2] - q[2]) * nn[2];
		return side >= 0 ? Math.min(d, this.reach) : -d;
	}
	/** Sommet de peau le plus proche (pour recopier ses poids de peau). */
	nearest(p: V3): number {
		const [n] = this.closest(p);
		return this.ids[Math.max(0, n)];
	}
}

interface SdfPiece {
	field: (p: V3) => number;
	box: Box;
	cell: number;
	/** Sommet de peau dont on recopie les poids. */
	skinFrom: (p: V3) => number;
	body: Body;
	/** Garder un sommet (la face intérieure cachée d'une coque est retirée). */
	keep?: (p: V3) => boolean;
	/** Basket : zone des lacets. */
	laces?: { x: number; from: number; to: number };
}

/**
 * Nuage de points posé sur la peau : sommets ET points semés sur les triangles (le crâne de
 * MakeHuman est maillé large : ses seuls sommets donneraient une coque bosselée).
 */
function cloudOf(
	body: Body,
	tris: number[],
	normal: Float32Array,
	keep: (i: number, p: V3) => boolean,
	reach: number,
	spacing = 0.003
) {
	const ids: number[] = [];
	const pts: V3[] = [];
	const normals: V3[] = [];
	const at = (i: number): V3 => [
		body.position[i * 3],
		body.position[i * 3 + 1],
		body.position[i * 3 + 2]
	];
	const nAt = (i: number): V3 => [normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]];
	for (let t = 0; t < tris.length; t += 3) {
		const v = [tris[t], tris[t + 1], tris[t + 2]];
		if (!v.every((i) => keep(i, at(i)))) continue;
		const [a, b, c] = v.map(at);
		const steps = Math.max(1, Math.ceil(Math.max(dist(a, b), dist(b, c), dist(c, a)) / spacing));
		for (let i = 0; i <= steps; i++)
			for (let j = 0; i + j <= steps; j++) {
				const w = [1 - (i + j) / steps, i / steps, j / steps];
				const p: V3 = [0, 0, 0];
				const n: V3 = [0, 0, 0];
				for (let c3 = 0; c3 < 3; c3++)
					for (let q = 0; q < 3; q++) {
						p[c3] += w[q] * at(v[q])[c3];
						n[c3] += w[q] * nAt(v[q])[c3];
					}
				ids.push(v[w.indexOf(Math.max(...w))]);
				pts.push(p);
				normals.push(n);
			}
	}
	return new PointCloud(ids, pts, normals, reach);
}

const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * Basket : forme de chaussure stylisée (semelle plate et débordante, bout rond, contrefort au
 * talon, col sous la cheville), posée sur l'empreinte du pied ; une coque autour du pied
 * garantit qu'aucun orteil ne dépasse.
 */
function shoe(body: Body, tris: number[], normal: Float32Array, side: 'l' | 'r'): SdfPiece {
	const foot = body.share(/^(foot|toe)/);
	const sign = side === 'l' ? 1 : -1;
	const cloud = cloudOf(
		body,
		tris,
		normal,
		(i, p) => foot[i] > 0.5 && p[1] < 0.13 && p[0] * sign > 0,
		0.03,
		0.004
	);
	const sole = cloud.pts.filter((q) => q[1] < 0.03);
	const xs = sole.map((q) => q[0]);
	const zs = sole.map((q) => q[2]);
	const heel = Math.min(...zs);
	const toe = Math.max(...zs);
	const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
	const halfWidth = (Math.max(...xs) - Math.min(...xs)) / 2;
	const len = toe - heel;
	// Avant-pied : centre des orteils (le gros orteil est côté intérieur).
	const front = cloud.pts.filter((q) => q[2] > toe - 0.05);
	const toeX = front.reduce((a, q) => a + q[0], 0) / front.length;
	const field = (p: V3) => {
		const y = p[1];
		// Semelle : du talon (étroit) à l'avant-pied (large), fond plat.
		const soleShape = roundCone(
			p,
			[cx, 0.016, heel + 0.03],
			[toeX, 0.016, toe - 0.034],
			halfWidth * 0.85 + 0.004,
			halfWidth + 0.01
		);
		// Dessus : volume du cou-de-pied et bout arrondi.
		const upper = smin(
			ellipsoid(p, [cx, 0.042, heel + 0.45 * len], [halfWidth + 0.006, 0.047, 0.5 * len]),
			ellipsoid(p, [toeX, 0.03, toe - 0.04], [halfWidth + 0.01, 0.034, 0.054]),
			0.02
		);
		// Contrefort du talon.
		const counter = roundCone(p, [cx, 0.03, heel + 0.03], [cx, 0.085, heel + 0.035], 0.04, 0.036);
		const shape = smin(smin(soleShape, upper, 0.015), counter, 0.02);
		// Rien ne doit dépasser : coque autour du pied, fondue dans la forme.
		const shell = smin(shape, cloud.distance(p) - 0.005, 0.012);
		const collar = y - (0.088 - 0.024 * smoothstepN(heel + 0.04, heel + 0.12, p[2]));
		return smax([shell, collar, -(y + 0.006)], 0.006);
	};
	return {
		field,
		box: {
			min: [Math.min(...xs) - 0.03, -0.02, heel - 0.03],
			max: [Math.max(...xs) + 0.03, 0.12, toe + 0.03]
		},
		cell: 0.005,
		skinFrom: (p) => cloud.nearest(p),
		body,
		laces: { x: cx, from: heel + 0.42 * len, to: toe - 0.07 }
	};
}

/** Couleur d'une basket : semelle blanche, liseré, dessus coloré. */
function shoeColor(p: V3, upper: number, laces?: SdfPiece['laces']): number {
	if (p[1] < 0.014) return 0xf2f2ef;
	if (p[1] < 0.019) return 0xd4d6da;
	// Lacets : barrettes blanches sur le cou-de-pied.
	if (laces && p[1] > 0.045 && p[2] > laces.from && p[2] < laces.to) {
		const across = Math.abs(p[0] - laces.x);
		const step = (p[2] - laces.from) % 0.014;
		if (across < 0.016 && step < 0.005) return 0xf4f4f2;
		if (across < 0.019) return mix(upper, 0x000000, 0.25);
	}
	return upper;
}

/**
 * Cheveux : coque sur le crâne au-dessus d'une ligne d'implantation (front, tempes, nuque),
 * plus épaisse sur le dessus ; chignon haut pour l'une, coupe courte pour l'autre.
 */
function hairPiece(
	body: Body,
	tris: number[],
	normal: Float32Array,
	style: Character['hair'],
	eyes: Eye[]
): SdfPiece {
	const head = body.share(/^(head|jaw|levator|oris|orbicularis|risorius|special|temporalis|oculi)/);
	const neck = body.share(/^neck/);
	const eyeY = (eyes[0].centre.y + eyes[1].centre.y) / 2;
	// Tête et cou entiers (un nuage qui s'arrête net donnerait des pics au bord des cheveux).
	const cloud = cloudOf(
		body,
		tris,
		normal,
		(i, p) => (head[i] > 0.5 || neck[i] > 0.5) && p[1] > eyeY - 0.2,
		0.04
	);
	const ys = cloud.pts.map((q) => q[1]);
	const zs = cloud.pts.map((q) => q[2]);
	const xs = cloud.pts.map((q) => q[0]);
	const top = Math.max(...ys);
	const cz = (Math.max(...zs) + Math.min(...zs)) / 2;
	const back = Math.min(...zs);
	const long = style === 'chignon';
	/**
	 * Hauteur de la ligne d'implantation (au-dessus des yeux) selon l'angle autour de la tête :
	 * 0 = milieu du front, π/2 = au-dessus de l'oreille, π = nuque. Interpolation douce.
	 */
	const LINE: [number, number][] = long
		? [
				[0, 0.058],
				[0.55, 0.05],
				[0.85, 0.014], // tempe
				[1.2, -0.004], // devant l'oreille
				[1.6, 0.018], // au-dessus de l'oreille
				[2.0, 0.012],
				[2.4, -0.03], // cheveux relevés en chignon : nuque dégagée
				[Math.PI, -0.05]
			]
		: [
				[0, 0.062],
				[0.55, 0.054],
				[0.85, 0.02],
				[1.2, 0.006],
				[1.6, 0.026],
				[2.0, 0.022],
				[2.4, -0.04],
				[Math.PI, -0.065]
			];
	const hairline = (p: V3) => {
		const angle = Math.atan2(Math.abs(p[0]), p[2] - cz);
		let k = 1;
		while (k < LINE.length - 1 && LINE[k][0] < angle) k++;
		const [a0, h0] = LINE[k - 1];
		const [a1, h1] = LINE[k];
		return eyeY + h0 + (h1 - h0) * smoothstepN(a0, a1, angle);
	};
	const field = (p: V3) => {
		const y = p[1];
		// Épaisseur : nulle à la ligne d'implantation (pas d'effet « casque »), plus forte en haut.
		const edge = hairline(p);
		const taper = smoothstepN(edge, edge + 0.035, y);
		const full = long
			? 0.008 + 0.007 * smoothstepN(eyeY + 0.03, top, y)
			: 0.006 + 0.012 * smoothstepN(eyeY + 0.04, top, y);
		const volume = 0.005 + (full - 0.005) * taper;
		// Coque entre 1 cm sous la peau et la surface des cheveux : rien au cœur de la tête
		// (la distance y est imprécise) ; la face intérieure, cachée, est retirée au maillage.
		const d = cloud.distance(p);
		// (Le max lissé à trois termes « mangerait » une coque fine : la face intérieure est nette.)
		let f = Math.max(smax([d - volume, edge - y], 0.012), -(d + 0.01));
		if (long) {
			// Chignon haut, légèrement en arrière.
			const bun = ellipsoid(p, [0, top + 0.035, cz - 0.03], [0.046, 0.04, 0.046]);
			f = smin(f, bun, 0.015);
		}
		return f;
	};
	return {
		field,
		box: {
			min: [Math.min(...xs) - 0.03, eyeY - 0.12, back - 0.05],
			max: [Math.max(...xs) + 0.03, top + 0.1, Math.max(...zs) + 0.03]
		},
		cell: 0.005,
		skinFrom: (p) => cloud.nearest(p),
		body,
		keep: (p) => cloud.distance(p) > -0.004
	};
}

function smoothstepN(a: number, b: number, x: number): number {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
}

/** Ne garde que les triangles dont un sommet au moins est gardé. */
function keepPart(surface: Surface, keep: (p: V3) => boolean): Surface {
	const kept = surface.positions.map(keep);
	const remap = new Map<number, number>();
	const positions: V3[] = [];
	const triangles: number[] = [];
	for (let t = 0; t < surface.triangles.length; t += 3) {
		const tri = surface.triangles.slice(t, t + 3);
		if (!tri.some((v) => kept[v])) continue;
		for (const v of tri) {
			if (!remap.has(v)) {
				remap.set(v, positions.length);
				positions.push(surface.positions[v]);
			}
			triangles.push(remap.get(v)!);
		}
	}
	return { positions, triangles };
}

/** Maille une forme, recopie les poids de peau du corps, couleur par sommet. */
function sdfMesh(
	name: string,
	piece: SdfPiece,
	color: (p: V3) => number,
	roughness: number
): THREE.SkinnedMesh {
	const raw = surfaceNets(piece.field, piece.box, piece.cell);
	const surface = piece.keep ? keepPart(raw, piece.keep) : raw;
	const n = surface.positions.length;
	const position = new Float32Array(n * 3);
	const normal = new Float32Array(n * 3);
	const colors = new Uint8Array(n * 4);
	const index = new Uint8Array(n * 4);
	const weight = new Float32Array(n * 4);
	// Couleurs par sommet : glTF les veut en linéaire (la couleur « écran » est en sRGB).
	const tint = new THREE.Color();
	surface.positions.forEach((p, i) => {
		position.set(p, i * 3);
		normal.set(gradient(piece.field, p), i * 3);
		tint.setHex(color(p));
		const lin = [tint.r, tint.g, tint.b].map((v) => Math.round(v * 255));
		colors.set([...lin, 255], i * 4);
		const from = piece.skinFrom(p);
		for (let j = 0; j < 4; j++) {
			index[i * 4 + j] = piece.body.skinIndex[from * 4 + j];
			weight[i * 4 + j] = piece.body.skinWeight[from * 4 + j];
		}
	});
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
	geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
	geo.setAttribute('color', new THREE.BufferAttribute(colors, 4, true));
	setSkin(geo, index, weight);
	geo.setIndex(surface.triangles);
	const mesh = new THREE.SkinnedMesh(
		geo,
		new THREE.MeshStandardMaterial({ name, vertexColors: true, roughness })
	);
	mesh.name = name;
	console.log(`  ${name} : ${n} sommets`);
	return mesh;
}

// ---------------------------------------------------------------------------------------------
// Lancement
// ---------------------------------------------------------------------------------------------

for (const sex of only ? [only as Sex] : (['femme', 'homme'] as Sex[])) {
	const glb = await buildCharacter(sex, CHARACTERS[sex]);
	const out = outFile ?? resolve(here, `../static/3d/avatar-${sex}.glb`);
	mkdirSync(dirname(out), { recursive: true });
	writeFileSync(out, glb);
	console.log(`✔ ${out} (${(glb.length / 1024).toFixed(0)} Ko)`);
}
