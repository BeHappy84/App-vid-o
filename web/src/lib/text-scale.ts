/**
 * Taille du texte choisie dans l'app (menu « Réglages », 20/12/2026), en plus de celle du
 * téléphone : utile quand on ne sait pas régler le téléphone, ou sur un ordinateur partagé.
 * Logique pure, testée (text-scale.test.ts). Réglage de l'APPAREIL (pas du compte) : il est
 * lu avant la connexion, dès le chargement de la page (script d'app.html), pour que le texte ne
 * change pas de taille sous les yeux (pas de saut de mise en page).
 *
 * La valeur devient la variable CSS `--text-scale` sur <html> : toutes les tailles sont en rem,
 * elles suivent ; la lecture facile (×1,25) s'y ajoute.
 */
export type TextScale = 'normal' | 'grand' | 'tres_grand';

export const TEXT_SCALES: { value: TextScale; label: string; factor: number }[] = [
	{ value: 'normal', label: 'Normale', factor: 1 },
	{ value: 'grand', label: 'Grande', factor: 1.15 },
	{ value: 'tres_grand', label: 'Très grande', factor: 1.3 }
];

/** Clé de stockage (préfixe `kinesuivi:` ajouté par platform.storage ; app.html la lit telle quelle). */
export const TEXT_SCALE_KEY = 'text-scale';

/** Valeur stockée → réglage ; toute valeur inconnue = normale. */
export function parseTextScale(value: string | null): TextScale {
	return TEXT_SCALES.some((s) => s.value === value) ? (value as TextScale) : 'normal';
}

export function textScaleFactor(scale: TextScale): number {
	return TEXT_SCALES.find((s) => s.value === scale)?.factor ?? 1;
}
