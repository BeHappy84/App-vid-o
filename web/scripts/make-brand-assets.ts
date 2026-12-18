/**
 * Fabrique toutes les images du logo à partir de `src/lib/brand.ts` (seule source du dessin) :
 * - `static/favicon.svg` (onglet du navigateur) ;
 * - `static/icons/*.png` (PWA : 192, 512, « maskable » 512, icône iOS 180) ;
 * - `assets/*.svg` (sources de `npm run make:native-assets` : icônes et écrans de démarrage
 *   d'Android et d'iOS).
 *
 * Les PNG sont rendus par Chromium via Playwright, installé À PART (ce n'est pas une dépendance
 * du projet, comme pour l'audit d'accessibilité) : `npm i --no-save playwright` puis
 * `npx playwright install chromium`. Sans Playwright, seuls les SVG sont écrits.
 *
 * Lancement : cd web && npm run make:brand
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRAND_COLORS, centeredMarkSvg, markSvg } from '../src/lib/brand.ts';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Fichiers SVG : chemin → contenu. */
export function brandSvgFiles(): Record<string, string> {
	return {
		'static/favicon.svg': markSvg(),
		// Icône complète (iOS, anciens Android) : fond plein, le système arrondit lui-même.
		'assets/icon-only.svg': centeredMarkSvg({
			pixels: 1024,
			scale: 0.9,
			background: BRAND_COLORS.tile
		}),
		// Icône adaptative d'Android : le premier plan doit tenir dans le disque central (66/108).
		'assets/icon-foreground.svg': centeredMarkSvg({ pixels: 1024, scale: 0.6, background: null }),
		'assets/icon-background.svg': `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 64 64"><rect width="64" height="64" fill="${BRAND_COLORS.tile}"/></svg>`,
		// Écrans de démarrage : anthracite dans les deux modes (charte Club), logo au centre.
		'assets/splash.svg': centeredMarkSvg({
			pixels: 2732,
			scale: 0.16,
			background: BRAND_COLORS.tile
		}),
		'assets/splash-dark.svg': centeredMarkSvg({
			pixels: 2732,
			scale: 0.16,
			background: BRAND_COLORS.tile
		})
	};
}

/** Icônes PNG : chemin → { taille, SVG à rendre }. */
export function brandPngFiles(): Record<string, { size: number; svg: string }> {
	return {
		// « any » : tuile arrondie (coins transparents), comme le favicon.
		'static/icons/icon-192.png': { size: 192, svg: markSvg({ size: 192 }) },
		'static/icons/icon-512.png': { size: 512, svg: markSvg({ size: 512 }) },
		// « maskable » : fond plein, dessin dans le cercle central de 80 % (zone sûre).
		'static/icons/icon-maskable-512.png': {
			size: 512,
			svg: centeredMarkSvg({ pixels: 512, scale: 0.75, background: BRAND_COLORS.tile })
		},
		// iOS arrondit lui-même : fond plein.
		'static/icons/apple-touch-icon-180.png': {
			size: 180,
			svg: centeredMarkSvg({ pixels: 180, scale: 0.9, background: BRAND_COLORS.tile })
		}
	};
}

async function main() {
	for (const [path, content] of Object.entries(brandSvgFiles())) {
		mkdirSync(dirname(join(web, path)), { recursive: true });
		writeFileSync(join(web, path), content + '\n');
		console.log('écrit', path);
	}
	let chromium;
	try {
		chromium = createRequire(import.meta.url)('playwright').chromium;
	} catch {
		console.warn('Playwright absent : PNG non refaits (voir l’en-tête du script).');
		return;
	}
	const browser = await chromium.launch();
	for (const [path, { size, svg }] of Object.entries(brandPngFiles())) {
		const page = await browser.newPage({ viewport: { width: size, height: size } });
		await page.setContent(
			`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg style="display:block;width:${size}px;height:${size}px" `)}</body></html>`
		);
		await page.screenshot({ path: join(web, path), omitBackground: true });
		await page.close();
		console.log('écrit', path);
	}
	await browser.close();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
