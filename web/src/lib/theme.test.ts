import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME_PREF, THEME_PREFS, parseThemePref, resolveTheme } from './theme.svelte.ts';

describe('couleurs de l’écran (B1b)', () => {
	it('lit le réglage stocké ; absent ou inconnu : sombre (charte « Club », par défaut)', () => {
		expect(DEFAULT_THEME_PREF).toBe('dark');
		expect(parseThemePref('light')).toBe('light');
		expect(parseThemePref('auto')).toBe('auto');
		expect(parseThemePref('dark')).toBe('dark');
		expect(parseThemePref(null)).toBe('dark');
		expect(parseThemePref('sombre')).toBe('dark');
	});

	it('« automatique » suit le téléphone, un choix explicite l’emporte', () => {
		expect(resolveTheme('auto', true)).toBe('dark');
		expect(resolveTheme('auto', false)).toBe('light');
		expect(resolveTheme('light', true)).toBe('light');
		expect(resolveTheme('dark', false)).toBe('dark');
	});

	it('propose les trois choix, le réglage par défaut en premier', () => {
		expect(THEME_PREFS.map((p) => p.value)).toEqual(['dark', 'light', 'auto']);
	});
});
