/**
 * Corps MakeHuman calé sur notre squelette : partie commune aux scripts d'avatar
 * (`make-avatar.ts` pour l'écorché, `make-character.ts` pour les personnages stylisés).
 *
 * Données libres de MakeHuman (licence CC0 : corps de base, morphologies, squelette et poids —
 * le logiciel MakeHuman lui-même, sous AGPL, n'est ni utilisé ni livré). Dépôt cloné :
 *   git clone --depth 1 https://github.com/makehumancommunity/makehuman <dossier>
 * Version des données utilisée : commit a8bc2d54ff0ac92e78ff71431b1023eda42bf482.
 *
 * Étapes de `buildBody` :
 * 1. corps de base + morphologie (sexe, musculature, poids, retouches locales) ;
 * 2. CALAGE sur notre squelette (viewer/skeleton.ts) : chaque segment du corps est déplacé,
 *    tourné et étiré pour que ses articulations tombent exactement sur les nôtres, bras le
 *    long du corps, paumes vers l'arrière (pose de repos du mannequin). Les 148 animations,
 *    calculées sur ce squelette, restent donc justes (appuis au sol, mains sur la chaise…) ;
 * 3. poids de peau : ceux de MakeHuman (163 os) regroupés sur nos 23 os ; le tronc est
 *    réparti entre nos 4 os de colonne selon la hauteur (nos vertèbres ne sont pas aux mêmes
 *    hauteurs que celles de MakeHuman).
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createBones } from '#lib/viewer/mannequin.ts';
import { BONES } from '#lib/viewer/skeleton.ts';

/** MakeHuman travaille en décimètres. */
const DM = 0.1;

export interface BodyOptions {
	/** Dossier du dépôt makehuman cloné. */
	mhRoot: string;
	/** Morphologie (0 → 1, 0,5 = moyenne) : 0 = femme, 1 = homme. */
	morph: { gender: number; muscle: number; weight: number };
	/** Taille de poitrine (part féminine du corps), −1 → 1 : −1 = la plus petite, 0 = moyenne. */
	cup?: number;
	/** Retouches locales (cibles MakeHuman, poids). `{s}` = l puis r. */
	details?: [string, number][];
	/** Groupes de l'OBJ gardés (défaut : le corps et les globes des yeux). */
	keptGroups?: Set<string>;
}

interface Obj {
	positions: THREE.Vector3[];
	/** Triangles des groupes gardés (indices dans `positions`). */
	triangles: number[];
	/** Coordonnées de texture (u, v) du fichier, v vers le haut. */
	uvs: [number, number][];
	/** Pour chaque coin de `triangles`, l'indice de sa coordonnée de texture. */
	triangleUvs: number[];
	/** Groupe de l'OBJ de chaque triangle (`body`, `helper-hair`…). */
	triangleGroups: string[];
}

function readObj(file: string, kept: Set<string>): Obj {
	const positions: THREE.Vector3[] = [];
	const triangles: number[] = [];
	const uvs: [number, number][] = [];
	const triangleUvs: number[] = [];
	const triangleGroups: string[] = [];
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
		} else if (line.startsWith('f ') && kept.has(group)) {
			const corners = line.slice(2).trim().split(/\s+/);
			const idx = corners.map((t) => Number(t.split('/')[0]) - 1);
			const uv = corners.map((t) => Number(t.split('/')[1]) - 1);
			for (let i = 1; i + 1 < idx.length; i++) {
				triangles.push(idx[0], idx[i], idx[i + 1]);
				triangleUvs.push(uv[0], uv[i], uv[i + 1]);
				triangleGroups.push(group);
			}
		}
	}
	return { positions, triangles, uvs, triangleUvs, triangleGroups };
}

/** Lit un fichier `.target` (décalages de sommets, en décimètres). */
export function readTarget(mhRoot: string, path: string): [number, number, number, number][] {
	const out: [number, number, number, number][] = [];
	for (const line of readFileSync(resolve(mhRoot, 'makehuman/data/targets', path), 'utf8').split(
		'\n'
	)) {
		if (!line || line.startsWith('#')) continue;
		const [i, dx, dy, dz] = line.trim().split(/\s+/).map(Number);
		out.push([i, dx, dy, dz]);
	}
	return out;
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

function applyMorphology(positions: THREE.Vector3[], o: BodyOptions): void {
	const apply = (path: string, weight: number) => {
		if (weight === 0) return;
		for (const [i, dx, dy, dz] of readTarget(o.mhRoot, path)) {
			positions[i].x += dx * weight;
			positions[i].y += dy * weight;
			positions[i].z += dz * weight;
		}
	};
	const genders: [string, number][] = [
		['female', 1 - o.morph.gender],
		['male', o.morph.gender]
	];
	const muscles = tiers(o.morph.muscle, ['minmuscle', 'averagemuscle', 'maxmuscle']);
	const weights = tiers(o.morph.weight, ['minweight', 'averageweight', 'maxweight']);
	for (const [g, gw] of genders)
		for (const [m, mw] of muscles)
			for (const [w, ww] of weights)
				apply(`macrodetails/universal-${g}-young-${m}-${w}.target`, gw * mw * ww);
	// Poitrine (part « féminine » du corps) : la taille moyenne n'a pas de cible.
	const cup = o.cup ?? -1;
	for (const [m, mw] of muscles)
		for (const [w, ww] of weights)
			apply(
				`breast/female-young-${m}-${w}-${cup < 0 ? 'mincup' : 'maxcup'}-averagefirmness.target`,
				(1 - o.morph.gender) * mw * ww * Math.abs(cup)
			);
	for (const [path, weight] of o.details ?? [])
		for (const s of path.includes('{s}') ? ['l', 'r'] : [''])
			apply(`${path.replace('{s}', s)}.target`, weight);
	// Origines : moyenne des trois groupes de MakeHuman (visage le plus neutre possible).
	for (const race of ['african', 'asian', 'caucasian'])
		for (const [g, gw] of genders) apply(`macrodetails/${race}-${g}-young.target`, gw / 3);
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
export function ourJoints(): Map<string, THREE.Vector3> {
	const world = new Map<string, THREE.Vector3>();
	for (const def of BONES) {
		const parent = def.parent ? world.get(def.parent)! : new THREE.Vector3();
		world.set(def.name, parent.clone().add(new THREE.Vector3(...def.offset)));
	}
	return world;
}

/** Transformation rigide + étirement le long d'un axe : x ↦ to + R·S·(x − from). */
export interface SegmentMap {
	from: THREE.Vector3;
	to: THREE.Vector3;
	rotation: THREE.Quaternion;
	/** Axe (après rotation) le long duquel on étire, et facteur d'étirement. */
	axis: THREE.Vector3;
	stretch: number;
	/** Facteur d'échelle uniforme (proportions générales). */
	scale: number;
}

export function applyMap(m: SegmentMap, p: THREE.Vector3): THREE.Vector3 {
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
export function limbMap(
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
export function handTwist(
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
export const smoothstep = (a: number, b: number, x: number) => {
	const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------------------------------------
// Construction
// ---------------------------------------------------------------------------------------------

export interface Body {
	/** Positions calées (m), 3 par sommet gardé. */
	position: Float32Array;
	/** Triangles (indices dans les sommets gardés). */
	triangles: number[];
	/** Indice MakeHuman d'origine de chaque sommet gardé. */
	source: number[];
	/** Indice du sommet gardé pour un sommet MakeHuman (absent s'il n'est pas gardé). */
	keptIndex: Map<number, number>;
	/** Os et poids de peau (4 par sommet), sur nos os. */
	skinIndex: Uint16Array;
	skinWeight: Float32Array;
	/** Poids MakeHuman d'un sommet gardé, normalisés (os d'origine : pour repérer les zones). */
	mhWeights: (i: number) => [string, number][];
	/** Vrai si le sommet n'a aucun poids dans MakeHuman (globes des yeux) : il suit la tête. */
	unweighted: (i: number) => boolean;
	/** Part (0 → 1) des os MakeHuman dont le nom vérifie `re`, par sommet gardé. */
	share: (re: RegExp) => Float32Array;
	/** Coordonnées de texture et leur indice pour chaque coin de `triangles`. */
	uvs: [number, number][];
	triangleUvs: number[];
	/** Groupe de l'OBJ de chaque triangle (`body`, `helper-hair`…). */
	triangleGroups: string[];
	/** Calage de la tête (déplacement + échelle) : pour placer ce qui suit la tête. */
	headMap: (p: THREE.Vector3) => THREE.Vector3;
	/** Base du cou (point fixe du calage de la tête), en position calée. */
	neckBase: THREE.Vector3;
	/** Calage complet d'un point MakeHuman (m) suivant les poids d'un sommet donné. */
	fitLike: (vertex: number, p: THREE.Vector3) => THREE.Vector3;
	/** Nos articulations au repos. */
	ours: Map<string, THREE.Vector3>;
	scale: number;
}

export function buildBody(o: BodyOptions): Body {
	const data = (path: string) => resolve(o.mhRoot, 'makehuman/data', path);
	const obj = readObj(
		data('3dobjs/base.obj'),
		o.keptGroups ?? new Set(['body', 'helper-l-eye', 'helper-r-eye'])
	);
	applyMorphology(obj.positions, o);
	const skel = JSON.parse(readFileSync(data('rigs/default.mhskel'), 'utf8')) as MhSkeleton;
	const mhWeightsAll = (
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
		const ob = (name: string) => ours.get(`${name}_${s}`)!;
		const inward = new THREE.Vector3(s === 'l' ? -1 : 1, 0, 0);
		// Bras : tendu vers le bas.
		const upperarm = limbMap(
			mh.head(`upperarm01.${S}`),
			mh.head(`lowerarm01.${S}`),
			ob('upperarm'),
			ob('lowerarm'),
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
			ob('hand'),
			ob('hand')
				.clone()
				.add(new THREE.Vector3(0, -handLength, 0)),
			SCALE,
			twist
		);
		for (const bone of Object.keys(skel.bones))
			if (bone.endsWith(`.${S}`) && /^(wrist|metacarpal|finger)/.test(bone)) maps.set(bone, hand);
		// Avant-bras : la torsion de la main se répartit le long de l'avant-bras (pronation).
		const forearm = (part: number) =>
			limbMap(mh.head(`lowerarm01.${S}`), wrist, ob('lowerarm'), ob('hand'), SCALE, twist * part);
		maps.set(`lowerarm01.${S}`, forearm(1 / 3));
		maps.set(`lowerarm02.${S}`, forearm(2 / 3));
		// Jambe : cuisse et jambe verticales.
		const thigh = limbMap(
			mh.head(`upperleg01.${S}`),
			mh.head(`lowerleg01.${S}`),
			ob('thigh'),
			ob('calf'),
			SCALE
		);
		maps.set(`upperleg01.${S}`, thigh);
		maps.set(`upperleg02.${S}`, thigh);
		const calf = limbMap(
			mh.head(`lowerleg01.${S}`),
			mh.head(`foot.${S}`),
			ob('calf'),
			ob('foot'),
			SCALE
		);
		maps.set(`lowerleg01.${S}`, calf);
		maps.set(`lowerleg02.${S}`, calf);
		// Pied et orteils : de la cheville à l'avant du pied.
		const foot = limbMap(
			mh.head(`foot.${S}`),
			mh.head(`toe3-1.${S}`),
			ob('foot'),
			ob('ball'),
			SCALE
		);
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
	for (const [bone, list] of Object.entries(mhWeightsAll))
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

	/** Poids MakeHuman d'un sommet (MakeHuman), normalisés ; yeux sans poids : la tête. */
	function weightsOf(v: number): [string, number][] {
		const weights = perVertex[v];
		const total = weights.reduce((s, [, w]) => s + w, 0);
		if (total < 1e-6) return [['head', 1]];
		return weights.map(([b, w]) => [b, w / total]);
	}

	/** Calage d'un point MakeHuman (m) avec les poids du sommet MakeHuman `v`. */
	function fit(v: number, src: THREE.Vector3): THREE.Vector3 {
		const weights = weightsOf(v);
		const p = shoulderBlend(src, weights, 1);
		if (p) return p;
		const out = new THREE.Vector3();
		for (const [bone, w] of weights) out.addScaledVector(mapFor(bone)(src), w);
		return out;
	}

	used.forEach((v, i) => {
		const src = obj.positions[v].clone().multiplyScalar(DM);
		// 1. Position calée : mélange des transformations des os MakeHuman.
		const p = fit(v, src);
		position.set([p.x, p.y, p.z], i * 3);
		// 2. Poids sur nos os.
		const acc = new Map<string, number>();
		const add = (bone: string, w: number) => acc.set(bone, (acc.get(bone) ?? 0) + w);
		for (const [bone, w] of weightsOf(v)) {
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

	return {
		position,
		triangles: obj.triangles.map((v) => newIndex.get(v)!),
		source: used,
		keptIndex: newIndex,
		skinIndex,
		skinWeight,
		mhWeights: (i) => weightsOf(used[i]),
		unweighted: (i) => perVertex[used[i]].reduce((t, [, w]) => t + w, 0) < 1e-6,
		share: (re) =>
			Float32Array.from(used, (v) =>
				weightsOf(v).reduce((s, [b, w]) => s + (re.test(b) ? w : 0), 0)
			),
		uvs: obj.uvs,
		triangleUvs: obj.triangleUvs,
		triangleGroups: obj.triangleGroups,
		headMap: (p) => applyMap(headMap, p),
		neckBase: headMap.to.clone(),
		fitLike: (i, p) => fit(used[i], p),
		ours,
		scale: SCALE
	};
}

// ---------------------------------------------------------------------------------------------
// Outils de maillage
// ---------------------------------------------------------------------------------------------

/** Voisins de chaque sommet (par les arêtes des triangles). */
export function neighbourLists(n: number, tris: number[]): number[][] {
	const sets: Set<number>[] = Array.from({ length: n }, () => new Set());
	for (let t = 0; t < tris.length; t += 3)
		for (let k = 0; k < 3; k++) {
			sets[tris[t + k]].add(tris[t + ((k + 1) % 3)]);
			sets[tris[t + k]].add(tris[t + ((k + 2) % 3)]);
		}
	return sets.map((set) => [...set]);
}

/** Une passe de lissage laplacien : chaque sommet va vers la moyenne de ses voisins. */
export function laplacianStep(
	pos: Float32Array,
	neighbours: number[][],
	factor: (v: number) => number
) {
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
export function enhanceRelief(
	pos: Float32Array,
	tris: number[],
	neighbours: number[][],
	strength: Float32Array,
	amount: number
): void {
	if (amount === 0) return;
	const normals = vertexNormals(pos, tris);
	const smooth = pos.slice();
	for (let i = 0; i < 8; i++) laplacianStep(smooth, neighbours, () => 0.5);
	for (let v = 0; v < neighbours.length; v++) {
		const s = Math.min(1, Math.max(0, strength[v])) * amount;
		if (s === 0) continue;
		const n = [normals[v * 3], normals[v * 3 + 1], normals[v * 3 + 2]];
		let along = 0;
		for (let c = 0; c < 3; c++) along += (pos[v * 3 + c] - smooth[v * 3 + c]) * n[c];
		for (let c = 0; c < 3; c++) pos[v * 3 + c] += s * along * n[c];
	}
}

/**
 * Lissage de Taubin (λ/μ, sans rétrécissement global), pondéré sommet par sommet : il gomme
 * des détails (traits du visage, mamelons) sans toucher au reste du corps.
 */
export function taubinSmooth(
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

/** Normales lisses d'un maillage soudé. */
export function vertexNormals(pos: Float32Array, tris: number[]): Float32Array {
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3));
	geo.setIndex(tris);
	geo.computeVertexNormals();
	return geo.getAttribute('normal').array as Float32Array;
}

/**
 * Coutures de texture : un sommet MakeHuman peut avoir plusieurs coordonnées de texture (bords
 * des zones de l'image). On crée un sommet par couple (sommet, coordonnée) ; normales et poids
 * sont recopiés, la surface reste lisse.
 */
export function splitSeams(
	body: Pick<Body, 'triangles' | 'triangleUvs' | 'uvs' | 'skinIndex' | 'skinWeight'>
) {
	const splitKey = new Map<string, number>();
	const from: number[] = [];
	const uv: number[] = [];
	const index = body.triangles.map((v, k) => {
		const t = body.triangleUvs[k];
		const key = `${v}/${t}`;
		let j = splitKey.get(key);
		if (j === undefined) {
			j = from.length;
			splitKey.set(key, j);
			from.push(v);
			const [u, vv] = body.uvs[t] ?? [0, 0];
			uv.push(u, 1 - vv); // glTF : v = 0 en haut de l'image
		}
		return j;
	});
	function split<T extends Float32Array | Uint16Array>(
		src: ArrayLike<number>,
		width: number,
		out: T
	): T {
		from.forEach((v, j) => {
			for (let c = 0; c < width; c++) out[j * width + c] = src[v * width + c];
		});
		return out;
	}
	return {
		from,
		uv: new Float32Array(uv),
		index,
		split3: (src: ArrayLike<number>) => split(src, 3, new Float32Array(from.length * 3)),
		splitN: (src: ArrayLike<number>, width: number) =>
			split(src, width, new Float32Array(from.length * width)),
		split1: (src: ArrayLike<number>) => split(src, 1, new Float32Array(from.length)),
		splitSkin: () => ({
			index: split(body.skinIndex, 4, new Uint16Array(from.length * 4)),
			weight: split(body.skinWeight, 4, new Float32Array(from.length * 4))
		})
	};
}

// ---------------------------------------------------------------------------------------------
// Export glTF binaire (dans Node : FileReader minimal pour GLTFExporter)
// ---------------------------------------------------------------------------------------------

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

/** Lie des maillages à notre squelette (pose de repos) et les exporte en .glb. */
export async function exportSkinned(meshes: THREE.SkinnedMesh[]): Promise<ArrayBuffer> {
	(globalThis as unknown as { FileReader: unknown }).FileReader = NodeFileReader;
	const bones = createBones();
	const scene = new THREE.Scene();
	scene.add(bones.get('root')!);
	scene.updateMatrixWorld(true);
	const skeleton = new THREE.Skeleton(BONES.map((b) => bones.get(b.name)!));
	for (const mesh of meshes) {
		scene.add(mesh);
		mesh.updateMatrixWorld(true);
		mesh.bind(skeleton);
	}
	return (await new GLTFExporter().parseAsync(scene, { binary: true, trs: true })) as ArrayBuffer;
}
