// @ts-check
/**
 * Aides pour écrire les programmes modèles (demande de Nathan du 18/12/2026).
 *
 * Un modèle ne contient QUE des exercices de la bibliothèque (désignés par leur slug), avec un
 * dosage de départ et, si utile, des paliers par semaine. Tout est « à valider » par Nathan et
 * cite ses sources (références vérifiées de scripts/exercises/refs.js). Ce texte s'adresse au
 * KINÉ : le modèle est une base qu'il copie dans le programme d'un patient puis adapte.
 */

/**
 * @typedef {{ week: number, sets: number, reps?: number, hold_seconds?: number,
 *   rest_seconds?: number, load?: string, note?: string }} TemplateStage
 * @typedef {{ exercise: string, sets: number, reps?: number, hold_seconds?: number,
 *   rest_seconds?: number, side?: 'les_deux' | 'sans_objet' | 'a_choisir', load?: string,
 *   note?: string, stages?: TemplateStage[] }} TemplateItemInput
 * @typedef {Required<Omit<TemplateItemInput, 'stages'>> & { stages: Required<TemplateStage>[] }} TemplateItem
 * @typedef {{
 *   slug: string, title: string, condition: string,
 *   category: 'rachis' | 'membre_inferieur' | 'membre_superieur' | 'post_operatoire' |
 *     'neurologie' | 'cardio_respiratoire' | 'geriatrie' | 'souplesse' | 'chronique',
 *   summary: string, goal: string, sessions_per_week: number, duration_weeks: number,
 *   items: TemplateItemInput[], red_flags: string, kine_notes: string, missing?: string,
 *   sources: string[], frequency: string,
 *   for_whom?: import('./for-whom.js').ForWhom
 * }} TemplateInput
 */

/**
 * Exercice d'un modèle (valeurs absentes = 0 ou vide, comme dans program_items).
 * @param {string} exercise slug de l'exercice
 * @param {Omit<TemplateItemInput, 'exercise'>} dosage
 * @returns {TemplateItemInput}
 */
export const item = (exercise, dosage) => ({ exercise, ...dosage });

/**
 * Normalise un exercice : toutes les valeurs présentes (0 ou vide), paliers triés.
 * Une valeur absente d'un palier reprend celle de l'exercice (le palier ne change que ce qu'il dit).
 * @param {TemplateItemInput} i
 * @returns {TemplateItem}
 */
export function normalizeItem(i) {
	return {
		exercise: i.exercise,
		sets: i.sets,
		reps: i.reps ?? 0,
		hold_seconds: i.hold_seconds ?? 0,
		rest_seconds: i.rest_seconds ?? 0,
		side: i.side ?? 'les_deux',
		load: i.load ?? '',
		note: i.note ?? '',
		stages: (i.stages ?? [])
			.map((s) => ({
				week: s.week,
				sets: s.sets,
				reps: s.reps ?? i.reps ?? 0,
				hold_seconds: s.hold_seconds ?? i.hold_seconds ?? 0,
				rest_seconds: s.rest_seconds ?? i.rest_seconds ?? 0,
				load: s.load ?? i.load ?? '',
				note: s.note ?? ''
			}))
			.sort((a, b) => a.week - b.week)
	};
}
