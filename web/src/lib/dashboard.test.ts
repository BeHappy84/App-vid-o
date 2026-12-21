import { describe, expect, it } from 'vitest';
import {
	buildPatientRows,
	filterCounts,
	isRowSort,
	listStatus,
	matchesFilter,
	sortRows,
	type PatientRow
} from './dashboard.ts';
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

describe('tableau de bord : inactivité et paliers', () => {
	const prog = (patientId: string, extra: Partial<Program>) =>
		({
			id: `prog-${patientId}`,
			patient: patientId,
			sessions_per_week: 3,
			start_date: '2026-11-01 00:00:00.000Z',
			inactivity_days_alert: 4,
			pause_start: '',
			pause_end: '',
			pause_note: '',
			...extra
		}) as Program;
	const rows = buildPatientRows(
		{
			patients: [patient('idle'), patient('fresh'), patient('paused'), patient('none')],
			activePrograms: [
				prog('idle', {}),
				prog('fresh', {}),
				prog('paused', {
					pause_start: '2026-12-08 00:00:00.000Z',
					pause_end: '2026-12-20 00:00:00.000Z'
				})
			],
			sessions: [
				{ patient: 'idle', performed_at: '2026-12-05 10:00:00.000Z' },
				{ patient: 'fresh', performed_at: '2026-12-09 10:00:00.000Z' },
				{ patient: 'paused', performed_at: '2026-11-20 10:00:00.000Z' }
			],
			unreadAlerts: [],
			invitations: [],
			dueStagePatients: ['fresh', 'fresh']
		},
		now
	);
	const [idle, fresh, paused, none] = rows;

	it('seuil du kiné atteint ou non, rien pendant une pause ni sans programme', () => {
		expect(idle.idle).toMatchObject({ reached: true, idleDays: 5, days: 4 });
		expect(fresh.idle?.reached).toBe(false);
		expect(paused.idle).toMatchObject({ paused: true, reached: false });
		expect(none.idle).toBeNull();
	});

	it('compte les paliers prêts par patient', () => {
		expect(fresh.dueStages).toBe(2);
		expect(idle.dueStages).toBe(0);
	});
});

describe('tri et filtres', () => {
	const row = (name: string, extra: Partial<PatientRow>): PatientRow =>
		({
			patient: { id: name, first_name: name, last_name: name } as Patient,
			account: 'active',
			program: null,
			weekly: null,
			sessionsLast7Days: 0,
			lastSession: null,
			unreadAlerts: 0,
			idle: null,
			dueStages: 0,
			...extra
		}) as PatientRow;
	const idleReached = { idleDays: 6, reached: true, paused: false, afterPause: false, days: 4 };
	const rows = [
		row('Zoé', { lastSession: '2026-12-01 10:00:00.000Z' }),
		row('Émile', { dueStages: 1, lastSession: '2026-12-09 10:00:00.000Z' }),
		row('Bruno', { idle: idleReached, lastSession: '2026-12-03 10:00:00.000Z' }),
		row('Yann', { unreadAlerts: 2, lastSession: '2026-12-08 10:00:00.000Z' }),
		row('Anne', {})
	];
	const names = (list: PatientRow[]) => list.map((r) => r.patient.first_name);

	it('« À voir d’abord » : alerte, puis seuil d’inactivité, puis palier, puis nom', () => {
		expect(names(sortRows(rows, 'attention'))).toEqual(['Yann', 'Bruno', 'Émile', 'Anne', 'Zoé']);
	});

	it('par nom, accents ignorés', () => {
		expect(names(sortRows(rows, 'name'))).toEqual(['Anne', 'Bruno', 'Émile', 'Yann', 'Zoé']);
	});

	it('dernière séance la plus ancienne d’abord, jamais de séance en tête', () => {
		expect(names(sortRows(rows, 'last-session'))).toEqual([
			'Anne',
			'Zoé',
			'Bruno',
			'Yann',
			'Émile'
		]);
	});

	it('ne modifie pas la liste reçue', () => {
		sortRows(rows, 'name');
		expect(rows[0].patient.first_name).toBe('Zoé');
	});

	it('filtres et compteurs', () => {
		expect(rows.filter((r) => matchesFilter(r, 'alerts')).map((r) => r.patient.id)).toEqual([
			'Yann'
		]);
		expect(rows.filter((r) => matchesFilter(r, 'idle')).map((r) => r.patient.id)).toEqual([
			'Bruno'
		]);
		expect(rows.filter((r) => matchesFilter(r, 'stages')).map((r) => r.patient.id)).toEqual([
			'Émile'
		]);
		expect(filterCounts(rows)).toEqual({ all: 5, alerts: 1, idle: 1, stages: 1 });
	});

	it('reconnaît un tri enregistré, refuse le reste', () => {
		expect(isRowSort('name')).toBe(true);
		expect(isRowSort('score')).toBe(false);
		expect(isRowSort(null)).toBe(false);
	});
});

describe('phrase de la liste', () => {
	it('reprend la recherche sans filtre, nomme le filtre sinon', () => {
		expect(listStatus(4, 4, '', 'all')).toBe('4 patients.');
		expect(listStatus(1, 4, '', 'alerts')).toBe('1 patient affiché sur 4 (alerte non lue).');
		expect(listStatus(0, 4, 'zz', 'idle')).toBe('Aucun patient ne correspond.');
	});
});
