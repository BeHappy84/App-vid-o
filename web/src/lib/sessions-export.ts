/**
 * Export CSV « détail par exercice » des séances d'un programme, pour le kiné (axe
 * d'amélioration n° 12, venu de la branche animations-blender).
 *
 * Complète l'export par séance de la tâche A2 (`csv-export.ts`, une ligne par séance) : ici,
 * une ligne par exercice de chaque séance, avec ce que le patient a ENREGISTRÉ, sans calcul ni
 * interprétation (pas de score, pas de « bon/mauvais »). Ordre chronologique (plus ancienne
 * séance d'abord), exercices dans l'ordre du programme.
 *
 * Même format que les autres exports (fusion du 18/12/2026) : `toCsv` de `csv-export.ts`
 * (« ; », BOM, CRLF, anti-injection) et dates en heure de Paris (`parisDateTime`).
 */
import { parisDateTime, toCsv, type Cell } from './csv-export.ts';
import { FEELING_LABELS, SIDE_LABELS } from './labels.ts';
import type { ProgramItem, Session, SessionItem } from './types.ts';
import { isIntervalItem } from './intervals.ts';

/** Titre de l'exercice, marqué « (fractionné) » pour un fractionné (D16). */
function exerciseLabel(item: ProgramItem | undefined): string {
	const title = item?.expand?.exercise?.title;
	if (!title) return 'Exercice retiré du programme';
	return item && isIntervalItem(item) ? `${title} (fractionné)` : title;
}

export const SESSION_DETAIL_CSV_HEADERS = [
	'Date',
	'Heure',
	'Exercice',
	'Côté',
	'Fait',
	// Fractionné (D16) : intervalles actifs terminés / prescrits, exercice marqué « fractionné ».
	'Séries (ou intervalles) faites',
	'Séries (ou intervalles) prescrites',
	'Douleur pendant l’exercice (/10)',
	'Douleur avant la séance (/10)',
	'Douleur après la séance (/10)',
	'Ressenti',
	'Commentaire du patient'
] as const;

export function sessionDetailCsv(
	sessions: readonly Session[],
	sessionItems: readonly SessionItem[],
	programItems: readonly ProgramItem[]
): string {
	const itemsById = new Map(programItems.map((i) => [i.id, i]));
	const order = new Map(programItems.map((i, n) => [i.id, n]));
	const sorted = [...sessions].sort((a, b) => (a.performed_at < b.performed_at ? -1 : 1));

	const rows = sorted.flatMap((session): Cell[][] => {
		const when = parisDateTime(session.performed_at);
		const day = when?.date ?? '';
		const time = when?.time ?? '';
		const items = sessionItems
			.filter((si) => si.session === session.id)
			.sort(
				(a, b) => (order.get(a.program_item) ?? Infinity) - (order.get(b.program_item) ?? Infinity)
			);
		const feeling = session.feeling ? FEELING_LABELS[session.feeling] : '';
		// Séance sans détail d'exercice (rare) : une ligne quand même, pour ne rien perdre.
		if (items.length === 0) {
			return [
				[
					day,
					time,
					'',
					'',
					'',
					null,
					null,
					null,
					session.pain_before,
					session.pain_after,
					feeling,
					session.comment
				]
			];
		}
		return items.map((si): Cell[] => {
			const prescribed = itemsById.get(si.program_item);
			const side = prescribed?.side;
			return [
				day,
				time,
				exerciseLabel(prescribed),
				side && side !== 'sans_objet' ? SIDE_LABELS[side] : '',
				si.done ? 'oui' : 'non',
				si.sets_done,
				prescribed?.sets ?? null,
				si.pain,
				session.pain_before,
				session.pain_after,
				feeling,
				session.comment
			];
		});
	});
	return toCsv([[...SESSION_DETAIL_CSV_HEADERS], ...rows]);
}
