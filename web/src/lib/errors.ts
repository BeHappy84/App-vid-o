/**
 * Traduction des erreurs PocketBase en messages français compréhensibles.
 *
 * PocketBase renvoie, pour une erreur de validation, un objet `data` du type
 * { champ: { code: "validation_required", message: "Cannot be blank." } }.
 * On garde un message par champ (affiché sous le champ) et un message général.
 */
import { ClientResponseError } from 'pocketbase';

export interface FormError {
	message: string;
	fields: Record<string, string>;
}

const CODE_MESSAGES: Record<string, string> = {
	validation_required: 'Champ obligatoire.',
	validation_not_unique: 'Cette valeur est déjà utilisée.',
	validation_invalid_email: 'Adresse e-mail invalide.',
	validation_invalid_format: 'Format invalide.',
	validation_min_text_constraint: 'Texte trop court.',
	validation_max_text_constraint: 'Texte trop long.',
	validation_min_less_equal_than_required: 'Valeur trop petite.',
	validation_max_greater_equal_than_required: 'Valeur trop grande.',
	validation_min_greater_equal_than_required: 'Valeur trop petite.',
	validation_max_less_equal_than_required: 'Valeur trop grande.',
	validation_not_a_number: 'Nombre attendu.',
	validation_invalid_mime_type: 'Type de fichier non accepté.',
	validation_file_size_limit: 'Fichier trop volumineux.',
	validation_invalid_date: 'Date invalide.',
	validation_values_mismatch: 'Les valeurs ne correspondent pas.',
	validation_length_too_short: 'Trop court.',
	validation_length_too_long: 'Trop long.',
	validation_missing_rel_records: 'Élément introuvable ou non autorisé.'
};

/** Messages spécifiques à un champ précis (prioritaires sur le message générique). */
const FIELD_MESSAGES: Record<string, Record<string, string>> = {
	slug: {
		validation_not_unique: 'Cet identifiant est déjà pris par un autre exercice.',
		validation_invalid_format: 'Minuscules, chiffres et tirets uniquement (ex. pont-fessier).'
	},
	patient: {
		validation_not_unique: 'Ce patient a déjà un programme actif.'
	}
};

function fieldMessage(field: string, code: string, fallback: string): string {
	return FIELD_MESSAGES[field]?.[code] ?? CODE_MESSAGES[code] ?? fallback;
}

export function toFormError(err: unknown): FormError {
	if (!(err instanceof ClientResponseError)) {
		return {
			message: err instanceof Error ? err.message : 'Erreur inattendue.',
			fields: {}
		};
	}
	if (err.isAbort) return { message: 'Requête annulée.', fields: {} };
	if (err.status === 0) {
		return { message: 'Serveur injoignable : vérifie ta connexion.', fields: {} };
	}

	const fields: Record<string, string> = {};
	const data = (err.response?.data ?? {}) as Record<string, unknown>;
	for (const [field, value] of Object.entries(data)) {
		if (value && typeof value === 'object' && 'code' in value) {
			const { code, message } = value as { code: string; message?: string };
			fields[field] = fieldMessage(field, code, message ?? 'Valeur invalide.');
		}
	}

	let message: string;
	if (Object.keys(fields).length > 0) message = 'Certains champs sont à corriger.';
	else if (err.status === 401) message = 'Ta session a expiré : reconnecte-toi.';
	else if (err.status === 403) message = 'Action non autorisée.';
	else if (err.status === 404) message = 'Élément introuvable (supprimé, ou non autorisé).';
	// 400 sans détail de champ : en général une règle d'accès non satisfaite.
	else if (err.status === 400) message = 'Action refusée par le serveur.';
	else if (err.status === 429) message = 'Trop d’essais. Réessaie dans un quart d’heure.';
	else message = `Erreur du serveur (${err.status}).`;

	return { message, fields };
}

/**
 * Erreur d'une transaction « batch » : PocketBase indique quelle opération a échoué
 * ({ data: { requests: { "1": { response: { status, data: {...} } } } } }).
 * Renvoie l'index de cette opération et son erreur traduite, ou null si ce n'est pas le cas.
 */
export function toBatchError(err: unknown): { index: number; error: FormError } | null {
	if (!(err instanceof ClientResponseError)) return null;
	const requests = (err.response?.data as { requests?: Record<string, unknown> } | undefined)
		?.requests;
	if (!requests || typeof requests !== 'object') return null;
	const [key, value] = Object.entries(requests)[0] ?? [];
	const response = (value as { response?: { status?: number; message?: string; data?: unknown } })
		?.response;
	if (key === undefined || !response) return null;
	const inner = new ClientResponseError({
		status: response.status ?? 400,
		response: { message: response.message ?? '', data: response.data ?? {} }
	});
	return { index: Number(key), error: toFormError(inner) };
}
