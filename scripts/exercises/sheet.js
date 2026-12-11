// @ts-check
/**
 * Fabrique de fiches : complète les champs communs (respiration, précautions) selon le type
 * d'exercice, pour que chaque fiche régionale ne contienne que ce qui lui est propre.
 * Tous les textes destinés au patient tutoient ; `dosage_reference` et `sources` s'adressent
 * au kiné.
 */

/**
 * @typedef {{
 *   slug: string, title: string, body_areas: string[], type: string, level: number,
 *   equipment: string[], start_position: string, instructions: string, breathing: string,
 *   common_errors: string, precautions: string, muscles: string, dosage_reference: string,
 *   sources: string[]
 * }} ExerciseSheet
 */

/** @type {Record<string, string>} */
const DEFAULT_BREATHING = {
	renforcement: 'Souffle pendant l’effort, inspire au retour. Ne bloque jamais ta respiration.',
	etirement: 'Respire lentement et profondément pendant le maintien.',
	mobilite: 'Respire calmement, au rythme du mouvement.',
	proprioception: 'Respire normalement, sans bloquer ta respiration.',
	cardio:
		'Tu dois pouvoir parler par phrases courtes pendant l’exercice : si tu ne peux plus parler, ralentis.',
	respiratoire: 'Suis le rythme décrit dans le déroulé, sans forcer.'
};

/** @type {Record<string, string>} */
const DEFAULT_PRECAUTIONS = {
	renforcement:
		'Une gêne musculaire est normale ; une douleur vive ou qui augmente ne l’est pas : arrête et parles-en à ton kiné.',
	etirement:
		'L’étirement doit tirer sans faire mal, sans à-coups. Arrête en cas de douleur, de fourmillements ou d’engourdissement.',
	mobilite:
		'Reste dans l’amplitude qui ne fait pas mal. Arrête si une douleur vive apparaît et parles-en à ton kiné.',
	proprioception:
		'Garde toujours un appui stable à portée de main (chaise, mur, plan de travail). Arrête si tu as des vertiges.',
	cardio:
		'Arrête et préviens ton kiné ou un médecin en cas de douleur dans la poitrine, de malaise, de palpitations ou d’essoufflement inhabituel.',
	respiratoire:
		'Arrête si la tête tourne ou si tu te sens mal. En cas d’essoufflement inhabituel ou qui s’aggrave, contacte ton médecin.'
};

/**
 * Déroulé en paragraphes HTML (le champ `instructions` est un éditeur riche).
 * @param {...string} steps
 */
export const p = (...steps) => steps.map((s) => `<p>${s}</p>`).join('');

/**
 * Complète une fiche (respiration et précautions par défaut selon le type).
 * @param {Omit<ExerciseSheet, 'breathing' | 'precautions'> & { breathing?: string, precautions?: string }} s
 * @returns {ExerciseSheet}
 */
export function sheet(s) {
	return {
		...s,
		breathing: s.breathing ?? DEFAULT_BREATHING[s.type] ?? '',
		precautions: s.precautions ?? DEFAULT_PRECAUTIONS[s.type] ?? ''
	};
}
