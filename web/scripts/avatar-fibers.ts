/**
 * Fibres musculaires de l'avatar (style « écorché ») : une carte de normales (normal map)
 * fabriquée par le code, sans image source ni dépendance.
 *
 * Principe :
 * 1. chaque sommet reçoit la direction de ses fibres (le long du membre, en éventail vers
 *    l'épaule pour les pectoraux et le dos…), calculée dans `make-avatar.ts` ;
 * 2. on « peint » cette direction dans l'espace de la texture (coordonnées UV du maillage
 *    MakeHuman), triangle par triangle ;
 * 3. on étire un bruit aléatoire le long de ces directions (« Line Integral Convolution ») :
 *    on obtient des stries parallèles aux fibres, comme sur un écorché ;
 * 4. ces stries deviennent un léger relief (carte de normales), encodé en PNG (zlib de Node).
 *
 * Fonctions pures (pas de fichier lu ni écrit) : testables et réutilisables.
 */
import { deflateSync } from 'node:zlib';

export interface FiberBakeInput {
	/** Positions des sommets (x, y, z), en mètres. */
	positions: Float32Array;
	/** Coordonnées de texture (u, v), convention glTF : v = 0 en HAUT de l'image. */
	uvs: Float32Array;
	/** Direction des fibres par sommet (x, y, z), pas forcément unitaire. */
	fibers: Float32Array;
	/** Intensité des stries par sommet (0 = lisse, 1 = pleine). */
	strength: Float32Array;
	/** Triangles (indices de sommets). */
	indices: ArrayLike<number>;
	/** Côté de la texture en pixels (carrée). */
	size: number;
	/** Graine du bruit (même graine = même texture). */
	seed?: number;
}

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
function random(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Peint, pour chaque pixel couvert par le maillage, la direction des fibres EN PIXELS
 * (vecteur 2D unitaire dans l'image) et l'intensité des stries.
 */
function rasterizeDirections(input: FiberBakeInput) {
	const { positions: P, uvs, fibers: F, strength, indices, size } = input;
	const dir = new Float32Array(size * size * 2);
	const amount = new Float32Array(size * size);
	const covered = new Uint8Array(size * size);
	const px = (i: number) => uvs[i * 2] * size;
	const py = (i: number) => uvs[i * 2 + 1] * size;
	for (let t = 0; t < indices.length; t += 3) {
		const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]];
		// Repère du triangle : arêtes en 3D (e1, e2) et dans l'image (d1, d2).
		const e1 = [0, 1, 2].map((k) => P[b * 3 + k] - P[a * 3 + k]);
		const e2 = [0, 1, 2].map((k) => P[c * 3 + k] - P[a * 3 + k]);
		const d1 = [px(b) - px(a), py(b) - py(a)];
		const d2 = [px(c) - px(a), py(c) - py(a)];
		const g11 = dot(e1, e1);
		const g12 = dot(e1, e2);
		const g22 = dot(e2, e2);
		const det = g11 * g22 - g12 * g12;
		const area = d1[0] * d2[1] - d1[1] * d2[0];
		if (Math.abs(det) < 1e-14 || Math.abs(area) < 1e-9) continue;
		// Directions des 3 sommets, orientées dans le même sens (une fibre n'a pas de sens :
		// sans cela, deux directions opposées s'annuleraient en se mélangeant).
		const f = [a, b, c].map((v) => [F[v * 3], F[v * 3 + 1], F[v * 3 + 2]]);
		for (const k of [1, 2]) if (dot(f[k], f[0]) < 0) f[k] = f[k].map((x) => -x);
		const s = [a, b, c].map((v) => strength[v]);
		const xs = [px(a), px(b), px(c)];
		const ys = [py(a), py(b), py(c)];
		const x0 = Math.max(0, Math.floor(Math.min(...xs)));
		const x1 = Math.min(size - 1, Math.ceil(Math.max(...xs)));
		const y0 = Math.max(0, Math.floor(Math.min(...ys)));
		const y1 = Math.min(size - 1, Math.ceil(Math.max(...ys)));
		for (let y = y0; y <= y1; y++)
			for (let x = x0; x <= x1; x++) {
				// Coordonnées barycentriques du centre du pixel.
				const qx = x + 0.5 - xs[0];
				const qy = y + 0.5 - ys[0];
				const l1 = (qx * d2[1] - qy * d2[0]) / area;
				const l2 = (d1[0] * qy - d1[1] * qx) / area;
				const l0 = 1 - l1 - l2;
				const eps = -0.02; // léger débord : pas de trous le long des arêtes
				if (l0 < eps || l1 < eps || l2 < eps) continue;
				const fib = [0, 1, 2].map((k) => l0 * f[0][k] + l1 * f[1][k] + l2 * f[2][k]);
				// Fibre 3D → combinaison des arêtes (moindres carrés) → vecteur dans l'image.
				const r1 = dot(fib, e1);
				const r2 = dot(fib, e2);
				const alpha = (g22 * r1 - g12 * r2) / det;
				const beta = (g11 * r2 - g12 * r1) / det;
				let vx = alpha * d1[0] + beta * d2[0];
				let vy = alpha * d1[1] + beta * d2[1];
				const len = Math.hypot(vx, vy);
				if (len < 1e-9) continue;
				vx /= len;
				vy /= len;
				const i = y * size + x;
				dir[i * 2] = vx;
				dir[i * 2 + 1] = vy;
				amount[i] = l0 * s[0] + l1 * s[1] + l2 * s[2];
				covered[i] = 1;
			}
	}
	return { dir, amount, covered };
}

/** Bruit à grain de `cell` pixels (interpolé), pour des stries de quelques pixels de large. */
function noise(size: number, cell: number, rand: () => number): Float32Array {
	const n = Math.ceil(size / cell) + 2;
	const grid = Float32Array.from({ length: n * n }, () => rand());
	const out = new Float32Array(size * size);
	for (let y = 0; y < size; y++)
		for (let x = 0; x < size; x++) {
			const gx = x / cell;
			const gy = y / cell;
			const ix = Math.floor(gx);
			const iy = Math.floor(gy);
			const fx = gx - ix;
			const fy = gy - iy;
			const at = (i: number, j: number) => grid[j * n + i];
			out[y * size + x] =
				(at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx) * (1 - fy) +
				(at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx) * fy;
		}
	return out;
}

/**
 * Line Integral Convolution : chaque pixel prend la moyenne du bruit le long de la ligne de
 * fibre qui passe par lui (en avant et en arrière). Le bruit est ainsi « peigné » dans le sens
 * des fibres.
 */
function lineIntegral(
	size: number,
	dir: Float32Array,
	covered: Uint8Array,
	source: Float32Array,
	length: number
): Float32Array {
	const out = new Float32Array(size * size);
	for (let y = 0; y < size; y++)
		for (let x = 0; x < size; x++) {
			const i0 = y * size + x;
			if (!covered[i0]) continue;
			let total = source[i0];
			let count = 1;
			for (const sign of [1, -1]) {
				let cx = x + 0.5;
				let cy = y + 0.5;
				let pvx = dir[i0 * 2] * sign;
				let pvy = dir[i0 * 2 + 1] * sign;
				for (let step = 0; step < length; step++) {
					cx += pvx;
					cy += pvy;
					const ix = Math.floor(cx);
					const iy = Math.floor(cy);
					if (ix < 0 || iy < 0 || ix >= size || iy >= size) break;
					const i = iy * size + ix;
					if (!covered[i]) break; // bord d'une zone de la texture
					total += source[i];
					count++;
					let vx = dir[i * 2];
					let vy = dir[i * 2 + 1];
					if (vx * pvx + vy * pvy < 0) {
						vx = -vx;
						vy = -vy;
					}
					pvx = vx;
					pvy = vy;
				}
			}
			out[i0] = total / count;
		}
	return out;
}

/** Flou « boîte » séparable de rayon r (pour retirer les variations lentes). */
function boxBlur(size: number, src: Float32Array, r: number): Float32Array {
	const tmp = new Float32Array(src.length);
	const out = new Float32Array(src.length);
	for (let y = 0; y < size; y++)
		for (let x = 0; x < size; x++) {
			let s = 0;
			let c = 0;
			for (let k = Math.max(0, x - r); k <= Math.min(size - 1, x + r); k++) {
				s += src[y * size + k];
				c++;
			}
			tmp[y * size + x] = s / c;
		}
	for (let y = 0; y < size; y++)
		for (let x = 0; x < size; x++) {
			let s = 0;
			let c = 0;
			for (let k = Math.max(0, y - r); k <= Math.min(size - 1, y + r); k++) {
				s += tmp[k * size + x];
				c++;
			}
			out[y * size + x] = s / c;
		}
	return out;
}

/**
 * Carte de normales des fibres (RGB 8 bits, ligne 0 = haut de l'image). `slope` règle la
 * profondeur des stries.
 */
export function bakeFiberNormalMap(input: FiberBakeInput, slope = 1.2): Uint8Array {
	const { size } = input;
	const { dir, amount, covered } = rasterizeDirections(input);
	const rand = random(input.seed ?? 7);
	const streaks = lineIntegral(size, dir, covered, noise(size, 1.3, rand), Math.round(size / 40));
	// Hauteur = stries moins leur moyenne locale, normalisée, pondérée par l'intensité.
	const mean = boxBlur(size, streaks, 3);
	const height = new Float32Array(size * size);
	let sum2 = 0;
	let n = 0;
	for (let i = 0; i < height.length; i++)
		if (covered[i]) {
			height[i] = streaks[i] - mean[i];
			sum2 += height[i] ** 2;
			n++;
		}
	const std = Math.sqrt(sum2 / Math.max(1, n)) || 1;
	// Fondu près des bords des zones de la texture (coutures) : sinon un trait apparaît là où
	// deux zones voisines sur le corps sont séparées dans l'image.
	const edge = distanceToEdge(size, covered, 6);
	for (let i = 0; i < height.length; i++)
		height[i] = (height[i] / std) * amount[i] * Math.min(1, edge[i] / 6);
	// Normales (espace tangent glTF : X vers la droite, Y vers le HAUT de l'image).
	const rgb = new Uint8Array(size * size * 3);
	const h = (x: number, y: number) =>
		height[Math.min(size - 1, Math.max(0, y)) * size + Math.min(size - 1, Math.max(0, x))];
	for (let y = 0; y < size; y++)
		for (let x = 0; x < size; x++) {
			const dx = (h(x + 1, y) - h(x - 1, y)) / 2;
			const dyDown = (h(x, y + 1) - h(x, y - 1)) / 2;
			let nx = -dx * slope;
			let ny = dyDown * slope; // vers le haut = −ligne
			let nz = 1;
			const len = Math.hypot(nx, ny, nz);
			nx /= len;
			ny /= len;
			nz /= len;
			const o = (y * size + x) * 3;
			// Valeurs paires seulement : invisible à l'œil, mais le PNG est ~25 % plus léger.
			const quantize = (c: number) => Math.min(254, Math.round(((c * 0.5 + 0.5) * 255) / 2) * 2);
			rgb[o] = quantize(nx);
			rgb[o + 1] = quantize(ny);
			rgb[o + 2] = quantize(nz);
		}
	return rgb;
}

// ---------------------------------------------------------------------------------------------
// PNG (zlib de Node) et ajout de la texture dans le .glb
// ---------------------------------------------------------------------------------------------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	return c >>> 0;
});
function crc32(buf: Buffer): number {
	let c = 0xffffffff;
	for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
	const len = Buffer.alloc(4);
	len.writeUInt32BE(data.length);
	const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(body));
	return Buffer.concat([len, body, crc]);
}

/** Image RGB 8 bits → PNG (filtre « Paeth » sur chaque ligne, compression maximale). */
export function encodePng(rgb: Uint8Array, width: number, height: number): Buffer {
	const stride = width * 3;
	const raw = Buffer.alloc((stride + 1) * height);
	for (let y = 0; y < height; y++) {
		raw[y * (stride + 1)] = 4; // Paeth
		for (let x = 0; x < stride; x++) {
			const cur = rgb[y * stride + x];
			const a = x >= 3 ? rgb[y * stride + x - 3] : 0;
			const b = y > 0 ? rgb[(y - 1) * stride + x] : 0;
			const c = x >= 3 && y > 0 ? rgb[(y - 1) * stride + x - 3] : 0;
			const p = a + b - c;
			const pa = Math.abs(p - a);
			const pb = Math.abs(p - b);
			const pc = Math.abs(p - c);
			const pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
			raw[y * (stride + 1) + 1 + x] = (cur - pred) & 0xff;
		}
	}
	const header = Buffer.alloc(13);
	header.writeUInt32BE(width, 0);
	header.writeUInt32BE(height, 4);
	header[8] = 8; // 8 bits
	header[9] = 2; // RGB
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', header),
		chunk('IDAT', deflateSync(raw, { level: 9 })),
		chunk('IEND', Buffer.alloc(0))
	]);
}

interface GltfJson {
	buffers: { byteLength: number }[];
	bufferViews: { buffer: number; byteOffset?: number; byteLength: number }[];
	images?: unknown[];
	textures?: unknown[];
	samplers?: unknown[];
	materials: Record<string, unknown>[];
}

/**
 * Ajoute une carte de normales (PNG) au premier matériau d'un .glb binaire. (L'exporteur de
 * Three.js a besoin d'un navigateur pour encoder les images : on l'ajoute donc après coup.)
 */
export function addNormalTexture(glb: ArrayBuffer, png: Buffer, scale: number): Buffer {
	return addTexture(glb, png, { material: 0, slot: 'normal', scale });
}

/**
 * Ajoute une image PNG à un .glb et la branche sur un matériau : couleur de base
 * (`baseColor`) ou carte de normales (`normal`, avec son intensité `scale`).
 */
export function addTexture(
	glb: ArrayBuffer | Buffer,
	png: Buffer,
	target: {
		material: number;
		slot: 'baseColor' | 'normal';
		scale?: number;
		/** Format de l'image (PNG par défaut ; JPEG bien plus léger pour une photo). */
		mimeType?: 'image/png' | 'image/jpeg';
	}
): Buffer {
	const buf = Buffer.isBuffer(glb) ? Buffer.from(glb) : Buffer.from(new Uint8Array(glb));
	const jsonLength = buf.readUInt32LE(12);
	const json = JSON.parse(buf.subarray(20, 20 + jsonLength).toString('utf8')) as GltfJson;
	const binHeader = 20 + jsonLength;
	const binLength = buf.readUInt32LE(binHeader);
	const bin = buf.subarray(binHeader + 8, binHeader + 8 + binLength);
	const pad = (n: number) => (4 - (n % 4)) % 4;
	const offset = bin.length + pad(bin.length);
	const newBin = Buffer.concat([
		bin,
		Buffer.alloc(pad(bin.length)),
		png,
		Buffer.alloc(pad(png.length))
	]);
	json.buffers[0].byteLength = newBin.length;
	json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: png.length });
	json.images = [
		...(json.images ?? []),
		{ bufferView: json.bufferViews.length - 1, mimeType: target.mimeType ?? 'image/png' }
	];
	json.samplers = [
		...(json.samplers ?? []),
		{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }
	];
	json.textures = [
		...(json.textures ?? []),
		{ source: json.images.length - 1, sampler: json.samplers.length - 1 }
	];
	const texture = json.textures.length - 1;
	const material = json.materials[target.material];
	if (target.slot === 'normal')
		material.normalTexture = { index: texture, scale: target.scale ?? 1 };
	else
		material.pbrMetallicRoughness = {
			...(material.pbrMetallicRoughness as object | undefined),
			baseColorTexture: { index: texture }
		};
	let text = Buffer.from(JSON.stringify(json), 'utf8');
	text = Buffer.concat([text, Buffer.alloc(pad(text.length), 0x20)]);
	const header = Buffer.alloc(12);
	header.writeUInt32LE(0x46546c67, 0); // « glTF »
	header.writeUInt32LE(2, 4);
	header.writeUInt32LE(12 + 8 + text.length + 8 + newBin.length, 8);
	const jsonHeader = Buffer.alloc(8);
	jsonHeader.writeUInt32LE(text.length, 0);
	jsonHeader.writeUInt32LE(0x4e4f534a, 4); // « JSON »
	const binChunkHeader = Buffer.alloc(8);
	binChunkHeader.writeUInt32LE(newBin.length, 0);
	binChunkHeader.writeUInt32LE(0x004e4942, 4); // « BIN »
	return Buffer.concat([header, jsonHeader, text, binChunkHeader, newBin]);
}

/** Distance (en pixels, plafonnée à `max`) au pixel non couvert le plus proche. */
function distanceToEdge(size: number, covered: Uint8Array, max: number): Uint8Array {
	const dist = new Uint8Array(size * size);
	for (let i = 0; i < dist.length; i++) dist[i] = covered[i] ? max : 0;
	for (let pass = 0; pass < max; pass++)
		for (let y = 0; y < size; y++)
			for (let x = 0; x < size; x++) {
				const i = y * size + x;
				if (dist[i] === 0) continue;
				const around = Math.min(
					x > 0 ? dist[i - 1] : 0,
					x < size - 1 ? dist[i + 1] : 0,
					y > 0 ? dist[i - size] : 0,
					y < size - 1 ? dist[i + size] : 0
				);
				dist[i] = Math.min(dist[i], around + 1);
			}
	return dist;
}

function dot(a: number[], b: number[]): number {
	return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
