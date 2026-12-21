import { describe, expect, it } from 'vitest';
import { idleReminder, idleReminderText } from './idle-reminder.ts';

const now = new Date(2026, 11, 21, 10, 0);
const program = (over: Record<string, unknown> = {}) => ({
	id: 'prog',
	start_date: '2026-11-01 00:00:00.000Z',
	inactivity_days_alert: 4,
	pause_start: '',
	pause_end: '',
	pause_note: '',
	...over
});
const at = (d: Date) => ({ performed_at: d.toISOString().replace('T', ' ') });

describe('idleReminder', () => {
	it('apparaît au seuil du kiné, pas avant', () => {
		const r = idleReminder({
			program: program(),
			sessions: [at(new Date(2026, 11, 17, 9)), at(new Date(2026, 11, 1))],
			pendingCount: 0,
			now
		});
		expect(r).toMatchObject({ idleDays: 4, hasSession: true, afterPause: false });
		const before = idleReminder({
			program: program(),
			sessions: [at(new Date(2026, 11, 18, 9))],
			pendingCount: 0,
			now
		});
		expect(before).toBeNull();
	});

	it('jamais de seuil inventé : seuil absent (0) = jamais de rappel', () => {
		expect(
			idleReminder({
				program: program({ inactivity_days_alert: 0 }),
				sessions: [],
				pendingCount: 0,
				now
			})
		).toBeNull();
	});

	it('rien pendant une pause du kiné, ni avec une séance en attente d’envoi', () => {
		const paused = program({
			pause_start: '2026-12-19 00:00:00.000Z',
			pause_end: '2026-12-26 00:00:00.000Z'
		});
		expect(idleReminder({ program: paused, sessions: [], pendingCount: 0, now })).toBeNull();
		expect(idleReminder({ program: program(), sessions: [], pendingCount: 1, now })).toBeNull();
	});

	it('la clé change avec une nouvelle séance (un masquage ne vaut que pour une période)', () => {
		const a = idleReminder({
			program: program(),
			sessions: [at(new Date(2026, 11, 10))],
			pendingCount: 0,
			now
		});
		const b = idleReminder({
			program: program(),
			sessions: [at(new Date(2026, 11, 15))],
			pendingCount: 0,
			now
		});
		expect(a?.key).toBeTruthy();
		expect(a?.key).not.toBe(b?.key);
	});
});

describe('idleReminderText', () => {
	it('un constat neutre, puis la séance qui attend et le kiné', () => {
		const t = idleReminderText({ idleDays: 5, hasSession: true, afterPause: false, key: '' });
		expect(t.title).toBe('Une séance quand tu peux');
		expect(t.lines[0]).toBe('Ta dernière séance date d’il y a 5 jours.');
		expect(t.lines.join(' ')).toMatch(/parles-en à ton kiné/);
	});

	it('variantes : sans séance, après une pause, un seul jour', () => {
		expect(
			idleReminderText({ idleDays: 6, hasSession: false, afterPause: false, key: '' }).lines[0]
		).toBe('Pas encore de séance depuis le début de ton programme, il y a 6 jours.');
		expect(
			idleReminderText({ idleDays: 2, hasSession: true, afterPause: true, key: '' }).lines[0]
		).toBe('Pas de séance depuis la fin de la pause, il y a 2 jours.');
		expect(
			idleReminderText({ idleDays: 1, hasSession: true, afterPause: false, key: '' }).lines[0]
		).toBe('Ta dernière séance date d’hier.');
	});

	it('jamais culpabilisant : aucun mot de reproche', () => {
		for (const r of [
			{ idleDays: 9, hasSession: true, afterPause: false, key: '' },
			{ idleDays: 9, hasSession: false, afterPause: false, key: '' },
			{ idleDays: 9, hasSession: true, afterPause: true, key: '' }
		]) {
			const all = Object.values(idleReminderText(r)).flat().join(' ').toLowerCase();
			for (const word of [
				'manqu',
				'oubli',
				'retard',
				'dois',
				'faut',
				'attention',
				'!',
				'raté',
				'échec'
			])
				expect(all).not.toContain(word);
		}
	});
});
