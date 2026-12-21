/**
 * Paliers de progression planifiés par le kiné (tâche B7). Logique pure, testée.
 *
 * Principe (règle 3) : le kiné prépare d'avance « à partir du 5 janvier : 3 × 12 » ; à cette
 * date l'app le lui RAPPELLE, et c'est lui qui l'applique d'un geste. Ce module ne fait que
 * classer, comparer et préparer les écritures : il ne déclenche jamais rien tout seul.
 * _Inspiration : surcharge progressive (ACSM 2009, Progression models in resistance training,
 * déjà cité dans la bibliothèque) ; progressions programmées des applis de programmes à
 * domicile (Physitrack, Wibbi)._
 */
import { shiftDay } from './activity.ts';
import { isIntervalItem, shortDuration } from './intervals.ts';
import { formatDosage, formatRest } from './program-items.ts';
import type { Dosage, ItemStage } from './types.ts';

export type StageStatus = 'applied' | 'due' | 'planned';

type StageLike = Pick<ItemStage, 'due_day' | 'applied_at'>;

/** Appliqué (par le kiné), prêt (le jour est arrivé), ou prévu (plus tard). */
export function stageStatus(stage: StageLike, today: string): StageStatus {
	if (stage.applied_at) return 'applied';
	return stage.due_day <= today ? 'due' : 'planned';
}

/** Paliers prêts à appliquer, du plus ancien au plus récent (rappel au kiné). */
export function dueStages<T extends StageLike>(stages: readonly T[], today: string): T[] {
	return stages
		.filter((s) => stageStatus(s, today) === 'due')
		.sort((a, b) => a.due_day.localeCompare(b.due_day));
}

/**
 * Le dosage seul (copie), sans les autres champs de l'enregistrement. Les durées d'un fractionné
 * (D15) y sont toujours, à 0 pour un exercice ordinaire.
 */
export function dosageOf(source: Dosage): Required<Dosage> {
	return {
		sets: source.sets,
		reps: source.reps || 0,
		hold_seconds: source.hold_seconds || 0,
		rest_seconds: source.rest_seconds || 0,
		load: (source.load ?? '').trim(),
		work_seconds: source.work_seconds || 0,
		warmup_minutes: source.warmup_minutes || 0,
		cooldown_minutes: source.cooldown_minutes || 0
	};
}

export function sameDosage(a: Dosage, b: Dosage): boolean {
	const x = dosageOf(a);
	const y = dosageOf(b);
	return (
		x.sets === y.sets &&
		x.reps === y.reps &&
		x.hold_seconds === y.hold_seconds &&
		x.rest_seconds === y.rest_seconds &&
		x.load === y.load &&
		x.work_seconds === y.work_seconds &&
		x.warmup_minutes === y.warmup_minutes &&
		x.cooldown_minutes === y.cooldown_minutes
	);
}

export interface DosageChange {
	label: string;
	from: string;
	to: string;
}

const show = (n: number, unit = '') => (n > 0 ? `${n}${unit}` : '—');

/** Ce qui change, champ par champ (« Répétitions : 10 → 12 »), pour le kiné. */
export function dosageChanges(from: Dosage, to: Dosage): DosageChange[] {
	const a = dosageOf(from);
	const b = dosageOf(to);
	const changes: DosageChange[] = [];
	// Fractionné (D15) : mêmes champs, noms du fractionné (intervalles, actif, récupération).
	const interval = isIntervalItem(a) || isIntervalItem(b);
	const duration = (n: number) => (n > 0 ? shortDuration(n) : '—');
	if (a.sets !== b.sets) {
		changes.push({
			label: interval ? 'Intervalles' : 'Séries',
			from: show(a.sets),
			to: show(b.sets)
		});
	}
	if (a.work_seconds !== b.work_seconds) {
		changes.push({ label: 'Actif', from: duration(a.work_seconds), to: duration(b.work_seconds) });
	}
	if (a.reps !== b.reps) {
		changes.push({ label: 'Répétitions', from: show(a.reps), to: show(b.reps) });
	}
	if (a.hold_seconds !== b.hold_seconds) {
		changes.push({
			label: 'Maintien',
			from: show(a.hold_seconds, ' s'),
			to: show(b.hold_seconds, ' s')
		});
	}
	if (a.rest_seconds !== b.rest_seconds) {
		changes.push(
			interval
				? { label: 'Récupération', from: duration(a.rest_seconds), to: duration(b.rest_seconds) }
				: { label: 'Repos', from: formatRest(a.rest_seconds), to: formatRest(b.rest_seconds) }
		);
	}
	if (a.warmup_minutes !== b.warmup_minutes) {
		changes.push({
			label: 'Échauffement',
			from: show(a.warmup_minutes, ' min'),
			to: show(b.warmup_minutes, ' min')
		});
	}
	if (a.cooldown_minutes !== b.cooldown_minutes) {
		changes.push({
			label: 'Retour au calme',
			from: show(a.cooldown_minutes, ' min'),
			to: show(b.cooldown_minutes, ' min')
		});
	}
	if (a.load !== b.load) changes.push({ label: 'Charge', from: a.load || '—', to: b.load || '—' });
	return changes;
}

/** Résumé d'un dosage sur une ligne (« 3 séries × 12 répétitions · repos 45 s · 2 kg »). */
export function dosageSummary(d: Dosage): string {
	const x = dosageOf(d);
	// Fractionné : la récupération est déjà dans « 6 × (2 min actif / 1 min récup) ».
	const rest = isIntervalItem(x) ? '' : formatRest(x.rest_seconds);
	return [formatDosage(x), rest, x.load].filter(Boolean).join(' · ');
}

/**
 * Semaine du programme (1 = la semaine du début) où tombe le jour donné, pour l'aide à la
 * saisie (« semaine 3 du programme »). 0 si le jour précède le début.
 */
export function programWeek(startDay: string, day: string): number {
	if (!startDay || !day || day < startDay) return 0;
	let week = 1;
	let cursor = shiftDay(startDay, 7);
	while (cursor <= day && week < 1000) {
		week++;
		cursor = shiftDay(cursor, 7);
	}
	return week;
}

/**
 * Dosage qui sera en place juste avant `day` pour cet exercice : celui du dernier palier non
 * appliqué prévu avant ce jour, sinon le dosage en cours. Sert à refuser un palier qui ne
 * changerait rien par rapport au précédent. `exceptId` : le palier en cours de modification.
 */
export function dosageBefore(
	current: Dosage,
	stages: readonly (Pick<ItemStage, 'id' | 'item' | 'due_day' | 'applied_at'> & Dosage)[],
	itemId: string,
	day: string,
	exceptId: string | null = null
): Dosage {
	const previous = stages
		.filter((s) => s.item === itemId && !s.applied_at && s.id !== exceptId && s.due_day < day)
		.sort((a, b) => a.due_day.localeCompare(b.due_day))
		.at(-1);
	return dosageOf(previous ?? current);
}

export interface StageDraft extends Dosage {
	item: string;
	due_day: string;
	note: string;
}

export type StageField =
	| 'item'
	| 'due_day'
	| 'sets'
	| 'reps'
	| 'hold_seconds'
	| 'rest_seconds'
	| 'work_seconds'
	| 'warmup_minutes'
	| 'cooldown_minutes';

const isInt = (n: number) => Number.isInteger(n);

/**
 * Vérifie un palier avant enregistrement. `current` = dosage en place juste avant ce palier
 * (`dosageBefore`) ; un palier identique ne servirait à rien (on le signale plutôt que de
 * l'enregistrer).
 */
export function validateStage(
	draft: StageDraft,
	current: Dosage | null
): { field: StageField; message: string } | null {
	if (!draft.item || !current) return { field: 'item', message: 'Choisis un exercice.' };
	if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.due_day)) {
		return { field: 'due_day', message: 'Choisis la date de début du palier.' };
	}
	// Un palier garde la nature de l'exercice : fractionné ou ordinaire (le kiné change la nature
	// dans le programme, pas par un palier).
	if (isIntervalItem(current)) return validateIntervalStage(draft, current);
	if (!isInt(draft.sets) || draft.sets < 1 || draft.sets > 20) {
		return { field: 'sets', message: 'Séries : un nombre entier de 1 à 20.' };
	}
	if (!isInt(draft.reps) || draft.reps < 0 || draft.reps > 200) {
		return { field: 'reps', message: 'Répétitions : un nombre entier de 0 à 200 (0 = aucune).' };
	}
	if (!isInt(draft.hold_seconds) || draft.hold_seconds < 0 || draft.hold_seconds > 600) {
		return { field: 'hold_seconds', message: 'Maintien : de 0 à 600 secondes.' };
	}
	if (!isInt(draft.rest_seconds) || draft.rest_seconds < 0 || draft.rest_seconds > 600) {
		return { field: 'rest_seconds', message: 'Repos : de 0 à 600 secondes.' };
	}
	if (draft.reps === 0 && draft.hold_seconds === 0) {
		return { field: 'reps', message: 'Indique des répétitions ou un temps de maintien.' };
	}
	if (isIntervalItem(draft)) {
		return { field: 'sets', message: 'Cet exercice n’est pas un fractionné.' };
	}
	if (sameDosage(draft, current)) {
		return { field: 'sets', message: 'Ce palier ne change rien au dosage d’avant.' };
	}
	return null;
}

/** Palier d'un fractionné : mêmes bornes que l'éditeur de programme (program-draft.ts). */
function validateIntervalStage(
	draft: StageDraft,
	current: Dosage
): { field: StageField; message: string } | null {
	const work = draft.work_seconds ?? 0;
	const warm = draft.warmup_minutes ?? 0;
	const cool = draft.cooldown_minutes ?? 0;
	if (!isInt(draft.sets) || draft.sets < 1 || draft.sets > 20) {
		return { field: 'sets', message: 'Intervalles : un nombre entier de 1 à 20.' };
	}
	if (!isInt(work) || work < 10 || work > 3600) {
		return { field: 'work_seconds', message: 'Durée active entre 10 s et 3600 s (1 h).' };
	}
	if (!isInt(draft.rest_seconds) || draft.rest_seconds < 0 || draft.rest_seconds > 600) {
		return { field: 'rest_seconds', message: 'Récupération : de 0 à 600 secondes.' };
	}
	if (!isInt(warm) || warm < 0 || warm > 60) {
		return { field: 'warmup_minutes', message: 'Échauffement : de 0 à 60 minutes.' };
	}
	if (!isInt(cool) || cool < 0 || cool > 60) {
		return { field: 'cooldown_minutes', message: 'Retour au calme : de 0 à 60 minutes.' };
	}
	if (sameDosage({ ...draft, reps: 0, hold_seconds: 0 }, current)) {
		return { field: 'sets', message: 'Ce palier ne change rien au dosage d’avant.' };
	}
	return null;
}

/**
 * Écritures à faire quand le KINÉ applique un palier (une seule transaction) : nouveau dosage
 * de l'exercice, et palier marqué appliqué avec l'ancien dosage gardé pour l'historique.
 */
export function applyStageWrites(
	currentItem: Dosage,
	stage: Pick<ItemStage, 'id' | 'item'> & Dosage,
	now: Date
): {
	item: { id: string; data: Required<Dosage> };
	stage: { id: string; data: { applied_at: string; previous: Required<Dosage> } };
} {
	const data = dosageOf(stage);
	// Palier sans durées de fractionné (préparé avant D15) sur un exercice fractionné : on garde
	// les durées en place, jamais un fractionné transformé en exercice ordinaire par un palier.
	if (isIntervalItem(currentItem) && !isIntervalItem(data)) {
		const now = dosageOf(currentItem);
		data.work_seconds = now.work_seconds;
		data.warmup_minutes = now.warmup_minutes;
		data.cooldown_minutes = now.cooldown_minutes;
		data.reps = 0;
		data.hold_seconds = 0;
	}
	return {
		item: { id: stage.item, data },
		stage: {
			id: stage.id,
			data: { applied_at: now.toISOString().replace('T', ' '), previous: dosageOf(currentItem) }
		}
	};
}
