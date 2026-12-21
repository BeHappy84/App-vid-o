/**
 * Lignes du tableau de bord kiné : une par patient, calculées à partir des données brutes.
 * Fonction pure, testée dans dashboard.test.ts.
 */
import { weeklyAdherence } from './adherence.ts';
import { parsePbDate } from './dates.ts';
import { idleStatus, type IdleStatus } from './inactivity.ts';
import { invitationState } from './invitations.ts';
import { normalizeSearch, searchStatus } from './patient-search.ts';
import { programPause } from './program-pause.ts';
import type { Alert, Invitation, Patient, PbDate, Program, Session } from './types.ts';

export type AccountState = 'active' | 'invited' | 'none';

export interface PatientRow {
	patient: Patient;
	account: AccountState;
	program: Program | null;
	/** Assiduité sur 7 jours, null sans programme actif. */
	weekly: number | null;
	sessionsLast7Days: number;
	lastSession: PbDate | null;
	unreadAlerts: number;
	/** Inactivité selon le seuil du kiné (null sans programme actif ni seuil). */
	idle: IdleStatus | null;
	/** Paliers de progression arrivés à leur date, pas encore appliqués (B7). */
	dueStages: number;
}

export function buildPatientRows(
	data: {
		patients: Patient[];
		activePrograms: Program[];
		sessions: Pick<Session, 'patient' | 'performed_at'>[];
		unreadAlerts: Pick<Alert, 'patient'>[];
		invitations: Pick<Invitation, 'patient' | 'used' | 'expires_at'>[];
		/** Patient de chaque palier prêt (un élément par palier). */
		dueStagePatients?: string[];
	},
	now: Date = new Date()
): PatientRow[] {
	const weekAgo = now.getTime() - 7 * 24 * 3600 * 1000;

	return data.patients.map((patient) => {
		const program = data.activePrograms.find((p) => p.patient === patient.id) ?? null;
		const own = data.sessions.filter((s) => s.patient === patient.id);
		const dates = own.map((s) => parsePbDate(s.performed_at)).filter((d): d is Date => d !== null);
		const last = own.reduce<PbDate | null>(
			(max, s) => (max === null || s.performed_at > max ? s.performed_at : max),
			null
		);
		const invited = data.invitations.some(
			(i) => i.patient === patient.id && invitationState(i, now) === 'pending'
		);

		return {
			patient,
			account: patient.user ? 'active' : invited ? 'invited' : 'none',
			program,
			weekly: program ? weeklyAdherence(dates, program.sessions_per_week, now) : null,
			sessionsLast7Days: dates.filter((d) => d.getTime() > weekAgo && d <= now).length,
			lastSession: last,
			unreadAlerts: data.unreadAlerts.filter((a) => a.patient === patient.id).length,
			idle: program
				? idleStatus({
						lastSession: last ? parsePbDate(last) : null,
						programStart: parsePbDate(program.start_date),
						days: program.inactivity_days_alert,
						pause: programPause(program),
						now
					})
				: null,
			dueStages: (data.dueStagePatients ?? []).filter((id) => id === patient.id).length
		};
	});
}

// ---------------------------------------------------------------------------------------------
// Tri et filtres (idée 19, 21/12/2026) : le kiné voit d'abord qui a besoin de lui, d'après
// SES alertes, SES seuils et SES paliers. Aucun score, aucune appréciation du patient.
// ---------------------------------------------------------------------------------------------

export type RowSort = 'attention' | 'name' | 'last-session';
export type RowFilter = 'all' | 'alerts' | 'idle' | 'stages';

export const SORT_LABELS: Record<RowSort, string> = {
	attention: 'À voir d’abord',
	name: 'Nom',
	'last-session': 'Dernière séance la plus ancienne'
};

export const FILTER_LABELS: Record<RowFilter, string> = {
	all: 'Tous',
	alerts: 'Alerte non lue',
	idle: 'Sans séance',
	stages: 'Palier prêt'
};

export function matchesFilter(row: PatientRow, filter: RowFilter): boolean {
	switch (filter) {
		case 'alerts':
			return row.unreadAlerts > 0;
		case 'idle':
			return row.idle?.reached === true;
		case 'stages':
			return row.dueStages > 0;
		default:
			return true;
	}
}

/** Nombre de patients par filtre (affiché sur chaque bouton). */
export function filterCounts(rows: readonly PatientRow[]): Record<RowFilter, number> {
	const count = (f: RowFilter) => rows.filter((r) => matchesFilter(r, f)).length;
	return {
		all: rows.length,
		alerts: count('alerts'),
		idle: count('idle'),
		stages: count('stages')
	};
}

function nameKey(row: PatientRow): string {
	return normalizeSearch(`${row.patient.last_name} ${row.patient.first_name}`);
}

function byName(a: PatientRow, b: PatientRow): number {
	return nameKey(a).localeCompare(nameKey(b), 'fr');
}

/**
 * Tri des lignes (nouvelle liste, l'ordre reçu n'est pas modifié).
 * - « À voir d'abord » : alerte non lue, puis seuil d'inactivité du kiné atteint, puis palier
 *   prêt ; à égalité, par nom. Un ordre de rangement, pas une note.
 * - « Dernière séance la plus ancienne » : jamais de séance d'abord, puis la plus ancienne.
 */
export function sortRows(rows: readonly PatientRow[], sort: RowSort): PatientRow[] {
	const list = [...rows];
	if (sort === 'name') return list.sort(byName);
	if (sort === 'last-session') {
		return list.sort((a, b) => {
			if (a.lastSession === b.lastSession) return byName(a, b);
			if (a.lastSession === null) return -1;
			if (b.lastSession === null) return 1;
			return a.lastSession < b.lastSession ? -1 : 1;
		});
	}
	const flags = (r: PatientRow) => [r.unreadAlerts > 0, r.idle?.reached === true, r.dueStages > 0];
	return list.sort((a, b) => {
		const fa = flags(a);
		const fb = flags(b);
		for (let i = 0; i < fa.length; i++) if (fa[i] !== fb[i]) return fa[i] ? -1 : 1;
		return byName(a, b);
	});
}

export function isRowSort(value: string | null | undefined): value is RowSort {
	return value === 'attention' || value === 'name' || value === 'last-session';
}

/** Phrase de la zone « status » sous la recherche, filtre compris. */
export function listStatus(count: number, total: number, query: string, filter: RowFilter): string {
	if (filter === 'all') return searchStatus(count, total, query);
	if (count === 0) return 'Aucun patient ne correspond.';
	const s = count > 1 ? 's' : '';
	return `${count} patient${s} affiché${s} sur ${total} (${FILTER_LABELS[filter].toLowerCase()}).`;
}
