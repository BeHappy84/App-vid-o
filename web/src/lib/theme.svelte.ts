/**
 * Couleurs de l'écran (tâche B1b) : automatique (celles du téléphone), clair ou sombre.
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
	{ value: 'auto', label: 'Automatique (comme le téléphone)' },
	{ value: 'light', label: 'Clair' },
	{ value: 'dark', label: 'Sombre' }
];

const STORAGE_KEY = 'theme';

/** Couleur de la barre du navigateur / du système (même fond que l'en-tête). */
export const THEME_COLOR: Record<Theme, string> = { light: '#1f6f8b', dark: '#121518' };

/** Valeur stockée → réglage (toute valeur inconnue ou absente = automatique). */
export function parseThemePref(value: string | null): ThemePref {
	return value === 'light' || value === 'dark' ? value : 'auto';
}

/** Thème réellement affiché : le choix du patient, sinon celui du système. */
export function resolveTheme(pref: ThemePref, systemDark: boolean): Theme {
	if (pref === 'auto') return systemDark ? 'dark' : 'light';
	return pref;
}

export const theme = $state<{ pref: ThemePref; dark: boolean }>({ pref: 'auto', dark: false });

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
	if (pref === 'auto') platform.storage.remove(STORAGE_KEY);
	else platform.storage.set(STORAGE_KEY, pref);
	apply();
}
