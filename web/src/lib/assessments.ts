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
import type { Assessment, AssessmentAid, AssessmentTest } from './types.ts';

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

/**
 * Conditions de passation (tests de terrain, 20/12/2026) : ce qui doit être pareil d'une fois à
 * l'autre pour que deux mesures se comparent, et ce que les protocoles demandent de noter.
 * - TUG : aide technique habituelle (Podsiadlo 1991).
 * - Marche de 6 min (ATS 2002) : aide technique habituelle, arrêts, longueur du couloir (30 m
 *   recommandés), oxygène (même débit à chaque test), saturation et essoufflement (Borg) en fin.
 * - Lever de chaise 30 s : protocole fixe (bras croisés, chaise de 43 cm) : rien à ajouter.
 */
export type ConditionField = 'aid' | 'stops' | 'track_m' | 'oxygen_lpm' | 'spo2' | 'dyspnea';

export const CONDITION_FIELDS: Record<AssessmentTest, ConditionField[]> = {
	lever_chaise_30s: [],
	tug: ['aid'],
	marche_6min: ['aid', 'stops', 'track_m', 'oxygen_lpm', 'spo2', 'dyspnea']
};

export const AID_LABELS: Record<AssessmentAid, string> = {
	aucune: 'Sans aide',
	canne: 'Une canne',
	deux_cannes: 'Deux cannes ou béquilles',
	deambulateur: 'Déambulateur',
	autre: 'Autre aide (voir remarques)'
};

export const AID_ORDER: AssessmentAid[] = [
	'aucune',
	'canne',
	'deux_cannes',
	'deambulateur',
	'autre'
];

/** « 2,5 l/min » ; 0 → « sans oxygène ». */
export function formatOxygen(lpm: number): string {
	if (!lpm) return 'sans oxygène';
	return `${String(Math.round(lpm * 10) / 10).replace('.', ',')} l/min`;
}

/**
 * Conditions notées d'une mesure, en clair (tableaux, rapport) : seulement ce qui a été saisi.
 * Ex. « Une canne · 2 arrêts · couloir 30 m · SpO2 fin 91 % · essoufflement 5/10 » (oxygène : seulement si un débit est noté, 0 = non noté).
 */
export function conditionsText(a: Assessment): string {
	const fields = CONDITION_FIELDS[a.test];
	const parts: string[] = [];
	if (fields.includes('aid') && a.aid) parts.push(AID_LABELS[a.aid]);
	if (fields.includes('stops') && a.stops !== '' && a.stops !== undefined)
		parts.push(a.stops === '0' ? 'aucun arrêt' : `${a.stops} arrêt${a.stops === '1' ? '' : 's'}`);
	if (fields.includes('track_m') && a.track_m > 0) parts.push(`couloir ${a.track_m} m`);
	if (fields.includes('oxygen_lpm') && a.oxygen_lpm > 0)
		parts.push(`oxygène ${formatOxygen(a.oxygen_lpm)}`);
	if (fields.includes('spo2') && a.spo2 > 0) parts.push(`SpO2 fin ${a.spo2} %`);
	if (fields.includes('dyspnea') && a.dyspnea !== '' && a.dyspnea !== undefined)
		parts.push(`essoufflement ${a.dyspnea}/10`);
	return parts.join(' · ');
}

/**
 * Conditions de mise en place qui ont CHANGÉ depuis la mesure précédente du même test (aide
 * technique, couloir, oxygène). Constat factuel pour le kiné (« ces deux mesures ne se passent
 * pas dans les mêmes conditions »), jamais un jugement sur le résultat. Une condition non notée
 * d'un côté ou de l'autre n'est pas comparée (on ne sait pas).
 */
export function conditionChanges(previous: Assessment | undefined, current: Assessment): string[] {
	if (!previous || previous.test !== current.test) return [];
	const fields = CONDITION_FIELDS[current.test];
	const out: string[] = [];
	if (fields.includes('aid') && previous.aid && current.aid && previous.aid !== current.aid)
		out.push(`aide technique (${AID_LABELS[previous.aid]} → ${AID_LABELS[current.aid]})`);
	if (
		fields.includes('track_m') &&
		previous.track_m > 0 &&
		current.track_m > 0 &&
		previous.track_m !== current.track_m
	)
		out.push(`couloir (${previous.track_m} m → ${current.track_m} m)`);
	if (fields.includes('oxygen_lpm') && (previous.oxygen_lpm ?? 0) !== (current.oxygen_lpm ?? 0))
		out.push(
			`oxygène (${formatOxygen(previous.oxygen_lpm ?? 0)} → ${formatOxygen(current.oxygen_lpm ?? 0)})`
		);
	return out;
}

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
	/** Conditions (seulement celles du test choisi sont gardées). */
	aid: AssessmentAid | '';
	stops: string;
	trackM: string;
	oxygen: string;
	spo2: string;
	dyspnea: string;
}

export type AssessmentInput = Pick<
	Assessment,
	| 'test'
	| 'day'
	| 'value'
	| 'heart_rate'
	| 'effort'
	| 'note'
	| 'aid'
	| 'stops'
	| 'track_m'
	| 'oxygen_lpm'
	| 'spo2'
	| 'dyspnea'
>;

export type DraftField =
	'day' | 'value' | 'heartRate' | 'effort' | 'stops' | 'trackM' | 'oxygen' | 'spo2' | 'dyspnea';

export type DraftCheck =
	{ ok: true; data: AssessmentInput } | { ok: false; field: DraftField; message: string };

/** Brouillon vide des conditions (nouvelle mesure). */
export const EMPTY_CONDITIONS = {
	aid: '',
	stops: '',
	trackM: '',
	oxygen: '',
	spo2: '',
	dyspnea: ''
} as const satisfies Pick<
	AssessmentDraft,
	'aid' | 'stops' | 'trackM' | 'oxygen' | 'spo2' | 'dyspnea'
>;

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
	// Conditions : seulement celles du test choisi (une condition d'un autre test est effacée).
	const fields = CONDITION_FIELDS[draft.test];
	const has = (f: ConditionField) => fields.includes(f);
	const intIn = (text: string, min: number, max: number) => {
		const n = parseNumber(text);
		return n === null ? null : Number.isInteger(n) && n >= min && n <= max ? n : NaN;
	};
	const stops = has('stops') ? intIn(draft.stops, 0, 10) : null;
	if (Number.isNaN(stops)) {
		return {
			ok: false,
			field: 'stops',
			message: 'Le nombre d’arrêts est un entier de 0 à 10 (ou laisse vide).'
		};
	}
	const trackM = has('track_m') ? intIn(draft.trackM, 5, 100) : null;
	if (Number.isNaN(trackM)) {
		return {
			ok: false,
			field: 'trackM',
			message:
				'La longueur du couloir est un nombre entier de mètres, entre 5 et 100 (ou laisse vide).'
		};
	}
	const oxygen = has('oxygen_lpm') ? parseNumber(draft.oxygen) : null;
	if (oxygen !== null && (oxygen < 0 || oxygen > 15)) {
		return {
			ok: false,
			field: 'oxygen',
			message: 'Le débit d’oxygène est entre 0 et 15 l/min (vide ou 0 = sans oxygène).'
		};
	}
	const spo2 = has('spo2') ? intIn(draft.spo2, 50, 100) : null;
	if (Number.isNaN(spo2)) {
		return {
			ok: false,
			field: 'spo2',
			message: 'La saturation est un nombre entier entre 50 et 100 % (ou laisse vide).'
		};
	}
	const dyspnea = has('dyspnea') ? intIn(draft.dyspnea, 0, 10) : null;
	if (Number.isNaN(dyspnea)) {
		return {
			ok: false,
			field: 'dyspnea',
			message: 'L’essoufflement est un nombre entier de 0 à 10 (ou laisse vide).'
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
			note: draft.note.trim(),
			aid: has('aid') ? draft.aid : '',
			stops: stops === null ? '' : String(stops),
			track_m: trackM ?? 0,
			oxygen_lpm: oxygen === null ? 0 : Math.round(oxygen * 10) / 10,
			spo2: spo2 ?? 0,
			dyspnea: dyspnea === null ? '' : String(dyspnea)
		}
	};
}

/** Mesure enregistrée → brouillon (modification d'une mesure). */
export function draftFromAssessment(a: Assessment): AssessmentDraft {
	return {
		test: a.test,
		day: a.day,
		value: String(a.value).replace('.', ','),
		heartRate: a.heart_rate ? String(a.heart_rate) : '',
		effort: a.effort ? String(a.effort) : '',
		note: a.note,
		aid: a.aid ?? '',
		stops: a.stops ?? '',
		trackM: a.track_m ? String(a.track_m) : '',
		oxygen: a.oxygen_lpm ? String(a.oxygen_lpm).replace('.', ',') : '',
		spo2: a.spo2 ? String(a.spo2) : '',
		dyspnea: a.dyspnea ?? ''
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
