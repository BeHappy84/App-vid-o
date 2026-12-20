/**
 * Bandeau « mise à jour non installée » de l'espace kiné (C12) : lecture de l'état et phrases.
 * L'état vient de GET /api/kinesuivi/update-status (pb_hooks/update_status.pb.js), déjà vérifié
 * côté serveur ; ici, seulement la mise en mots (logique pure, testée).
 */
import { formatDateTime } from './dates.ts';

export interface UpdateStatus {
	failedCommit: string;
	onlineCommit: string;
	attempts: number;
	maxAttempts: number;
	abandoned: boolean;
	failedAt: string;
	cause: string;
}

export interface UpdateStatusText {
	title: string;
	lines: string[];
}

/** Phrases du bandeau (aucune info portée par la couleur : tout est dit en texte). */
export function updateStatusText(s: UpdateStatus): UpdateStatusText {
	const lines: string[] = [];
	lines.push(
		s.onlineCommit
			? `Version en ligne : ${s.onlineCommit}. L’application continue de fonctionner avec elle.`
			: 'L’application continue de fonctionner avec la version en ligne.'
	);
	lines.push(
		`Version refusée : ${s.failedCommit}, le ${formatDateTime(new Date(s.failedAt))} — cause : ${s.cause}.`
	);
	lines.push(
		s.abandoned
			? `Essai ${s.attempts} sur ${s.maxAttempts} : elle ne sera plus retentée. La prochaine modification sera essayée normalement.`
			: `Essai ${s.attempts} sur ${s.maxAttempts} : un nouvel essai aura lieu dans 15 minutes environ.`
	);
	return { title: 'La dernière mise à jour n’a pas pu être installée.', lines };
}

/** Réponse de la route : un état complet, sinon null (rien à montrer). */
export function parseUpdateStatus(body: unknown): UpdateStatus | null {
	if (!body || typeof body !== 'object') return null;
	const s = (body as { status?: unknown }).status;
	if (!s || typeof s !== 'object') return null;
	const o = s as Record<string, unknown>;
	const str = (k: string) => (typeof o[k] === 'string' ? (o[k] as string) : null);
	const num = (k: string) => (typeof o[k] === 'number' ? (o[k] as number) : null);
	const failedCommit = str('failedCommit');
	const failedAt = str('failedAt');
	const cause = str('cause');
	const attempts = num('attempts');
	const maxAttempts = num('maxAttempts');
	if (!failedCommit || !failedAt || !cause || attempts === null || maxAttempts === null)
		return null;
	return {
		failedCommit,
		onlineCommit: str('onlineCommit') ?? '',
		attempts,
		maxAttempts,
		abandoned: o.abandoned === true,
		failedAt,
		cause
	};
}
