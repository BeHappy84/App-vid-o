import { describe, expect, it } from 'vitest';
import { buildPatientRows } from './dashboard.ts';
import type { Patient, Program } from './types.ts';

const now = new Date('2026-12-10T12:00:00Z');
const patient = (id: string, user = '') => ({ id, user, first_name: id, last_name: '' }) as Patient;
const program = (patientId: string, perWeek: number) =>
	({ id: `prog-${patientId}`, patient: patientId, sessions_per_week: perWeek }) as Program;

describe('tableau de bord', () => {
	const rows = buildPatientRows(
		{
			patients: [patient('a', 'user-a'), patient('b'), patient('c')],
			activePrograms: [program('a', 3)],
			sessions: [
				{ patient: 'a', performed_at: '2026-12-09 18:00:00.000Z' },
				{ patient: 'a', performed_at: '2026-12-07 18:00:00.000Z' },
				{ patient: 'a', performed_at: '2026-11-20 18:00:00.000Z' }
			],
			unreadAlerts: [{ patient: 'a' }, { patient: 'a' }, { patient: 'c' }],
			invitations: [
				{ patient: 'b', used: false, expires_at: '2026-12-15 00:00:00.000Z' },
				{ patient: 'c', used: false, expires_at: '2026-12-01 00:00:00.000Z' } // expirée
			]
		},
		now
	);
	const [a, b, c] = rows;

	it('calcule assiduité, séances récentes et dernière séance', () => {
		expect(a.weekly).toBeCloseTo(2 / 3);
		expect(a.sessionsLast7Days).toBe(2);
		expect(a.lastSession).toBe('2026-12-09 18:00:00.000Z');
		expect(a.unreadAlerts).toBe(2);
	});

	it('n’affiche pas d’assiduité sans programme actif', () => {
		expect(b.weekly).toBeNull();
		expect(b.lastSession).toBeNull();
	});

	it('distingue compte actif, invitation en attente et aucun compte', () => {
		expect(a.account).toBe('active');
		expect(b.account).toBe('invited');
		expect(c.account).toBe('none'); // invitation expirée
	});
});
