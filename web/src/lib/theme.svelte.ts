/**
 * Couleurs de l'écran (tâche B1b) : automatique (celles du téléphone), clair ou sombre.
 * Par défaut : sombre = la charte « Club » choisie par Nathan le 12/12/2026 (fusion du
 * 18/12/2026 ; le clair est la version papier de la charte).
 *
 * Réglage gardé sur l'appareil (pas sur le compte) : c'est un confort de lecture propre à
 * l'écran, utile avant même la connexion. Le thème choisi est posé sur <html> (`data-theme`),
 * app.css redéfinit alors les couleurs ; l'impression reste toujours claire.
 *
 * L'état est partagé (graphiques, lecteur 3D) : un objet `$state` unique, modifié en place.
 */
import { platform } from './platform.ts';

export type ThemePref = 'auto' | 'light' | 'dark';
export type Theme = 'light' | 'dark';

export const THEME_PREFS: readonly { value: ThemePref; label: string }[] = [
	{ value: 'dark', label: 'Sombre (par défaut)' },
	{ value: 'light', label: 'Clair' },
	{ value: 'auto', label: 'Automatique (comme le téléphone)' }
];

/** Réglage sans choix enregistré : la charte « Club » (sombre). */
export const DEFAULT_THEME_PREF: ThemePref = 'dark';

const STORAGE_KEY = 'theme';

/** Couleur de la barre du navigateur / du système (même fond que l'en-tête). */
export const THEME_COLOR: Record<Theme, string> = { light: '#1b1c1f', dark: '#121315' };

/** Valeur stockée → réglage (toute valeur inconnue ou absente = réglage par défaut). */
export function parseThemePref(value: string | null): ThemePref {
	return value === 'light' || value === 'dark' || value === 'auto' ? value : DEFAULT_THEME_PREF;
}

/** Thème réellement affiché : le choix du patient, sinon celui du système. */
export function resolveTheme(pref: ThemePref, systemDark: boolean): Theme {
	if (pref === 'auto') return systemDark ? 'dark' : 'light';
	return pref;
}

export const theme = $state<{ pref: ThemePref; dark: boolean }>({
	pref: DEFAULT_THEME_PREF,
	dark: DEFAULT_THEME_PREF === 'dark'
});

let systemDark = false;

function apply(): void {
	const resolved = resolveTheme(theme.pref, systemDark);
	theme.dark = resolved === 'dark';
	if (typeof document === 'undefined') return;
	document.documentElement.dataset.theme = resolved;
	document
		.querySelector('meta[name="theme-color"]')
		?.setAttribute('content', THEME_COLOR[resolved]);
	platform.setSystemBarsDark(theme.dark);
}

/**
 * À appeler une fois au démarrage : lit le réglage, suit les changements du système (le
 * téléphone qui passe en sombre le soir). Renvoie la fonction qui arrête l'écoute.
 */
export function initTheme(): () => void {
	theme.pref = parseThemePref(platform.storage.get(STORAGE_KEY));
	const query =
		typeof window !== 'undefined' && 'matchMedia' in window
			? window.matchMedia('(prefers-color-scheme: dark)')
			: null;
	systemDark = query?.matches ?? false;
	apply();
	if (!query) return () => {};
	const onChange = (event: MediaQueryListEvent) => {
		systemDark = event.matches;
		apply();
	};
	query.addEventListener('change', onChange);
	return () => query.removeEventListener('change', onChange);
}

export function setThemePref(pref: ThemePref): void {
	theme.pref = pref;
	if (pref === DEFAULT_THEME_PREF) platform.storage.remove(STORAGE_KEY);
	else platform.storage.set(STORAGE_KEY, pref);
	apply();
}
