import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { idleStatus } from './inactivity.ts';
import type { ProgramPause } from './program-pause.ts';

interface ServerRules {
	inactivityCheck(input: {
		lastSession: Date | null;
		programStart: Date | null;
		days: number;
		lastInactivityAlert: Date | null;
		now: Date;
		pause?: { start: string; end: string; resume: Date } | null;
	}): { due: boolean; idleDays: number; afterPause: boolean };
	programPause(start: string, end: string): { start: string; end: string; resume: Date } | null;
}

// Règle du serveur (alerte d'inactivité du kiné) : l'app doit dire la même chose.
const server = createRequire(import.meta.url)(
	'../../../pb/pb_hooks/lib/alert-rules.js'
) as ServerRules;

const now = new Date(2026, 11, 21, 10, 0);
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);
const pause = (start: string, end: string): ProgramPause => ({ start, end, note: '' });

describe('idleStatus', () => {
	it('compte depuis la dernière séance, seuil du kiné atteint ou non', () => {
		const s = idleStatus({
			lastSession: at(2026, 12, 17, 9),
			programStart: null,
			days: 4,
			pause: null,
			now
		});
		expect(s).toMatchObject({ idleDays: 4, reached: true, paused: false, days: 4 });
		const t = idleStatus({
			lastSession: at(2026, 12, 18),
			programStart: null,
			days: 4,
			pause: null,
			now
		});
		expect(t).toMatchObject({ idleDays: 2, reached: false });
	});

	it('sans séance : depuis le début du programme', () => {
		const s = idleStatus({
			lastSession: null,
			programStart: at(2026, 12, 10, 1),
			days: 7,
			pause: null,
			now
		});
		expect(s?.reached).toBe(true);
	});

	it('aucun seuil ou aucune référence : rien (jamais de seuil par défaut)', () => {
		expect(
			idleStatus({ lastSession: at(2026, 12, 1), programStart: null, days: 0, pause: null, now })
		).toBeNull();
		expect(
			idleStatus({ lastSession: null, programStart: null, days: 3, pause: null, now })
		).toBeNull();
	});

	it('pause en cours : rien n’est atteint ; après la pause, le décompte repart', () => {
		const during = idleStatus({
			lastSession: at(2026, 12, 1),
			programStart: null,
			days: 3,
			pause: pause('2026-12-15', '2026-12-25'),
			now
		});
		expect(during).toMatchObject({ paused: true, reached: false });
		const after = idleStatus({
			lastSession: at(2026, 12, 1),
			programStart: null,
			days: 3,
			pause: pause('2026-12-10', '2026-12-19'),
			now
		});
		// Reprise le 20 à minuit : 1 jour écoulé le 21 à 10 h.
		expect(after).toMatchObject({ paused: false, afterPause: true, idleDays: 1, reached: false });
	});

	it('dit la même chose que l’alerte d’inactivité du serveur', () => {
		const sessions = [
			null,
			at(2026, 12, 20, 22),
			at(2026, 12, 17, 8),
			at(2026, 12, 14),
			at(2026, 11, 2)
		];
		const starts = [null, at(2026, 12, 1, 1), at(2026, 12, 19, 1)];
		const pauses: [string, string][] = [
			['', ''],
			['2026-12-15', '2026-12-25'],
			['2026-12-10', '2026-12-19'],
			['2026-12-18', '2026-12-20'],
			['2026-12-22', '2026-12-30']
		];
		const nows = [now, at(2026, 12, 21, 0), at(2026, 12, 21, 23)];
		let compared = 0;
		for (const lastSession of sessions)
			for (const programStart of starts)
				for (const [ps, pe] of pauses)
					for (const days of [1, 3, 4, 7, 30])
						for (const n of nows) {
							const serverPause = server.programPause(ps, pe);
							const clientPause = serverPause ? pause(serverPause.start, serverPause.end) : null;
							const expected = server.inactivityCheck({
								lastSession,
								programStart,
								days,
								lastInactivityAlert: null,
								now: n,
								pause: serverPause
							});
							const got = idleStatus({
								lastSession,
								programStart,
								days,
								pause: clientPause,
								now: n
							});
							expect(
								got?.reached ?? false,
								JSON.stringify({ lastSession, programStart, ps, days, n })
							).toBe(expected.due);
							if (got && !got.paused) {
								expect(got.afterPause).toBe(expected.afterPause);
								expect(got.idleDays).toBe(Math.max(0, expected.idleDays));
							}
							compared++;
						}
		expect(compared).toBe(1125);
	});
});
