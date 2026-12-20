import { describe, expect, it } from 'vitest';
import { parseUpdateStatus, updateStatusText } from './update-status.ts';

const body = {
	status: {
		failedCommit: 'bbbbbbb',
		onlineCommit: 'aaaaaaa',
		attempts: 2,
		maxAttempts: 2,
		abandoned: true,
		failedAt: '2026-12-20T18:00:00Z',
		cause: 'l’assemblage de la nouvelle version a échoué'
	}
};

describe('bandeau de mise à jour non installée (C12)', () => {
	it('rien à montrer : réponse vide ou incomplète', () => {
		expect(parseUpdateStatus({ status: null })).toBeNull();
		expect(parseUpdateStatus(null)).toBeNull();
		expect(parseUpdateStatus({ status: { failedCommit: 'x' } })).toBeNull();
	});
	it('abandon : versions, date, cause, et ce qui se passe ensuite, en texte', () => {
		const t = updateStatusText(parseUpdateStatus(body)!);
		expect(t.title).toBe('La dernière mise à jour n’a pas pu être installée.');
		const all = t.lines.join(' ');
		expect(all).toContain('Version en ligne : aaaaaaa');
		expect(all).toContain('Version refusée : bbbbbbb');
		expect(all).toContain('cause : l’assemblage');
		expect(all).toContain('ne sera plus retentée');
	});
	it('premier essai raté : un nouvel essai est annoncé', () => {
		const s = parseUpdateStatus({ status: { ...body.status, attempts: 1, abandoned: false } })!;
		expect(updateStatusText(s).lines.join(' ')).toContain('nouvel essai');
	});
});
