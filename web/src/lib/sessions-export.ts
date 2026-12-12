/**
 * Export CSV des séances d'un programme, pour le kiné (axe d'amélioration n° 12).
 *
 * Une ligne par exercice de chaque séance : ce que le patient a ENREGISTRÉ, sans calcul ni
 * interprétation (pas de score, pas de « bon/mauvais ») — le kiné en fait ce qu'il veut dans
 * son tableur. Ordre chronologique (plus ancienne séance d'abord).
 */
import { toCsv } from './csv.ts';
import { parsePbDate } from './dates.ts';
import { FEELING_LABELS, SIDE_LABELS } from './labels.ts';
import type { ProgramItem, Session, SessionItem } from './types.ts';

export const SESSION_CSV_HEADERS = [
	'Date',
	'Heure',
	'Exercice',
	'Côté',
	'Fait',
	'Séries faites',
	'Séries prescrites',
	'Douleur pendant l’exercice (0-10)',
	'Douleur avant la séance (0-10)',
	'Douleur après la séance (0-10)',
	'Ressenti',
	'Commentaire du patient'
] as const;

const pad = (n: number) => String(n).padStart(2, '0');

/** « 2026-12-10 » et « 18:30 » en heure LOCALE (celle du kiné qui exporte). */
export function localDateAndTime(date: Date): [string, string] {
	return [
		`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
		`${pad(date.getHours())}:${pad(date.getMinutes())}`
	];
}

export function sessionsCsv(
	sessions: readonly Session[],
	sessionItems: readonly SessionItem[],
	programItems: readonly ProgramItem[]
): string {
	const itemsById = new Map(programItems.map((i) => [i.id, i]));
	const order = new Map(programItems.map((i, n) => [i.id, n]));
	const dated = sessions
		.map((s) => ({ session: s, at: parsePbDate(s.performed_at) }))
		.sort((a, b) => (a.at?.getTime() ?? 0) - (b.at?.getTime() ?? 0));

	const rows = dated.flatMap(({ session, at }) => {
		const [day, time] = at ? localDateAndTime(at) : ['', ''];
		const items = sessionItems
			.filter((si) => si.session === session.id)
			.sort(
				(a, b) => (order.get(a.program_item) ?? Infinity) - (order.get(b.program_item) ?? Infinity)
			);
		const common = {
			painBefore: session.pain_before,
			painAfter: session.pain_after,
			feeling: session.feeling ? FEELING_LABELS[session.feeling] : '',
			comment: session.comment
		};
		// Séance sans détail d'exercice (rare) : une ligne quand même, pour ne rien perdre.
		if (items.length === 0) {
			return [
				[
					day,
					time,
					'',
					'',
					'',
					'',
					'',
					'',
					common.painBefore,
					common.painAfter,
					common.feeling,
					common.comment
				]
			];
		}
		return items.map((si) => {
			const prescribed = itemsById.get(si.program_item);
			const side = prescribed?.side;
			return [
				day,
				time,
				prescribed?.expand?.exercise?.title ?? 'Exercice retiré du programme',
				side && side !== 'sans_objet' ? SIDE_LABELS[side] : '',
				si.done,
				si.sets_done,
				prescribed?.sets,
				si.pain,
				common.painBefore,
				common.painAfter,
				common.feeling,
				common.comment
			];
		});
	});
	return toCsv(SESSION_CSV_HEADERS, rows);
}
