/** Règles de l'activation de compte, sans dépendance (testées sans navigateur). */

/** Même règle que le serveur (champ `users.username`). */
export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,29}$/;

/** « ab cd-ef gh » → « ABCDEFGH ». */
export function normalizeCode(raw: string): string {
	return raw.toUpperCase().replace(/[\s-]/g, '');
}

/**
 * Proposition d'identifiant à partir du prénom : « Léo » → « leo », « Marie-Ève » → « marie-eve ».
 * Le patient peut la changer.
 */
export function suggestUsername(firstName: string): string {
	return firstName
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9._-]+/g, '-')
		.replace(/^[^a-z0-9]+|-+$/g, '')
		.slice(0, 30);
}
