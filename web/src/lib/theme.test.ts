import { describe, expect, it } from 'vitest';
import { THEME_PREFS, parseThemePref, resolveTheme } from './theme.svelte.ts';

describe('couleurs de l’écran (B1b)', () => {
	it('lit le réglage stocké ; toute valeur inconnue revient à « automatique »', () => {
		expect(parseThemePref('light')).toBe('light');
		expect(parseThemePref('dark')).toBe('dark');
		expect(parseThemePref(null)).toBe('auto');
		expect(parseThemePref('sombre')).toBe('auto');
	});

	it('« automatique » suit le téléphone, un choix explicite l’emporte', () => {
		expect(resolveTheme('auto', true)).toBe('dark');
		expect(resolveTheme('auto', false)).toBe('light');
		expect(resolveTheme('light', true)).toBe('light');
		expect(resolveTheme('dark', false)).toBe('dark');
	});

	it('propose les trois choix, automatique en premier', () => {
		expect(THEME_PREFS.map((p) => p.value)).toEqual(['auto', 'light', 'dark']);
	});
});
