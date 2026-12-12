/**
 * Charte artistique 3D (section 9) : réglages uniques, utilisés pour tous les exercices.
 * Couleur d'accent choisie par Nathan : orange (voir docs/JOURNAL.md).
 */
export const VIEWER_COLORS = {
	/** Fond uni clair, légèrement froid : le mannequin (chaud) s'en détache mieux. */
	background: 0xe8ebee,
	/** Teinte du sol pour la lumière d'ambiance (reflet du sol sur le dessous du corps). */
	floor: 0xdde1e5,
	/** Sol de salle de sport (dalles de caoutchouc gris clair mouchetées, voir floor.ts). */
	gymFloor: 0xa7acb2,
	/** Joints entre dalles. */
	gymFloorSeam: 0x80858c,
	/** Mannequin : gris clair chaud, mat. */
	body: 0xcfc6b8,
	/** Accent unique : matériel (chaise, élastique…) et plus tard muscles ciblés. */
	accent: 0xe8761e,
	/** Tapis : accent adouci (grande surface). */
	accentSoft: 0xf3c9a4,
	/** Mur (translucide). */
	wall: 0xcfc8bd
} as const;

/**
 * Même lumière pour tous (éclairage « studio ») : ambiance d'une pièce, une lumière principale
 * avec une ombre douce, une lumière d'ambiance et un contre-jour qui dessine la silhouette.
 */
export const VIEWER_LIGHTS = {
	exposure: 1,
	environmentIntensity: 0.3,
	ambientIntensity: 0.55,
	keyIntensity: 2.6,
	/** Position de la lumière principale (en haut, devant, à gauche du personnage). */
	keyPosition: [1.6, 3.6, 2.6] as const,
	rimIntensity: 1.3,
	/** Contre-jour : en haut, derrière, légèrement à droite. */
	rimPosition: [-1.5, 2.8, -3] as const
} as const;
