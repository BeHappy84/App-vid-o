import { describe, expect, it } from 'vitest';
import { formatCode, invitationExpiry, invitationState } from './invitations.ts';

const now = new Date('2026-12-10T12:00:00Z');

describe('invitations', () => {
	it('expire 7 jours après sa création', () => {
		expect(invitationExpiry(now).toISOString()).toBe('2026-12-17T12:00:00.000Z');
	});

	it('distingue en attente, expirée et utilisée', () => {
		expect(invitationState({ used: false, expires_at: '2026-12-11 00:00:00.000Z' }, now)).toBe(
			'pending'
		);
		expect(invitationState({ used: false, expires_at: '2026-12-09 00:00:00.000Z' }, now)).toBe(
			'expired'
		);
		expect(invitationState({ used: true, expires_at: '2026-12-11 00:00:00.000Z' }, now)).toBe(
			'used'
		);
	});

	it('affiche le code en deux groupes de 4', () => {
		expect(formatCode('ABCDEFGH')).toBe('ABCD EFGH');
	});
});
