import { describe, expect, it } from 'vitest';
import { lastSessionSummary, latestSession } from './last-session.ts';
import type { Session, SessionItem } from './types.ts';

function session(over: Partial<Session> = {}): Session {
	return {
		id: 's1',
		collectionId: 'c',
		collectionName: 'sessions',
		patient: 'p1',
		program: 'prog1',
		performed_at: '2026-12-20 08:00:00.000Z',
		pain_before: 2,
		pain_after: 3,
		feeling: '',
		comment: '',
		effort_rpe: '',
		duration_minutes: 0,
		heart_rate: 0,
		dyspnea: '',
		spo2: 0,
		...over
	} as Session;
}

function item(over: Partial<SessionItem> & { title?: string; order?: number }): SessionItem {
	const { title = 'Pont fessier', order = 1, ...rest } = over;
	return {
		id: 'i' + Math.random(),
		collectionId: 'c',
		collectionName: 'session_items',
		session: 's1',
		program_item: 'pi',
		done: true,
		sets_done: 3,
		pain: 0,
		expand: {
			program_item: { order, expand: { exercise: { title } } }
		},
		...rest
	} as unknown as SessionItem;
}

const program = { id: 'prog1', pain_threshold: 5 };

describe('latestSession', () => {
	it('prend la séance la plus récente, quel que soit l’ordre reçu', () => {
		const a = session({ id: 'a', performed_at: '2026-12-18 08:00:00.000Z' });
		const b = session({ id: 'b', performed_at: '2026-12-20 08:00:00.000Z' });
		expect(latestSession([a, b])?.id).toBe('b');
		expect(latestSession([b, a])?.id).toBe('b');
	});

	it('aucune séance : rien', () => {
		expect(latestSession([])).toBeNull();
		expect(lastSessionSummary([], [], program)).toBeNull();
	});
});

describe('lastSessionSummary', () => {
	it('n’affiche que ce qui a été saisi', () => {
		const sum = lastSessionSummary([session()], [], program)!;
		expect(sum.lines).toEqual([{ label: 'Douleur', value: '2/10 avant → 3/10 après' }]);
		expect(sum.otherProgramTitle).toBeNull();
	});

	it('reprend effort, durée, mesures de fin, ressenti et remarque', () => {
		const sum = lastSessionSummary(
			[
				session({
					effort_rpe: '4',
					duration_minutes: 25,
					heart_rate: 112,
					dyspnea: '3',
					feeling: 'adapte',
					comment: '  Genou raide le matin  '
				})
			],
			[],
			program
		)!;
		expect(sum.lines.map((l) => [l.label, l.value])).toEqual([
			['Douleur', '2/10 avant → 3/10 après'],
			['Effort · durée', '4/10 · 25 min'],
			['Mesures de fin', 'FC 112/min · essoufflement 3/10'],
			['Ressenti', 'Adapté'],
			['Remarque du patient', '« Genou raide le matin »']
		]);
	});

	it('repère textuel quand la douleur d’après atteint le seuil du kiné', () => {
		const at = lastSessionSummary([session({ pain_after: 5 })], [], program)!;
		expect(at.lines[0].flag).toBe('au seuil fixé (5/10) ou au-dessus');
		const below = lastSessionSummary([session({ pain_after: 4 })], [], program)!;
		expect(below.lines[0].flag).toBeUndefined();
		// Sans programme actif, pas de seuil : pas de repère.
		const none = lastSessionSummary([session({ pain_after: 9 })], [], null)!;
		expect(none.lines[0].flag).toBeUndefined();
	});

	it('exercices faits, pas faits et douleur pendant, dans l’ordre du programme', () => {
		const sum = lastSessionSummary(
			[session()],
			[
				item({ title: 'Squat', order: 2, done: false }),
				item({ title: 'Pont fessier', order: 1, pain: 4 }),
				item({ title: 'Autre séance', session: 'autre' })
			],
			program
		)!;
		const byLabel = Object.fromEntries(sum.lines.map((l) => [l.label, l.value]));
		expect(byLabel['Exercices faits']).toBe('1 sur 2 — pas faits : Squat');
		expect(byLabel['Douleur pendant']).toBe('Pont fessier 4/10');
	});

	it('signale une séance d’un autre programme que l’actif', () => {
		const sum = lastSessionSummary([session({ program: 'old' })], [], program, [
			{ id: 'old', title: 'Reprise de la marche' }
		])!;
		expect(sum.otherProgramTitle).toBe('Reprise de la marche');
	});
});
