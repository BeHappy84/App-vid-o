/**
 * Formes définies par une fonction de distance signée (SDF) et leur maillage : partie commune
 * aux scripts d'avatar (personnage « jouet » tout en formes, cheveux et baskets des personnages).
 */

// Petites fonctions de distance (formules classiques d'Inigo Quilez)
export type V3 = [number, number, number];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V3) => Math.sqrt(dot(a, a));

/** Ellipsoïde (distance approchée, très bonne près de la surface). */
export function ellipsoid(p: V3, c: V3, r: V3): number {
	const q = sub(p, c);
	const k0 = len([q[0] / r[0], q[1] / r[1], q[2] / r[2]]);
	const k1 = len([q[0] / (r[0] * r[0]), q[1] / (r[1] * r[1]), q[2] / (r[2] * r[2])]);
	return k1 === 0 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
}

/** Cône arrondi de a (rayon r1) à b (rayon r2) : un membre qui s'affine. */
export function roundCone(p: V3, a: V3, b: V3, r1: number, r2: number): number {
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
export function smin(a: number, b: number, k: number): number {
	if (k <= 0) return Math.min(a, b);
	const h = Math.max(k - Math.abs(a - b), 0) / k;
	return Math.min(a, b) - h * h * k * 0.25;
}
export const smoothstep = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** Maximum lissé (bords arrondis). */
export function smax(values: number[], k: number): number {
	return -values.map((v) => -v).reduce((a, b) => smin(a, b, k));
}

// ---------------------------------------------------------------------------------------------
// Maillage : « surface nets » + reprojection sur la surface exacte
// ---------------------------------------------------------------------------------------------

export interface Box {
	min: V3;
	max: V3;
}
export interface Surface {
	positions: V3[];
	triangles: number[];
}

export function gradient(f: (p: V3) => number, p: V3): V3 {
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
export function surfaceNets(f: (p: V3) => number, box: Box, cell: number): Surface {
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
	// Recalage sur la surface en suivant le gradient. Un champ discontinu (distance à un nuage
	// de points) peut renvoyer un sommet très loin : on le garde dans sa case, sinon il reste
	// à sa place (sans cela, de longues pointes apparaissent).
	for (const p of positions) {
		const start: V3 = [p[0], p[1], p[2]];
		for (let step = 0; step < 3; step++) {
			const d = f(p);
			const g = gradient(f, p);
			p[0] -= d * g[0];
			p[1] -= d * g[1];
			p[2] -= d * g[2];
		}
		if (len(sub(p, start)) > cell * 0.75) [p[0], p[1], p[2]] = start;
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
