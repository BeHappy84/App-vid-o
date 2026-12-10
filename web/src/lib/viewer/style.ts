/**
 * Charte artistique 3D (section 9) : réglages uniques, utilisés pour tous les exercices.
 * Couleur d'accent choisie par Nathan : orange (voir docs/JOURNAL.md).
 */
export const VIEWER_COLORS = {
	/** Fond uni clair. */
	background: 0xf2f0ec,
	/** Sol simple, à peine plus sombre que le fond. */
	floor: 0xe4dfd6,
	/** Mannequin : gris clair chaud, mat. */
	body: 0xd6cfc4,
	/** Accent unique : matériel (chaise, élastique…) et plus tard muscles ciblés. */
	accent: 0xe8761e
} as const;

/** Même lumière pour tous : une principale (avec une ombre douce) + une d'ambiance. */
export const VIEWER_LIGHTS = {
	ambientIntensity: 2.1,
	keyIntensity: 2.4,
	/** Position de la lumière principale (en haut, devant, à gauche du personnage). */
	keyPosition: [1.6, 3.6, 2.6] as const
} as const;
