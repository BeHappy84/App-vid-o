/**
 * Squelette de référence de KinéSuivi (style « Game engine », comme l'export MakeHuman).
 *
 * Règle d'or : l'avatar et TOUS les clips d'exercice utilisent exactement ces noms d'os.
 * Le lecteur applique un clip à l'avatar en cherchant les os par leur nom : un os renommé
 * ne bouge plus, sans erreur visible. D'où la vérification `checkClipBones` ci-dessous.
 *
 * Repère (celui de glTF et de Three.js) : mètres, Y vers le haut, le personnage regarde vers +Z,
 * donc son côté GAUCHE est en +X. Suffixe `_l` = gauche du patient, `_r` = droite.
 *
 * Ce fichier ne dépend pas de Three.js : il est testé sans navigateur et réutilisé par le
 * script qui fabrique le clip de test (`web/scripts/make-test-assets.ts`).
 */

export type Vec3 = readonly [number, number, number];

export interface BoneDef {
	name: string;
	/** Os parent (`null` pour la racine). */
	parent: string | null;
	/**
	 * Position de l'os par rapport à son parent, en pose de repos. Les clips sont calculés sur
	 * ces longueurs ; l'avatar et le mannequin provisoire sont calés dessus.
	 */
	offset: Vec3;
}

/**
 * Os indispensables, dans l'ordre parent → enfant. Les doigts sont facultatifs.
 *
 * Proportions = celles de l'avatar MPFB (`assets-3d/avatar/avatar-mpfb.blend`, bras et jambes
 * posés à la verticale), relevées le 12/12/2026 : l'avatar s'affiche sans être déformé. Les
 * écarts avant/arrière de MPFB (quelques mm) sont mis à 0, sauf pour le pied : l'IK des clips
 * travaille dans le plan sagittal. Changer ces valeurs oblige à refaire TOUS les clips
 * (`npm run make:clips`) et l'avatar (`scripts/import-mpfb.ts`).
 */
export const BONES: readonly BoneDef[] = [
	{ name: 'root', parent: null, offset: [0, 0, 0] },
	{ name: 'pelvis', parent: 'root', offset: [0, 0.823, 0] },
	{ name: 'spine_01', parent: 'pelvis', offset: [0, 0.069, 0] },
	{ name: 'spine_02', parent: 'spine_01', offset: [0, 0.061, 0] },
	{ name: 'spine_03', parent: 'spine_02', offset: [0, 0.086, 0] },
	{ name: 'neck_01', parent: 'spine_03', offset: [0, 0.292, 0] },
	{ name: 'head', parent: 'neck_01', offset: [0, 0.108, 0] },
	...side('l', 1),
	...side('r', -1)
];

/** Os d'un côté : `sign` = +1 pour la gauche (+X), -1 pour la droite. */
function side(s: 'l' | 'r', sign: 1 | -1): BoneDef[] {
	return [
		{ name: `clavicle_${s}`, parent: 'spine_03', offset: [0.023 * sign, 0.223, 0] },
		{ name: `upperarm_${s}`, parent: `clavicle_${s}`, offset: [0.131 * sign, -0.016, 0] },
		{ name: `lowerarm_${s}`, parent: `upperarm_${s}`, offset: [0, -0.23, 0] },
		{ name: `hand_${s}`, parent: `lowerarm_${s}`, offset: [0, -0.21, 0] },
		{ name: `thigh_${s}`, parent: 'pelvis', offset: [0.092 * sign, -0.012, 0] },
		{ name: `calf_${s}`, parent: `thigh_${s}`, offset: [0, -0.358, 0] },
		{ name: `foot_${s}`, parent: `calf_${s}`, offset: [0, -0.391, 0] },
		{ name: `ball_${s}`, parent: `foot_${s}`, offset: [0.002 * sign, -0.051, 0.108] }
	];
}

export const BONE_NAMES: readonly string[] = BONES.map((b) => b.name);

/**
 * Os dont le clip peut animer la position (déplacement du corps entier : s'asseoir, se lever,
 * transférer le poids). Pour tous les autres os, seule la rotation est utilisée : une position
 * animée sur un bras ou une jambe déformerait l'avatar s'il n'a pas les mêmes proportions.
 */
export const TRANSLATABLE_BONES: ReadonlySet<string> = new Set(['root', 'pelvis']);

/** Propriété animée par une piste Three.js, ex. « calf_l.quaternion » → { bone, property }. */
export function parseTrackName(trackName: string): { bone: string; property: string } | null {
	const dot = trackName.lastIndexOf('.');
	if (dot <= 0 || dot === trackName.length - 1) return null;
	return { bone: trackName.slice(0, dot), property: trackName.slice(dot + 1) };
}

/** Garde-t-on cette piste ? (rotations partout, positions seulement sur la racine/le bassin). */
export function isUsableTrack(trackName: string, knownBones: ReadonlySet<string>): boolean {
	const parsed = parseTrackName(trackName);
	if (!parsed || !knownBones.has(parsed.bone)) return false;
	if (parsed.property === 'quaternion') return true;
	if (parsed.property === 'position') return TRANSLATABLE_BONES.has(parsed.bone);
	return false; // échelle, morphs… : ignorés
}

export interface ClipBoneReport {
	/** Os animés par le clip qui existent dans l'avatar. */
	matched: string[];
	/** Os animés par le clip mais absents de l'avatar (faute de frappe, autre squelette…). */
	unknown: string[];
}

/** Compare les os animés par un clip avec ceux de l'avatar (pour un message clair au kiné). */
export function checkClipBones(
	trackNames: readonly string[],
	avatarBones: ReadonlySet<string>
): ClipBoneReport {
	const animated = new Set<string>();
	for (const name of trackNames) {
		const parsed = parseTrackName(name);
		if (parsed) animated.add(parsed.bone);
	}
	const matched: string[] = [];
	const unknown: string[] = [];
	for (const bone of animated) (avatarBones.has(bone) ? matched : unknown).push(bone);
	return { matched: matched.sort(), unknown: unknown.sort() };
}
