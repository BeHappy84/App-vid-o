/**
 * Lignes du tableau de bord kiné : une par patient, calculées à partir des données brutes.
 * Fonction pure, testée dans dashboard.test.ts.
 */
import { weeklyAdherence } from './adherence.ts';
import { parsePbDate } from './dates.ts';
import { invitationState } from './invitations.ts';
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
}

export function buildPatientRows(
	data: {
		patients: Patient[];
		activePrograms: Program[];
		sessions: Pick<Session, 'patient' | 'performed_at'>[];
		unreadAlerts: Pick<Alert, 'patient'>[];
		invitations: Pick<Invitation, 'patient' | 'used' | 'expires_at'>[];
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
			unreadAlerts: data.unreadAlerts.filter((a) => a.patient === patient.id).length
		};
	});
}
