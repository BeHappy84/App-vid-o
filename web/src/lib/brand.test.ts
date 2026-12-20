/**
 * Logo (18/12/2026) : une seule source de dessin (brand.ts) et des copies qui la suivent —
 * favicon, images des apps natives, écran de lancement d'app.html, couleurs du manifeste et de
 * Capacitor. Contrastes du dessin calculés comme pour les palettes (theme-contrast.test.ts).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { brandPngFiles, brandSvgFiles } from '../../scripts/make-brand-assets.ts';
import { BRAND_COLORS, MARK_PATHS, centeredMarkSvg, markInner, markSvg } from './brand.ts';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

function luminance(hex: string): number {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

describe('dessin du logo', () => {
	it('se détache de sa tuile (≥ 3:1, WCAG 1.4.11) et reste lisible en niveaux de gris', () => {
		expect(contrast(BRAND_COLORS.stem, BRAND_COLORS.tile)).toBeGreaterThanOrEqual(3);
		expect(contrast(BRAND_COLORS.arm, BRAND_COLORS.tile)).toBeGreaterThanOrEqual(3);
	});

	it('reprend les couleurs de la charte Club (thème sombre d’app.css)', () => {
		const css = read('src/app.css');
		const dark = css.slice(css.indexOf(":root[data-theme='dark']"));
		expect(dark).toContain(`--color-primary: ${BRAND_COLORS.arm};`);
		expect(dark).toContain(`--color-bg: ${BRAND_COLORS.tile};`);
		expect(dark).toContain(`--color-text: ${BRAND_COLORS.stem};`);
		expect(dark).toContain(`--color-nav: ${BRAND_COLORS.theme};`);
	});

	it('donne à chaque logo sa propre zone de coupe', () => {
		expect(markInner({ clipId: 'a' })).toContain('url(#a)');
		expect(markInner({ clipId: 'b' })).not.toContain('url(#a)');
		expect(markInner({ tile: false })).not.toContain('<rect width="64"');
	});

	it('centre le dessin dans les icônes à fond plein', () => {
		const svg = centeredMarkSvg({ pixels: 512, scale: 0.75, background: BRAND_COLORS.tile });
		const m = /translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/.exec(svg);
		expect(m).not.toBeNull();
		const [x, y, s] = m!.slice(1).map(Number);
		// Le dessin va de x 12 à 56 et de y 12 à 52 : son centre doit tomber au centre de l'image.
		expect(x + 34 * s).toBeCloseTo(256, 0);
		expect(y + 32 * s).toBeCloseTo(256, 0);
	});

	it('tient dans la zone sûre des icônes « maskable » (cercle central de 80 %)', () => {
		const { svg, size } = brandPngFiles()['static/icons/icon-maskable-512.png'];
		const m = /translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/.exec(svg)!;
		const [x, y, s] = m.slice(1).map(Number);
		const corners = [
			[12, 12],
			[56, 12],
			[12, 52],
			[56, 52]
		].map(([cx, cy]) => Math.hypot(x + cx * s - size / 2, y + cy * s - size / 2));
		for (const d of corners) expect(d).toBeLessThanOrEqual(0.4 * size);
	});
});

describe('copies du logo', () => {
	it('fichiers SVG à jour (sinon : npm run make:brand)', () => {
		for (const [path, content] of Object.entries(brandSvgFiles())) {
			expect(read(path), path).toBe(content + '\n');
		}
		expect(read('static/favicon.svg')).toBe(markSvg() + '\n');
	});

	it('écran de lancement d’app.html : même dessin, mêmes couleurs', () => {
		// Attributs mis sur une seule ligne (Prettier les répartit sur plusieurs).
		const html = read('src/app.html').replace(/\s+/g, ' ');
		expect(html).toContain(`d="${MARK_PATHS.stem}" fill="${BRAND_COLORS.stem}"`);
		expect(html).toContain(`d="${MARK_PATHS.arms}" fill="none" stroke="${BRAND_COLORS.arm}"`);
		const { cx, cy, r } = MARK_PATHS.joint;
		expect(html).toContain(`cx="${cx}" cy="${cy}" r="${r}" fill="${BRAND_COLORS.arm}"`);
		expect(html).toContain(`background: ${BRAND_COLORS.tile};`);
		expect(html).toContain(`<meta name="theme-color" content="${BRAND_COLORS.theme}" />`);
	});

	it('écran de lancement : coupé si « réduire les animations », à l’impression et en natif', () => {
		const html = read('src/app.html');
		expect(html).toMatch(
			/prefers-reduced-motion: reduce\)\s*\{\s*#ks-splash\s*\{\s*display: none;/
		);
		expect(html).toMatch(/@media print\s*\{\s*#ks-splash\s*\{\s*display: none;/);
		expect(html).toContain('isNativePlatform');
		expect(html).toContain('aria-hidden="true"');
		expect(html).toContain("matchMedia('(prefers-reduced-motion: reduce)')");
	});

	it('écran de lancement : un toucher ou une touche le fait passer, sans clic à l’aveugle', () => {
		const html = read('src/app.html');
		expect(html).toContain("addEventListener('pointerdown', onPointer, true)");
		expect(html).toContain("addEventListener('keydown', onKey, true)");
		// Échap et Entrée passent l'animation sans agir sur la page dessous.
		expect(html).toMatch(/event\.key === 'Enter' \|\| event\.key === 'Escape'/);
		// Le clic qui suit le toucher « passer » est absorbé une seule fois.
		expect(html).toContain("addEventListener('click', swallowClick, true)");
		expect(html).toContain("removeEventListener('click', swallowClick, true)");
	});

	it('écran de lancement : 2 s au plus (demande de Nathan du 19/12), filet à 2,5 s', () => {
		const html = read('src/app.html');
		const out = /animation: ks-out ([\d.]+)s ease-in ([\d.]+)s forwards/.exec(html);
		expect(out).not.toBeNull();
		const total = Number(out![1]) + Number(out![2]);
		expect(total).toBeGreaterThanOrEqual(1.5);
		expect(total).toBeLessThanOrEqual(2);
		expect(html).toContain('setTimeout(finish, 2500)');
	});

	it('manifeste PWA et apps natives aux couleurs de la charte', () => {
		const vite = read('vite.config.ts');
		expect(vite).toContain(`background_color: '${BRAND_COLORS.tile}'`);
		expect(vite).toContain(`theme_color: '${BRAND_COLORS.theme}'`);
		const cap = read('capacitor.config.ts');
		expect(cap.match(/backgroundColor: '(#[0-9a-f]{6})'/g)).toEqual([
			`backgroundColor: '${BRAND_COLORS.tile}'`,
			`backgroundColor: '${BRAND_COLORS.tile}'`
		]);
		const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> };
		const native = pkg.scripts['make:native-assets'];
		expect(native.match(/#[0-9a-f]{6}/g)).toEqual(Array(4).fill(BRAND_COLORS.tile));
	});
});

describe('nom « KinéSuivi » : le K articulé est la première lettre (charte du 20/12/2026)', () => {
	const files = [
		'src/routes/kine/+layout.svelte',
		'src/routes/patient/+layout.svelte',
		'src/routes/login/+page.svelte'
	];
	const { clip, joint } = MARK_PATHS;

	it.each(files)('%s : même dessin que brand.ts, recadré sur la hauteur du K', (file) => {
		const src = read(file).replace(/\s+/g, ' ');
		expect(src).toContain(`viewBox="12 ${clip.y} 47 ${clip.height}"`);
		expect(src).toContain(`d="${MARK_PATHS.stem}"`);
		expect(src).toContain(`d="${MARK_PATHS.arms}"`);
		expect(src).toContain(`cx="${joint.cx}" cy="${joint.cy}" r="${joint.r}"`);
		// Plus de logo posé à côté du mot.
		expect(src).not.toContain('src="/favicon.svg"');
	});

	it.each(files)(
		'%s : lu « KinéSuivi » par les lecteurs d’écran, jamais « K inéSuivi »',
		(file) => {
			const src = read(file).replace(/\s+/g, ' ');
			expect(src).toMatch(/<svg class="wordmark-k"[^>]*aria-hidden="true"/);
			expect(src).toMatch(/<span class="wordmark-rest" aria-hidden="true">inéSuivi<\/span>/);
			expect(src).toMatch(/<span class="sr-only" ?> ?KinéSuivi ?<\/span/);
		}
	);

	it('écran de lancement : le K articulé suivi de « iné » puis « Suivi » en orange', () => {
		const html = read('src/app.html').replace(/\s+/g, ' ');
		expect(html).toContain('<span class="ks-rest">iné<b>Suivi</b></span>');
		expect(html).not.toContain('Kiné<b>Suivi</b>');
		// Hauteur d'une capitale d'Archivo, même réglage que .wordmark-k d'app.css.
		expect(html).toContain('height: 0.69em;');
		expect(read('src/app.css')).toMatch(/\.wordmark-k \{[^}]*height: 0\.69em;/);
	});

	it('favicon et icônes : le K seul (trop petit pour le mot)', () => {
		expect(read('static/favicon.svg')).not.toMatch(/inéSuivi|<text/);
	});
});
