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
 * Décor du style `studio` en mode sombre (B1b) : fond gris foncé et sol assombri (le mannequin
 * clair s'en détache encore mieux) ; le reste de la charte ne change pas. `floorTint` teinte la
 * texture du sol (floor.ts) : blanc = couleurs d'origine. Le style `salle` ne change pas.
 */
export const VIEWER_STAGE = {
	light: { background: VIEWER_COLORS.background, floorTint: 0xffffff },
	dark: { background: 0x2b3036, floorTint: 0x5a6068 }
} as const;

/**
 * Ombre de contact sous le corps (B2) : opacité maximale (un peu plus marquée sur fond foncé,
 * où une ombre noire se voit moins).
 */
export const CONTACT_OPACITY = { light: 0.32, dark: 0.5 } as const;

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

/**
 * Style du lecteur (essai du 13/12/2026, voir docs/JOURNAL.md) :
 * - `studio` : avatar MPFB habillé, fond clair, sol gris clair (style validé jusqu'ici) ;
 * - `salle` : personnage gris (`avatar-gris.glb`, `npm run make:grey-avatar`), petite salle de
 *   sport sombre dessinée par le code (`gym-room.ts`).
 * Revenir en arrière = remettre `studio` ici.
 */
export type ViewerScene = 'studio' | 'salle';
export const VIEWER_SCENE: ViewerScene = 'salle';

/** Fichier d'avatar de chaque style (dans `static/3d/`). */
export const AVATAR_FILES: Record<ViewerScene, string> = {
	studio: '3d/avatar.glb',
	salle: '3d/avatar-gris.glb'
};

/** ESSAI « salle claire » (branche lecteur-rendus, jamais fusionnée). Couleurs de la salle de sport (style `salle`), mêmes teintes que l'essai dans Blender. */
export const GYM_ROOM_COLORS = {
	/** Fond et brouillard : la salle se perd dans la pénombre au loin. */
	background: 0x9ea4aa,
	/** Murs gris anthracite. */
	wall: 0xc5c9cd,
	accent: VIEWER_COLORS.accent,
	baseboard: 0x7d8288,
	/** Métal noir (râtelier, cadre, kettlebells). */
	metal: 0x1c1d20,
	board: 0xcfd0d2,
	dumbbell: 0xb9bcc0,
	wood: 0xc8a27a,
	ball: 0x5b8fd0,
	/** Sol : caoutchouc foncé moucheté. */
	floor: 0x8e9297,
	floorSeam: 0x72767b,
	floorFlecks: ['#b9bdc2', '#a0a4a9', '#7a7e83'] as const
} as const;
