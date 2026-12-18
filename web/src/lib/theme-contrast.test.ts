/**
 * Contrastes des deux palettes (B1b), calculés depuis app.css lui-même : une couleur changée
 * dans la feuille de style est vérifiée ici sans recopie. Seuils WCAG 2.2 : 4,5:1 pour le texte
 * (1.4.3), 3:1 pour les contours de champs, les tracés de graphique et les repères (1.4.11).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHART_COLORS, CHART_COLORS_DARK } from './charts.ts';

const css = readFileSync(new URL('../app.css', import.meta.url), 'utf8');

function block(selector: string): Record<string, string> {
	// Le sélecteur peut être groupé avec d'autres (« :root[data-theme='dark'], .on-nav {… »).
	const start = css.indexOf(selector);
	if (start < 0) throw new Error(`bloc ${selector} absent de app.css`);
	const body = css.slice(start, css.indexOf('}', start));
	return Object.fromEntries(
		[...body.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2]])
	);
}

const light = block(':root {');
const dark = { ...light, ...block(":root[data-theme='dark']") };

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

/** [texte, fond] : texte courant, liens, boutons, messages, pastilles. */
const TEXT_PAIRS: [string, string][] = [
	['text', 'bg'],
	['text', 'surface'],
	['text', 'surface-alt'],
	['text', 'primary-soft'],
	['text', 'paused-bg'],
	['text', 'ok-soft'],
	['text-muted', 'bg'],
	['text-muted', 'surface'],
	['text-muted', 'surface-alt'],
	['primary-dark', 'surface'],
	['primary-dark', 'bg'],
	['primary-dark', 'primary-soft'],
	['primary-dark', 'surface-alt'],
	['primary', 'surface'],
	['on-primary', 'primary'],
	['on-primary', 'primary-dark'],
	['ok', 'surface'],
	['warn', 'surface'],
	['danger', 'surface'],
	['danger-text', 'danger-soft'],
	['ok-text', 'ok-soft'],
	['warn-text', 'warn-soft'],
	['neutral-text', 'surface-alt'],
	['banner-text', 'banner-bg']
];

/** [repère, fond] : contours de champ, contour de focus, séparateurs significatifs. */
const UI_PAIRS: [string, string][] = [
	['input-border', 'surface'],
	['primary', 'bg'],
	['primary', 'surface'],
	['text-muted', 'surface']
];

describe.each([
	['clair', light],
	['sombre', dark]
])('palette %s', (_name, palette) => {
	it('définit toutes les couleurs utilisées dans les tests', () => {
		for (const [a, b] of [...TEXT_PAIRS, ...UI_PAIRS]) {
			expect(palette[a], a).toMatch(/^#/);
			expect(palette[b], b).toMatch(/^#/);
		}
	});

	it.each(TEXT_PAIRS)('texte %s sur %s : au moins 4,5:1', (fg, bg) => {
		expect(contrast(palette[fg], palette[bg])).toBeGreaterThanOrEqual(4.5);
	});

	it.each(UI_PAIRS)('repère %s sur %s : au moins 3:1', (fg, bg) => {
		expect(contrast(palette[fg], palette[bg])).toBeGreaterThanOrEqual(3);
	});
});

describe('palette sombre', () => {
	it('redéfinit chaque couleur de la palette claire (aucune oubliée)', () => {
		const darkOnly = block(":root[data-theme='dark']");
		expect(Object.keys(darkOnly).sort()).toEqual(Object.keys(light).sort());
	});

	it("n'est appliquée qu'à l'écran (le papier reste clair)", () => {
		const darkStart = css.indexOf(":root[data-theme='dark']");
		const screen = css.lastIndexOf('@media screen {', darkStart);
		expect(screen).toBeGreaterThan(-1);
		expect(css.slice(screen, darkStart)).not.toContain('}');
	});
});

describe('couleurs des graphiques', () => {
	it.each(Object.keys(CHART_COLORS) as (keyof typeof CHART_COLORS)[])(
		'%s : au moins 3:1 sur le fond, en clair et en sombre',
		(key) => {
			expect(contrast(CHART_COLORS[key], light.surface)).toBeGreaterThanOrEqual(3);
			expect(contrast(CHART_COLORS_DARK[key], dark.surface)).toBeGreaterThanOrEqual(3);
		}
	);
});

describe('outil de calcul', () => {
	it('donne 21:1 pour noir sur blanc et 1:1 pour une couleur sur elle-même', () => {
		expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
		expect(contrast('#1f6f8b', '#1f6f8b')).toBe(1);
	});
});
