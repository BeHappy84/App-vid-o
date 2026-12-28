/**
 * Programmes modèles (demande de Nathan du 18/12/2026) : logique pure, testée dans
 * program-templates.test.ts.
 *
 * Règle 3 (le kiné décide) : le kiné ouvre la bibliothèque, choisit un modèle, l'ouvre dans le
 * BROUILLON d'un nouveau programme pour un patient qu'il a choisi, l'adapte, puis enregistre
 * lui-même. Rien n'est enregistré tant qu'il n'a pas cliqué sur « Enregistrer » ; le brouillon
 * est inactif par défaut (aucun programme existant n'est désactivé sans son geste) ; aucune
 * fonction ici ne choisit un modèle pour un patient.
 */
import { shiftDay } from './activity.ts';
import type { DraftItem } from './program-draft.ts';
import type { Exercise, ProgramTemplate, Side, TemplateCategory, TemplateItem } from './types.ts';

export const CATEGORY_LABELS: Record<TemplateCategory, string> = {
	rachis: 'Rachis',
	membre_inferieur: 'Membre inférieur',
	membre_superieur: 'Membre supérieur',
	post_operatoire: 'Post-opératoire',
	neurologie: 'Neurologie',
	cardio_respiratoire: 'Cardio-respiratoire',
	geriatrie: 'Gériatrie et chutes',
	souplesse: 'Étirements et souplesse',
	chronique: 'Maladies chroniques (activité adaptée)'
};

/** Palier d'un modèle prêt à être créé avec le programme (jour calculé depuis le début). */
export interface TemplateStagePlan {
	/** Clé du brouillon d'exercice auquel le palier se rattache. */
	itemKey: string;
	week: number;
	/** Copie d'un programme (idée 5) : jours depuis le début, plus précis que la semaine. */
	dayOffset?: number;
	sets: number;
	reps: number;
	hold_seconds: number;
	rest_seconds: number;
	load: string;
	note: string;
	/** Fractionné (D15) : durées du palier (copie d'un programme ; les modèles n'en ont pas). */
	work_seconds?: number;
	warmup_minutes?: number;
	cooldown_minutes?: number;
}

/** Ce que le modèle apporte au brouillon : réglages, exercices et paliers. */
export interface TemplateDraft {
	/** Origine du brouillon : programme modèle (défaut) ou copie du programme d'un patient. */
	kind?: 'modele' | 'copie';
	/** Id du modèle, ou du programme copié. */
	templateId: string;
	templateTitle: string;
	/** Copie : nom du patient d'origine. */
	sourcePatientName?: string;
	title: string;
	goal: string;
	sessionsPerWeek: number;
	items: DraftItem[];
	stages: TemplateStagePlan[];
	/** Exercices du modèle introuvables dans la bibliothèque (slug), signalés au kiné. */
	unknown: string[];
	/** Copie : exercices arrêtés dans le programme d'origine, non copiés (signalés). */
	stopped?: string[];
}

/** Côté du brouillon : « à choisir » devient « les deux » avec une demande de choix. */
function draftSide(side: TemplateItem['side']): { side: Side; needsSide: boolean } {
	if (side === 'a_choisir') return { side: 'les_deux', needsSide: true };
	return { side, needsSide: false };
}

/**
 * Brouillon de programme à partir d'un modèle. `exercises` = bibliothèque chargée ;
 * `newKey` fabrique les clés des nouveaux exercices du brouillon.
 */
export function draftFromTemplate(
	template: Pick<ProgramTemplate, 'id' | 'title' | 'goal' | 'sessions_per_week' | 'items'>,
	exercises: readonly Pick<Exercise, 'id' | 'slug' | 'title' | 'status'>[],
	newKey: () => string
): TemplateDraft {
	const bySlug = new Map(exercises.map((e) => [e.slug, e]));
	const items: DraftItem[] = [];
	const stages: TemplateStagePlan[] = [];
	const unknown: string[] = [];
	for (const t of template.items) {
		const exercise = bySlug.get(t.exercise);
		if (!exercise) {
			unknown.push(t.exercise);
			continue;
		}
		const key = newKey();
		items.push({
			key,
			id: null,
			exercise: { id: exercise.id, title: exercise.title, status: exercise.status },
			sets: t.sets,
			reps: t.reps,
			hold_seconds: t.hold_seconds,
			rest_seconds: t.rest_seconds,
			...draftSide(t.side),
			load: t.load,
			custom_instructions: t.note,
			status: 'actif',
			pause_reason: ''
		});
		for (const s of t.stages) {
			stages.push({
				itemKey: key,
				week: s.week,
				sets: s.sets,
				reps: s.reps,
				hold_seconds: s.hold_seconds,
				rest_seconds: s.rest_seconds,
				load: s.load,
				note: s.note
			});
		}
	}
	return {
		templateId: template.id,
		templateTitle: template.title,
		title: template.title,
		goal: template.goal,
		sessionsPerWeek: template.sessions_per_week,
		items,
		stages,
		unknown
	};
}

/** Premier jour de la semaine `week` d'un programme qui commence le jour `startDay`. */
export function stageDay(startDay: string, week: number): string {
	return shiftDay(startDay, 7 * (Math.max(1, week) - 1));
}

/** Jour d'un palier du brouillon : écart en jours (copie) sinon début de sa semaine (modèle). */
export function planDay(
	startDay: string,
	plan: Pick<TemplateStagePlan, 'week' | 'dayOffset'>
): string {
	return plan.dayOffset !== undefined
		? shiftDay(startDay, Math.max(0, plan.dayOffset))
		: stageDay(startDay, plan.week);
}

/**
 * Paliers à créer à l'enregistrement : seulement ceux dont l'exercice est encore dans le
 * brouillon (le kiné a pu en retirer), datés depuis le début du programme.
 */
export function stagesToCreate(
	stages: readonly TemplateStagePlan[],
	keptItemKeys: ReadonlySet<string>,
	startDay: string
): (Omit<TemplateStagePlan, 'week' | 'dayOffset'> & { due_day: string })[] {
	return stages
		.filter((s) => keptItemKeys.has(s.itemKey))
		.map(({ week, dayOffset, ...s }) => ({
			...s,
			due_day: planDay(startDay, { week, dayOffset })
		}));
}

/** Recherche dans la bibliothèque de modèles (titre, situation), sans accent ni majuscule. */
export function filterTemplates<
	T extends Pick<ProgramTemplate, 'title' | 'condition' | 'category'>
>(templates: readonly T[], query: string, category: TemplateCategory | ''): T[] {
	const norm = (s: string) =>
		s
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '')
			.toLowerCase();
	const words = norm(query).split(/\s+/).filter(Boolean);
	return templates.filter(
		(t) =>
			(!category || t.category === category) &&
			words.every((w) => norm(`${t.title} ${t.condition}`).includes(w))
	);
}
