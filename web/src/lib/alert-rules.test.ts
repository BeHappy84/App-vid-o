/**
 * Règles d'alerte du serveur (pb/pb_hooks/lib/alert-rules.js, section 7.3 du cahier des
 * charges). Le fichier est en CommonJS (format des hooks PocketBase) : chargé avec require.
 */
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
	}): { due: boolean; idleDays: number };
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
		expect(check(daysAgo(3))).toEqual({ due: false, idleDays: 3 });
		expect(check(daysAgo(4))).toEqual({ due: true, idleDays: 4 });
	});

	it('sans séance : compte depuis le début du programme', () => {
		const r = rules.inactivityCheck({
			lastSession: null,
			programStart: daysAgo(5),
			days: 4,
			lastInactivityAlert: null,
			now
		});
		expect(r).toEqual({ due: true, idleDays: 5 });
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
