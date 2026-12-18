/**
 * Ombre de contact (tâche B2) : une tache douce sur le sol, sous les parties du corps qui le
 * touchent ou le frôlent (pieds debout ; dos, bassin et jambes allongé). Elle « pose » le
 * mannequin au sol, ce que l'ombre de la lumière principale (décalée) ne fait pas seule.
 *
 * Logique pure (testée) : à partir des positions des os, une ellipse orientée sur le sol.
 * Aucun fichier à télécharger : la texture est dessinée par le moteur.
 */

/** Hauteur (m) au-dessus de laquelle un os ne compte plus pour l'ombre de contact. */
export const CONTACT_HEIGHT = 0.3;

export interface ContactEllipse {
	/** Centre sur le sol (x, z). */
	x: number;
	z: number;
	/** Demi-axes (m) : le long du grand axe, puis en travers. */
	length: number;
	width: number;
	/** Angle du grand axe autour de la verticale (radians, depuis l'axe X). */
	angle: number;
	/** Intensité 0-1 (plus d'appuis proches du sol = ombre plus marquée). */
	strength: number;
}

/**
 * Ellipse qui couvre les os proches du sol, pondérés par leur proximité (un os posé compte
 * plus qu'un os à 25 cm). `null` s'il n'y en a aucun (ombre cachée).
 */
export function contactEllipse(
	points: readonly (readonly [number, number, number])[],
	maxHeight = CONTACT_HEIGHT
): ContactEllipse | null {
	let total = 0;
	let mx = 0;
	let mz = 0;
	const near: [number, number, number][] = [];
	for (const [x, y, z] of points) {
		if (!(y < maxHeight)) continue;
		const w = 1 - Math.max(0, y) / maxHeight;
		near.push([x, z, w]);
		total += w;
		mx += w * x;
		mz += w * z;
	}
	if (total <= 1e-6) return null;
	mx /= total;
	mz /= total;
	// Covariance pondérée → grand axe (formule fermée d'une matrice 2 × 2 symétrique).
	let sxx = 0;
	let szz = 0;
	let sxz = 0;
	for (const [x, z, w] of near) {
		sxx += w * (x - mx) ** 2;
		szz += w * (z - mz) ** 2;
		sxz += w * (x - mx) * (z - mz);
	}
	sxx /= total;
	szz /= total;
	sxz /= total;
	const angle = 0.5 * Math.atan2(2 * sxz, sxx - szz);
	const mean = (sxx + szz) / 2;
	const spread = Math.sqrt(((sxx - szz) / 2) ** 2 + sxz ** 2);
	const major = Math.sqrt(Math.max(0, mean + spread));
	const minor = Math.sqrt(Math.max(0, mean - spread));
	return {
		x: mx,
		z: mz,
		// 2 écarts-types couvrent les appuis ; marge pour la largeur des membres.
		length: 2 * major + 0.2,
		width: 2 * minor + 0.16,
		angle,
		strength: Math.min(1, total / 3)
	};
}
