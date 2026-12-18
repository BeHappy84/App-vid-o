/**
 * Avatar « personnage gris » (essai de style « salle de sport ») : dérivé de
 * `static/3d/avatar.glb`, SANS toucher au squelette (mêmes os, mêmes orientations de repos,
 * mêmes matrices de liaison) : tous les clips marchent tels quels.
 *
 *   npm run make:grey-avatar      → static/3d/avatar-gris.glb
 *
 * Ce que le script change :
 * - cheveux retirés (nœud sans maillage) ;
 * - petits morceaux du visage retirés (yeux, cils, sourcils, dents : îlots de moins de
 *   1 000 triangles au-dessus de 1,30 m) : rendus en gris uni, ils feraient des « boudins » ;
 * - plus de texture : couleur par sommet (COLOR_0), gris mat partout, et un fin bracelet orange
 *   (accent de l'app) juste au-dessus de chaque poignet ;
 * - UV retirés (inutiles sans texture) : fichier plus léger.
 *
 * Refaire ce fichier après tout réimport de l'avatar (`import-mpfb.ts`).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const SRC = resolve(here, '../static/3d/avatar.glb');
const OUT = resolve(here, '../static/3d/avatar-gris.glb');

/** Couleurs en valeurs LINÉAIRES (COLOR_0 du glTF), mêmes teintes que dans Blender. */
const GREY = [0.42, 0.44, 0.47];
const ORANGE = [0.78, 0.22, 0.02];
/** Îlots du visage à retirer. */
const SMALL_ISLAND_TRIANGLES = 1000;
const FACE_MIN_HEIGHT = 1.3;
/** Bracelet : de 1 à 4 cm au-dessus du poignet, à moins de 6 cm de son axe. */
const BAND_FROM = 0.01;
const BAND_TO = 0.04;
const BAND_RADIUS = 0.06;

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

// --- Lecture du .glb -------------------------------------------------------------------
const file = readFileSync(SRC);
if (file.readUInt32LE(0) !== 0x46546c67)
	throw new Error('avatar.glb : pas un fichier glTF binaire');
const jsonLength = file.readUInt32LE(12);
const gltf: Json = JSON.parse(file.subarray(20, 20 + jsonLength).toString('utf8'));
const binStart = 20 + jsonLength + 8;
const bin = file.subarray(binStart, binStart + file.readUInt32LE(20 + jsonLength));

const COMPONENTS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const BYTES: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };

/** Valeurs d'un accesseur, à plat (entiers ou flottants bruts, non normalisés). */
function read(index: number): number[] {
	const a = gltf.accessors[index];
	const view = gltf.bufferViews[a.bufferView];
	const n = COMPONENTS[a.type];
	const size = BYTES[a.componentType];
	const stride = view.byteStride ?? n * size;
	const base = (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
	const out: number[] = [];
	for (let i = 0; i < a.count; i++) {
		for (let c = 0; c < n; c++) {
			const o = base + i * stride + c * size;
			switch (a.componentType) {
				case 5126:
					out.push(bin.readFloatLE(o));
					break;
				case 5125:
					out.push(bin.readUInt32LE(o));
					break;
				case 5123:
					out.push(bin.readUInt16LE(o));
					break;
				case 5121:
					out.push(bin.readUInt8(o));
					break;
				default:
					throw new Error(`type de composante non géré : ${a.componentType}`);
			}
		}
	}
	return out;
}

// --- Maillage du corps ------------------------------------------------------------------
const bodyNode = gltf.nodes.find((n: Json) => n.name === 'corps');
const hairNode = gltf.nodes.find((n: Json) => n.name === 'cheveux');
if (!bodyNode || bodyNode.mesh === undefined) throw new Error('nœud « corps » introuvable');
const mesh = gltf.meshes[bodyNode.mesh];
if (mesh.primitives.length !== 1) throw new Error('corps : une seule primitive attendue');
const prim = mesh.primitives[0];
const pos = read(prim.attributes.POSITION);
const joints = read(prim.attributes.JOINTS_0);
const weights = read(prim.attributes.WEIGHTS_0);
const wScale =
	gltf.accessors[prim.attributes.WEIGHTS_0].componentType === 5121
		? 255
		: gltf.accessors[prim.attributes.WEIGHTS_0].componentType === 5123
			? 65535
			: 1;
const indices = read(prim.indices);
const vertexCount = pos.length / 3;

// Îlots : sommets soudés par position (les coutures d'UV coupent le maillage en morceaux).
const parent = Int32Array.from({ length: vertexCount }, (_, i) => i);
const find = (i: number): number => {
	while (parent[i] !== i) i = parent[i] = parent[parent[i]];
	return i;
};
const union = (a: number, b: number) => {
	const ra = find(a),
		rb = find(b);
	if (ra !== rb) parent[ra] = rb;
};
const byPosition = new Map<string, number>();
for (let v = 0; v < vertexCount; v++) {
	const key = `${pos[3 * v].toFixed(5)},${pos[3 * v + 1].toFixed(5)},${pos[3 * v + 2].toFixed(5)}`;
	const first = byPosition.get(key);
	if (first === undefined) byPosition.set(key, v);
	else union(v, first);
}
for (let t = 0; t < indices.length; t += 3) {
	union(indices[t], indices[t + 1]);
	union(indices[t], indices[t + 2]);
}
const islandTris = new Map<number, number>();
const islandMinY = new Map<number, number>();
for (let t = 0; t < indices.length; t += 3) {
	const r = find(indices[t]);
	islandTris.set(r, (islandTris.get(r) ?? 0) + 1);
	for (let k = 0; k < 3; k++) {
		const y = pos[3 * indices[t + k] + 1];
		islandMinY.set(r, Math.min(islandMinY.get(r) ?? Infinity, y));
	}
}
const removed = new Set(
	[...islandTris]
		.filter(([r, n]) => n < SMALL_ISLAND_TRIANGLES && islandMinY.get(r)! > FACE_MIN_HEIGHT)
		.map(([r]) => r)
);
const keptIndices: number[] = [];
for (let t = 0; t < indices.length; t += 3) {
	if (!removed.has(find(indices[t]))) keptIndices.push(indices[t], indices[t + 1], indices[t + 2]);
}

// Poignets au repos : position de liaison des os hand_l / hand_r (inverse de leur matrice).
const skin = gltf.skins[bodyNode.skin];
const ibm = read(skin.inverseBindMatrices);
const jointNames: string[] = skin.joints.map((j: number) => gltf.nodes[j].name);
/** Translation de l'inverse d'une matrice rigide (colonne-majeure) : -Rᵀ·t. */
function bindPosition(jointIndex: number): [number, number, number] {
	const m = ibm.slice(16 * jointIndex, 16 * jointIndex + 16);
	const t = [m[12], m[13], m[14]];
	return [0, 1, 2].map((r) => -(m[4 * r] * t[0] + m[4 * r + 1] * t[1] + m[4 * r + 2] * t[2])) as [
		number,
		number,
		number
	];
}
const sides = (['l', 'r'] as const).map((s) => ({
	wrist: bindPosition(jointNames.indexOf(`hand_${s}`)),
	arm: new Set([jointNames.indexOf(`lowerarm_${s}`), jointNames.indexOf(`hand_${s}`)])
}));
if (sides.some((s) => s.arm.has(-1))) throw new Error('os lowerarm_* / hand_* introuvables');

const colors = new Float32Array(vertexCount * 4);
let banded = 0;
for (let v = 0; v < vertexCount; v++) {
	let color = GREY;
	for (const { wrist, arm } of sides) {
		let w = 0;
		for (let k = 0; k < 4; k++) if (arm.has(joints[4 * v + k])) w += weights[4 * v + k] / wScale;
		const dy = pos[3 * v + 1] - wrist[1];
		const dx = pos[3 * v] - wrist[0];
		const dz = pos[3 * v + 2] - wrist[2];
		if (w > 0.5 && dy > BAND_FROM && dy < BAND_TO && Math.hypot(dx, dz) < BAND_RADIUS)
			color = ORANGE;
	}
	if (color === ORANGE) banded++;
	colors.set([...color, 1], 4 * v);
}

// --- Écriture : nouveau tampon avec seulement ce qui sert -------------------------------
const chunks: Buffer[] = [];
let offset = 0;
const views: Json[] = [];
const accessors: Json[] = [];
function addView(data: Buffer, target?: number): number {
	const pad = (4 - (offset % 4)) % 4;
	if (pad) {
		chunks.push(Buffer.alloc(pad));
		offset += pad;
	}
	views.push({
		buffer: 0,
		byteOffset: offset,
		byteLength: data.length,
		...(target ? { target } : {})
	});
	chunks.push(data);
	offset += data.length;
	return views.length - 1;
}
/** Recopie un accesseur existant tel quel (données compactées). */
function copyAccessor(index: number, target?: number): number {
	const a = gltf.accessors[index];
	const n = COMPONENTS[a.type] * BYTES[a.componentType];
	const view = gltf.bufferViews[a.bufferView];
	const stride = view.byteStride ?? n;
	const base = (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
	const data = Buffer.alloc(a.count * n);
	for (let i = 0; i < a.count; i++) bin.copy(data, i * n, base + i * stride, base + i * stride + n);
	const { bufferView: _bv, byteOffset: _bo, ...rest } = a; // eslint-disable-line @typescript-eslint/no-unused-vars
	accessors.push({ ...rest, bufferView: addView(data, target) });
	return accessors.length - 1;
}
const ARRAY = 34962,
	ELEMENTS = 34963;
const attributes = {
	POSITION: copyAccessor(prim.attributes.POSITION, ARRAY),
	NORMAL: copyAccessor(prim.attributes.NORMAL, ARRAY),
	JOINTS_0: copyAccessor(prim.attributes.JOINTS_0, ARRAY),
	WEIGHTS_0: copyAccessor(prim.attributes.WEIGHTS_0, ARRAY),
	COLOR_0: (() => {
		accessors.push({ componentType: 5126, type: 'VEC4', count: vertexCount });
		accessors[accessors.length - 1].bufferView = addView(Buffer.from(colors.buffer), ARRAY);
		return accessors.length - 1;
	})()
};
const indexData = Buffer.alloc(keptIndices.length * 4);
keptIndices.forEach((v, i) => indexData.writeUInt32LE(v, 4 * i));
accessors.push({
	componentType: 5125,
	type: 'SCALAR',
	count: keptIndices.length,
	bufferView: addView(indexData, ELEMENTS)
});
const indicesAccessor = accessors.length - 1;
const skins = gltf.skins.map((s: Json) => ({
	...s,
	inverseBindMatrices: copyAccessor(s.inverseBindMatrices)
}));

const nodes = gltf.nodes.map((n: Json) => {
	if (n === hairNode) {
		const { mesh: _m, skin: _s, ...rest } = n; // eslint-disable-line @typescript-eslint/no-unused-vars
		return rest;
	}
	return n === bodyNode ? { ...n, mesh: 0 } : n;
});
const out: Json = {
	asset: { version: '2.0', generator: 'KinéSuivi make-grey-avatar' },
	scene: gltf.scene ?? 0,
	scenes: gltf.scenes,
	nodes,
	skins,
	meshes: [{ name: 'corps', primitives: [{ attributes, indices: indicesAccessor, material: 0 }] }],
	materials: [
		{
			name: 'gris',
			pbrMetallicRoughness: {
				baseColorFactor: [1, 1, 1, 1],
				metallicFactor: 0,
				roughnessFactor: 0.55
			}
		}
	],
	accessors,
	bufferViews: views,
	buffers: [{ byteLength: offset }]
};
let json = Buffer.from(JSON.stringify(out), 'utf8');
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
let body = Buffer.concat(chunks);
body = Buffer.concat([body, Buffer.alloc((4 - (body.length % 4)) % 4)]);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + json.length + 8 + body.length, 8);
const chunkHeader = (len: number, type: number) => {
	const b = Buffer.alloc(8);
	b.writeUInt32LE(len, 0);
	b.writeUInt32LE(type, 4);
	return b;
};
writeFileSync(
	OUT,
	Buffer.concat([
		header,
		chunkHeader(json.length, 0x4e4f534a),
		json,
		chunkHeader(body.length, 0x004e4942),
		body
	])
);

const removedTris = (indices.length - keptIndices.length) / 3;
console.log(
	`avatar-gris.glb : ${((12 + 16 + json.length + body.length) / 1024) | 0} Ko — ` +
		`${removed.size} morceau(x) du visage retiré(s) (${removedTris} triangles), cheveux retirés, ` +
		`${banded} sommets en orange (bracelets)`
);
