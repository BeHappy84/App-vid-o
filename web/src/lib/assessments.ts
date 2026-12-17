/**
 * Mesures de suivi saisies par le kiné (tâche A8) — logique pure, testée (assessments.test.ts).
 *
 * Trois tests fonctionnels courants en rééducation et en réentraînement à l'effort. L'app
 * enregistre et montre l'évolution ; elle n'interprète JAMAIS (pas de « normal / anormal », pas
 * de seuil, pas de couleur de jugement) : c'est le kiné qui lit (règle 3 du projet).
 *
 * Sources des protocoles (résumés pour le kiné, à valider par Nathan) :
 * - Lever de chaise en 30 s : Jones CJ, Rikli RE, Beam WC. A 30-s chair-stand test as a
 *   measure of lower body strength in community-residing older adults. Res Q Exerc Sport.
 *   1999;70(2):113-9. https://pubmed.ncbi.nlm.nih.gov/10380242/
 * - Timed Up and Go : Podsiadlo D, Richardson S. The timed "Up & Go": a test of basic
 *   functional mobility for frail elderly persons. J Am Geriatr Soc. 1991;39(2):142-8.
 *   https://pubmed.ncbi.nlm.nih.gov/1991946/
 * - Test de marche de 6 minutes : ATS Committee on Proficiency Standards for Clinical Pulmonary
 *   Function Laboratories. ATS statement: guidelines for the six-minute walk test. Am J Respir
 *   Crit Care Med. 2002;166(1):111-7. https://pubmed.ncbi.nlm.nih.gov/12091180/
 */
import type { Assessment, AssessmentTest } from './types.ts';

export interface AssessmentDefinition {
	label: string;
	/** Unité affichée après la valeur. */
	unit: string;
	/** Nom de l'unité en toutes lettres (lecteurs d'écran, tableaux). */
	unitLong: string;
	/** Bornes de saisie plausibles (refus des fautes de frappe, pas un jugement clinique). */
	min: number;
	max: number;
	/** Pas de saisie : 1 (entier) ou 0,1 (dixième de seconde). */
	step: number;
	/** Rappel du protocole pour le kiné (même mesure à chaque fois = comparaison possible). */
	protocol: string;
	source: string;
	/** Ce que mesure le test, dit simplement au patient (tutoiement). */
	patientHint: string;
}

export const ASSESSMENT_TESTS: Record<AssessmentTest, AssessmentDefinition> = {
	lever_chaise_30s: {
		label: 'Lever de chaise en 30 s',
		unit: 'levers',
		unitLong: 'levers complets',
		min: 0,
		max: 60,
		step: 1,
		protocol:
			'Chaise d’environ 43 cm sans accoudoirs contre un mur, bras croisés sur la poitrine : nombre de levers complets en 30 secondes.',
		patientHint: 'Combien de fois tu te lèves de la chaise en 30 secondes.',
		source:
			'Jones CJ, Rikli RE, Beam WC. Res Q Exerc Sport. 1999;70(2):113-9. https://pubmed.ncbi.nlm.nih.gov/10380242/'
	},
	tug: {
		label: 'Timed Up and Go',
		unit: 's',
		unitLong: 'secondes',
		min: 1,
		max: 300,
		step: 0.1,
		protocol:
			'Depuis une chaise à accoudoirs : se lever, marcher 3 m à allure habituelle et sûre, faire demi-tour, revenir s’asseoir. Chaussures et aide technique habituelles (à noter).',
		patientHint: 'Le temps pour te lever, marcher 3 mètres, revenir et te rasseoir.',
		source:
			'Podsiadlo D, Richardson S. J Am Geriatr Soc. 1991;39(2):142-8. https://pubmed.ncbi.nlm.nih.gov/1991946/'
	},
	marche_6min: {
		label: 'Test de marche de 6 minutes',
		unit: 'm',
		unitLong: 'mètres',
		min: 0,
		max: 1500,
		step: 1,
		protocol:
			'Couloir plat de 30 m, demi-tours autour de plots, encouragements standardisés : distance parcourue en 6 minutes. Noter FC, effort (Borg) et arrêts éventuels.',
		patientHint: 'La distance que tu marches en 6 minutes.',
		source:
			'ATS statement: guidelines for the six-minute walk test. Am J Respir Crit Care Med. 2002;166(1):111-7. https://pubmed.ncbi.nlm.nih.gov/12091180/'
	}
};

export const ASSESSMENT_ORDER: AssessmentTest[] = ['lever_chaise_30s', 'tug', 'marche_6min'];

/** « 12,5 s », « 420 m » (virgule décimale française). */
export function formatAssessmentValue(test: AssessmentTest, value: number): string {
	const def = ASSESSMENT_TESTS[test];
	const shown = def.step < 1 ? value.toFixed(1).replace('.', ',') : String(Math.round(value));
	return `${shown} ${def.unit}`;
}

/** « 2026-12-17 » → « 17/12/2026 ». */
export function formatDay(day: string): string {
	return day.split('-').reverse().join('/');
}

export interface AssessmentDraft {
	test: AssessmentTest;
	day: string;
	/** Texte saisi (virgule ou point acceptés). */
	value: string;
	heartRate: string;
	effort: string;
	note: string;
}

export type AssessmentInput = Pick<
	Assessment,
	'test' | 'day' | 'value' | 'heart_rate' | 'effort' | 'note'
>;

export type DraftCheck =
	| { ok: true; data: AssessmentInput }
	| { ok: false; field: 'day' | 'value' | 'heartRate' | 'effort'; message: string };

const parseNumber = (text: string): number | null => {
	const t = text.trim().replace(',', '.');
	if (!t) return null;
	const n = Number(t);
	return Number.isFinite(n) ? n : null;
};

/**
 * Vérifie une saisie du kiné. `today` = jour local (« AAAA-MM-JJ ») : pas de mesure datée dans
 * le futur. FC et effort sont facultatifs (vide = non mesuré, enregistré 0).
 */
export function checkDraft(draft: AssessmentDraft, today: string): DraftCheck {
	const def = ASSESSMENT_TESTS[draft.test];
	if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.day)) {
		return { ok: false, field: 'day', message: 'Indique la date du test.' };
	}
	if (draft.day > today) {
		return { ok: false, field: 'day', message: 'La date du test ne peut pas être dans le futur.' };
	}
	const value = parseNumber(draft.value);
	if (value === null) {
		return { ok: false, field: 'value', message: `Indique le résultat (${def.unitLong}).` };
	}
	if (value < def.min || value > def.max) {
		return {
			ok: false,
			field: 'value',
			message: `Le résultat doit être entre ${def.min} et ${def.max} ${def.unitLong}.`
		};
	}
	if (def.step === 1 && !Number.isInteger(value)) {
		return {
			ok: false,
			field: 'value',
			message: `Le résultat est un nombre entier (${def.unitLong}).`
		};
	}
	const heartRate = parseNumber(draft.heartRate);
	if (heartRate !== null && (!Number.isInteger(heartRate) || heartRate < 30 || heartRate > 250)) {
		return {
			ok: false,
			field: 'heartRate',
			message: 'La fréquence cardiaque est un nombre entier entre 30 et 250 (ou laisse vide).'
		};
	}
	const effort = parseNumber(draft.effort);
	if (effort !== null && (!Number.isInteger(effort) || effort < 0 || effort > 10)) {
		return {
			ok: false,
			field: 'effort',
			message: 'L’effort ressenti est un nombre entier de 0 à 10 (ou laisse vide).'
		};
	}
	return {
		ok: true,
		data: {
			test: draft.test,
			day: draft.day,
			value: def.step < 1 ? Math.round(value * 10) / 10 : value,
			heart_rate: heartRate ?? 0,
			effort: effort ?? 0,
			note: draft.note.trim()
		}
	};
}

export interface AssessmentSeries {
	test: AssessmentTest;
	/** Du plus ancien au plus récent (même jour : ordre de saisie). */
	points: Assessment[];
}

/** Mesures rangées par test (ordre fixe), seulement les tests qui ont des mesures. */
export function seriesByTest(list: readonly Assessment[]): AssessmentSeries[] {
	return ASSESSMENT_ORDER.map((test) => ({
		test,
		points: list
			.filter((a) => a.test === test)
			.sort((a, b) => (a.day === b.day ? (a.created < b.created ? -1 : 1) : a.day < b.day ? -1 : 1))
	})).filter((s) => s.points.length > 0);
}

/**
 * Résumé neutre d'une série (texte du graphique pour les lecteurs d'écran) : première et
 * dernière valeur, écart chiffré. Aucun mot de jugement (« mieux », « amélioration »…) : pour le
 * TUG, une baisse de temps n'est pas « meilleure » aux yeux de l'app, c'est au kiné de lire.
 */
export function seriesSummary(series: AssessmentSeries): string {
	const def = ASSESSMENT_TESTS[series.test];
	const first = series.points[0];
	const last = series.points[series.points.length - 1];
	const count = series.points.length;
	const head = `${def.label} : ${count} mesure${count > 1 ? 's' : ''}`;
	if (count === 1) {
		return `${head}, le ${formatDay(first.day)} : ${formatAssessmentValue(series.test, first.value)}.`;
	}
	const diff = last.value - first.value;
	const diffText =
		diff === 0
			? 'même valeur'
			: `écart de ${diff > 0 ? '+' : '−'}${formatAssessmentValue(series.test, Math.abs(diff))}`;
	return `${head}. Première le ${formatDay(first.day)} : ${formatAssessmentValue(series.test, first.value)} ; dernière le ${formatDay(last.day)} : ${formatAssessmentValue(series.test, last.value)} (${diffText}).`;
}
