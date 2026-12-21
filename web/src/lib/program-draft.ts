/**
 * Éditeur de programme : brouillon, validation et plan d'enregistrement.
 *
 * Le kiné modifie un brouillon en mémoire (réglages du programme + liste ordonnée d'exercices).
 * À l'enregistrement, `planProgramSave` compare ce brouillon à l'état d'origine et produit la
 * liste exacte des opérations à envoyer en UNE transaction (API batch de PocketBase) :
 * tout est enregistré, ou rien. Fonctions pures, testées dans program-draft.test.ts.
 */
import { validatePause } from './program-pause.ts';
import { pbToDay } from './dates.ts';
import { validateBreathingSettings } from './breathing.ts';
import { validateHeartRateSettings } from './heart-rate.ts';
import type { Exercise, ItemStatus, Program, ProgramItem, Side } from './types.ts';

/** Longueur maximale de la consigne de sécurité (même borne que la migration). */
export const SAFETY_NOTE_MAX = 300;

export type ProgramFields = Pick<
	Program,
	| 'title'
	| 'goal'
	| 'start_date'
	| 'end_date'
	| 'active'
	| 'sessions_per_week'
	| 'pain_threshold'
	| 'auto_pause_on_pain'
	| 'inactivity_days_alert'
	| 'effort_threshold'
	| 'activity_goal_minutes'
	| 'pause_start'
	| 'pause_end'
	| 'pause_note'
	| 'safety_note'
	| 'ask_heart_rate'
	| 'hr_target_min'
	| 'hr_target_max'
	| 'hr_alert'
	| 'ask_dyspnea'
	| 'dyspnea_alert'
	| 'ask_spo2'
	| 'spo2_alert'
>;

export interface DraftItem {
	/** Clé stable pour l'affichage (id existant, ou id provisoire pour un nouvel exercice). */
	key: string;
	/** null = exercice ajouté dans cet éditeur, pas encore enregistré. */
	id: string | null;
	exercise: Pick<Exercise, 'id' | 'title' | 'status'>;
	sets: number;
	reps: number;
	hold_seconds: number;
	rest_seconds: number;
	side: Side;
	load: string;
	custom_instructions: string;
	status: ItemStatus;
	pause_reason: string;
	/** Exercice venu d'un modèle dont le côté reste à choisir par le kiné (modèles, 18/12). */
	needsSide?: boolean;
	/** Fractionné (idée 8) : case cochée par le kiné ; `sets` = intervalles, `rest_seconds` =
	 *  récupération. Durées vides tant que le kiné ne les a pas écrites (aucune valeur proposée). */
	interval?: boolean;
	work_seconds?: number | null;
	warmup_minutes?: number | null;
	cooldown_minutes?: number | null;
}

/** Valeurs proposées quand on ajoute un exercice (le kiné les ajuste). */
export function newDraftItem(exercise: DraftItem['exercise'], key: string): DraftItem {
	return {
		key,
		id: null,
		exercise,
		sets: 3,
		reps: 10,
		hold_seconds: 0,
		rest_seconds: 45,
		side: 'les_deux',
		load: '',
		custom_instructions: '',
		status: 'actif',
		pause_reason: ''
	};
}

export function draftFromItem(item: ProgramItem): DraftItem {
	const ex = item.expand?.exercise;
	return {
		key: item.id,
		id: item.id,
		exercise: {
			id: item.exercise,
			title: ex?.title ?? 'Exercice introuvable',
			status: ex?.status ?? 'valide'
		},
		sets: item.sets,
		reps: item.reps,
		hold_seconds: item.hold_seconds,
		rest_seconds: item.rest_seconds,
		side: item.side,
		load: item.load,
		custom_instructions: item.custom_instructions,
		status: item.status,
		pause_reason: item.pause_reason,
		interval: (item.work_seconds ?? 0) > 0,
		work_seconds: item.work_seconds ?? 0,
		warmup_minutes: item.warmup_minutes ?? 0,
		cooldown_minutes: item.cooldown_minutes ?? 0
	};
}

// ---------------------------------------------------------------------------
// Validation (mêmes bornes que la migration, avec des messages adaptés)
// ---------------------------------------------------------------------------

export interface DraftErrors {
	program: Partial<Record<keyof ProgramFields, string>>;
	items: Record<string, Partial<Record<keyof DraftItem | 'dosage', string>>>;
}

const isInt = (n: unknown, min: number, max: number) =>
	typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;

export function validateDraft(fields: ProgramFields, items: DraftItem[]): DraftErrors {
	const program: DraftErrors['program'] = {};
	if (!fields.title.trim()) program.title = 'Donne un titre au programme.';
	if (!fields.start_date) program.start_date = 'Indique la date de début.';
	if (fields.end_date && fields.start_date && fields.end_date < fields.start_date) {
		program.end_date = 'La fin doit être après le début.';
	}
	if (!isInt(fields.sessions_per_week, 1, 14)) program.sessions_per_week = 'Entre 1 et 14 séances.';
	if (!isInt(fields.pain_threshold, 0, 10)) program.pain_threshold = 'Entre 0 et 10.';
	if (!isInt(fields.inactivity_days_alert, 1, 60))
		program.inactivity_days_alert = 'Entre 1 et 60 jours.';
	if (!isInt(fields.effort_threshold, 0, 10))
		program.effort_threshold = 'Entre 1 et 10, ou vide pour aucune alerte.';
	if (!isInt(fields.activity_goal_minutes, 0, 3000))
		program.activity_goal_minutes = 'Entre 1 et 3000 minutes, ou vide pour aucun objectif.';
	Object.assign(program, validateHeartRateSettings(fields));
	Object.assign(program, validateBreathingSettings(fields));
	if (fields.safety_note.length > SAFETY_NOTE_MAX) {
		program.safety_note = `${SAFETY_NOTE_MAX} caractères au plus.`;
	}
	Object.assign(
		program,
		validatePause(pbToDay(fields.pause_start), pbToDay(fields.pause_end), fields.pause_note)
	);

	const itemErrors: DraftErrors['items'] = {};
	for (const item of items) {
		const e: DraftErrors['items'][string] = {};
		if (item.interval) {
			// Fractionné : intervalles, durée active (obligatoire), récupération, échauffement et
			// retour au calme ; aucune valeur n'est proposée par l'app.
			if (!isInt(item.sets, 1, 20)) e.sets = 'Entre 1 et 20 intervalles.';
			if (!isInt(item.work_seconds, 10, 3600))
				e.work_seconds = 'Durée active entre 10 s et 3600 s (1 h).';
			if (!isInt(item.rest_seconds, 0, 600)) e.rest_seconds = 'Entre 0 et 600 s.';
			if (!isInt(item.warmup_minutes ?? 0, 0, 60)) e.warmup_minutes = 'Entre 0 et 60 min.';
			if (!isInt(item.cooldown_minutes ?? 0, 0, 60)) e.cooldown_minutes = 'Entre 0 et 60 min.';
		} else {
			if (!isInt(item.sets, 1, 20)) e.sets = 'Entre 1 et 20 séries.';
			if (!isInt(item.reps, 0, 200)) e.reps = 'Entre 0 et 200.';
			if (!isInt(item.hold_seconds, 0, 600)) e.hold_seconds = 'Entre 0 et 600 s.';
			if (!isInt(item.rest_seconds, 0, 600)) e.rest_seconds = 'Entre 0 et 600 s.';
			if (!e.reps && !e.hold_seconds && item.reps === 0 && item.hold_seconds === 0) {
				e.dosage = 'Indique des répétitions ou un temps de maintien.';
			}
		}
		if (item.needsSide) e.side = 'Choisis le côté à travailler pour ce patient.';
		if (item.status === 'en_pause' && !item.pause_reason.trim()) {
			e.pause_reason = 'Indique le motif de la pause.';
		}
		if (Object.keys(e).length) itemErrors[item.key] = e;
	}
	return { program, items: itemErrors };
}

export function hasErrors(errors: DraftErrors): boolean {
	return Object.keys(errors.program).length > 0 || Object.keys(errors.items).length > 0;
}

// ---------------------------------------------------------------------------
// Plan d'enregistrement
// ---------------------------------------------------------------------------

/** `itemKey` : clé du brouillon concerné, pour afficher une erreur au bon endroit. */
export type SaveOp =
	| { kind: 'create'; collection: string; data: Record<string, unknown>; itemKey?: string }
	| {
			kind: 'update';
			collection: string;
			id: string;
			data: Record<string, unknown>;
			itemKey?: string;
	  }
	| { kind: 'delete'; collection: string; id: string };

const ITEM_FIELDS = [
	'exercise',
	'order',
	'sets',
	'reps',
	'hold_seconds',
	'rest_seconds',
	'side',
	'load',
	'custom_instructions',
	'status',
	'pause_reason',
	'work_seconds',
	'warmup_minutes',
	'cooldown_minutes'
] as const;

const INTERVAL_DEFAULTS: Partial<Record<(typeof ITEM_FIELDS)[number], number>> = {
	work_seconds: 0,
	warmup_minutes: 0,
	cooldown_minutes: 0
};

function itemData(item: DraftItem, order: number): Record<string, unknown> {
	// Fractionné : ni répétitions ni maintien ; exercice ordinaire : aucune durée de fractionné.
	const interval = item.interval === true;
	return {
		exercise: item.exercise.id,
		order,
		sets: item.sets,
		reps: interval ? 0 : item.reps,
		hold_seconds: interval ? 0 : item.hold_seconds,
		rest_seconds: item.rest_seconds,
		work_seconds: interval ? (item.work_seconds ?? 0) : 0,
		warmup_minutes: interval ? (item.warmup_minutes ?? 0) : 0,
		cooldown_minutes: interval ? (item.cooldown_minutes ?? 0) : 0,
		side: item.side,
		load: item.load.trim(),
		custom_instructions: item.custom_instructions.trim(),
		status: item.status,
		// Le motif ne garde de sens que pour un exercice en pause.
		pause_reason: item.status === 'en_pause' ? item.pause_reason.trim() : ''
	};
}

export function planProgramSave(input: {
	/** Programme existant (null en création). */
	program: Pick<Program, 'id'> | null;
	/** Id à utiliser en création (généré côté client, pour y rattacher les exercices). */
	newProgramId: string;
	patientId: string;
	kineId: string;
	fields: ProgramFields;
	originalItems: ProgramItem[];
	items: DraftItem[];
	/** Autre programme actif du patient, à désactiver si celui-ci devient actif. */
	otherActiveProgramId: string | null;
	/** Fabrique d'ids pour les nouveaux exercices du programme. */
	newId: () => string;
	/**
	 * Paliers à créer avec les NOUVEAUX exercices (copie d'un programme modèle) : rattachés par
	 * la clé du brouillon, enregistrés dans la même transaction. Jamais appliqués : ce sont des
	 * rappels pour le kiné (B7).
	 */
	newStages?: readonly {
		itemKey: string;
		due_day: string;
		sets: number;
		reps: number;
		hold_seconds: number;
		rest_seconds: number;
		load: string;
		note: string;
		work_seconds?: number;
		warmup_minutes?: number;
		cooldown_minutes?: number;
	}[];
}): SaveOp[] {
	const ops: SaveOp[] = [];
	const programId = input.program?.id ?? input.newProgramId;
	const fields = {
		...input.fields,
		title: input.fields.title.trim(),
		goal: input.fields.goal.trim()
	};

	// 1. Un seul programme actif par patient : on désactive l'autre AVANT (contrainte unique).
	if (fields.active && input.otherActiveProgramId && input.otherActiveProgramId !== programId) {
		ops.push({
			kind: 'update',
			collection: 'programs',
			id: input.otherActiveProgramId,
			data: { active: false }
		});
	}

	// 2. Le programme lui-même.
	if (input.program) {
		ops.push({ kind: 'update', collection: 'programs', id: programId, data: fields });
	} else {
		ops.push({
			kind: 'create',
			collection: 'programs',
			data: { id: programId, patient: input.patientId, kine: input.kineId, ...fields }
		});
	}

	// 3. Exercices retirés du programme.
	const kept = new Set(input.items.map((i) => i.id).filter(Boolean));
	for (const original of input.originalItems) {
		if (!kept.has(original.id))
			ops.push({ kind: 'delete', collection: 'program_items', id: original.id });
	}

	// 4. Exercices ajoutés ou modifiés (l'ordre de la liste devient le champ `order`).
	const createdIds = new Map<string, string>();
	input.items.forEach((item, order) => {
		const data = itemData(item, order);
		const original = item.id ? input.originalItems.find((o) => o.id === item.id) : undefined;
		if (!original) {
			const id = input.newId();
			createdIds.set(item.key, id);
			ops.push({
				kind: 'create',
				collection: 'program_items',
				data: { id, program: programId, ...data },
				itemKey: item.key
			});
		} else {
			// Champs du fractionné absents d'un enregistrement plus ancien = 0 (valeur par défaut).
			const changed = ITEM_FIELDS.some((f) => (original[f] ?? INTERVAL_DEFAULTS[f]) !== data[f]);
			if (changed) {
				ops.push({
					kind: 'update',
					collection: 'program_items',
					id: original.id,
					data,
					itemKey: item.key
				});
			}
		}
	});

	// 5. Paliers venus d'un modèle, pour les exercices créés ci-dessus seulement.
	for (const { itemKey, ...stage } of input.newStages ?? []) {
		const item = createdIds.get(itemKey);
		if (!item) continue;
		ops.push({
			kind: 'create',
			collection: 'item_stages',
			data: { item, ...stage, note: stage.note.trim(), load: stage.load.trim() },
			itemKey
		});
	}

	return ops;
}
