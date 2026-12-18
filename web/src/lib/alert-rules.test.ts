/**
 * Règles d'alerte du serveur (pb/pb_hooks/lib/alert-rules.js, section 7.3 du cahier des
 * charges). Le fichier est en CommonJS (format des hooks PocketBase) : chargé avec require.
 */
process.env.TZ = 'Europe/Paris';

import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

interface Rules {
	isRising(values: number[]): boolean;
	dayMonth(date: Date): string;
	parseEffort(value: string): number | null;
	evaluateSession(input: {
		painAfter: number;
		threshold: number;
		autoPause: boolean;
		date: Date;
		items: { programItem: string; title: string; pain: number; itemStatus: string }[];
		painAfterHistory: number[];
		hasUnreadRisingAlert: boolean;
		effort?: number | null;
		effortThreshold?: number;
		durationMinutes?: number;
		heartRate?: number;
		hrAlert?: number;
		dyspnea?: number | null;
		dyspneaAlert?: number;
		spo2?: number;
		spo2Alert?: number;
	}): {
		alerts: { type: string; programItem: string; message: string }[];
		pauses: { programItem: string; reason: string }[];
	};
	inactivityCheck(input: {
		lastSession: Date | null;
		programStart: Date | null;
		days: number;
		lastInactivityAlert: Date | null;
		now: Date;
		pause?: { start: string; end: string; resume: Date } | null;
	}): { due: boolean; idleDays: number; afterPause: boolean };
	inactivityMessage(
		idleDays: number,
		days: number,
		hasSession: boolean,
		afterPause?: boolean
	): string;
	localDay(date: Date): string;
	programPause(start: string, end: string): { start: string; end: string; resume: Date } | null;
}

const rules = createRequire(import.meta.url)('../../../pb/pb_hooks/lib/alert-rules.js') as Rules;

const date = new Date(2026, 11, 10, 18, 30);
const base = {
	painAfter: 2,
	threshold: 6,
	autoPause: true,
	date,
	items: [
		{ programItem: 'a', title: 'Pont fessier', pain: 2, itemStatus: 'actif' },
		{ programItem: 'b', title: 'Assis-debout', pain: 0, itemStatus: 'actif' }
	],
	painAfterHistory: [2, 2, 2],
	hasUnreadRisingAlert: false
};

describe('douleur élevée', () => {
	it('rien sous le seuil', () => {
		expect(rules.evaluateSession({ ...base, painAfter: 5 })).toEqual({ alerts: [], pauses: [] });
	});

	it('douleur pendant un exercice au seuil (≥) : alerte + pause avec le motif', () => {
		const items = [{ ...base.items[0], pain: 6 }, base.items[1]];
		const r = rules.evaluateSession({ ...base, items });
		expect(r.pauses).toEqual([{ programItem: 'a', reason: 'Douleur 6/10 le 10/12' }]);
		expect(r.alerts).toHaveLength(1);
		expect(r.alerts[0]).toMatchObject({ type: 'douleur_elevee', programItem: 'a' });
		expect(r.alerts[0].message).toContain('Pont fessier');
		expect(r.alerts[0].message).toContain('mis en pause');
	});

	it('pause automatique désactivée : alerte, mais aucune pause', () => {
		const items = [{ ...base.items[0], pain: 9 }, base.items[1]];
		const r = rules.evaluateSession({ ...base, items, autoPause: false });
		expect(r.pauses).toEqual([]);
		expect(r.alerts).toHaveLength(1);
		expect(r.alerts[0].message).not.toContain('pause');
	});

	it('exercice déjà en pause : pas de nouvelle pause', () => {
		const items = [{ ...base.items[0], pain: 7, itemStatus: 'en_pause' }];
		const r = rules.evaluateSession({ ...base, items });
		expect(r.pauses).toEqual([]);
		expect(r.alerts).toHaveLength(1);
	});

	it('plusieurs exercices douloureux : une alerte et une pause pour chacun', () => {
		const items = base.items.map((i) => ({ ...i, pain: 8 }));
		const r = rules.evaluateSession({ ...base, items, painAfter: 7 });
		expect(r.pauses.map((p) => p.programItem)).toEqual(['a', 'b']);
		expect(r.alerts).toHaveLength(2);
		expect(r.alerts[0].message).toContain('Douleur après la séance : 7/10');
	});

	it('douleur après élevée sans exercice précis : alerte sans pause', () => {
		const r = rules.evaluateSession({ ...base, painAfter: 6 });
		expect(r.pauses).toEqual([]);
		expect(r.alerts).toEqual([
			{
				type: 'douleur_elevee',
				programItem: '',
				message: 'Douleur 6/10 après la séance du 10/12.'
			}
		]);
	});
});

describe('douleur en hausse', () => {
	it('strictement croissante sur les 3 dernières séances', () => {
		expect(rules.isRising([2, 3, 4])).toBe(true);
		expect(rules.isRising([5, 1, 2, 3])).toBe(true);
		expect(rules.isRising([2, 3, 3])).toBe(false);
		expect(rules.isRising([4, 3, 5])).toBe(false);
		expect(rules.isRising([2, 3])).toBe(false);
	});

	it('alerte d’information, sans pause', () => {
		const r = rules.evaluateSession({ ...base, painAfter: 4, painAfterHistory: [2, 3, 4] });
		expect(r.pauses).toEqual([]);
		expect(r.alerts).toEqual([
			{
				type: 'douleur_en_hausse',
				programItem: '',
				message: 'Douleur après séance en hausse sur les 3 dernières séances : 2/10 → 3/10 → 4/10.'
			}
		]);
	});

	it('pas de nouvelle alerte tant que la précédente n’est pas lue', () => {
		const r = rules.evaluateSession({
			...base,
			painAfterHistory: [3, 4, 5],
			hasUnreadRisingAlert: true
		});
		expect(r.alerts).toEqual([]);
	});

	it('hausse ET seuil atteint : les deux alertes', () => {
		const r = rules.evaluateSession({ ...base, painAfter: 6, painAfterHistory: [4, 5, 6] });
		expect(r.alerts.map((a) => a.type)).toEqual(['douleur_elevee', 'douleur_en_hausse']);
	});
});

describe('fréquence cardiaque de fin (seuil fixé par le kiné, B11)', () => {
	it('pas de seuil (0 ou absent), ou FC non donnée : jamais d’alerte', () => {
		expect(rules.evaluateSession({ ...base, heartRate: 190 }).alerts).toEqual([]);
		expect(rules.evaluateSession({ ...base, heartRate: 190, hrAlert: 0 }).alerts).toEqual([]);
		expect(rules.evaluateSession({ ...base, heartRate: 0, hrAlert: 120 }).alerts).toEqual([]);
		expect(rules.evaluateSession({ ...base, heartRate: 119, hrAlert: 120 }).alerts).toEqual([]);
	});

	it('au seuil (≥) : alerte d’information, sans pause, avec l’effort s’il est connu', () => {
		const r = rules.evaluateSession({ ...base, heartRate: 120, hrAlert: 120, effort: 6 });
		expect(r.pauses).toEqual([]);
		expect(r.alerts).toEqual([
			{
				type: 'fc_elevee',
				programItem: '',
				message:
					'Fréquence cardiaque de fin 120/min lors de la séance du 10/12, effort ressenti 6/10 ' +
					'(seuil fixé : 120/min).'
			}
		]);
		expect(rules.evaluateSession({ ...base, heartRate: 135, hrAlert: 120 }).alerts[0].message).toBe(
			'Fréquence cardiaque de fin 135/min lors de la séance du 10/12 (seuil fixé : 120/min).'
		);
	});
});

describe('essoufflement et saturation de fin (seuils fixés par le kiné, B12)', () => {
	it('pas de seuil, ou valeur non donnée : jamais d’alerte', () => {
		expect(rules.evaluateSession({ ...base, dyspnea: 9, spo2: 80 }).alerts).toEqual([]);
		expect(
			rules.evaluateSession({ ...base, dyspnea: null, dyspneaAlert: 5, spo2: 0, spo2Alert: 90 })
				.alerts
		).toEqual([]);
		expect(rules.evaluateSession({ ...base, dyspnea: 4, dyspneaAlert: 5 }).alerts).toEqual([]);
		expect(rules.evaluateSession({ ...base, spo2: 91, spo2Alert: 90 }).alerts).toEqual([]);
	});

	it('essoufflement au seuil (≥) : alerte d’information avec la saturation si connue', () => {
		const r = rules.evaluateSession({ ...base, dyspnea: 5, dyspneaAlert: 5, spo2: 93 });
		expect(r.pauses).toEqual([]);
		expect(r.alerts).toEqual([
			{
				type: 'essoufflement_eleve',
				programItem: '',
				message:
					'Essoufflement 5/10 en fin de séance le 10/12, saturation 93 % (seuil fixé : 5/10).'
			}
		]);
	});

	it('saturation au seuil ou en dessous (≤) : alerte d’information, sans pause', () => {
		const r = rules.evaluateSession({ ...base, spo2: 90, spo2Alert: 90, dyspnea: 0 });
		expect(r.pauses).toEqual([]);
		expect(r.alerts).toEqual([
			{
				type: 'saturation_basse',
				programItem: '',
				message: 'Saturation de fin 90 % le 10/12, essoufflement 0/10 (seuil fixé : 90 % ou moins).'
			}
		]);
		// Les deux seuils franchis : deux alertes distinctes.
		const both = rules.evaluateSession({
			...base,
			spo2: 86,
			spo2Alert: 88,
			dyspnea: 7,
			dyspneaAlert: 6
		});
		expect(both.alerts.map((a) => a.type)).toEqual(['essoufflement_eleve', 'saturation_basse']);
	});
});

describe('effort ressenti (seuil fixé par le kiné)', () => {
	it('pas de seuil (0 ou absent) : jamais d’alerte, même à 10/10', () => {
		expect(rules.evaluateSession({ ...base, effort: 10 }).alerts).toEqual([]);
		expect(rules.evaluateSession({ ...base, effort: 10, effortThreshold: 0 }).alerts).toEqual([]);
	});

	it('au seuil (≥) : alerte d’information, sans pause ni changement', () => {
		const r = rules.evaluateSession({
			...base,
			effort: 7,
			effortThreshold: 7,
			durationMinutes: 35
		});
		expect(r.pauses).toEqual([]);
		expect(r.alerts).toEqual([
			{
				type: 'effort_eleve',
				programItem: '',
				message:
					'Effort ressenti 7/10 lors de la séance du 10/12, durée 35 min (seuil fixé : 7/10).'
			}
		]);
	});

	it('sous le seuil, ou effort non renseigné : rien', () => {
		expect(rules.evaluateSession({ ...base, effort: 6, effortThreshold: 7 }).alerts).toEqual([]);
		expect(rules.evaluateSession({ ...base, effort: null, effortThreshold: 1 }).alerts).toEqual([]);
	});

	it('durée inconnue : message sans durée', () => {
		const r = rules.evaluateSession({ ...base, effort: 9, effortThreshold: 8, durationMinutes: 0 });
		expect(r.alerts[0].message).toBe(
			'Effort ressenti 9/10 lors de la séance du 10/12 (seuil fixé : 8/10).'
		);
	});

	it('lecture du champ (select "0" … "10")', () => {
		expect(rules.parseEffort('0')).toBe(0);
		expect(rules.parseEffort('')).toBeNull();
		expect(rules.parseEffort('12')).toBeNull();
	});
});

describe('inactivité', () => {
	const now = new Date(2026, 11, 10, 6, 0);
	const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000);

	it('alerte quand aucune séance depuis le nombre de jours fixé', () => {
		const check = (lastSession: Date) =>
			rules.inactivityCheck({
				lastSession,
				programStart: daysAgo(30),
				days: 4,
				lastInactivityAlert: null,
				now
			});
		expect(check(daysAgo(3))).toEqual({ due: false, idleDays: 3, afterPause: false });
		expect(check(daysAgo(4))).toEqual({ due: true, idleDays: 4, afterPause: false });
	});

	it('sans séance : compte depuis le début du programme', () => {
		const r = rules.inactivityCheck({
			lastSession: null,
			programStart: daysAgo(5),
			days: 4,
			lastInactivityAlert: null,
			now
		});
		expect(r).toEqual({ due: true, idleDays: 5, afterPause: false });
	});

	it('une seule alerte tant qu’il n’y a pas de nouvelle séance', () => {
		const input = { lastSession: daysAgo(9), programStart: daysAgo(30), days: 4, now };
		expect(rules.inactivityCheck({ ...input, lastInactivityAlert: daysAgo(4) }).due).toBe(false);
		// Alerte plus ancienne que la dernière séance : il y a eu une reprise, on peut réalerter.
		expect(rules.inactivityCheck({ ...input, lastInactivityAlert: daysAgo(12) }).due).toBe(true);
	});

	it('seuil à 0 ou programme sans date : jamais d’alerte', () => {
		expect(
			rules.inactivityCheck({
				lastSession: daysAgo(40),
				programStart: null,
				days: 0,
				lastInactivityAlert: null,
				now
			}).due
		).toBe(false);
		expect(
			rules.inactivityCheck({
				lastSession: null,
				programStart: null,
				days: 4,
				lastInactivityAlert: null,
				now
			}).due
		).toBe(false);
	});

	it('programme qui commence plus tard : pas d’alerte', () => {
		const r = rules.inactivityCheck({
			lastSession: null,
			programStart: new Date(now.getTime() + 3 * 86_400_000),
			days: 4,
			lastInactivityAlert: null,
			now
		});
		expect(r.due).toBe(false);
	});
});

describe('inactivité et pause datée du kiné (B10)', () => {
	// Le serveur tourne avec TZ=Europe/Paris (service kine-app) ; on rejoue ce fuseau.
	const at = (day: number, hour = 6) => new Date(2026, 11, day, hour, 0);
	const pause = rules.programPause('2026-12-10 00:00:00.000Z', '2026-12-14 00:00:00.000Z');
	const input = {
		lastSession: at(1, 19),
		programStart: at(1),
		days: 4,
		lastInactivityAlert: null,
		pause
	};

	it('lit les dates PocketBase comme des jours ; incohérente ou incomplète = pas de pause', () => {
		expect(pause).toEqual({
			start: '2026-12-10',
			end: '2026-12-14',
			resume: new Date(2026, 11, 15)
		});
		expect(rules.programPause('2026-12-14', '2026-12-10')).toBeNull();
		expect(rules.programPause('2026-12-10', '')).toBeNull();
		expect(rules.programPause('', '')).toBeNull();
		// Fin de mois et d'année : le lendemain est bien calculé.
		expect(rules.programPause('2026-12-28', '2026-12-31')?.resume).toEqual(new Date(2027, 0, 1));
	});

	it('aucune alerte pendant la pause, premier et dernier jour compris', () => {
		for (const day of [10, 12, 14]) {
			expect(rules.inactivityCheck({ ...input, now: at(day) }).due).toBe(false);
		}
		// 23 h 30 le dernier jour : encore en pause.
		expect(rules.inactivityCheck({ ...input, now: at(14, 23) }).due).toBe(false);
	});

	it('après la pause, le décompte repart du lendemain de la fin', () => {
		// 15/12 à 6 h : 0 jour depuis la reprise (sans pause : 13 jours, donc alerte).
		expect(rules.inactivityCheck({ ...input, now: at(15) })).toEqual({
			due: false,
			idleDays: 0,
			afterPause: true
		});
		expect(rules.inactivityCheck({ ...input, pause: null, now: at(15) }).due).toBe(true);
		expect(rules.inactivityCheck({ ...input, now: at(19) })).toEqual({
			due: true,
			idleDays: 4,
			afterPause: true
		});
	});

	it('une séance après la pause reprend le décompte normal', () => {
		const r = rules.inactivityCheck({ ...input, lastSession: at(16, 19), now: at(19) });
		expect(r).toEqual({ due: false, idleDays: 2, afterPause: false });
	});

	it('pause à venir : aucun effet aujourd’hui', () => {
		const later = rules.programPause('2026-12-20', '2026-12-24');
		expect(rules.inactivityCheck({ ...input, pause: later, now: at(8) }).due).toBe(true);
	});

	it('une alerte déjà envoyée avant la pause n’empêche pas d’alerter après', () => {
		const r = rules.inactivityCheck({ ...input, lastInactivityAlert: at(6), now: at(19) });
		expect(r.due).toBe(true);
	});

	it('message adapté après une pause', () => {
		expect(rules.inactivityMessage(4, 4, true, true)).toBe(
			'Aucune séance depuis la fin de la pause, il y a 4 jours (seuil fixé : 4 jours).'
		);
		expect(rules.inactivityMessage(4, 4, true)).toBe(
			'Aucune séance depuis 4 jours (seuil fixé : 4 jours).'
		);
	});

	it('jour local : à Paris, 0 h 30 le 15 est encore le 14 en UTC, mais bien le 15 ici', () => {
		expect(rules.localDay(new Date(Date.UTC(2026, 11, 14, 23, 30)))).toBe('2026-12-15');
	});
});
