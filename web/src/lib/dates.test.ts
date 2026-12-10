import { describe, expect, it } from 'vitest';
import {
	dayToPb,
	daysBetween,
	formatRelativeDays,
	parsePbDate,
	pbToDay,
	toPbDate
} from './dates.ts';

describe('dates PocketBase', () => {
	it('convertit dans les deux sens', () => {
		const d = new Date('2026-12-10T16:42:08.327Z');
		expect(toPbDate(d)).toBe('2026-12-10 16:42:08.327Z');
		expect(parsePbDate('2026-12-10 16:42:08.327Z')?.getTime()).toBe(d.getTime());
		expect(parsePbDate('')).toBeNull();
	});

	it('garde un jour intact (stocké à minuit UTC)', () => {
		expect(dayToPb('2026-03-03')).toBe('2026-03-03 00:00:00.000Z');
		expect(pbToDay('2026-03-03 00:00:00.000Z')).toBe('2026-03-03');
		expect(dayToPb('')).toBe('');
	});

	it('compte les jours écoulés', () => {
		expect(daysBetween(new Date('2026-12-01T10:00:00Z'), new Date('2026-12-10T09:00:00Z'))).toBe(8);
	});

	it('formate en relatif', () => {
		const now = new Date(2026, 11, 10, 12);
		expect(formatRelativeDays(toPbDate(new Date(2026, 11, 10, 8)), now)).toBe("aujourd'hui");
		expect(formatRelativeDays(toPbDate(new Date(2026, 11, 9, 23)), now)).toBe('hier');
		expect(formatRelativeDays(toPbDate(new Date(2026, 11, 5, 9)), now)).toBe('il y a 5 jours');
	});
});
