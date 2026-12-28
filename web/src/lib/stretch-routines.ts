/**
 * Étirements et souplesse (tâche D17, demande de Nathan du 28/12/2026) — logique pure, testée
 * dans stretch-routines.test.ts.
 *
 * - Côté kiné : la bibliothèque d'étirements est rangée par ZONE du corps (à partir des zones
 *   déjà saisies sur chaque fiche, rien n'est deviné) ; les routines d'étirement sont des
 *   programmes modèles de la catégorie `souplesse`.
 * - Côté patient : il ne voit QUE les routines que son kiné lui a rendues disponibles (copie
 *   faite par le kiné, collection patient_routines) ; pas de catalogue libre (règle 3 : le kiné
 *   décide). Cette logique ne choisit jamais une routine pour un patient.
 */
import { formatRest } from './program-items.ts';
import type {
	BodyArea,
	Exercise,
	ExerciseType,
	ProgramTemplate,
	RoutineItem,
	TemplateItem
} from './types.ts';

/** Zones du corps de la bibliothèque d'étirements, dans l'ordre de la tête aux pieds. */
export interface StretchZone {
	id: string;
	label: string;
	/** Zones des fiches (champ `body_areas`) rangées dans cette zone. */
	areas: BodyArea[];
}

export const STRETCH_ZONES: readonly StretchZone[] = [
	{ id: 'cou', label: 'Cou et haut du dos', areas: ['rachis_cervical'] },
	{ id: 'epaule', label: 'Épaule', areas: ['epaule'] },
	{ id: 'avant-bras', label: 'Avant-bras, poignet et main', areas: ['coude', 'poignet_main'] },
	{ id: 'dos', label: 'Bas du dos', areas: ['rachis_lombaire'] },
	{ id: 'hanche', label: 'Hanche et fessiers', areas: ['hanche'] },
	{ id: 'cuisse', label: 'Cuisse et genou', areas: ['genou'] },
	{ id: 'mollet', label: 'Mollet, cheville et pied', areas: ['cheville'] },
	{ id: 'global', label: 'Tout le corps', areas: ['global'] }
];

/** Types de fiches de la rubrique : les étirements, et en option la mobilité douce. */
export function stretchTypes(withMobility: boolean): ExerciseType[] {
	return withMobility ? ['etirement', 'mobilite'] : ['etirement'];
}

export interface ZoneGroup<T> {
	zone: StretchZone;
	exercises: T[];
}

/**
 * Fiches d'étirement rangées par zone (une fiche qui touche deux zones apparaît dans les deux,
 * comme l'ischio-jambier « genou + hanche »). Zones vides omises ; tri par niveau puis titre.
 */
export function groupByZone<T extends Pick<Exercise, 'title' | 'type' | 'body_areas' | 'level'>>(
	exercises: readonly T[],
	options: { withMobility?: boolean; zone?: string } = {}
): ZoneGroup<T>[] {
	const types = stretchTypes(options.withMobility ?? false);
	const kept = exercises.filter((e) => types.includes(e.type));
	return STRETCH_ZONES.filter((z) => !options.zone || z.id === options.zone)
		.map((zone) => ({
			zone,
			exercises: kept
				.filter((e) => e.body_areas.some((a) => zone.areas.includes(a)))
				.sort((a, b) => a.level - b.level || a.title.localeCompare(b.title, 'fr'))
		}))
		.filter((g) => g.exercises.length > 0);
}

/** Routines d'étirement = modèles de la catégorie « souplesse ». */
export function isRoutine(t: Pick<ProgramTemplate, 'category'>): boolean {
	return t.category === 'souplesse';
}

// ---------------------------------------------------------------------------
// Copie d'une routine pour un patient (geste du kiné)

export interface RoutineCopy {
	title: string;
	items: RoutineItem[];
	/** Exercices du modèle absents de la bibliothèque (slug) : signalés, non copiés. */
	unknown: string[];
}

/** Côté d'une routine : « à choisir » n'existe pas pour le patient (il lit tel quel). */
function routineSide(side: TemplateItem['side']): RoutineItem['side'] {
	return side === 'sans_objet' ? 'sans_objet' : 'les_deux';
}

/**
 * Copie d'un modèle de routine prête à enregistrer pour un patient : exercices désignés par
 * leur identifiant, dosage du modèle, consigne du modèle. Les paliers ne sont pas copiés (une
 * routine n'a pas de progression datée).
 */
export function routineFromTemplate(
	template: Pick<ProgramTemplate, 'title' | 'items'>,
	exercises: readonly Pick<Exercise, 'id' | 'slug'>[]
): RoutineCopy {
	const bySlug = new Map(exercises.map((e) => [e.slug, e.id]));
	const items: RoutineItem[] = [];
	const unknown: string[] = [];
	for (const t of template.items) {
		const id = bySlug.get(t.exercise);
		if (!id) {
			unknown.push(t.exercise);
			continue;
		}
		items.push({
			exercise: id,
			sets: t.sets,
			reps: t.reps,
			hold_seconds: t.hold_seconds,
			rest_seconds: t.rest_seconds,
			side: routineSide(t.side),
			note: t.note
		});
	}
	return { title: template.title, items, unknown };
}

// ---------------------------------------------------------------------------
// Déroulé côté patient

/** Une étape de la routine : un exercice, d'un côté (gauche puis droite) ou sans côté. */
export interface RoutineStep {
	/** Position de l'exercice dans la routine (0 = premier). */
	itemIndex: number;
	exercise: string;
	/** Côté de l'étape ; `null` = sans objet (les deux à la fois, ou le tronc). */
	side: 'gauche' | 'droite' | null;
	sets: number;
	reps: number;
	hold_seconds: number;
	rest_seconds: number;
	note: string;
}

/**
 * Étapes de la routine dans l'ordre : un exercice « des deux côtés » donne deux étapes (côté
 * gauche, puis côté droit : l'animation est faite à gauche, en miroir à droite).
 */
export function routineSteps(items: readonly RoutineItem[]): RoutineStep[] {
	const steps: RoutineStep[] = [];
	items.forEach((it, itemIndex) => {
		const base = {
			itemIndex,
			exercise: it.exercise,
			sets: it.sets,
			reps: it.reps,
			hold_seconds: it.hold_seconds,
			rest_seconds: it.rest_seconds,
			note: it.note
		};
		if (it.side === 'les_deux') {
			steps.push({ ...base, side: 'gauche' }, { ...base, side: 'droite' });
		} else {
			steps.push({ ...base, side: null });
		}
	});
	return steps;
}

/** « Tiens 30 s, 2 fois » ; « 10 fois » ; « 10 fois, tiens 5 s ». Tutoiement, mots simples. */
export function routineDosageText(d: Pick<RoutineItem, 'sets' | 'reps' | 'hold_seconds'>): string {
	const times = (n: number) => `${n} fois`;
	if (d.reps > 0 && d.hold_seconds > 0) {
		const series = d.sets > 1 ? ` (${d.sets} séries)` : '';
		return `${times(d.reps)}, tiens ${d.hold_seconds} s à chaque fois${series}`;
	}
	if (d.reps > 0) return d.sets > 1 ? `${d.sets} séries de ${d.reps}` : times(d.reps);
	return `Tiens ${d.hold_seconds} s, ${times(d.sets)}`;
}

/** Dosage d'une routine pour le kiné (même vocabulaire que le reste de l'espace kiné). */
export function routineItemSummary(d: RoutineItem): string {
	const side = d.side === 'les_deux' ? 'de chaque côté' : '';
	return [routineDosageText(d), formatRest(d.rest_seconds), side].filter(Boolean).join(' · ');
}

/** Durée d'une répétition sans maintien (mouvement lent), pour l'estimation seulement. */
const REP_SECONDS = 4;

/**
 * Durée estimée de la routine en minutes (arrondie à la minute au-dessus, au moins 1), pour
 * que le patient sache s'il a le temps : maintiens, répétitions et repos, chaque côté compté.
 */
export function routineMinutes(items: readonly RoutineItem[]): number {
	let seconds = 0;
	for (const step of routineSteps(items)) {
		const perSet =
			step.reps > 0 ? step.reps * Math.max(REP_SECONDS, step.hold_seconds) : step.hold_seconds;
		seconds += step.sets * perSet + Math.max(0, step.sets - 1) * step.rest_seconds;
	}
	return Math.max(1, Math.ceil(seconds / 60));
}

/** « Côté gauche », « Côté droit » ou rien. */
export function stepSideLabel(side: RoutineStep['side']): string {
	if (side === 'gauche') return 'Côté gauche';
	if (side === 'droite') return 'Côté droit';
	return '';
}

/** Durée du minuteur d'un maintien (0 = pas de maintien : répétitions seules). */
export function stepTimerSeconds(step: Pick<RoutineStep, 'hold_seconds'>): number {
	return step.hold_seconds;
}

/** Nombre de maintiens (ou de répétitions) à faire dans l'étape, pour le compteur. */
export function stepTarget(step: Pick<RoutineStep, 'sets' | 'reps'>): number {
	return step.reps > 0 ? step.reps * step.sets : step.sets;
}

/** Durée estimée d'un modèle de routine (mêmes règles que pour le patient). */
export function templateMinutes(template: Pick<ProgramTemplate, 'items'>): number {
	return routineMinutes(
		template.items.map((t) => ({
			exercise: t.exercise,
			sets: t.sets,
			reps: t.reps,
			hold_seconds: t.hold_seconds,
			rest_seconds: t.rest_seconds,
			side: routineSide(t.side),
			note: t.note
		}))
	);
}

/**
 * Titre court pour le patient : « Routine d’étirement : cuisses » → « Cuisses » (la carte
 * s'appelle déjà « Mes étirements ») ; un titre d'une autre forme reste tel quel.
 */
export function routineShortTitle(title: string): string {
	const short = title.replace(/^Routine d[’']étirement\s*:\s*/u, '').trim();
	return short ? short.charAt(0).toLocaleUpperCase('fr') + short.slice(1) : title;
}
