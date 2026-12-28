/**
 * Routines d'étirement rendues disponibles à un patient (tâche D17, 28/12/2026) — règles
 * PURES, sans accès à la base. Utilisées par pb_hooks/patient_routines.pb.js et testées avec
 * Vitest (web/src/lib/routine-rules.test.ts).
 *
 * Une routine de patient est une COPIE faite par le kiné (titre, exercices, dosage) : le
 * patient la lit telle quelle. Le serveur vérifie la liste d'exercices et en déduit lui-même le
 * champ `exercises` (relation multiple) qui ouvre au patient la lecture de ces fiches : la
 * règle d'accès des exercices ne dépend donc jamais d'une liste envoyée à part par le client.
 */

/** Au plus 12 exercices dans une routine (une routine dure 5 à 20 minutes). */
const MAX_ITEMS = 12;

/** Identifiant PocketBase : 15 caractères [a-z0-9]. */
const ID = /^[a-z0-9]{15}$/;

/** Bornes du dosage : mêmes que program_items (0 = non utilisé). */
const BOUNDS = {
	sets: [1, 20],
	reps: [0, 200],
	hold_seconds: [0, 600],
	rest_seconds: [0, 600]
};

const SIDES = ['les_deux', 'sans_objet'];

function isInt(n, min, max) {
	return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
}

/**
 * Vérifie la liste d'exercices d'une routine de patient.
 * @param {unknown} items valeur du champ JSON `items`
 * @returns {{ error: string } | { exercises: string[] }} message d'erreur en français, ou
 *   les identifiants d'exercices (sans doublon, dans l'ordre) à écrire dans `exercises`
 */
function checkRoutineItems(items) {
	if (!Array.isArray(items) || items.length === 0)
		return { error: 'La routine doit contenir au moins un exercice.' };
	if (items.length > MAX_ITEMS)
		return { error: `Une routine contient au plus ${MAX_ITEMS} exercices.` };
	const ids = [];
	for (let i = 0; i < items.length; i++) {
		const it = items[i];
		const where = `Exercice ${i + 1}`;
		if (!it || typeof it !== 'object') return { error: `${where} : format invalide.` };
		if (!ID.test(String(it.exercise || ''))) return { error: `${where} : fiche inconnue.` };
		for (const key of Object.keys(BOUNDS)) {
			const [min, max] = BOUNDS[key];
			if (!isInt(it[key], min, max))
				return { error: `${where} : « ${key} » doit être un entier entre ${min} et ${max}.` };
		}
		if (it.reps === 0 && it.hold_seconds === 0)
			return { error: `${where} : indique des répétitions ou un temps de maintien.` };
		if (!SIDES.includes(it.side))
			return { error: `${where} : côté « des deux côtés » ou « sans objet » seulement.` };
		if (typeof it.note !== 'string' || it.note.length > 300)
			return { error: `${where} : consigne de 300 caractères au plus.` };
		const allowed = ['exercise', 'side', 'note', ...Object.keys(BOUNDS)];
		for (const key of Object.keys(it))
			if (!allowed.includes(key)) return { error: `${where} : champ « ${key} » inattendu.` };
		if (!ids.includes(it.exercise)) ids.push(it.exercise);
	}
	return { exercises: ids };
}

module.exports = { MAX_ITEMS, checkRoutineItems };
