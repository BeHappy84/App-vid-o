import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TEXT_SCALES, parseTextScale, textScaleFactor } from './text-scale.ts';

describe('taille du texte dans l’app', () => {
	it('valeur inconnue ou absente = normale', () => {
		expect(parseTextScale(null)).toBe('normal');
		expect(parseTextScale('énorme')).toBe('normal');
		expect(parseTextScale('grand')).toBe('grand');
	});

	it('facteurs croissants, jamais plus petit que le réglage du téléphone', () => {
		const factors = TEXT_SCALES.map((s) => s.factor);
		expect(factors).toEqual([...factors].sort((a, b) => a - b));
		expect(Math.min(...factors)).toBe(1);
		expect(textScaleFactor('tres_grand')).toBe(1.3);
	});

	it('app.html applique le même réglage avant le premier affichage (pas de saut)', () => {
		const html = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
		expect(html).toContain("localStorage.getItem('kinesuivi:text-scale')");
		for (const s of TEXT_SCALES) expect(html).toContain(`${s.value}: ${s.factor}`);
	});

	it('le zoom de l’utilisateur n’est jamais bloqué', () => {
		const html = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
		expect(html).not.toMatch(/user-scalable\s*=\s*(no|0)|maximum-scale/);
	});
});
