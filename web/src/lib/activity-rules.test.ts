/** Règles du serveur pour l'activité au quotidien (pb/pb_hooks/lib/activity-rules.js). */
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

interface Rules {
	MAX_DAYS_BACK: number;
	dayNumber(day: string): number | null;
	checkDay(day: string, now: Date): string | null;
}

const rules = createRequire(import.meta.url)('../../../pb/pb_hooks/lib/activity-rules.js') as Rules;

const now = new Date(2026, 11, 17, 21, 0);

describe('jour d’une activité', () => {
	it('accepte aujourd’hui, hier et jusqu’à 30 jours en arrière', () => {
		expect(rules.checkDay('2026-12-17', now)).toBeNull();
		expect(rules.checkDay('2026-12-16', now)).toBeNull();
		expect(rules.checkDay('2026-11-17', now)).toBeNull();
	});

	it('refuse au-delà de 30 jours, et le futur (un jour de tolérance pour le fuseau)', () => {
		expect(rules.checkDay('2026-11-16', now)).toContain('30 derniers jours');
		expect(rules.checkDay('2026-12-18', now)).toBeNull();
		expect(rules.checkDay('2026-12-19', now)).toContain('à venir');
	});

	it('refuse une date mal écrite ou impossible', () => {
		expect(rules.checkDay('17/12/2026', now)).toBe('Date invalide.');
		expect(rules.checkDay('2026-02-30', now)).toBe('Date invalide.');
		expect(rules.dayNumber('2026-12-31')! - rules.dayNumber('2026-12-30')!).toBe(1);
	});

	it('changement d’année', () => {
		expect(rules.checkDay('2026-12-31', new Date(2027, 0, 2))).toBeNull();
	});
});
