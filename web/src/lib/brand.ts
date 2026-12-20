/**
 * Logo de KinéSuivi (18/12/2026) — piste A « K articulé », choisie parmi 3 (capture
 * docs/captures/logo-pistes.png, les 2 autres y restent pour que Nathan puisse changer d'avis).
 *
 * Un K de « Kiné » en italique, couleurs de la charte « Club » :
 * - le fût (blanc cassé) penche vers l'avant : le mouvement, la vitesse ;
 * - les deux branches (orange) sont pliées sur un point rond : une articulation ;
 * - posé sur une tuile anthracite, comme une icône d'app.
 * Aucune information n'est portée par la couleur : c'est une forme (la lettre K) qui se lit en
 * niveaux de gris.
 *
 * Ce fichier est la SEULE source du dessin : `static/favicon.svg`, l'écran de lancement
 * d'`app.html`, les icônes PNG et les images des apps natives en découlent (`npm run
 * make:brand`, vérifié par `brand.test.ts`). Dans l'interface (charte du 20/12/2026), le K
 * articulé est la PREMIÈRE LETTRE du nom : un SVG en ligne (`.wordmark`, mêmes tracés,
 * recadré y 12 → 52) écrit dans les barres, la connexion et l'écran de lancement, sans module
 * JavaScript de plus (mesure A5 du 18/12 : un composant importé ajoutait 0,5 s en 3G).
 * Ce module ne sert donc qu'aux scripts et aux tests.
 */

/** Couleurs du logo : celles de la charte Club (app.css, thème sombre). */
export const BRAND_COLORS = {
	/** Tuile et fond des écrans de démarrage : `--color-bg` sombre. */
	tile: '#1b1c1f',
	/** Fût du K : `--color-text` sombre. */
	stem: '#f4f4f2',
	/** Branches et articulation : `--color-primary` sombre (orange franc). */
	arm: '#ff7f27',
	/** Barre d'état et barre de titre (manifeste, `theme-color`) : `--color-nav` sombre. */
	theme: '#121315'
} as const;

/** Dessin dans un carré de 64 × 64 (repère du SVG). */
export const MARK_PATHS = {
	/** Fût en parallélogramme : penché de 8 unités sur 40 de haut (environ 11°). */
	stem: 'M12 52h10.5l8-40H20z',
	/** Branches : un chevron ouvert vers la droite, coupé en haut et en bas (y 12 à 52). */
	arms: 'M55 7.5 32.5 32 55 56.5',
	armsWidth: 10,
	/** Articulation : point rond au sommet du chevron. */
	joint: { cx: 32.5, cy: 32, r: 6.5 },
	/** Zone de coupe des branches (même hauteur que le fût). */
	clip: { x: 0, y: 12, width: 64, height: 40 }
} as const;

export interface MarkOptions {
	/** Tuile anthracite arrondie sous le dessin (icône). Défaut : oui. */
	tile?: boolean;
	/** Tuile carrée sans arrondi (les systèmes appliquent leur propre masque). */
	squareTile?: boolean;
	/** Couleur du fût (défaut : blanc cassé). */
	stem?: string;
	/** Couleur des branches (défaut : orange). */
	arm?: string;
	/** Identifiant unique de la zone de coupe (plusieurs logos dans une même page). */
	clipId?: string;
}

/** Contenu du SVG (sans la balise <svg>), dans le repère 64 × 64. */
export function markInner(options: MarkOptions = {}): string {
	const {
		tile = true,
		squareTile = false,
		stem = BRAND_COLORS.stem,
		arm = BRAND_COLORS.arm,
		clipId = 'ks-clip'
	} = options;
	const { clip, joint } = MARK_PATHS;
	const tileRect = tile
		? `<rect width="64" height="64"${squareTile ? '' : ' rx="14"'} fill="${BRAND_COLORS.tile}"/>`
		: '';
	return (
		tileRect +
		`<defs><clipPath id="${clipId}"><rect x="${clip.x}" y="${clip.y}" width="${clip.width}" height="${clip.height}"/></clipPath></defs>` +
		`<path d="${MARK_PATHS.stem}" fill="${stem}"/>` +
		`<path d="${MARK_PATHS.arms}" fill="none" stroke="${arm}" stroke-width="${MARK_PATHS.armsWidth}" stroke-linejoin="round" clip-path="url(#${clipId})"/>` +
		`<circle cx="${joint.cx}" cy="${joint.cy}" r="${joint.r}" fill="${arm}"/>`
	);
}

/** SVG complet du logo (favicon, images sources). */
export function markSvg(options: MarkOptions & { size?: number } = {}): string {
	const size = options.size ? ` width="${options.size}" height="${options.size}"` : '';
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${size}>${markInner(options)}</svg>`;
}

/**
 * Logo posé au centre d'un fond plein, réduit à `scale` de la largeur : icônes « maskable »
 * (Android découpe un cercle ou une goutte : le dessin doit tenir dans le cercle central de
 * 80 %), premier plan de l'icône adaptative, écrans de démarrage natifs.
 */
export function centeredMarkSvg(options: {
	pixels: number;
	scale: number;
	background: string | null;
}): string {
	const { pixels, scale, background } = options;
	// Le dessin occupe x 12 → 56 et y 12 → 52 (branches coupées) : son centre est (34, 32).
	const unit = (pixels * scale) / 64;
	const offset = pixels / 2 - 32 * unit;
	const offsetX = offset - 2 * unit; // recentre le dessin (décalé de 2 unités à droite)
	const bg = background ? `<rect width="${pixels}" height="${pixels}" fill="${background}"/>` : '';
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${pixels}" viewBox="0 0 ${pixels} ${pixels}">` +
		bg +
		`<g transform="translate(${round(offsetX)} ${round(offset)}) scale(${round(unit)})">${markInner({ tile: false })}</g></svg>`
	);
}

function round(value: number): number {
	return Math.round(value * 1000) / 1000;
}
