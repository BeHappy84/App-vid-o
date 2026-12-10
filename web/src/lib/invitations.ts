/** Invitations : durée de validité et affichage du code. */
import { addDays, parsePbDate } from './dates.ts';
import type { Invitation } from './types.ts';

/** Durée de validité d'un code d'invitation. */
export const INVITATION_VALIDITY_DAYS = 7;

export function invitationExpiry(now: Date = new Date()): Date {
	return addDays(now, INVITATION_VALIDITY_DAYS);
}

export type InvitationState = 'pending' | 'expired' | 'used';

export function invitationState(
	inv: Pick<Invitation, 'used' | 'expires_at'>,
	now = new Date()
): InvitationState {
	if (inv.used) return 'used';
	const expires = parsePbDate(inv.expires_at);
	return expires && expires.getTime() > now.getTime() ? 'pending' : 'expired';
}

/** « ABCD EFGH » : plus facile à lire et à dicter. */
export function formatCode(code: string): string {
	return code.length === 8 ? `${code.slice(0, 4)} ${code.slice(4)}` : code;
}
