/**
 * Déroulé d'une séance côté patient (cahier des charges, section 7.2) — logique pure, testée.
 *
 * Étapes : douleur avant → chaque exercice actif (un par écran) → douleur après, effort perçu
 * (Borg CR10), durée, ressenti, commentaire → envoi. Le brouillon est gardé sur le téléphone pendant la séance : si l'app se
 * ferme (appel, batterie…), le patient reprend où il en était, le jour même.
 *
 * Rien ici ne modifie le programme : l'app enregistre ce que le patient a fait, c'est tout.
 */
import { isValidSpo2 } from './breathing.ts';
import { effortField, isValidDuration, measuredDuration } from './effort.ts';
import { isValidHeartRate } from './heart-rate.ts';
import type { Feeling, ProgramItem, Side } from './types.ts';

export type ItemOutcome = 'pending' | 'done' | 'not_done';

export interface DraftItem {
	itemId: string;
	outcome: ItemOutcome;
	/** Séries comptées avec le bouton « Série faite ». */
	setsDone: number;
	/** Douleur signalée pendant l'exercice (0-10), `null` = rien signalé. */
	pain: number | null;
	/** Arrêté à cause d'une douleur au seuil du kiné ou au-dessus. */
	stoppedForPain: boolean;
}

export type Step = { kind: 'pain_before' } | { kind: 'exercise'; index: number } | { kind: 'end' };

export interface SessionDraft {
	/** Format de version du brouillon : un ancien brouillon incompatible est ignoré. */
	version: 1;
	/** Identifiant de la séance, généré sur le téléphone (renvoi sans doublon). */
	sessionId: string;
	userId: string;
	patientId: string;
	programId: string;
	/** Jour local de début (AAAA-MM-JJ) : un brouillon d'un autre jour est abandonné. */
	day: string;
	step: Step;
	painBefore: number | null;
	items: DraftItem[];
	painAfter: number | null;
	feeling: Feeling | null;
	comment: string;
	/** Début de la séance (ISO), pour proposer la durée mesurée. Absent des anciens brouillons. */
	startedAt: string | null;
	/** Effort perçu sur la séance (CR10, 0-10), `null` = pas encore choisi. */
	effort: number | null;
	/** Durée en minutes (proposée d'après la mesure, ajustable), `null` = pas encore connue. */
	durationMinutes: number | null;
	/** FC de fin (B11, si le kiné la demande) : `null` = pas donnée, `NaN` = mal écrite. */
	heartRate: number | null;
	/** Essoufflement (B12, Borg 0-10, si le kiné le demande), `null` = pas donné. */
	dyspnea: number | null;
	/** Saturation (B12, %) : `null` = pas donnée, `NaN` = mal écrite. */
	spo2: number | null;
}

function isDyspnea(value: unknown): value is number {
	return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 10;
}

/** Exercices proposés pendant la séance : seulement ceux « actifs », dans l'ordre du kiné. */
export function sessionItems(items: readonly ProgramItem[]): ProgramItem[] {
	return items.filter((i) => i.status === 'actif').sort((a, b) => a.order - b.order);
}

/** Jour local « AAAA-MM-JJ » (le patient pense en jours de chez lui, pas en UTC). */
export function localDay(date: Date): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, '0');
	const d = String(date.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export function newDraft(params: {
	sessionId: string;
	userId: string;
	patientId: string;
	programId: string;
	items: readonly ProgramItem[];
	now: Date;
}): SessionDraft {
	return {
		version: 1,
		sessionId: params.sessionId,
		userId: params.userId,
		patientId: params.patientId,
		programId: params.programId,
		day: localDay(params.now),
		step: { kind: 'pain_before' },
		painBefore: null,
		items: sessionItems(params.items).map((i) => ({
			itemId: i.id,
			outcome: 'pending',
			setsDone: 0,
			pain: null,
			stoppedForPain: false
		})),
		painAfter: null,
		feeling: null,
		comment: '',
		startedAt: params.now.toISOString(),
		effort: null,
		durationMinutes: null,
		heartRate: null,
		dyspnea: null,
		spo2: null
	};
}

/**
 * Relit un brouillon sauvegardé. Il n'est repris que s'il est du même jour, du même patient,
 * du même programme, et que la liste des exercices n'a pas changé entre-temps (le kiné a pu
 * modifier le programme) ; sinon on repart de zéro.
 */
export function restoreDraft(
	raw: string | null,
	expected: { userId: string; programId: string; items: readonly ProgramItem[]; now: Date }
): SessionDraft | null {
	if (!raw) return null;
	let draft: SessionDraft;
	try {
		draft = JSON.parse(raw) as SessionDraft;
	} catch {
		return null;
	}
	if (
		draft?.version !== 1 ||
		draft.userId !== expected.userId ||
		draft.programId !== expected.programId ||
		draft.day !== localDay(expected.now)
	) {
		return null;
	}
	const ids = sessionItems(expected.items).map((i) => i.id);
	const draftIds = draft.items.map((i) => i.itemId);
	if (ids.length !== draftIds.length || ids.some((id, k) => id !== draftIds[k])) return null;
	// Brouillon commencé avant l'arrivée de l'effort et de la durée : on complète sans le perdre.
	return {
		...draft,
		startedAt: typeof draft.startedAt === 'string' ? draft.startedAt : null,
		effort: typeof draft.effort === 'number' ? draft.effort : null,
		durationMinutes: typeof draft.durationMinutes === 'number' ? draft.durationMinutes : null,
		heartRate: isValidHeartRate(draft.heartRate) ? draft.heartRate : null,
		dyspnea: isDyspnea(draft.dyspnea) ? draft.dyspnea : null,
		spo2: isValidSpo2(draft.spo2 ?? null) ? draft.spo2 : null
	};
}

/**
 * Arrivée sur l'écran de fin : la durée est proposée d'après la mesure (début → maintenant),
 * sauf si le patient l'a déjà choisie. Le patient peut toujours la corriger.
 */
export function withMeasuredDuration(draft: SessionDraft, now: Date): SessionDraft {
	if (draft.durationMinutes !== null) return draft;
	return { ...draft, durationMinutes: measuredDuration(draft.startedAt, now) };
}

/** Douleur au seuil fixé par le kiné ou au-dessus (règle « ≥ », section 7.3). */
export function isPainAtThreshold(pain: number | null, threshold: number): boolean {
	return pain !== null && pain >= threshold;
}

/**
 * Convention des animations : un exercice d'un seul côté est animé sur le côté GAUCHE
 * (docs/PIPELINE_3D.md). Pour le côté droit, le lecteur affiche donc l'animation en miroir.
 */
export function mirrorForSide(side: Side): boolean {
	return side === 'droite';
}

/** Marque un exercice « fait ». Sans séries comptées, on considère toutes les séries faites. */
export function markDone(item: DraftItem, plannedSets: number): DraftItem {
	return {
		...item,
		outcome: 'done',
		setsDone: item.setsDone > 0 ? Math.min(item.setsDone, plannedSets) : plannedSets,
		stoppedForPain: false
	};
}

export function markNotDone(item: DraftItem): DraftItem {
	return { ...item, outcome: 'not_done' };
}

/** Une série de plus (sans dépasser le nombre prévu). */
export function countSet(item: DraftItem, plannedSets: number): DraftItem {
	return { ...item, setsDone: Math.min(item.setsDone + 1, plannedSets) };
}

/**
 * Douleur signalée pendant un exercice. Au seuil ou au-dessus : l'exercice s'arrête
 * (« pas fait », séries déjà faites conservées) ; le message au patient est affiché par l'écran.
 */
export function reportPain(item: DraftItem, pain: number, threshold: number): DraftItem {
	const stop = isPainAtThreshold(pain, threshold);
	return {
		...item,
		pain: Math.max(item.pain ?? 0, pain),
		...(stop ? { outcome: 'not_done' as const, stoppedForPain: true } : {})
	};
}

/** Étape suivante après l'exercice `index` (ou après la douleur avant). */
export function nextStep(draft: SessionDraft, from: Step): Step {
	if (from.kind === 'pain_before') {
		return draft.items.length > 0 ? { kind: 'exercise', index: 0 } : { kind: 'end' };
	}
	if (from.kind === 'exercise' && from.index + 1 < draft.items.length) {
		return { kind: 'exercise', index: from.index + 1 };
	}
	return { kind: 'end' };
}

/**
 * La séance va-t-elle prévenir le kiné de la DOULEUR ? Même règle que le serveur
 * (pb_hooks/lib/alert-rules.js) : une douleur au seuil pendant un exercice ou après la séance.
 * Sert seulement à choisir le message affiché au patient ; c'est le serveur qui crée l'alerte.
 * (L'alerte d'effort, elle, n'appelle pas de message au patient : ce n'est pas un signal de
 * danger mais une information pour le kiné.)
 */
export function kineWillBeAlerted(draft: SessionDraft, threshold: number): boolean {
	return (
		isPainAtThreshold(draft.painAfter, threshold) ||
		draft.items.some((i) => isPainAtThreshold(i.pain, threshold))
	);
}

/** La séance peut-elle être envoyée ? (douleur avant/après, effort, durée et ressenti) */
export function canSubmit(draft: SessionDraft): boolean {
	return (
		draft.painBefore !== null &&
		draft.painAfter !== null &&
		draft.feeling !== null &&
		draft.effort !== null &&
		isValidDuration(draft.durationMinutes) &&
		// FC facultative, mais une valeur mal écrite bloque (le patient la corrige ou l'efface).
		(draft.heartRate === null || isValidHeartRate(draft.heartRate)) &&
		// Saturation : même principe (B12).
		(draft.spo2 === null || draft.spo2 === undefined || isValidSpo2(draft.spo2))
	);
}

export interface SessionPayload {
	session: {
		id: string;
		patient: string;
		program: string;
		pain_before: number;
		pain_after: number;
		feeling: Feeling;
		comment: string;
		/** Absents des séances mises en attente par une ancienne version de l'app. */
		effort_rpe?: string;
		duration_minutes?: number;
		heart_rate?: number;
		dyspnea?: string;
		spo2?: number;
	};
	items: {
		session: string;
		program_item: string;
		done: boolean;
		sets_done: number;
		pain: number | null;
	}[];
}

/** Données à envoyer au serveur (une séance + une ligne par exercice proposé). */
export function buildPayload(draft: SessionDraft): SessionPayload {
	if (!canSubmit(draft)) throw new Error('Séance incomplète');
	return {
		session: {
			id: draft.sessionId,
			patient: draft.patientId,
			program: draft.programId,
			pain_before: draft.painBefore!,
			pain_after: draft.painAfter!,
			feeling: draft.feeling!,
			comment: draft.comment.trim().slice(0, 1000),
			effort_rpe: effortField(draft.effort!),
			duration_minutes: draft.durationMinutes!,
			heart_rate: draft.heartRate ?? 0,
			dyspnea: isDyspnea(draft.dyspnea) ? String(draft.dyspnea) : '',
			spo2: draft.spo2 ?? 0
		},
		items: draft.items.map((i) => ({
			session: draft.sessionId,
			program_item: i.itemId,
			done: i.outcome === 'done',
			sets_done: i.setsDone,
			pain: i.pain
		}))
	};
}

// ---------------------------------------------------------------------------------------------
// Semaine et calendrier (heure locale du patient)
// ---------------------------------------------------------------------------------------------

/** Lundi 00:00 (heure locale) de la semaine de `date`. */
export function startOfWeek(date: Date): Date {
	const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
	const shift = (d.getDay() + 6) % 7; // lundi = 0 … dimanche = 6
	d.setDate(d.getDate() - shift);
	return d;
}

/** Nombre de séances faites depuis lundi (semaine en cours). */
export function sessionsThisWeek(dates: readonly Date[], now: Date): number {
	const start = startOfWeek(now).getTime();
	return dates.filter((d) => d.getTime() >= start && d.getTime() <= now.getTime()).length;
}

export interface CalendarDay {
	/** `null` = case vide (avant le 1er ou après le dernier jour du mois). */
	day: number | null;
	key: string | null;
}

/** Grille du mois (semaines du lundi au dimanche), pour l'historique. `month` : 0 = janvier. */
export function monthGrid(year: number, month: number): CalendarDay[][] {
	const first = new Date(year, month, 1);
	const daysInMonth = new Date(year, month + 1, 0).getDate();
	const lead = (first.getDay() + 6) % 7;
	const cells: CalendarDay[] = [];
	for (let i = 0; i < lead; i++) cells.push({ day: null, key: null });
	for (let d = 1; d <= daysInMonth; d++) {
		cells.push({ day: d, key: localDay(new Date(year, month, d)) });
	}
	while (cells.length % 7 !== 0) cells.push({ day: null, key: null });
	const weeks: CalendarDay[][] = [];
	for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
	return weeks;
}

/**
 * Message d'encouragement après l'envoi. Il félicite l'effort, sans conseil médical, et sans
 * reproche quand l'objectif n'est pas atteint.
 */
export function encouragement(doneThisWeek: number, target: number): string {
	if (target > 0 && doneThisWeek >= target) {
		// Jamais d'incitation à dépasser la prescription (tâche B9) : le repos fait partie du programme.
		return `Objectif de la semaine atteint (${target} séance${target > 1 ? 's' : ''} prévue${target > 1 ? 's' : ''}). Bravo ! Le repos fait aussi partie du programme.`;
	}
	if (doneThisWeek <= 1) return 'Première séance de la semaine : c’est parti, bravo !';
	return `Bravo ! Ça fait ${doneThisWeek} séances sur ${target} cette semaine.`;
}
