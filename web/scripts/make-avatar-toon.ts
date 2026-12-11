/**
 * Avatar stylisé (« jouet en vinyle ») fabriqué entièrement par le code, sans modèle source :
 * des formes simples (ellipsoïdes, cônes arrondis) posées sur les os de `viewer/skeleton.ts`,
 * fondues entre elles, puis transformées en maillage.
 *
 * Lancement : cd web && npm run make:avatar-toon [-- --out <fichier.glb>]
 * (par défaut : static/3d/avatar.glb).
 *
 * Pourquoi ainsi :
 * - les proportions restent celles de notre squelette : les 148 animations (appuis au sol,
 *   mains sur la chaise…) restent justes, et les angles articulaires restent lisibles ;
 * - aucune licence à respecter : c'est notre propre design.
 *
 * Étapes :
 * 1. le corps est décrit par une « fonction de distance signée » (SDF) : pour chaque point de
 *    l'espace, la distance à la surface (négative à l'intérieur). Les formes se fondent par
 *    un minimum « lissé » (smin), ce qui donne les raccords arrondis d'un jouet ;
 * 2. le tee-shirt et le short sont des « coques » 5 mm au-dessus du corps, coupées par des
 *    plans (bas du tee-shirt, manches, encolure, bas du short) ;
 * 3. chaque surface devient un maillage (« surface nets » sur une grille de ~1 cm, puis chaque
 *    sommet est reprojeté exactement sur la surface) ;
 * 4. poids de peau : chaque sommet suit les os des formes les plus proches (fondu doux aux
 *    articulations) ; couleurs par sommet (peau, tee-shirt, short, yeux).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createBones } from '#lib/viewer/mannequin.ts';
import { BONES } from '#lib/viewer/skeleton.ts';

// ---------------------------------------------------------------------------------------------
// Réglages
// ---------------------------------------------------------------------------------------------

/** Couleurs (aucune n'est l'orange réservé au matériel). */
const COLORS = {
	skin: 0xd8d0c4, // gris clair chaud (mannequin)
	shirt: 0x1f6f8b, // bleu de l'app
	shorts: 0x2f3e46, // ardoise
	eyes: 0x263238
};
/** Épaisseur des vêtements au-dessus du corps (m). */
const CLOTH = 0.009;
/** Épaisseur du short sous le tee-shirt (doit rester sous CLOTH_SHIRT). */
const CLOTH_UNDER = 0.004;
/** Le tee-shirt est un peu plus épais : il passe par-dessus le short à la taille. */
const CLOTH_SHIRT = 0.008;
/** Surépaisseur des ourlets (m). */
const HEM = 0.007;

// ---------------------------------------------------------------------------------------------
// Petites fonctions de distance (formules classiques d'Inigo Quilez)
// ---------------------------------------------------------------------------------------------

type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.sqrt(dot(a, a));

/** Ellipsoïde (distance approchée, très bonne près de la surface). */
function ellipsoid(p: V3, c: V3, r: V3): number {
	const q = sub(p, c);
	const k0 = len([q[0] / r[0], q[1] / r[1], q[2] / r[2]]);
	const k1 = len([q[0] / (r[0] * r[0]), q[1] / (r[1] * r[1]), q[2] / (r[2] * r[2])]);
	return k1 === 0 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
}

/** Cône arrondi de a (rayon r1) à b (rayon r2) : un membre qui s'affine. */
function roundCone(p: V3, a: V3, b: V3, r1: number, r2: number): number {
	const ba = sub(b, a);
	const l2 = dot(ba, ba);
	const rr = r1 - r2;
	const a2 = l2 - rr * rr;
	const il2 = 1 / l2;
	const pa = sub(p, a);
	const y = dot(pa, ba);
	const z = y - l2;
	const xv: V3 = [pa[0] * l2 - ba[0] * y, pa[1] * l2 - ba[1] * y, pa[2] * l2 - ba[2] * y];
	const x2 = dot(xv, xv);
	const y2 = y * y * l2;
	const z2 = z * z * l2;
	const k = Math.sign(rr) * rr * rr * x2;
	if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
	if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
	return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

/** Minimum lissé : fond deux formes avec un congé de rayon ~k. */
function smin(a: number, b: number, k: number): number {
	if (k <= 0) return Math.min(a, b);
	const h = Math.max(k - Math.abs(a - b), 0) / k;
	return Math.min(a, b) - h * h * k * 0.25;
}
const smoothstep = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------------------------------------
// Les formes du personnage, posées sur nos articulations (pose de repos)
// ---------------------------------------------------------------------------------------------

/** Positions (monde) de nos articulations au repos. */
const joint = new Map<string, V3>();
for (const def of BONES) {
	const parent = def.parent ? joint.get(def.parent)! : ([0, 0, 0] as V3);
	joint.set(def.name, [
		parent[0] + def.offset[0],
		parent[1] + def.offset[1],
		parent[2] + def.offset[2]
	]);
}

/** Os « porteurs » d'une forme ; `torso` est réparti ensuite entre bassin et vertèbres. */
type Tag =
	| 'torso'
	| 'neck'
	| 'head'
	| `${'deltoid' | 'upperarm' | 'lowerarm' | 'hand' | 'thigh' | 'calf' | 'foot'}_${'l' | 'r'}`;

interface Shape {
	tag: Tag;
	/** Groupe de fusion : les membres ne se fondent au tronc qu'à leur racine. */
	group: 'trunk' | 'arm_l' | 'arm_r' | 'leg_l' | 'leg_r';
	/** Congé avec les formes précédentes du même groupe. */
	k: number;
	sdf: (p: V3) => number;
}

const shapes: Shape[] = [
	// Tronc : cage thoracique, ventre, bassin, ligne des épaules, cou, tête.
	{
		tag: 'torso',
		group: 'trunk',
		k: 0,
		sdf: (p) => ellipsoid(p, [0, 0.93, -0.005], [0.145, 0.11, 0.1])
	},
	{
		tag: 'torso',
		group: 'trunk',
		k: 0.06,
		sdf: (p) => ellipsoid(p, [0, 1.1, 0.005], [0.122, 0.14, 0.088])
	},
	{
		tag: 'torso',
		group: 'trunk',
		k: 0.06,
		sdf: (p) => ellipsoid(p, [0, 1.275, 0], [0.14, 0.15, 0.098])
	},
	{
		tag: 'torso',
		group: 'trunk',
		k: 0.05,
		sdf: (p) => roundCone(p, [-0.12, 1.38, -0.012], [0.12, 1.38, -0.012], 0.045, 0.045)
	},
	{
		tag: 'neck',
		group: 'trunk',
		k: 0.04,
		sdf: (p) => roundCone(p, [0, 1.4, -0.008], [0, 1.6, 0], 0.053, 0.048)
	},
	{
		tag: 'head',
		group: 'trunk',
		k: 0.035,
		sdf: (p) => ellipsoid(p, [0, 1.665, 0.008], [0.1, 0.122, 0.104])
	},
	{
		tag: 'head',
		group: 'trunk',
		k: 0.035,
		sdf: (p) => ellipsoid(p, [0, 1.6, 0.03], [0.07, 0.06, 0.07])
	},
	{
		tag: 'head',
		group: 'trunk',
		k: 0.012,
		sdf: (p) => ellipsoid(p, [0, 1.645, 0.103], [0.014, 0.022, 0.016])
	},
	...(['l', 'r'] as const).flatMap((s): Shape[] => {
		const m = s === 'l' ? 1 : -1;
		const X = (p: V3): V3 => [p[0] * m, p[1], p[2]]; // côté droit = miroir
		const arm = `arm_${s}` as const;
		const leg = `leg_${s}` as const;
		return [
			// Oreille.
			{
				tag: 'head',
				group: 'trunk',
				k: 0.012,
				sdf: (p) => ellipsoid(X(p), [0.09, 1.65, -0.005], [0.016, 0.03, 0.022])
			},
			// Moignon de l'épaule.
			{
				tag: `deltoid_${s}`,
				group: 'trunk',
				k: 0.04,
				sdf: (p) => ellipsoid(X(p), [0.168, 1.375, 0], [0.045, 0.05, 0.048])
			},
			// Bras, avant-bras.
			{
				tag: `upperarm_${s}`,
				group: arm,
				k: 0,
				sdf: (p) => roundCone(X(p), [0.184, 1.37, 0], [0.2, 1.12, 0], 0.05, 0.041)
			},
			{
				tag: `lowerarm_${s}`,
				group: arm,
				k: 0.02,
				sdf: (p) => roundCone(X(p), [0.2, 1.12, 0], [0.2, 0.885, 0], 0.042, 0.031)
			},
			// Main en « moufle » (paume vers l'arrière, pouce vers l'intérieur).
			{
				tag: `hand_${s}`,
				group: arm,
				k: 0.015,
				sdf: (p) => ellipsoid(X(p), [0.212, 0.815, 0], [0.034, 0.058, 0.021])
			},
			{
				tag: `hand_${s}`,
				group: arm,
				k: 0.02,
				sdf: (p) => ellipsoid(X(p), [0.212, 0.75, 0.002], [0.031, 0.042, 0.018])
			},
			{
				tag: `hand_${s}`,
				group: arm,
				k: 0.008,
				sdf: (p) => roundCone(X(p), [0.188, 0.84, 0.006], [0.176, 0.787, 0.018], 0.0125, 0.011)
			},
			// Cuisse, jambe, mollet, pied.
			{
				tag: `thigh_${s}`,
				group: leg,
				k: 0,
				sdf: (p) => roundCone(X(p), [0.09, 0.93, 0], [0.09, 0.48, 0], 0.068, 0.05)
			},
			{
				tag: `calf_${s}`,
				group: leg,
				k: 0.025,
				sdf: (p) => roundCone(X(p), [0.09, 0.48, 0], [0.09, 0.1, 0], 0.053, 0.036)
			},
			{
				tag: `calf_${s}`,
				group: leg,
				k: 0.03,
				sdf: (p) => ellipsoid(X(p), [0.09, 0.35, -0.018], [0.047, 0.09, 0.047])
			},
			{
				tag: `foot_${s}`,
				group: leg,
				k: 0.03,
				sdf: (p) => roundCone(X(p), [0.09, 0.045, -0.04], [0.09, 0.035, 0.15], 0.045, 0.035)
			}
		];
	})
];

/** Congé entre un membre et le tronc : seulement près de sa racine (épaule, aine). */
function rootBlend(group: Shape['group'], p: V3): number {
	if (group.startsWith('arm')) return 0.035 * smoothstep(1.22, 1.33, p[1]);
	if (group.startsWith('leg')) return 0.05 * smoothstep(0.8, 0.9, p[1]);
	return 0;
}

type Group = Shape['group'];
const GROUPS: Group[] = ['trunk', 'arm_l', 'arm_r', 'leg_l', 'leg_r'];

/** Distance à un groupe de formes (fondues entre elles). */
function groupDistance(group: Group, p: V3): number {
	let d = Infinity;
	for (const s of shapes)
		if (s.group === group) d = d === Infinity ? s.sdf(p) : smin(d, s.sdf(p), s.k);
	return d;
}

/** Corps entier (sert à cacher ce qui est sous les vêtements, à poser les yeux). */
function fullBody(p: V3): number {
	let d = groupDistance('trunk', p);
	for (const g of GROUPS.slice(1)) d = smin(d, groupDistance(g, p), rootBlend(g, p));
	return d;
}

/** Tronc et jambes, sans les bras (base du short : les mains qui pendent n'y touchent pas). */
function noArms(p: V3): number {
	let d = groupDistance('trunk', p);
	for (const g of ['leg_l', 'leg_r'] as const) d = smin(d, groupDistance(g, p), rootBlend(g, p));
	return d;
}

/** Maximum lissé (bords arrondis). */
function smax(values: number[], k: number): number {
	return -values.map((v) => -v).reduce((a, b) => smin(a, b, k));
}

/**
 * Ourlet : le tissu s'épaissit près d'un bord (bourrelet arrondi, style dessin animé ; évite
 * aussi un bord plus fin que la grille, qui serait déchiqueté). `edge` : distance signée au
 * bord (négative dans le vêtement).
 */
function hem(edge: number): number {
	return HEM * smoothstep(-0.018, 0, edge);
}

/*
 * Vêtements : « coques » au-dessus du corps, gardées dans leur zone. Convention : une coupe
 * positive = hors du vêtement. Le tee-shirt est en trois morceaux (buste, deux manches) et
 * chaque morceau n'enveloppe que SON groupe de formes : pas de toile tendue sous l'aisselle.
 */
function shirtTorso(p: V3): number {
	const bottom = 0.95 - p[1]; // recouvre le haut du short
	// Encolure ronde : cylindre autour du cou, seulement au-dessus de la poitrine.
	const collar = smin(0.068 - Math.hypot(p[0], p[2] + 0.004), p[1] - 1.34, 0.015);
	const top = p[1] - 1.49; // au-dessus des épaules, sous le menton
	const cloth = noArms(p) - CLOTH_SHIRT - hem(Math.max(bottom, collar));
	// Bord du col bien arrondi : un angle vif tombe entre les points de la grille et s'effrange.
	return Math.max(smax([smax([cloth, bottom], 0.01), collar], 0.035), top);
}

function sleeve(side: 'l' | 'r', p: V3): number {
	const m = side === 'l' ? 1 : -1;
	const shoulder: V3 = [0.184 * m, 1.37, 0];
	const axis: V3 = [0.016 * m, -0.25, 0];
	const along = dot(sub(p, shoulder), axis) / len(axis);
	const end = along - 0.12;
	const start = -along - 0.06; // l'intérieur de l'épaule, caché par le buste
	return smax([groupDistance(`arm_${side}`, p) - CLOTH_SHIRT - hem(end), end, start], 0.006);
}

function shorts(p: V3): number {
	// Ourlet seulement en bas : la taille est cachée sous le tee-shirt.
	const top = p[1] - 1.0;
	const bottom = 0.68 - p[1];
	// Épais à l'entrejambe (la peau des cuisses ressort en flexion de hanche), fin sous le
	// tee-shirt (sinon il le traverse quand le dos se cambre).
	const thickness = CLOTH + (CLOTH_UNDER - CLOTH) * smoothstep(0.88, 0.95, p[1]);
	return smax([noArms(p) - thickness - hem(bottom), top, bottom], 0.006);
}

/** Tout le tee-shirt (pour cacher le corps dessous). */
const shirtAll = (p: V3) => Math.min(shirtTorso(p), sleeve('l', p), sleeve('r', p));

// ---------------------------------------------------------------------------------------------
// Maillage : « surface nets » + reprojection sur la surface exacte
// ---------------------------------------------------------------------------------------------

interface Box {
	min: V3;
	max: V3;
}
interface Surface {
	positions: V3[];
	triangles: number[];
}

function gradient(f: (p: V3) => number, p: V3): V3 {
	const h = 1e-4;
	const g: V3 = [
		f([p[0] + h, p[1], p[2]]) - f([p[0] - h, p[1], p[2]]),
		f([p[0], p[1] + h, p[2]]) - f([p[0], p[1] - h, p[2]]),
		f([p[0], p[1], p[2] + h]) - f([p[0], p[1], p[2] - h])
	];
	const l = len(g) || 1;
	return [g[0] / l, g[1] / l, g[2] / l];
}

/**
 * Surface nets : la fonction est évaluée sur une grille ; un sommet par cellule traversée par
 * la surface, une face par arête de la grille coupée. Puis chaque sommet est reprojeté sur la
 * surface exacte (pas d'escaliers) et chaque triangle orienté vers l'extérieur.
 */
function surfaceNets(f: (p: V3) => number, box: Box, cell: number): Surface {
	const N = box.min.map((m, i) => Math.ceil((box.max[i] - m) / cell) + 1) as V3;
	const point = (i: number, j: number, k: number): V3 => [
		box.min[0] + i * cell,
		box.min[1] + j * cell,
		box.min[2] + k * cell
	];
	const id = (i: number, j: number, k: number) => i + N[0] * (j + N[1] * k);
	const F = new Float32Array(N[0] * N[1] * N[2]);
	for (let k = 0; k < N[2]; k++)
		for (let j = 0; j < N[1]; j++)
			for (let i = 0; i < N[0]; i++) F[id(i, j, k)] = f(point(i, j, k));
	const cellVertex = new Map<number, number>();
	const positions: V3[] = [];
	for (let k = 0; k < N[2] - 1; k++)
		for (let j = 0; j < N[1] - 1; j++)
			for (let i = 0; i < N[0] - 1; i++) {
				const corner = (c: number) => F[id(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))];
				let inside = 0;
				for (let c = 0; c < 8; c++) if (corner(c) < 0) inside++;
				if (inside === 0 || inside === 8) continue;
				const acc: V3 = [0, 0, 0];
				let n = 0;
				for (let c = 0; c < 8; c++)
					for (const bit of [1, 2, 4]) {
						if (c & bit) continue;
						const a = corner(c);
						const b = corner(c | bit);
						if (a < 0 === b < 0) continue;
						const pa = point(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1));
						pa[bit === 1 ? 0 : bit === 2 ? 1 : 2] += (a / (a - b)) * cell;
						acc[0] += pa[0];
						acc[1] += pa[1];
						acc[2] += pa[2];
						n++;
					}
				cellVertex.set(id(i, j, k), positions.length);
				positions.push([acc[0] / n, acc[1] / n, acc[2] / n]);
			}
	const triangles: number[] = [];
	const quad = (cells: V3[]) => {
		const v = cells.map(([a, b, c]) => cellVertex.get(id(a, b, c)));
		if (v.some((x) => x === undefined)) return;
		const [a, b, c, d] = v as number[];
		triangles.push(a, b, c, a, c, d);
	};
	for (let k = 1; k < N[2] - 1; k++)
		for (let j = 1; j < N[1] - 1; j++)
			for (let i = 1; i < N[0] - 1; i++) {
				const here = F[id(i, j, k)] < 0;
				if (here !== F[id(i + 1, j, k)] < 0)
					quad([
						[i, j - 1, k - 1],
						[i, j, k - 1],
						[i, j, k],
						[i, j - 1, k]
					]);
				if (here !== F[id(i, j + 1, k)] < 0)
					quad([
						[i - 1, j, k - 1],
						[i, j, k - 1],
						[i, j, k],
						[i - 1, j, k]
					]);
				if (here !== F[id(i, j, k + 1)] < 0)
					quad([
						[i - 1, j - 1, k],
						[i, j - 1, k],
						[i, j, k],
						[i - 1, j, k]
					]);
			}
	for (const p of positions)
		for (let step = 0; step < 3; step++) {
			const d = f(p);
			const g = gradient(f, p);
			p[0] -= d * g[0];
			p[1] -= d * g[1];
			p[2] -= d * g[2];
		}
	for (let t = 0; t < triangles.length; t += 3) {
		const [a, b, c] = [
			positions[triangles[t]],
			positions[triangles[t + 1]],
			positions[triangles[t + 2]]
		];
		const e1 = sub(b, a);
		const e2 = sub(c, a);
		const n: V3 = [
			e1[1] * e2[2] - e1[2] * e2[1],
			e1[2] * e2[0] - e1[0] * e2[2],
			e1[0] * e2[1] - e1[1] * e2[0]
		];
		const centre: V3 = [
			(a[0] + b[0] + c[0]) / 3,
			(a[1] + b[1] + c[1]) / 3,
			(a[2] + b[2] + c[2]) / 3
		];
		if (dot(n, gradient(f, centre)) < 0)
			[triangles[t + 1], triangles[t + 2]] = [triangles[t + 2], triangles[t + 1]];
	}
	return { positions, triangles };
}

// ---------------------------------------------------------------------------------------------
// Assemblage : morceaux du corps (sans ce qui est caché sous les vêtements), vêtements, yeux
// ---------------------------------------------------------------------------------------------

const boneIndex = new Map(BONES.map((b, i) => [b.name, i]));
const spineY = ['spine_01', 'spine_02', 'spine_03'].map((n) => joint.get(n)![1]);

/** Poids de peau d'un point : formes autorisées les plus proches, réparties sur nos os. */
function skin(p: V3, allowed: (tag: Tag) => boolean): [number, number][] {
	const each = shapes.map((s) => (allowed(s.tag) ? s.sdf(p) : Infinity));
	const dmin = Math.min(...each);
	const acc = new Map<string, number>();
	const add = (bone: string, w: number) => acc.set(bone, (acc.get(bone) ?? 0) + w);
	each.forEach((d, i) => {
		const w = Math.exp(-(d - dmin) / 0.012);
		if (!(w > 1e-3)) return;
		const tag = shapes[i].tag;
		const side = tag.endsWith('_l') ? 'l' : 'r';
		if (tag === 'torso') {
			// Tronc : bassin / vertèbres selon la hauteur, haut des épaules vers la clavicule.
			const k = spineY.map((y) => smoothstep(y - 0.05, y + 0.05, p[1]));
			const clav = smoothstep(0.05, 0.13, Math.abs(p[0])) * smoothstep(1.3, 1.37, p[1]);
			add('pelvis', w * (1 - k[0]));
			add('spine_01', w * (k[0] - k[1]));
			add('spine_02', w * (k[1] - k[2]));
			add('spine_03', w * k[2] * (1 - clav));
			add(`clavicle_${p[0] >= 0 ? 'l' : 'r'}`, w * k[2] * clav);
		} else if (tag === 'neck') {
			const k = smoothstep(1.43, 1.49, p[1]);
			add('spine_03', w * (1 - k));
			add('neck_01', w * k);
		} else if (tag === 'head') add('head', w);
		else if (tag.startsWith('deltoid')) {
			add(`upperarm_${side}`, w * 0.7);
			add(`clavicle_${side}`, w * 0.3);
		} else if (tag.startsWith('foot')) {
			const toe = smoothstep(0.1, 0.13, p[2]);
			add(`foot_${side}`, w * (1 - toe));
			add(`ball_${side}`, w * toe);
		} else add(tag, w);
	});
	const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4);
	const norm = top.reduce((s, [, w]) => s + w, 0);
	return top.map(([bone, w]) => [boneIndex.get(bone)!, w / norm]);
}

const out = {
	position: [] as number[],
	normal: [] as number[],
	skinIndex: [] as number[],
	skinWeight: [] as number[],
	index: [] as number[],
	groups: [] as { start: number; count: number; material: number }[]
};
/** Une matière par couleur. */
const PALETTE = [COLORS.skin, COLORS.shirt, COLORS.shorts, COLORS.eyes];

interface Piece {
	field: (p: V3) => number;
	box: Box;
	cell: number;
	color: number;
	/** Formes dont les os peuvent porter ce morceau. */
	bones: (tag: Tag) => boolean;
	/** Garder un sommet (le corps sous les vêtements est retiré). */
	keep?: (p: V3) => boolean;
}

function addPiece(
	piece: Piece,
	surface = surfaceNets(piece.field, piece.box, piece.cell),
	normalOf?: (p: V3) => V3
) {
	// Un triangle est gardé dès qu'un de ses sommets l'est : le bord découpé déborde un peu sous
	// le corps ou le tissu (invisible) au lieu de laisser des dents de scie et des trous.
	const kept = surface.positions.map((p) => !piece.keep || piece.keep(p));
	const triangles: number[] = [];
	for (let t = 0; t < surface.triangles.length; t += 3) {
		const tri = surface.triangles.slice(t, t + 3);
		if (tri.some((v) => kept[v])) triangles.push(...tri);
	}
	const base = out.position.length / 3;
	const remap = new Map<number, number>();
	for (const i of triangles) {
		if (remap.has(i)) continue;
		const p = surface.positions[i];
		remap.set(i, base + remap.size);
		out.position.push(...p);
		out.normal.push(...(normalOf ?? ((q: V3) => gradient(piece.field, q)))(p));
		const w = skin(p, piece.bones);
		for (let j = 0; j < 4; j++) {
			out.skinIndex.push(w[j]?.[0] ?? 0);
			out.skinWeight.push(w[j]?.[1] ?? 0);
		}
	}
	const start = out.index.length;
	for (const v of triangles) out.index.push(remap.get(v)!);
	out.groups.push({
		start,
		count: out.index.length - start,
		material: PALETTE.indexOf(piece.color)
	});
	if (process.env.DEBUG) console.log(`  morceau : ${remap.size} sommets`);
}

/*
 * Vêtement creux : le tissu plein est vidé à HOLLOW sous la peau. Le bord découpé (col, manche,
 * ourlet) descend ainsi en paroi lisse jusque dans le corps, où il est caché ; seule la face
 * intérieure (profonde) est retirée. Retirer le bord au ras de la peau laissait des dents de scie.
 */
const HOLLOW = 0.02;
const HOLLOW_KEEP = 0.012;
const hollow = (cloth: number, body: number) => Math.max(cloth, -body - HOLLOW);

const uncovered = (p: V3) => shirtAll(p) > -0.005 && shorts(p) > -0.005;
const mirrorBox = (b: Box, side: 'l' | 'r'): Box =>
	side === 'l' ? b : { min: [-b.max[0], b.min[1], b.min[2]], max: [-b.min[0], b.max[1], b.max[2]] };
const ARM_BOX: Box = { min: [0.115, 0.67, -0.075], max: [0.27, 1.45, 0.075] };
const LEG_BOX: Box = { min: [-0.005, -0.012, -0.11], max: [0.185, 0.99, 0.22] };

// Corps : tronc et tête, puis chaque bras et chaque jambe, maillés séparément.
addPiece({
	field: (p) => groupDistance('trunk', p),
	box: { min: [-0.25, 0.8, -0.15], max: [0.25, 1.8, 0.16] },
	cell: 0.008,
	color: COLORS.skin,
	bones: (t) => /^(torso|neck|head|deltoid)/.test(t),
	keep: uncovered
});
for (const s of ['l', 'r'] as const) {
	addPiece({
		field: (p) => groupDistance(`arm_${s}`, p),
		box: mirrorBox(ARM_BOX, s),
		cell: 0.007,
		color: COLORS.skin,
		bones: (t) => t.endsWith(`_${s}`) && /^(upperarm|lowerarm|hand)/.test(t),
		keep: uncovered
	});
	addPiece({
		field: (p) => groupDistance(`leg_${s}`, p),
		box: mirrorBox(LEG_BOX, s),
		cell: 0.0088,
		color: COLORS.skin,
		bones: (t) => t.endsWith(`_${s}`) && /^(thigh|calf|foot)/.test(t),
		keep: uncovered
	});
	addPiece({
		field: (p) => hollow(sleeve(s, p), groupDistance(`arm_${s}`, p)),
		box: mirrorBox({ min: [0.115, 1.2, -0.075], max: [0.26, 1.45, 0.075] }, s),
		cell: 0.0075,
		color: COLORS.shirt,
		bones: (t) => t === `upperarm_${s}` || t === `deltoid_${s}`,
		keep: (p) => groupDistance(`arm_${s}`, p) > -HOLLOW_KEEP
	});
}
// Vêtements : buste du tee-shirt, short.
addPiece({
	field: (p) => hollow(shirtTorso(p), noArms(p)),
	box: { min: [-0.25, 0.9, -0.15], max: [0.25, 1.56, 0.16] },
	cell: 0.007,
	color: COLORS.shirt,
	bones: (t) => /^(torso|neck|deltoid)/.test(t),
	keep: (p) => noArms(p) > -HOLLOW_KEEP
});
addPiece({
	field: (p) => hollow(shorts(p), noArms(p)),
	box: { min: [-0.2, 0.62, -0.14], max: [0.2, 1.06, 0.15] },
	cell: 0.0088,
	color: COLORS.shorts,
	bones: (t) => /^(torso|thigh)/.test(t),
	keep: (p) => noArms(p) > -HOLLOW_KEEP
});

// Yeux : deux petites pastilles sombres posées sur le visage.
for (const m of [1, -1]) {
	const eye = new THREE.SphereGeometry(0.013, 16, 10);
	eye.scale(1, 1.25, 0.45);
	// Point de surface du visage devant l'œil (marche le long de −Z depuis l'avant).
	const p: V3 = [0.034 * m, 1.672, 0.2];
	for (let d = fullBody(p); d > 0.0005; d = fullBody(p)) p[2] -= Math.max(0.0005, d);
	const n = gradient(fullBody, p);
	eye.lookAt(new THREE.Vector3(...n));
	eye.translate(p[0] - n[0] * 0.002, p[1] - n[1] * 0.002, p[2] - n[2] * 0.002);
	const pos = eye.getAttribute('position');
	addPiece(
		{
			field: fullBody,
			box: { min: p, max: p },
			cell: 1,
			color: COLORS.eyes,
			bones: (t) => t === 'head'
		},
		{
			positions: Array.from({ length: pos.count }, (_, i): V3 => [
				pos.getX(i),
				pos.getY(i),
				pos.getZ(i)
			]),
			triangles: [...eye.getIndex()!.array]
		},
		(q) => {
			const v = new THREE.Vector3(...q).sub(new THREE.Vector3(...p)).normalize();
			return [v.x, v.y, v.z];
		}
	);
}

// ---------------------------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------------------------

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute(out.position, 3));
geometry.setAttribute('normal', new THREE.Float32BufferAttribute(out.normal, 3));
// Os et poids sur un octet (glTF standard : poids « normalisés » 0–255) : fichier plus léger.
// Les poids arrondis sont recalés pour que leur somme fasse exactement 255.
const weights = new Uint8Array(out.skinWeight.length);
for (let v = 0; v < weights.length; v += 4) {
	const w = out.skinWeight.slice(v, v + 4);
	const total = w.reduce((a, b) => a + b, 0) || 1;
	let rest = 255;
	for (let j = 1; j < 4; j++) rest -= weights[v + j] = Math.round((w[j] / total) * 255);
	weights[v] = rest; // le premier poids est le plus fort : il absorbe l'arrondi
}
geometry.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(out.skinIndex, 4));
geometry.setAttribute('skinWeight', new THREE.Uint8BufferAttribute(weights, 4, true));
geometry.setIndex(out.index);
for (const g of out.groups) geometry.addGroup(g.start, g.count, g.material);

const material = PALETTE.map(
	(color, i) =>
		new THREE.MeshStandardMaterial({
			name: ['peau', 'tee-shirt', 'short', 'yeux'][i],
			color,
			roughness: i === 3 ? 0.3 : 0.6,
			metalness: 0
		})
);
const mesh = new THREE.SkinnedMesh(geometry, material);
mesh.name = 'avatar';
const bones = createBones();
const scene = new THREE.Scene();
scene.add(bones.get('root')!, mesh);
scene.updateMatrixWorld(true);
mesh.bind(new THREE.Skeleton(BONES.map((b) => bones.get(b.name)!)));

const box = new THREE.Box3().setFromBufferAttribute(
	geometry.getAttribute('position') as THREE.BufferAttribute
);
console.log(
	`Sommets ${out.position.length / 3}, triangles ${out.index.length / 3}, ` +
		`hauteur ${(box.max.y - box.min.y).toFixed(3)} m (pieds à ${box.min.y.toFixed(3)} m)`
);

class NodeFileReader {
	result: ArrayBuffer | string | null = null;
	onload: (() => void) | null = null;
	onloadend: (() => void) | null = null;
	readAsArrayBuffer(blob: Blob): void {
		void blob.arrayBuffer().then((buf) => this.finish(buf));
	}
	readAsDataURL(blob: Blob): void {
		void blob.arrayBuffer().then((buf) => {
			this.finish(`data:${blob.type};base64,${Buffer.from(buf).toString('base64')}`);
		});
	}
	private finish(result: ArrayBuffer | string): void {
		this.result = result;
		this.onload?.();
		this.onloadend?.();
	}
}
(globalThis as unknown as { FileReader: unknown }).FileReader = NodeFileReader;

const result = (await new GLTFExporter().parseAsync(scene, {
	binary: true,
	trs: true
})) as ArrayBuffer;
const outArg = process.argv.indexOf('--out');
const here = dirname(fileURLToPath(import.meta.url));
const outFile =
	outArg > 0 ? resolve(process.argv[outArg + 1]) : resolve(here, '../static/3d/avatar.glb');
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, Buffer.from(result));
console.log(`✔ ${outFile} (${(result.byteLength / 1024).toFixed(0)} Ko)`);
