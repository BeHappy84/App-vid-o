/**
 * Identifiants PocketBase générés côté client : 15 caractères [a-z0-9].
 * Utile pour créer en une seule transaction (batch) un enregistrement ET ceux qui pointent
 * vers lui (ex. un programme et ses exercices) : il faut connaître l'id avant l'envoi.
 */
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function newRecordId(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(15));
	// 252 = plus grand multiple de 36 ≤ 256 : on rejette au-delà pour une répartition uniforme.
	let id = '';
	for (const b of bytes) {
		id += b < 252 ? ALPHABET[b % 36] : ALPHABET[Math.floor(Math.random() * 36)];
	}
	return id;
}
