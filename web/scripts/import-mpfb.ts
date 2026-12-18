/**
 * Importe le personnage fait avec MPFB (MakeHuman pour Blender) et le cale sur NOTRE
 * squelette, pour qu'il joue tous les clips d'exercice sans rien changer à ceux-ci.
 *
 * Lancement (outil ponctuel, le fichier produit est commité) :
 *   cd web && node scripts/import-mpfb.ts ../assets-3d/sources/mpfb static/3d/avatar.glb
 *
 * Entrée (dossier `assets-3d/sources/mpfb/`, produit depuis Blender à partir de
 * `assets-3d/avatar/avatar-mpfb.blend`, voir docs/PIPELINE_3D.md) :
 * - `avatar-mpfb.json` : chaque morceau (corps, tenue, chaussures, yeux, cheveux, sourcils,
 *   cils) en pose de repos MPFB (bras en A), avec ses poids de peau par os, ses coordonnées de
 *   texture et sa place dans la planche de textures ; les articulations du squelette
 *   « GameEngine » de MPFB (mêmes noms que les nôtres, plus les doigts) ;
 * - `atlas-opaque.jpg` (peau, tenue, chaussures, yeux) et `atlas-cheveux.png` (cheveux,
 *   sourcils, cils : avec transparence).
 *
 * Principe (le même que `import-mixamo.ts` et `avatar-makehuman.ts`) : notre pose de repos ne
 * change JAMAIS (les clips sont des rotations autour de nos articulations, avec appuis au sol
 * calculés pour nos longueurs d'os). C'est donc le personnage qu'on déforme : chaque os MPFB
 * reçoit une transformation qui amène son segment sur le nôtre (bras le long du corps,
 * longueurs ajustées), et chaque sommet suit le mélange des transformations de ses os,
 * pondéré par ses poids de peau.
 *
 * Données : MakeHuman / MPFB, assets du pack « makehuman system assets » sous licence CC0.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as THREE from 'three';
import { addTexture } from './avatar-fibers.ts';
import {
	applyMap,
	exportSkinned,
	handTwist,
	limbMap,
	ourJoints,
	smoothstep,
	type SegmentMap
} from './avatar-makehuman.ts';
import { BONES } from '../src/lib/viewer/skeleton.ts';

// ---------------------------------------------------------------------------------------------
// Lecture
// ---------------------------------------------------------------------------------------------

type Vec = [number, number, number];
interface Part {
	name: string;
	/** Mètres, Y vers le haut, le personnage regarde vers +Z (déjà converti depuis Blender). */
	positions: Vec[];
	/** Coordonnées de texture du morceau (origine en bas, 0 → 1). */
	uvs: [number, number][];
	/** Poids de peau par nom d'os MPFB. */
	weights: Record<string, number>[];
	triangles: number[];
	atlas: 'opaque' | 'cheveux';
	/** Place de la texture du morceau dans la planche : [x, y, largeur, hauteur] (0 → 1). */
	rect: [number, number, number, number];
}
interface Source {
	joints: Record<string, { head: Vec; tail: Vec; parent: string | null }>;
	parts: Part[];
	atlases: Record<'opaque' | 'cheveux', string>;
}

const [srcDir, outPath] = process.argv.slice(2);
if (!srcDir || !outPath) {
	console.error('Usage : node scripts/import-mpfb.ts <dossier source> <sortie.glb>');
	process.exit(1);
}
const src = JSON.parse(readFileSync(join(srcDir, 'avatar-mpfb.json'), 'utf8')) as Source;

const head = (bone: string) => {
	const j = src.joints[bone];
	if (!j) throw new Error(`Os MPFB introuvable : ${bone}`);
	return new THREE.Vector3(...j.head);
};
const tail = (bone: string) => new THREE.Vector3(...src.joints[bone].tail);

// ---------------------------------------------------------------------------------------------
// Calage : une transformation par os MPFB
// ---------------------------------------------------------------------------------------------

const ours = ourJoints();
/**
 * Échelle générale (largeur, profondeur, tête) : 1, comme pour l'ancien mannequin MakeHuman
 * (même corps de base). Les membres sont étirés à nos longueurs, le tronc en hauteur.
 */
const SCALE = 1;
const hipY = (head('thigh_l').y + head('thigh_r').y) / 2;
const shoulderY = (head('upperarm_l').y + head('upperarm_r').y) / 2;
const midZ = (head('thigh_l').z + head('upperarm_l').z) / 2;
/** Étirement vertical du tronc : hanche → épaule amenées sur les nôtres. */
const TORSO_Y = (ours.get('upperarm_l')!.y - ours.get('thigh_l')!.y) / (shoulderY - hipY);
console.log(`Tronc en hauteur : × ${TORSO_Y.toFixed(3)}`);

function torsoMap(p: THREE.Vector3): THREE.Vector3 {
	const y =
		p.y <= shoulderY
			? ours.get('thigh_l')!.y + (p.y - hipY) * TORSO_Y
			: ours.get('upperarm_l')!.y + (p.y - shoulderY) * SCALE;
	return new THREE.Vector3(p.x * SCALE, y, (p.z - midZ) * SCALE);
}

const FINGER = /^(thumb|index|middle|ring|pinky)_0\d_([lr])$/;
const TRUNK = /^(root|pelvis|spine_0[123]|clavicle_[lr])$/;
const SPINE = /^(pelvis|spine_0[123])$/;

const maps = new Map<string, SegmentMap>();
const armMaps = new Map<string, SegmentMap>();
for (const s of ['l', 'r'] as const) {
	const ob = (name: string) => ours.get(`${name}_${s}`)!;
	const inward = new THREE.Vector3(s === 'l' ? -1 : 1, 0, 0);
	// Bras : tendu vers le bas. Le moignon de l'épaule est traité par `shoulderBlend`.
	const upperarm = limbMap(
		head(`upperarm_${s}`),
		head(`lowerarm_${s}`),
		ob('upperarm'),
		ob('lowerarm'),
		SCALE
	);
	armMaps.set(s, upperarm);
	maps.set(`upperarm_${s}`, upperarm);
	// Main : vers le bas, longueur conservée, pouce vers l'intérieur (paume vers l'arrière).
	const wrist = head(`hand_${s}`);
	const tip = tail(`middle_03_${s}`);
	const twist = handTwist(wrist, tip, head(`thumb_01_${s}`), inward);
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
	maps.set(`hand_${s}`, hand);
	for (const bone of Object.keys(src.joints))
		if (FINGER.exec(bone)?.[2] === s) maps.set(bone, hand);
	// Avant-bras : la moitié de la torsion de la main (pronation progressive).
	maps.set(
		`lowerarm_${s}`,
		limbMap(head(`lowerarm_${s}`), wrist, ob('lowerarm'), ob('hand'), SCALE, twist / 2)
	);
	// Jambe : cuisse et jambe verticales ; pied de la cheville à l'avant du pied.
	maps.set(
		`thigh_${s}`,
		limbMap(head(`thigh_${s}`), head(`calf_${s}`), ob('thigh'), ob('calf'), SCALE)
	);
	maps.set(
		`calf_${s}`,
		limbMap(head(`calf_${s}`), head(`foot_${s}`), ob('calf'), ob('foot'), SCALE)
	);
	const foot = limbMap(head(`foot_${s}`), head(`ball_${s}`), ob('foot'), ob('ball'), SCALE);
	maps.set(`foot_${s}`, foot);
	maps.set(`ball_${s}`, foot);
}
// Cou et tête : déplacement + échelle générale (comme le haut du tronc).
const headSeg: SegmentMap = {
	from: head('neck_01'),
	to: torsoMap(head('neck_01')),
	rotation: new THREE.Quaternion(),
	axis: new THREE.Vector3(0, 1, 0),
	stretch: 1,
	scale: SCALE
};
maps.set('neck_01', headSeg);
maps.set('head', headSeg);

function mapFor(bone: string): (p: THREE.Vector3) => THREE.Vector3 {
	if (TRUNK.test(bone)) return torsoMap;
	const m = maps.get(bone);
	if (!m) throw new Error(`Os MPFB sans calage : ${bone}`);
	return (p) => applyMap(m, p);
}

/** Nos os, pour un os MPFB (les doigts suivent la main). */
function ourBone(bone: string): string {
	const finger = FINGER.exec(bone);
	if (finger) return `hand_${finger[2]}`;
	if (bone === 'root') return 'pelvis';
	if (!BONES.some((b) => b.name === bone)) throw new Error(`Os MPFB sans correspondance : ${bone}`);
	return bone;
}

/**
 * Épaule (comme pour MakeHuman) : un sommet partagé entre le tronc et le haut du bras suit la
 * position « tronc » TOURNÉE autour de l'articulation d'une fraction de la rotation du bras :
 * le moignon de l'épaule s'arrondit au lieu de former un angle.
 */
function shoulderBlend(p: THREE.Vector3, weights: [string, number][]): THREE.Vector3 | null {
	let side = '';
	let arm = 0;
	let trunk = 0;
	const base = new THREE.Vector3();
	for (const [bone, w] of weights) {
		const s = /^upperarm_([lr])$/.exec(bone);
		if (s) {
			if (side && side !== s[1]) return null;
			side = s[1];
			arm += w;
		} else if (TRUNK.test(bone)) {
			base.addScaledVector(torsoMap(p), w);
			trunk += w;
		} else return null;
	}
	if (!side || trunk < 1e-6) return null;
	base.divideScalar(trunk);
	const seg = armMaps.get(side)!;
	const turn = new THREE.Quaternion().slerp(seg.rotation, arm);
	return base.sub(seg.to).applyQuaternion(turn).add(seg.to);
}

// ---------------------------------------------------------------------------------------------
// Sommets calés et poids sur nos os, morceau par morceau
// ---------------------------------------------------------------------------------------------

const boneIndex = new Map(BONES.map((b, i) => [b.name, i]));
const spineJoints = ['spine_01', 'spine_02', 'spine_03'].map((name) => ours.get(name)!.y);

interface Built {
	position: number[];
	normal: number[];
	uv: number[];
	skinIndex: number[];
	skinWeight: number[];
	triangles: number[];
}

function buildPart(part: Part): Built {
	const n = part.positions.length;
	const position: number[] = [];
	const uv: number[] = [];
	const skinIndex: number[] = [];
	const skinWeight: number[] = [];
	const [rx, ry, rw, rh] = part.rect;
	for (let v = 0; v < n; v++) {
		const p0 = new THREE.Vector3(...part.positions[v]);
		let weights = Object.entries(part.weights[v]);
		// Sommet sans poids (ne devrait pas arriver) : il suit la tête.
		if (weights.length === 0) weights = [['head', 1]];
		const total = weights.reduce((t, [, w]) => t + w, 0);
		weights = weights.map(([b, w]) => [b, w / total]);
		// 1. Position calée.
		const p =
			shoulderBlend(p0, weights) ??
			weights.reduce(
				(acc, [bone, w]) => acc.addScaledVector(mapFor(bone)(p0), w),
				new THREE.Vector3()
			);
		position.push(p.x, p.y, p.z);
		// Place dans la planche ; glTF : origine des textures en haut.
		const [u, t] = part.uvs[v];
		uv.push(rx + u * rw, 1 - (ry + t * rh));
		// 2. Poids sur nos os ; colonne : répartie selon la hauteur sur NOS vertèbres (fondu ±4 cm).
		const acc = new Map<string, number>();
		const add = (bone: string, w: number) => acc.set(bone, (acc.get(bone) ?? 0) + w);
		for (const [bone, w] of weights) {
			if (!SPINE.test(bone)) {
				add(ourBone(bone), w);
				continue;
			}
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
		const norm = top.reduce((t2, [, w]) => t2 + w, 0);
		for (let j = 0; j < 4; j++) {
			skinIndex.push(top[j] ? boneIndex.get(top[j][0])! : 0);
			skinWeight.push(top[j] ? top[j][1] / norm : 0);
		}
	}
	return {
		position,
		normal: smoothNormals(position, part.triangles),
		uv,
		skinIndex,
		skinWeight,
		triangles: part.triangles
	};
}

/** Normales lisses, y compris de part et d'autre des coutures de texture (sommets confondus). */
function smoothNormals(position: number[], triangles: number[]): number[] {
	const n = position.length / 3;
	const byPlace = new Map<string, number[]>();
	for (let v = 0; v < n; v++) {
		const k = [0, 1, 2].map((a) => Math.round(position[v * 3 + a] * 1e5)).join(',');
		const list = byPlace.get(k);
		if (list) list.push(v);
		else byPlace.set(k, [v]);
	}
	const acc = new Float32Array(n * 3);
	const a = new THREE.Vector3();
	const b = new THREE.Vector3();
	const c = new THREE.Vector3();
	for (let t = 0; t < triangles.length; t += 3) {
		a.fromArray(position, triangles[t] * 3);
		b.fromArray(position, triangles[t + 1] * 3);
		c.fromArray(position, triangles[t + 2] * 3);
		const f = b.sub(a).cross(c.sub(a)); // pondérée par l'aire
		for (let k = 0; k < 3; k++)
			for (let x = 0; x < 3; x++) acc[triangles[t + k] * 3 + x] += f.getComponent(x);
	}
	const normal = new Array<number>(n * 3).fill(0);
	for (const list of byPlace.values()) {
		const sum = new THREE.Vector3();
		for (const v of list) sum.add(a.fromArray(acc, v * 3));
		sum.normalize();
		for (const v of list) {
			normal[v * 3] = sum.x;
			normal[v * 3 + 1] = sum.y;
			normal[v * 3 + 2] = sum.z;
		}
	}
	return normal;
}

/** Regroupe les morceaux d'une même planche en un seul maillage riggé. */
function mesh(atlas: 'opaque' | 'cheveux', material: THREE.Material): THREE.SkinnedMesh {
	const all: Built = {
		position: [],
		normal: [],
		uv: [],
		skinIndex: [],
		skinWeight: [],
		triangles: []
	};
	for (const part of src.parts.filter((p) => p.atlas === atlas)) {
		const b = buildPart(part);
		const offset = all.position.length / 3;
		all.position.push(...b.position);
		all.normal.push(...b.normal);
		all.uv.push(...b.uv);
		all.skinIndex.push(...b.skinIndex);
		all.skinWeight.push(...b.skinWeight);
		all.triangles.push(...b.triangles.map((i) => i + offset));
		console.log(
			`  ${part.name} : ${part.positions.length} sommets, ${part.triangles.length / 3} triangles`
		);
	}
	const n = all.position.length / 3;
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.Float32BufferAttribute(all.position, 3));
	geo.setAttribute('normal', new THREE.Float32BufferAttribute(all.normal, 3));
	geo.setAttribute('uv', new THREE.Float32BufferAttribute(all.uv, 2));
	geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(all.skinIndex), 4));
	// Poids en octets normalisés (somme 255) : plus léger, précision largement suffisante.
	const bytes = new Uint8Array(n * 4);
	for (let v = 0; v < n; v++) {
		const q = [0, 1, 2, 3].map((j) => Math.round(all.skinWeight[v * 4 + j] * 255));
		q[0] += 255 - q.reduce((t, x) => t + x, 0);
		bytes.set(q, v * 4);
	}
	geo.setAttribute('skinWeight', new THREE.BufferAttribute(bytes, 4, true));
	geo.setIndex(all.triangles);
	const m = new THREE.SkinnedMesh(geo, material);
	m.name = atlas === 'opaque' ? 'corps' : 'cheveux';
	return m;
}

// ---------------------------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------------------------

const body = mesh(
	'opaque',
	new THREE.MeshStandardMaterial({ name: 'personnage', roughness: 0.75, metalness: 0 })
);
// Cheveux, sourcils, cils : mèches découpées par la transparence de la texture (pas de tri).
const hair = mesh(
	'cheveux',
	new THREE.MeshStandardMaterial({ name: 'cheveux', roughness: 0.85, metalness: 0, alphaTest: 0.5 })
);
let glb = addTexture(
	await exportSkinned([body, hair]),
	readFileSync(join(srcDir, src.atlases.opaque)),
	{
		material: 0,
		slot: 'baseColor',
		mimeType: 'image/jpeg'
	}
);
glb = addTexture(glb, readFileSync(join(srcDir, src.atlases.cheveux)), {
	material: 1,
	slot: 'baseColor',
	mimeType: 'image/png'
});
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, glb);
console.log(`✔ ${outPath} (${(glb.length / 1024).toFixed(0)} Ko)`);
