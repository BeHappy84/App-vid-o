/**
 * Copier le programme d'un patient vers un autre (idée 5, 21/12/2026) : le « programme maison »
 * du kiné, réutilisé comme un modèle personnel. Logique pure, testée dans program-copy.test.ts.
 *
 * Règle 3 (le kiné décide), comme pour les modèles :
 * - la copie remplit seulement le BROUILLON d'un nouveau programme ; rien n'est enregistré, donc
 *   rien n'arrive chez le patient, avant que le kiné clique sur « Enregistrer » ;
 * - le brouillon est inactif par défaut (aucun programme en cours désactivé sans son geste) ;
 * - un côté gauche ou droit est à rechoisir pour le nouveau patient ;
 * - ce qui a été réglé pour LE patient d'origine n'est pas copié : seuils (FC, saturation,
 *   essoufflement, effort), pause, consigne de sécurité, motifs de pause des exercices.
 */
import type { DraftItem } from './program-draft.ts';
import type { TemplateDraft, TemplateStagePlan } from './program-templates.ts';
import type { ItemStage, Program, ProgramItem, Side } from './types.ts';
import { pbToDay } from './dates.ts';

/** Ce qui n'est jamais copié, dit au kiné dans le brouillon. */
export const NOT_COPIED =
	'seuils de fréquence cardiaque, de saturation, d’essoufflement et d’effort, pause, consigne de sécurité';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Écart en jours entre deux jours « AAAA-MM-JJ » (b − a). */
function dayOffset(a: string, b: string): number {
	return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}

/** Un côté du patient d'origine est à rechoisir ; « les deux » et « sans objet » se gardent. */
function copySide(side: Side): { side: Side; needsSide: boolean } {
	if (side === 'gauche' || side === 'droite') return { side: 'les_deux', needsSide: true };
	return { side, needsSide: false };
}

export interface CopySource {
	program: Pick<Program, 'id' | 'title' | 'goal' | 'sessions_per_week' | 'start_date'>;
	/** Nom du patient d'origine (affiché dans le brouillon). */
	patientName: string;
	/** Exercices du programme, `exercise` développé. */
	items: readonly ProgramItem[];
	/** Paliers du programme (B7). */
	stages: readonly Pick<ItemStage, 'item' | 'due_day' | 'applied_at' | keyof StageDosage>[];
}

type StageDosage = Pick<
	TemplateStagePlan,
	| 'sets'
	| 'reps'
	| 'hold_seconds'
	| 'rest_seconds'
	| 'load'
	| 'note'
	| 'work_seconds'
	| 'warmup_minutes'
	| 'cooldown_minutes'
>;

/**
 * Brouillon de programme copié d'un programme existant. Les paliers PAS ENCORE APPLIQUÉS sont
 * repris au même écart depuis le début du programme (ex. « 14 jours après le début ») ; un
 * exercice arrêté ou supprimé de la bibliothèque n'est pas copié et il est signalé.
 */
export function draftFromProgram(source: CopySource, newKey: () => string): TemplateDraft {
	const start = pbToDay(source.program.start_date);
	const ordered = [...source.items].sort((a, b) => a.order - b.order);
	const items: DraftItem[] = [];
	const stages: TemplateStagePlan[] = [];
	const unknown: string[] = [];
	const stopped: string[] = [];

	for (const item of ordered) {
		const exercise = item.expand?.exercise;
		if (!exercise) {
			unknown.push('exercice supprimé de la bibliothèque');
			continue;
		}
		if (item.status === 'arrete') {
			stopped.push(exercise.title);
			continue;
		}
		const key = newKey();
		items.push({
			key,
			id: null,
			exercise: { id: exercise.id, title: exercise.title, status: exercise.status },
			sets: item.sets,
			reps: item.reps,
			hold_seconds: item.hold_seconds,
			rest_seconds: item.rest_seconds,
			...copySide(item.side),
			load: item.load,
			custom_instructions: item.custom_instructions,
			// Une pause était décidée pour le patient d'origine : la copie repart active.
			status: 'actif',
			pause_reason: '',
			// Fractionné (idée 8) : durées écrites par le kiné, copiées telles quelles.
			interval: (item.work_seconds ?? 0) > 0,
			work_seconds: item.work_seconds ?? 0,
			warmup_minutes: item.warmup_minutes ?? 0,
			cooldown_minutes: item.cooldown_minutes ?? 0
		});
		for (const s of source.stages) {
			if (s.item !== item.id || s.applied_at) continue;
			const offset = start ? Math.max(0, dayOffset(start, s.due_day)) : 0;
			stages.push({
				itemKey: key,
				week: Math.floor(offset / 7) + 1,
				dayOffset: offset,
				sets: s.sets,
				reps: s.reps,
				hold_seconds: s.hold_seconds,
				rest_seconds: s.rest_seconds,
				load: s.load,
				note: s.note,
				work_seconds: s.work_seconds ?? 0,
				warmup_minutes: s.warmup_minutes ?? 0,
				cooldown_minutes: s.cooldown_minutes ?? 0
			});
		}
	}

	return {
		kind: 'copie',
		templateId: source.program.id,
		templateTitle: source.program.title,
		sourcePatientName: source.patientName,
		title: source.program.title,
		goal: source.program.goal,
		sessionsPerWeek: source.program.sessions_per_week,
		items,
		stages,
		unknown,
		stopped
	};
}
