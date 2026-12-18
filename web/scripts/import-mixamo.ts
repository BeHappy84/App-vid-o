/**
 * Importe un personnage riggé par Mixamo (FBX) et le cale sur NOTRE squelette, pour qu'il
 * joue tous les clips d'exercice sans rien changer à ceux-ci.
 *
 * Lancement (outil ponctuel, le fichier produit est commité) :
 *   cd web && node scripts/import-mixamo.ts <personnage.fbx> <texture.jpg> <sortie.glb>
 *
 * Chaîne complète (voir docs/PIPELINE_3D.md) : image du personnage → modèle 3D par TRELLIS
 * (Microsoft, MIT) → retouches (visage projeté depuis l'image, mains, lissage) → squelette
 * posé par Mixamo (Adobe, gratuit) → ce script.
 *
 * Principe (le même que pour l'avatar MakeHuman, `avatar-makehuman.ts`) : notre pose de repos
 * ne change JAMAIS (les clips sont des rotations autour de nos articulations, avec appuis au
 * sol calculés pour nos longueurs d'os). C'est donc le personnage qu'on déforme : chaque os
 * Mixamo reçoit une transformation qui amène son segment sur le nôtre (bras le long du corps,
 * longueurs ajustées), et chaque sommet suit le mélange des transformations de ses os,
 * pondéré par les poids de peau de Mixamo.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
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
// Réglages
// ---------------------------------------------------------------------------------------------

/**
 * Échelle générale (unités Mixamo → mètres × agrandissement) : choisie pour que la cuisse ait
 * notre longueur. Les autres segments sont ensuite étirés à nos longueurs, la tête et la
 * largeur des membres gardent cette échelle (proportions « cartoon » : tête plus grosse).
 */
const SCALE = 0.0115;
/**
 * Hauteur de notre cheville au-dessus du sol (m). Mixamo place la sienne plus haut (semelle
 * épaisse) : on cale le pied sur un point fictif à cette hauteur (× échelle), pour que la
 * semelle arrive exactement au sol.
 */
const ANKLE_HEIGHT = 0.08;
/** Largeur du tronc (facteur sur X) : bassin inchangé, épaules élargies vers nos épaules. */
const WIDTH_HIP = 0.0101;
const WIDTH_SHOULDER = 0.0135;

// ---------------------------------------------------------------------------------------------
// Lecture du FBX
// ---------------------------------------------------------------------------------------------

const [fbxPath, texturePath, outPath] = process.argv.slice(2);
if (!fbxPath || !texturePath || !outPath) {
	console.error(
		'Usage : node scripts/import-mixamo.ts <personnage.fbx> <texture.jpg> <sortie.glb>'
	);
	process.exit(1);
}

// FBXLoader crée des images pour les textures : inutile ici (la texture est la nôtre), un
// faux `document` suffit à le faire passer.
const g = globalThis as unknown as Record<string, unknown>;
g.document ??= {
	createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, style: {} })
};
g.window ??= globalThis;
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const file = readFileSync(fbxPath);
const fbx = new FBXLoader().parse(
	file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer,
	''
);
fbx.updateMatrixWorld(true);

let source: THREE.SkinnedMesh | null = null;
fbx.traverse((o) => {
	if ((o as THREE.SkinnedMesh).isSkinnedMesh && !source) source = o as THREE.SkinnedMesh;
});
if (!source) throw new Error('Aucun maillage riggé dans le FBX');
const mesh: THREE.SkinnedMesh = source;
const bare = (name: string) => name.replace(/^mixamorig:?/, '');
const mixBones = mesh.skeleton.bones.map((b) => bare(b.name));
/** Position (monde, unités Mixamo) d'une articulation Mixamo. */
const allBones = new Map<string, THREE.Object3D>();
// Les os terminaux (bout des doigts, sommet du crâne) ne portent aucun poids : ils sont dans
// l'arbre du FBX mais pas dans le squelette du maillage.
fbx.traverse((o) => {
	if ((o as THREE.Bone).isBone) allBones.set(bare(o.name), o);
});
const joint = (name: string) => {
	const bone = allBones.get(name);
	if (!bone) throw new Error(`Os Mixamo introuvable : ${name}`);
	return bone.getWorldPosition(new THREE.Vector3());
};

// ---------------------------------------------------------------------------------------------
// Sommets : soudure (le FBX duplique chaque coin de triangle)
// ---------------------------------------------------------------------------------------------

const geo = mesh.geometry;
const pos = geo.getAttribute('position');
const uvAttr = geo.getAttribute('uv');
const sIdx = geo.getAttribute('skinIndex');
const sW = geo.getAttribute('skinWeight');
// Les positions du FBX sont dans le repère du maillage : on les passe dans le repère monde.
const toWorld = mesh.matrixWorld;
const keyOf = (i: number) =>
	[pos.getX(i), pos.getY(i), pos.getZ(i), uvAttr.getX(i), uvAttr.getY(i)]
		.map((v) => Math.round(v * 1e4))
		.join(',');
const corner = new Map<string, number>();
const vertexOf: number[] = [];
const firstCorner: number[] = [];
for (let i = 0; i < pos.count; i++) {
	const k = keyOf(i);
	let v = corner.get(k);
	if (v === undefined) {
		v = firstCorner.length;
		corner.set(k, v);
		firstCorner.push(i);
	}
	vertexOf.push(v);
}
const triangles: number[] = [];
const index = geo.getIndex();
for (let i = 0; i < (index ? index.count : pos.count); i++)
	triangles.push(vertexOf[index ? index.getX(i) : i]);
const n = firstCorner.length;
console.log(`${pos.count} coins → ${n} sommets, ${triangles.length / 3} triangles`);

// ---------------------------------------------------------------------------------------------
// Calage : une transformation par os Mixamo
// ---------------------------------------------------------------------------------------------

const ours = ourJoints();
const hipY = (joint('LeftUpLeg').y + joint('RightUpLeg').y) / 2;
const shoulderY = (joint('LeftArm').y + joint('RightArm').y) / 2;
const midZ = (joint('LeftUpLeg').z + joint('LeftArm').z) / 2;
/** Étirement vertical du tronc : hanche → épaule amenées sur les nôtres. */
const TORSO_Y = (ours.get('upperarm_l')!.y - ours.get('thigh_l')!.y) / (shoulderY - hipY);
console.log(`Tronc en hauteur : × ${(TORSO_Y / SCALE).toFixed(3)} (par rapport à l'échelle)`);

function torsoMap(p: THREE.Vector3): THREE.Vector3 {
	const y =
		p.y <= shoulderY
			? ours.get('thigh_l')!.y + (p.y - hipY) * TORSO_Y
			: ours.get('upperarm_l')!.y + (p.y - shoulderY) * SCALE;
	const width =
		WIDTH_HIP +
		(WIDTH_SHOULDER - WIDTH_HIP) * smoothstep(hipY, shoulderY, Math.min(p.y, shoulderY));
	return new THREE.Vector3(p.x * width, y, (p.z - midZ) * SCALE);
}

// `limbMap` travaille en mètres « source » : on lui passe des positions Mixamo × échelle.
const m = (v: THREE.Vector3) => v.clone().multiplyScalar(SCALE);
/** Applique une transformation de segment à un point Mixamo (unités Mixamo). */
const viaSegment = (seg: SegmentMap) => (p: THREE.Vector3) => applyMap(seg, m(p));

const maps = new Map<string, (p: THREE.Vector3) => THREE.Vector3>();
const armMaps = new Map<string, SegmentMap>();
for (const [s, S] of [
	['l', 'Left'],
	['r', 'Right']
] as const) {
	const ob = (name: string) => ours.get(`${name}_${s}`)!;
	const inward = new THREE.Vector3(s === 'l' ? -1 : 1, 0, 0);
	// Bras tendu vers le bas.
	const upperarm = limbMap(
		m(joint(`${S}Arm`)),
		m(joint(`${S}ForeArm`)),
		ob('upperarm'),
		ob('lowerarm'),
		1
	);
	armMaps.set(s, upperarm);
	maps.set(`${S}Arm`, viaSegment(upperarm));
	// Main : vers le bas, longueur conservée, pouce vers l'intérieur.
	const wrist = joint(`${S}Hand`);
	const tip = joint(`${S}HandMiddle4`);
	const twist = handTwist(m(wrist), m(tip), m(joint(`${S}HandThumb1`)), inward);
	const handLength = tip.distanceTo(wrist) * SCALE;
	const hand = limbMap(
		m(wrist),
		m(tip),
		ob('hand'),
		ob('hand')
			.clone()
			.add(new THREE.Vector3(0, -handLength, 0)),
		1,
		twist
	);
	for (const name of mixBones) if (name.startsWith(`${S}Hand`)) maps.set(name, viaSegment(hand));
	// Avant-bras : la moitié de la torsion de la main (pronation progressive).
	maps.set(
		`${S}ForeArm`,
		viaSegment(limbMap(m(joint(`${S}ForeArm`)), m(wrist), ob('lowerarm'), ob('hand'), 1, twist / 2))
	);
	// Jambe : cuisse et jambe verticales, jusqu'à une cheville fictive à notre hauteur.
	const ankle = joint(`${S}Foot`);
	const fakeAnkle = new THREE.Vector3(ankle.x, ANKLE_HEIGHT / SCALE, ankle.z);
	maps.set(
		`${S}UpLeg`,
		viaSegment(limbMap(m(joint(`${S}UpLeg`)), m(joint(`${S}Leg`)), ob('thigh'), ob('calf'), 1))
	);
	maps.set(
		`${S}Leg`,
		viaSegment(limbMap(m(joint(`${S}Leg`)), m(fakeAnkle), ob('calf'), ob('foot'), 1))
	);
	const foot = viaSegment(
		limbMap(m(fakeAnkle), m(joint(`${S}ToeBase`)), ob('foot'), ob('ball'), 1)
	);
	for (const name of [`${S}Foot`, `${S}ToeBase`, `${S}Toe_End`]) maps.set(name, foot);
}
// Cou et tête : déplacement + échelle générale (pas d'étirement : tête « cartoon »).
const headSeg: SegmentMap = {
	from: m(joint('Neck')),
	to: torsoMap(joint('Neck')),
	rotation: new THREE.Quaternion(),
	axis: new THREE.Vector3(0, 1, 0),
	stretch: 1,
	scale: 1
};
for (const name of ['Neck', 'Head', 'HeadTop_End']) maps.set(name, viaSegment(headSeg));

const TRUNK = /^(Hips|Spine[12]?|(Left|Right)Shoulder)$/;
const mapFor = (name: string) => (TRUNK.test(name) ? torsoMap : maps.get(name)!);

/** Nos os, pour un os Mixamo. */
function ourBone(name: string): string {
	const side = name.startsWith('Left') ? 'l' : name.startsWith('Right') ? 'r' : '';
	const base = name.replace(/^(Left|Right)/, '');
	const table: Record<string, string> = {
		Hips: 'pelvis',
		Spine: 'spine_01',
		Spine1: 'spine_02',
		Spine2: 'spine_03',
		Neck: 'neck_01',
		Head: 'head',
		HeadTop_End: 'head',
		Shoulder: `clavicle_${side}`,
		Arm: `upperarm_${side}`,
		ForeArm: `lowerarm_${side}`,
		UpLeg: `thigh_${side}`,
		Leg: `calf_${side}`,
		Foot: `foot_${side}`,
		ToeBase: `ball_${side}`,
		Toe_End: `ball_${side}`
	};
	if (base.startsWith('Hand')) return `hand_${side}`;
	const ours = table[base];
	if (!ours) throw new Error(`Os Mixamo sans correspondance : ${name}`);
	return ours;
}

/**
 * Épaule (comme pour MakeHuman) : un sommet partagé entre le tronc et le haut du bras suit la
 * position « tronc » TOURNÉE autour de l'articulation d'une fraction de la rotation du bras :
 * le moignon de l'épaule s'arrondit au lieu de former un angle.
 */
function shoulderBlend(src: THREE.Vector3, weights: [string, number][]): THREE.Vector3 | null {
	let side = '';
	let arm = 0;
	let trunk = 0;
	const base = new THREE.Vector3();
	for (const [bone, w] of weights) {
		const s = /^(Left|Right)Arm$/.exec(bone);
		if (s) {
			if (side && side !== s[1]) return null;
			side = s[1];
			arm += w;
		} else if (TRUNK.test(bone)) {
			base.addScaledVector(torsoMap(src), w);
			trunk += w;
		} else return null;
	}
	if (!side || trunk < 1e-6) return null;
	base.divideScalar(trunk);
	const seg = armMaps.get(side === 'Left' ? 'l' : 'r')!;
	const turn = new THREE.Quaternion().slerp(seg.rotation, arm);
	return base.sub(seg.to).applyQuaternion(turn).add(seg.to);
}

// ---------------------------------------------------------------------------------------------
// Sommets calés et poids sur nos os
// ---------------------------------------------------------------------------------------------

const boneIndex = new Map(BONES.map((b, i) => [b.name, i]));
const spineJoints = ['spine_01', 'spine_02', 'spine_03'].map((name) => ours.get(name)!.y);
const position = new Float32Array(n * 3);
const uv = new Float32Array(n * 2);
const skinIndex = new Uint8Array(n * 4);
const skinWeight = new Float32Array(n * 4);
const SPINE = /^(Hips|Spine[12]?)$/;

firstCorner.forEach((c, v) => {
	const src = new THREE.Vector3().fromBufferAttribute(pos, c).applyMatrix4(toWorld);
	const weights: [string, number][] = [];
	for (let j = 0; j < 4; j++) {
		const w = sW.getComponent(c, j);
		if (w > 1e-4) weights.push([mixBones[sIdx.getComponent(c, j)], w]);
	}
	const total = weights.reduce((t, [, w]) => t + w, 0);
	weights.forEach((e) => (e[1] /= total));
	// 1. Position calée.
	const p =
		shoulderBlend(src, weights) ??
		weights.reduce(
			(acc, [bone, w]) => acc.addScaledVector(mapFor(bone)(src), w),
			new THREE.Vector3()
		);
	position.set([p.x, p.y, p.z], v * 3);
	// FBX : origine des textures en bas ; glTF : en haut.
	uv.set([uvAttr.getX(c), 1 - uvAttr.getY(c)], v * 2);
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
	const norm = top.reduce((t, [, w]) => t + w, 0);
	top.forEach(([bone, w], j) => {
		skinIndex[v * 4 + j] = boneIndex.get(bone)!;
		skinWeight[v * 4 + j] = w / norm;
	});
});

// Normales lisses, y compris de part et d'autre des coutures de texture (sommets confondus).
const normal = new Float32Array(n * 3);
{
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
	for (const list of byPlace.values()) {
		const sum = new THREE.Vector3();
		for (const v of list) sum.add(a.fromArray(acc, v * 3));
		sum.normalize();
		for (const v of list) normal.set([sum.x, sum.y, sum.z], v * 3);
	}
}

// ---------------------------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------------------------

const out = new THREE.BufferGeometry();
out.setAttribute('position', new THREE.BufferAttribute(position, 3));
out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
out.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
// Poids en octets normalisés (somme 255) : plus léger, précision largement suffisante.
const weightBytes = new Uint8Array(n * 4);
for (let v = 0; v < n; v++) {
	const q = [0, 1, 2, 3].map((j) => Math.round(skinWeight[v * 4 + j] * 255));
	q[0] += 255 - q.reduce((t, x) => t + x, 0);
	weightBytes.set(q, v * 4);
}
out.setAttribute('skinWeight', new THREE.BufferAttribute(weightBytes, 4, true));
out.setIndex(triangles);
const body = new THREE.SkinnedMesh(
	out,
	new THREE.MeshStandardMaterial({ name: 'personnage', roughness: 0.75, metalness: 0 })
);
body.name = 'corps';
const glb = addTexture(await exportSkinned([body]), readFileSync(texturePath), {
	material: 0,
	slot: 'baseColor',
	mimeType: texturePath.endsWith('.png') ? 'image/png' : 'image/jpeg'
});
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, glb);
console.log(`✔ ${outPath} (${(glb.length / 1024).toFixed(0)} Ko)`);
