/**
 * Fabrique l'avatar définitif (`static/3d/avatar.glb`) à partir des données libres de
 * MakeHuman (licence CC0 : corps de base, morphologies, squelette et poids — le logiciel
 * MakeHuman lui-même, sous AGPL, n'est ni utilisé ni livré).
 *
 * Lancement (outil ponctuel, le fichier produit est commité) :
 *   git clone --depth 1 https://github.com/makehumancommunity/makehuman <dossier>
 *   cd web && node scripts/make-avatar.ts <dossier>
 * Version des données utilisée : commit a8bc2d54ff0ac92e78ff71431b1023eda42bf482.
 *
 * Étapes :
 * 1. corps de base + morphologie « mannequin » : androgyne (50 % / 50 %), jeune adulte, très
 *    musclé, peu de graisse ;
 * 2. CALAGE sur notre squelette (viewer/skeleton.ts) : chaque segment du corps est déplacé,
 *    tourné et étiré pour que ses articulations tombent exactement sur les nôtres, bras le
 *    long du corps, paumes vers l'arrière (pose de repos du mannequin). Les 148 animations,
 *    calculées sur ce squelette, restent donc justes (appuis au sol, mains sur la chaise…) ;
 * 3. poids de peau : ceux de MakeHuman (163 os) regroupés sur nos 23 os ; le tronc est
 *    réparti entre nos 4 os de colonne selon la hauteur (nos vertèbres ne sont pas aux mêmes
 *    hauteurs que celles de MakeHuman) ;
 * 4. matière unie mate (charte 3D), export glTF binaire.
 */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createBones } from '#lib/viewer/mannequin.ts';
import { BONES } from '#lib/viewer/skeleton.ts';
import { addNormalTexture, bakeFiberNormalMap, encodePng } from './avatar-fibers.ts';

// ---------------------------------------------------------------------------------------------
// Réglages
// ---------------------------------------------------------------------------------------------

/** Morphologie (0 → 1, 0,5 = moyenne) : androgyne, musclé, sec. */
const MORPH = { gender: 0.5, muscle: 1, weight: 0.1 };
/**
 * Retouches locales (cibles MakeHuman, poids 0 → 1) : musculature dessinée (pectoraux, dos,
 * épaules, bras, jambes, abdominaux) et poitrine effacée, pour un corps « écorché lisse »
 * de mannequin plutôt qu'une personne. `{s}` = l puis r.
 */
const DETAILS: [string, number][] = [
	['torso/torso-muscle-pectoral-incr', 0.9],
	['torso/torso-muscle-dorsi-incr', 1],
	['torso/torso-vshape-incr', 0.5],
	['stomach/stomach-tone-incr', 1],
	['armslegs/{s}-upperarm-shoulder-muscle-incr', 0.5],
	['armslegs/{s}-upperarm-muscle-incr', 0.8],
	['armslegs/{s}-lowerarm-muscle-incr', 0.7],
	['armslegs/{s}-upperleg-muscle-incr', 0.8],
	['armslegs/{s}-lowerleg-muscle-incr', 0.4],
	['armslegs/{s}-upperarm-fat-decr', 0.6],
	['armslegs/{s}-lowerarm-fat-decr', 0.6],
	['armslegs/{s}-upperleg-fat-decr', 0.6],
	['armslegs/{s}-lowerleg-fat-decr', 0.4],
	['breast/breast-point-decr', 1]
];
/**
 * Relief musculaire accentué (0 = tel quel) : les reliefs de taille moyenne (séparations entre
 * muscles) sont exagérés, comme sur un écorché ou un mannequin d'anatomie. Pas sur le visage,
 * les mains et les pieds.
 */
const RELIEF = 0.5;
/** Fibres musculaires (carte de normales) : taille de la texture et profondeur des stries. */
const FIBER_MAP_SIZE = 1024;
const FIBER_DEPTH = 0.45;
/** Couleur de la matière : blanc ivoire (style « écorché » en porcelaine). */
const BODY_COLOR = 0xe6e1d8;
/** Groupes de l'OBJ gardés : le corps et les yeux (globes lisses, sans iris : mannequin). */
const KEPT_GROUPS = new Set(['body', 'helper-l-eye', 'helper-r-eye']);
/** MakeHuman travaille en décimètres. */
const DM = 0.1;

// ---------------------------------------------------------------------------------------------
// Fichiers MakeHuman
// ---------------------------------------------------------------------------------------------

const here = dirname(fileURLToPath(import.meta.url));
const mhRoot = process.argv[2];
if (!mhRoot) {
	console.error('Usage : node scripts/make-avatar.ts <dossier du dépôt makehuman>');
	process.exit(1);
}
const data = (path: string) => resolve(mhRoot, 'makehuman/data', path);

interface Obj {
	positions: THREE.Vector3[];
	/** Triangles des groupes gardés (indices dans `positions`). */
	triangles: number[];
	/** Coordonnées de texture (u, v) du fichier, v vers le haut. */
	uvs: [number, number][];
	/** Pour chaque coin de `triangles`, l'indice de sa coordonnée de texture. */
	triangleUvs: number[];
}

function readObj(file: string): Obj {
	const positions: THREE.Vector3[] = [];
	const triangles: number[] = [];
	const uvs: [number, number][] = [];
	const triangleUvs: number[] = [];
	let group = '';
	for (const line of readFileSync(file, 'utf8').split('\n')) {
		if (line.startsWith('v ')) {
			const [x, y, z] = line.slice(2).trim().split(/\s+/).map(Number);
			positions.push(new THREE.Vector3(x, y, z));
		} else if (line.startsWith('vt ')) {
			const [u, v] = line.slice(3).trim().split(/\s+/).map(Number);
			uvs.push([u, v]);
		} else if (line.startsWith('g ')) {
			group = line.slice(2).trim();
		} else if (line.startsWith('f ') && KEPT_GROUPS.has(group)) {
			const corners = line.slice(2).trim().split(/\s+/);
			const idx = corners.map((t) => Number(t.split('/')[0]) - 1);
			const uv = corners.map((t) => Number(t.split('/')[1]) - 1);
			for (let i = 1; i + 1 < idx.length; i++) {
				triangles.push(idx[0], idx[i], idx[i + 1]);
				triangleUvs.push(uv[0], uv[i], uv[i + 1]);
			}
		}
	}
	return { positions, triangles, uvs, triangleUvs };
}

/** Applique un fichier `.target` (décalages de sommets) avec un poids. */
function applyTarget(positions: THREE.Vector3[], path: string, weight: number): void {
	if (weight === 0) return;
	for (const line of readFileSync(data(`targets/${path}`), 'utf8').split('\n')) {
		if (!line || line.startsWith('#')) continue;
		const [i, dx, dy, dz] = line.trim().split(/\s+/).map(Number);
		positions[i].x += dx * weight;
		positions[i].y += dy * weight;
		positions[i].z += dz * weight;
	}
}

/**
 * Poids d'un réglage MakeHuman à trois paliers (min / moyen / max) pour une valeur 0 → 1,
 * comme le fait MakeHuman (0,5 = 100 % « moyen »).
 */
function tiers(value: number, names: [string, string, string]): [string, number][] {
	const low = Math.max(0, 1 - 2 * value);
	const high = Math.max(0, 2 * value - 1);
	return (
		[
			[names[0], low],
			[names[1], 1 - low - high],
			[names[2], high]
		] as [string, number][]
	).filter(([, w]) => w > 1e-6);
}

function applyMorphology(positions: THREE.Vector3[]): void {
	const genders: [string, number][] = [
		['female', 1 - MORPH.gender],
		['male', MORPH.gender]
	];
	const muscles = tiers(MORPH.muscle, ['minmuscle', 'averagemuscle', 'maxmuscle']);
	const weights = tiers(MORPH.weight, ['minweight', 'averageweight', 'maxweight']);
	for (const [g, gw] of genders)
		for (const [m, mw] of muscles)
			for (const [w, ww] of weights)
				applyTarget(positions, `macrodetails/universal-${g}-young-${m}-${w}.target`, gw * mw * ww);
	// Poitrine (part « féminine » du corps) : la plus petite taille de MakeHuman.
	for (const [m, mw] of muscles)
		for (const [w, ww] of weights)
			applyTarget(
				positions,
				`breast/female-young-${m}-${w}-mincup-averagefirmness.target`,
				(1 - MORPH.gender) * mw * ww
			);
	for (const [path, weight] of DETAILS)
		for (const s of path.includes('{s}') ? ['l', 'r'] : [''])
			applyTarget(positions, `${path.replace('{s}', s)}.target`, weight);
	// Origines : moyenne des trois groupes de MakeHuman (visage le plus neutre possible).
	for (const race of ['african', 'asian', 'caucasian'])
		for (const [g, gw] of genders)
			applyTarget(positions, `macrodetails/${race}-${g}-young.target`, gw / 3);
}

interface MhSkeleton {
	bones: Record<string, { head: string; tail: string; parent: string | null }>;
	joints: Record<string, number[]>;
}

/** Position d'une articulation MakeHuman (moyenne de ses sommets repères), en mètres. */
function jointPositions(skel: MhSkeleton, positions: THREE.Vector3[]) {
	const joints = new Map<string, THREE.Vector3>();
	for (const [name, verts] of Object.entries(skel.joints)) {
		const p = new THREE.Vector3();
		for (const v of verts) p.add(positions[v]);
		joints.set(name, p.multiplyScalar(DM / verts.length));
	}
	const head = (bone: string) => joints.get(skel.bones[bone].head)!.clone();
	const tail = (bone: string) => joints.get(skel.bones[bone].tail)!.clone();
	return { head, tail };
}

// ---------------------------------------------------------------------------------------------
// Correspondance des os MakeHuman → nos os
// ---------------------------------------------------------------------------------------------

/** Os du tronc de MakeHuman : leur poids est réparti entre nos os de colonne par hauteur. */
const TORSO = /^(root|spine0[1-5]|pelvis\.[LR]|breast\.[LR])$/;

/** Os de MakeHuman → notre os (côté `l`/`r` remplacé), pour tout ce qui n'est pas le tronc. */
function ourBone(mh: string): string {
	const side = mh.endsWith('.L') ? 'l' : mh.endsWith('.R') ? 'r' : '';
	const base = side ? mh.slice(0, -2) : mh;
	if (/^neck0[1-3]$/.test(base)) return 'neck_01';
	if (base === 'clavicle' || base === 'shoulder01') return `clavicle_${side}`;
	if (/^upperarm0[12]$/.test(base)) return `upperarm_${side}`;
	if (/^lowerarm0[12]$/.test(base)) return `lowerarm_${side}`;
	if (base === 'wrist' || /^(metacarpal|finger)/.test(base)) return `hand_${side}`;
	if (/^upperleg0[12]$/.test(base)) return `thigh_${side}`;
	if (/^lowerleg0[12]$/.test(base)) return `calf_${side}`;
	if (base === 'foot') return `foot_${side}`;
	if (base.startsWith('toe')) return `ball_${side}`;
	// Tête et visage (mâchoire, yeux, langue, muscles du visage…).
	return 'head';
}

// ---------------------------------------------------------------------------------------------
// Calage : transformation de chaque segment, de la pose MakeHuman vers notre pose de repos
// ---------------------------------------------------------------------------------------------

/** Positions (monde) de nos articulations au repos : toutes les rotations sont nulles. */
function ourJoints(): Map<string, THREE.Vector3> {
	const world = new Map<string, THREE.Vector3>();
	for (const def of BONES) {
		const parent = def.parent ? world.get(def.parent)! : new THREE.Vector3();
		world.set(def.name, parent.clone().add(new THREE.Vector3(...def.offset)));
	}
	return world;
}

/** Transformation rigide + étirement le long d'un axe : x ↦ to + R·S·(x − from). */
interface SegmentMap {
	from: THREE.Vector3;
	to: THREE.Vector3;
	rotation: THREE.Quaternion;
	/** Axe (après rotation) le long duquel on étire, et facteur d'étirement. */
	axis: THREE.Vector3;
	stretch: number;
	/** Facteur d'échelle uniforme (proportions générales). */
	scale: number;
}

function applyMap(m: SegmentMap, p: THREE.Vector3): THREE.Vector3 {
	const v = p.clone().sub(m.from).multiplyScalar(m.scale).applyQuaternion(m.rotation);
	// Étirement seulement en aval de l'articulation : la partie située « avant » la tête de
	// l'os (haut du deltoïde, arrière du coude) ne doit pas être repoussée vers le parent.
	const along = Math.max(0, v.dot(m.axis));
	return v.addScaledVector(m.axis, along * (m.stretch - 1)).add(m.to);
}

/**
 * Segment d'un membre : l'os MakeHuman [mhHead → mhTail] est amené sur [ourHead → ourTail]
 * (rotation minimale, puis torsion autour du nouvel axe), étiré à la bonne longueur.
 */
function limbMap(
	mhHead: THREE.Vector3,
	mhTail: THREE.Vector3,
	ourHead: THREE.Vector3,
	ourTail: THREE.Vector3,
	scale: number,
	twist = 0
): SegmentMap {
	const mhDir = mhTail.clone().sub(mhHead);
	const ourDir = ourTail.clone().sub(ourHead);
	const axis = ourDir.clone().normalize();
	const align = new THREE.Quaternion().setFromUnitVectors(mhDir.clone().normalize(), axis);
	const rotation = new THREE.Quaternion().setFromAxisAngle(axis, twist).multiply(align);
	return {
		from: mhHead,
		to: ourHead,
		rotation,
		axis,
		stretch: ourDir.length() / (mhDir.length() * scale),
		scale
	};
}

/**
 * Torsion (radians) à donner à la main, une fois alignée vers le bas, pour que le pouce
 * pointe vers l'intérieur (paume vers l'arrière, comme le mannequin de référence).
 */
function handTwist(
	wrist: THREE.Vector3,
	tip: THREE.Vector3,
	thumb: THREE.Vector3,
	inward: THREE.Vector3
): number {
	const down = new THREE.Vector3(0, -1, 0);
	const align = new THREE.Quaternion().setFromUnitVectors(tip.clone().sub(wrist).normalize(), down);
	const t = thumb.clone().sub(wrist).applyQuaternion(align);
	t.y = 0;
	t.normalize();
	// Angle signé de t vers « inward » autour de l'axe −Y (l'axe de la main alignée).
	const cross = new THREE.Vector3().crossVectors(t, inward);
	return Math.atan2(cross.dot(down), t.dot(inward));
}

/** Réglage progressif 0 → 1 (pour répartir les poids du tronc entre les vertèbres). */
const smoothstep = (a: number, b: number, x: number) => {
	const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------------------------------------
// Construction
// ---------------------------------------------------------------------------------------------

const obj = readObj(data('3dobjs/base.obj'));
applyMorphology(obj.positions);
const skel = JSON.parse(readFileSync(data('rigs/default.mhskel'), 'utf8')) as MhSkeleton;
const mhWeights = (
	JSON.parse(readFileSync(data('rigs/default_weights.mhw'), 'utf8')) as {
		weights: Record<string, [number, number][]>;
	}
).weights;
const mh = jointPositions(skel, obj.positions);
const ours = ourJoints();

/*
 * Tronc (bassin, colonne, poitrine, clavicules) : pas de rotation. En hauteur, la hanche et
 * l'épaule de MakeHuman sont amenées sur les nôtres (notre tronc est un peu plus long) ; au-dessus
 * de l'épaule (trapèzes, cou, tête), simple échelle générale. Notre squelette place l'os du cou
 * plus bas que la base du cou réelle : ce n'est que le pivot des rotations du cou, la peau reste
 * à sa place anatomique (sinon les trapèzes remontent au-dessus des épaules).
 */
const mhHipY = (mh.head('upperleg01.L').y + mh.head('upperleg01.R').y) / 2;
const mhShoulderY = (mh.head('upperarm01.L').y + mh.head('upperarm01.R').y) / 2;
/**
 * Échelle générale (largeur, profondeur, tête) : 1, MakeHuman a déjà la bonne carrure. (La
 * déduire de l'écart des épaules annulerait la musculature : plus de deltoïdes = épaules plus
 * écartées = corps rétréci.) Le bras est de toute façon raccroché à notre articulation.
 */
const SCALE = 1;
const TORSO_Y = (ours.get('upperarm_l')!.y - ours.get('thigh_l')!.y) / (mhShoulderY - mhHipY);
console.log(
	`Échelle MakeHuman → avatar : ${SCALE.toFixed(3)} (tronc en hauteur ${TORSO_Y.toFixed(3)})`
);
const mhZ = (mh.head('upperleg01.L').z + mh.head('upperarm01.L').z) / 2;
function torsoMap(p: THREE.Vector3): THREE.Vector3 {
	const y =
		p.y <= mhShoulderY
			? ours.get('thigh_l')!.y + (p.y - mhHipY) * TORSO_Y
			: ours.get('upperarm_l')!.y + (p.y - mhShoulderY) * SCALE;
	return new THREE.Vector3(p.x * SCALE, y, (p.z - mhZ) * SCALE);
}

/** Transformation de chaque os MakeHuman (hors tronc). */
const maps = new Map<string, SegmentMap>();
for (const s of ['l', 'r'] as const) {
	const S = s === 'l' ? 'L' : 'R';
	const o = (name: string) => ours.get(`${name}_${s}`)!;
	const inward = new THREE.Vector3(s === 'l' ? -1 : 1, 0, 0);
	// Bras : tendu vers le bas.
	const upperarm = limbMap(
		mh.head(`upperarm01.${S}`),
		mh.head(`lowerarm01.${S}`),
		o('upperarm'),
		o('lowerarm'),
		SCALE
	);
	maps.set(`upperarm01.${S}`, upperarm);
	// Moignon de l'épaule (deltoïde) : suit la rotation du bras, sans étirement, sinon il
	// resterait « en A » et formerait une marche au-dessus du bras.
	maps.set(`shoulder01.${S}`, { ...upperarm, stretch: 1 });
	maps.set(`upperarm02.${S}`, upperarm);
	// Main : alignée vers le bas, longueur conservée, pouce vers l'intérieur.
	const wrist = mh.head(`wrist.${S}`);
	const tip = mh.tail(`finger3-3.${S}`);
	const twist = handTwist(wrist, tip, mh.head(`finger1-1.${S}`), inward);
	const handLength = tip.distanceTo(wrist) * SCALE;
	const hand = limbMap(
		wrist,
		tip,
		o('hand'),
		o('hand')
			.clone()
			.add(new THREE.Vector3(0, -handLength, 0)),
		SCALE,
		twist
	);
	for (const bone of Object.keys(skel.bones))
		if (bone.endsWith(`.${S}`) && /^(wrist|metacarpal|finger)/.test(bone)) maps.set(bone, hand);
	// Avant-bras : la torsion de la main se répartit le long de l'avant-bras (pronation).
	const forearm = (share: number) =>
		limbMap(mh.head(`lowerarm01.${S}`), wrist, o('lowerarm'), o('hand'), SCALE, twist * share);
	maps.set(`lowerarm01.${S}`, forearm(1 / 3));
	maps.set(`lowerarm02.${S}`, forearm(2 / 3));
	// Jambe : cuisse et jambe verticales.
	const thigh = limbMap(
		mh.head(`upperleg01.${S}`),
		mh.head(`lowerleg01.${S}`),
		o('thigh'),
		o('calf'),
		SCALE
	);
	maps.set(`upperleg01.${S}`, thigh);
	maps.set(`upperleg02.${S}`, thigh);
	const calf = limbMap(
		mh.head(`lowerleg01.${S}`),
		mh.head(`foot.${S}`),
		o('calf'),
		o('foot'),
		SCALE
	);
	maps.set(`lowerleg01.${S}`, calf);
	maps.set(`lowerleg02.${S}`, calf);
	// Pied et orteils : de la cheville à l'avant du pied.
	const foot = limbMap(mh.head(`foot.${S}`), mh.head(`toe3-1.${S}`), o('foot'), o('ball'), SCALE);
	for (const bone of Object.keys(skel.bones))
		if (bone.endsWith(`.${S}`) && /^(foot|toe)/.test(bone)) maps.set(bone, foot);
}
// Cou et tête : même transformation que le haut du tronc (déplacement + échelle générale).
const headMap: SegmentMap = {
	from: mh.head('neck01'),
	to: torsoMap(mh.head('neck01')),
	rotation: new THREE.Quaternion(),
	axis: new THREE.Vector3(0, 1, 0),
	stretch: 1,
	scale: SCALE
};

function mapFor(bone: string): (p: THREE.Vector3) => THREE.Vector3 {
	if (TORSO.test(bone) || /^clavicle\./.test(bone)) return torsoMap;
	const m = maps.get(bone) ?? headMap;
	return (p) => applyMap(m, p);
}

// Poids MakeHuman par sommet.
const perVertex: [string, number][][] = obj.positions.map(() => []);
for (const [bone, list] of Object.entries(mhWeights))
	for (const [v, w] of list) perVertex[v]?.push([bone, w]);

// Sommets utilisés (corps + yeux), renumérotés.
const used = [...new Set(obj.triangles)].sort((a, b) => a - b);
const newIndex = new Map(used.map((v, i) => [v, i]));

const position = new Float32Array(used.length * 3);
const skinIndex = new Uint16Array(used.length * 4);
const skinWeight = new Float32Array(used.length * 4);
const boneIndex = new Map(BONES.map((b, i) => [b.name, i]));
const spineJoints = ['spine_01', 'spine_02', 'spine_03'].map((n) => ours.get(n)!.y);

/**
 * Épaule : un simple mélange des positions « tronc » et « bras » (le bras tourne de ~40° pour
 * passer de la pose en A de MakeHuman à bras le long du corps) laisserait un angle carré au
 * sommet de l'épaule. Pour les sommets partagés entre le tronc et le haut du bras seulement,
 * on fait plutôt TOURNER la position « tronc » autour de l'articulation, d'une fraction de la
 * rotation du bras égale à la part du bras : le moignon de l'épaule s'arrondit.
 */
const UPPER_ARM = /^(shoulder01|upperarm0[12])\.([LR])$/;
const TRUNK = /^(root|spine0[1-5]|pelvis\.[LR]|breast\.[LR]|clavicle\.[LR]|neck0[1-3])$/;
function shoulderBlend(
	src: THREE.Vector3,
	weights: [string, number][],
	sum: number
): THREE.Vector3 | null {
	let side = '';
	let arm = 0;
	const base = new THREE.Vector3();
	for (const [bone, w] of weights) {
		const m = UPPER_ARM.exec(bone);
		if (m) {
			if (side && side !== m[2]) return null;
			side = m[2];
			arm += w;
		} else if (TRUNK.test(bone)) base.addScaledVector(mapFor(bone)(src), w);
		else return null; // coude, main… : mélange ordinaire
	}
	if (!side || arm >= sum - 1e-6) return null;
	base.divideScalar(sum - arm);
	const a = arm / sum;
	const map = maps.get(`upperarm01.${side}`)!;
	const joint = map.to;
	const turn = new THREE.Quaternion().slerp(map.rotation, a);
	return base.sub(joint).applyQuaternion(turn).add(joint);
}

/** Os où le relief n'est pas accentué : visage, cou, poitrine, mains, pieds. */
const NO_RELIEF =
	/^(neck|breast|wrist|metacarpal|finger|foot|toe)|^(head|jaw|levator|oris|orbicularis|risorius|special|temporalis|oculi|eye|tongue)/;
/** Os du visage (pas le crâne ni le cou) : zone lissée pour un visage de mannequin. */
const FACE = /^(head|jaw|levator|oris|orbicularis|risorius|special0[1-5]|temporalis|oculi|eye)/;
/** Intensité du lissage par sommet (0 → 1) : visage et poitrine. */
const smoothing = new Float32Array(used.length);
/** Intensité de l'accentuation du relief par sommet (0 → 1). */
const relief = new Float32Array(used.length);
/** Part des os des membres (fibres le long du membre) et du visage, par sommet. */
const limbShare = new Float32Array(used.length);
const faceShare = new Float32Array(used.length);
/** Intensité des fibres musculaires par sommet (0 → 1). */
const fiberAmount = new Float32Array(used.length);
/** Os dont les fibres suivent l'axe du membre (vertical au repos) ; le cou aussi. */
const LIMB = /^(shoulder01|upperarm|lowerarm|upperleg|lowerleg|neck)/;

used.forEach((v, i) => {
	const src = obj.positions[v].clone().multiplyScalar(DM);
	let weights = perVertex[v];
	const total = weights.reduce((sum, [, w]) => sum + w, 0);
	if (total < 1e-6) weights = [['head', 1]]; // yeux sans poids : suivent la tête
	// 1. Position calée : mélange des transformations des os MakeHuman.
	const sum = weights.reduce((s, [, w]) => s + w, 0);
	const p = shoulderBlend(src, weights, sum) ?? new THREE.Vector3();
	if (p.lengthSq() === 0)
		for (const [bone, w] of weights) p.addScaledVector(mapFor(bone)(src), w / sum);
	const shareOf = (re: RegExp) => weights.reduce((s, [b, w]) => s + (re.test(b) ? w : 0), 0) / sum;
	relief[i] = 1 - shareOf(NO_RELIEF);
	limbShare[i] = shareOf(LIMB);
	faceShare[i] = shareOf(FACE);
	fiberAmount[i] =
		total < 1e-6
			? 0
			: Math.max(
					0,
					1 - shareOf(/^(wrist|metacarpal|finger|foot|toe|eye)/) - faceShare[i] - shareOf(/^neck/)
				);
	smoothing[i] =
		weights.reduce((s, [b, w]) => s + (FACE.test(b) ? w : 0) + (/^breast/.test(b) ? 4 * w : 0), 0) /
		sum;
	position.set([p.x, p.y, p.z], i * 3);
	// 2. Poids sur nos os.
	const acc = new Map<string, number>();
	const add = (bone: string, w: number) => acc.set(bone, (acc.get(bone) ?? 0) + w);
	for (const [bone, w] of weights) {
		if (!TORSO.test(bone)) {
			add(ourBone(bone), w);
			continue;
		}
		// Tronc : réparti selon la hauteur, avec un fondu de ±4 cm autour de chaque vertèbre.
		const k = spineJoints.map((y) => smoothstep(y - 0.04, y + 0.04, p.y));
		add('pelvis', w * (1 - k[0]));
		add('spine_01', w * (k[0] - k[1]));
		add('spine_02', w * (k[1] - k[2]));
		add('spine_03', w * k[2]);
	}
	const top = [...acc]
		.filter(([, w]) => w > 1e-4)
		.sort((a, b) => b[1] - a[1])
		.slice(0, 4);
	const norm = top.reduce((s, [, w]) => s + w, 0);
	top.forEach(([bone, w], j) => {
		skinIndex[i * 4 + j] = boneIndex.get(bone)!;
		skinWeight[i * 4 + j] = w / norm;
	});
});

const triangles = obj.triangles.map((v) => newIndex.get(v)!);
const neighbours = neighbourLists(position.length / 3, triangles);
enhanceRelief(position, triangles, neighbours, relief, RELIEF);
taubinSmooth(position, neighbours, smoothing, 25);

/** Voisins de chaque sommet (par les arêtes des triangles). */
function neighbourLists(n: number, tris: number[]): number[][] {
	const sets: Set<number>[] = Array.from({ length: n }, () => new Set());
	for (let t = 0; t < tris.length; t += 3)
		for (let k = 0; k < 3; k++) {
			sets[tris[t + k]].add(tris[t + ((k + 1) % 3)]);
			sets[tris[t + k]].add(tris[t + ((k + 2) % 3)]);
		}
	return sets.map((set) => [...set]);
}

/** Une passe de lissage laplacien : chaque sommet va vers la moyenne de ses voisins. */
function laplacianStep(pos: Float32Array, neighbours: number[][], factor: (v: number) => number) {
	const next = pos.slice();
	for (let v = 0; v < neighbours.length; v++) {
		const s = factor(v);
		if (s === 0 || neighbours[v].length === 0) continue;
		for (let c = 0; c < 3; c++) {
			let mean = 0;
			for (const u of neighbours[v]) mean += pos[u * 3 + c];
			mean /= neighbours[v].length;
			next[v * 3 + c] = pos[v * 3 + c] + s * (mean - pos[v * 3 + c]);
		}
	}
	pos.set(next);
}

/**
 * Accentue le relief (« masque flou » appliqué à la forme) : on compare la surface à une
 * version lissée d'elle-même, et on pousse chaque sommet le long de sa normale en proportion
 * de l'écart. Les bosses (ventres musculaires) ressortent, les creux (sillons entre les
 * muscles) se creusent. Seul l'écart le long de la normale compte, pour ne pas déformer le
 * maillage en glissant les sommets sur la surface.
 */
function enhanceRelief(
	pos: Float32Array,
	tris: number[],
	neighbours: number[][],
	strength: Float32Array,
	amount: number
): void {
	if (amount === 0) return;
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3));
	geo.setIndex(tris);
	geo.computeVertexNormals();
	const normals = geo.getAttribute('normal');
	const smooth = pos.slice();
	for (let i = 0; i < 8; i++) laplacianStep(smooth, neighbours, () => 0.5);
	for (let v = 0; v < neighbours.length; v++) {
		const s = Math.min(1, Math.max(0, strength[v])) * amount;
		if (s === 0) continue;
		const n = [normals.getX(v), normals.getY(v), normals.getZ(v)];
		let along = 0;
		for (let c = 0; c < 3; c++) along += (pos[v * 3 + c] - smooth[v * 3 + c]) * n[c];
		for (let c = 0; c < 3; c++) pos[v * 3 + c] += s * along * n[c];
	}
}

/**
 * Lissage de Taubin (λ/μ, sans rétrécissement global), pondéré sommet par sommet : il gomme
 * les détails trop « humains » (traits du visage, mamelons) pour un rendu de mannequin, sans
 * toucher au reste du corps.
 */
function taubinSmooth(
	pos: Float32Array,
	neighbours: number[][],
	strength: Float32Array,
	iterations: number
): void {
	for (let i = 0; i < iterations; i++) {
		laplacianStep(pos, neighbours, (v) => Math.min(1, strength[v]) * 0.5);
		laplacianStep(pos, neighbours, (v) => Math.min(1, strength[v]) * -0.53);
	}
}

// Normales lisses calculées sur le maillage soudé (avant de couper les coutures de texture).
const welded = new THREE.BufferGeometry();
welded.setAttribute('position', new THREE.BufferAttribute(position, 3));
welded.setIndex(triangles);
welded.computeVertexNormals();
const normal = welded.getAttribute('normal').array as Float32Array;

/*
 * Direction des fibres musculaires, sommet par sommet (pose de repos, bras le long du corps) :
 * - membres et cou : le long du membre (vertical) ;
 * - haut du tronc (pectoraux, trapèzes) et dos (grand dorsal) : en éventail vers l'épaule ;
 * - ventre : vertical au milieu (grand droit), en oblique sur les côtés (obliques) ;
 * - fesses : vers le haut de la cuisse (grand trochanter) ;
 * - visage : en étoile autour de la bouche.
 */
const shoulderJoint = (x: number) => ours.get(x >= 0 ? 'upperarm_l' : 'upperarm_r')!;
const mouth = headMap.to.clone().add(new THREE.Vector3(0, 0.03, 0.09).multiplyScalar(SCALE));
const fibers = new Float32Array(used.length * 3);
for (let i = 0; i < used.length; i++) {
	const p = new THREE.Vector3(position[i * 3], position[i * 3 + 1], position[i * 3 + 2]);
	const front = normal[i * 3 + 2] > 0.2;
	let torso: THREE.Vector3;
	if (p.y > 1.25 || (!front && p.y > 0.98)) torso = shoulderJoint(p.x).clone().sub(p);
	else if (front) torso = new THREE.Vector3(Math.abs(p.x) < 0.07 ? 0 : Math.sign(p.x) * 0.7, 1, 0);
	else torso = new THREE.Vector3(Math.sign(p.x) * 0.17, 0.86, 0).sub(p);
	torso.normalize();
	const face = p.clone().sub(mouth).normalize();
	const f = new THREE.Vector3(0, 1, 0)
		.multiplyScalar(limbShare[i])
		.addScaledVector(torso, Math.max(0, 1 - limbShare[i] - faceShare[i]))
		.addScaledVector(face, faceShare[i]);
	fibers.set([f.x, f.y, f.z], i * 3);
}

/*
 * Coutures de texture : un sommet MakeHuman peut avoir plusieurs coordonnées de texture (bords
 * des zones de l'image). On crée un sommet par couple (sommet, coordonnée) ; normales et poids
 * sont recopiés, la surface reste lisse.
 */
const splitKey = new Map<string, number>();
const splitFrom: number[] = [];
const splitUv: number[] = [];
const splitIndex = triangles.map((v, k) => {
	const t = obj.triangleUvs[k];
	const key = `${v}/${t}`;
	let j = splitKey.get(key);
	if (j === undefined) {
		j = splitFrom.length;
		splitKey.set(key, j);
		splitFrom.push(v);
		const [u, vv] = obj.uvs[t] ?? [0, 0];
		splitUv.push(u, 1 - vv); // glTF : v = 0 en haut de l'image
	}
	return j;
});
function split(
	src: ArrayLike<number>,
	width: number,
	Type: Float32ArrayConstructor | Uint16ArrayConstructor
) {
	const out = new Type(splitFrom.length * width);
	splitFrom.forEach((v, j) => {
		for (let c = 0; c < width; c++) out[j * width + c] = src[v * width + c];
	});
	return out;
}

const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(split(position, 3, Float32Array), 3));
geometry.setAttribute('normal', new THREE.BufferAttribute(split(normal, 3, Float32Array), 3));
geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(splitUv), 2));
geometry.setAttribute('skinIndex', new THREE.BufferAttribute(split(skinIndex, 4, Uint16Array), 4));
geometry.setAttribute(
	'skinWeight',
	new THREE.BufferAttribute(split(skinWeight, 4, Float32Array), 4)
);
geometry.setIndex(splitIndex);

const material = new THREE.MeshStandardMaterial({
	name: 'mannequin',
	color: BODY_COLOR,
	roughness: 0.42,
	metalness: 0
});
const mesh = new THREE.SkinnedMesh(geometry, material);
mesh.name = 'avatar';
const bones = createBones();
const root = bones.get('root')!;
const scene = new THREE.Scene();
scene.add(root, mesh);
scene.updateMatrixWorld(true);
mesh.bind(new THREE.Skeleton(BONES.map((b) => bones.get(b.name)!)));

const box = new THREE.Box3().setFromBufferAttribute(
	geometry.getAttribute('position') as THREE.BufferAttribute
);
console.log(
	`Sommets ${splitFrom.length}, triangles ${obj.triangles.length / 3}, ` +
		`hauteur ${(box.max.y - box.min.y).toFixed(3)} m (pieds à ${box.min.y.toFixed(3)} m)`
);

// --- Export ---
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
const fiberMap = bakeFiberNormalMap({
	positions: geometry.getAttribute('position').array as Float32Array,
	uvs: new Float32Array(splitUv),
	fibers: split(fibers, 3, Float32Array) as Float32Array,
	strength: split(fiberAmount, 1, Float32Array) as Float32Array,
	indices: splitIndex,
	size: FIBER_MAP_SIZE
});
const png = encodePng(fiberMap, FIBER_MAP_SIZE, FIBER_MAP_SIZE);
const glb = addNormalTexture(result, png, FIBER_DEPTH);
const outDir = resolve(here, '../static/3d');
mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, 'avatar.glb'), glb);
console.log(
	`✔ static/3d/avatar.glb (${(glb.length / 1024).toFixed(0)} Ko, dont fibres ${(png.length / 1024).toFixed(0)} Ko)`
);
