/**
 * Peinture d'une texture de couleur sur un maillage, à partir de sa position 3D.
 *
 * Chaque pixel de l'image est rattaché au point du corps qu'il recouvre (rastérisation des
 * triangles dans l'espace de texture) ; une fonction choisit sa couleur d'après ce point
 * (position au repos, normale, attributs interpolés : part du bras, du visage…). On décrit
 * donc la tenue en 3D (« sous la taille et au-dessus de la cheville : legging ») et non en
 * dessinant sur l'image dépliée. Les bords des zones de l'image sont prolongés de quelques
 * pixels pour éviter les liserés aux coutures.
 */

export interface PaintInput {
	/** Positions (3 par sommet), normales (3 par sommet), coordonnées de texture (2 par sommet). */
	positions: ArrayLike<number>;
	normals: ArrayLike<number>;
	uvs: ArrayLike<number>;
	indices: ArrayLike<number>;
	/** Attributs supplémentaires interpolés (`width` valeurs par sommet). */
	extra?: { values: ArrayLike<number>; width: number };
	size: number;
}

/** Point du corps sous un pixel. */
export interface Texel {
	p: [number, number, number];
	n: [number, number, number];
	extra: number[];
}

/** Couleur 0xRRGGBB d'un point. */
export type Painter = (t: Texel) => number;

export function paintTexture(input: PaintInput, paint: Painter): Uint8Array {
	const { size } = input;
	const width = input.extra?.width ?? 0;
	const rgb = new Uint8Array(size * size * 3);
	const covered = new Uint8Array(size * size);
	const texel: Texel = { p: [0, 0, 0], n: [0, 0, 0], extra: new Array<number>(width).fill(0) };
	const idx = input.indices;
	for (let t = 0; t < idx.length; t += 3) {
		const v = [idx[t], idx[t + 1], idx[t + 2]];
		const u = v.map((k) => input.uvs[k * 2] * size - 0.5);
		const w = v.map((k) => input.uvs[k * 2 + 1] * size - 0.5);
		const area = (u[1] - u[0]) * (w[2] - w[0]) - (u[2] - u[0]) * (w[1] - w[0]);
		if (Math.abs(area) < 1e-12) continue;
		const x0 = Math.max(0, Math.floor(Math.min(...u)));
		const x1 = Math.min(size - 1, Math.ceil(Math.max(...u)));
		const y0 = Math.max(0, Math.floor(Math.min(...w)));
		const y1 = Math.min(size - 1, Math.ceil(Math.max(...w)));
		// Tolérance d'un demi-pixel environ : les pixels à cheval sur un bord sont peints.
		const eps = 0.75 / Math.sqrt(Math.abs(area));
		for (let y = y0; y <= y1; y++)
			for (let x = x0; x <= x1; x++) {
				const b1 = ((x - u[0]) * (w[2] - w[0]) - (u[2] - u[0]) * (y - w[0])) / area;
				const b2 = ((u[1] - u[0]) * (y - w[0]) - (x - u[0]) * (w[1] - w[0])) / area;
				const b0 = 1 - b1 - b2;
				if (b0 < -eps || b1 < -eps || b2 < -eps) continue;
				const i = y * size + x;
				if (covered[i] === 2) continue; // déjà peint de l'intérieur d'un triangle
				const inside = b0 >= 0 && b1 >= 0 && b2 >= 0;
				const bs = [b0, b1, b2].map((b) => Math.max(0, b));
				const sum = bs[0] + bs[1] + bs[2];
				for (let c = 0; c < 3; c++) {
					texel.p[c] = 0;
					texel.n[c] = 0;
					for (let k = 0; k < 3; k++) {
						texel.p[c] += (bs[k] / sum) * input.positions[v[k] * 3 + c];
						texel.n[c] += (bs[k] / sum) * input.normals[v[k] * 3 + c];
					}
				}
				const nl = Math.hypot(...texel.n) || 1;
				for (let c = 0; c < 3; c++) texel.n[c] /= nl;
				for (let c = 0; c < width; c++) {
					texel.extra[c] = 0;
					for (let k = 0; k < 3; k++)
						texel.extra[c] += (bs[k] / sum) * input.extra!.values[v[k] * width + c];
				}
				const color = paint(texel);
				rgb[i * 3] = (color >> 16) & 255;
				rgb[i * 3 + 1] = (color >> 8) & 255;
				rgb[i * 3 + 2] = color & 255;
				covered[i] = inside ? 2 : 1;
			}
	}
	dilate(rgb, covered, size, 6);
	return rgb;
}

/** Prolonge les zones peintes de `passes` pixels (couleur du voisin peint). */
function dilate(rgb: Uint8Array, covered: Uint8Array, size: number, passes: number): void {
	for (let pass = 0; pass < passes; pass++) {
		const next = covered.slice();
		for (let y = 0; y < size; y++)
			for (let x = 0; x < size; x++) {
				const i = y * size + x;
				if (covered[i]) continue;
				for (const [dx, dy] of [
					[1, 0],
					[-1, 0],
					[0, 1],
					[0, -1]
				]) {
					const xx = x + dx;
					const yy = y + dy;
					if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
					const j = yy * size + xx;
					if (!covered[j]) continue;
					rgb.copyWithin(i * 3, j * 3, j * 3 + 3);
					next[i] = 1;
					break;
				}
			}
		covered.set(next);
	}
}

/** Mélange deux couleurs 0xRRGGBB (t = 0 → a, 1 → b). */
export function mix(a: number, b: number, t: number): number {
	const k = Math.min(1, Math.max(0, t));
	let out = 0;
	for (const shift of [16, 8, 0]) {
		const ca = (a >> shift) & 255;
		const cb = (b >> shift) & 255;
		out |= Math.round(ca + (cb - ca) * k) << shift;
	}
	return out;
}
