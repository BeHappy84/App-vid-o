/**
 * Échec de mise à jour montré aux kinés (C12) : pb/pb_hooks/lib/update-status-rules.js.
 * Le fichier vient du VPS : seuls des champs au format connu passent, rien de brut.
 */
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

interface PublicStatus {
	failedCommit: string;
	onlineCommit: string;
	attempts: number;
	maxAttempts: number;
	abandoned: boolean;
	failedAt: string;
	cause: string;
}
const rules = createRequire(import.meta.url)('../../../pb/pb_hooks/lib/update-status-rules.js') as {
	CAUSES: Record<string, string>;
	publicUpdateStatus(raw: unknown, running: string): PublicStatus | null;
};

const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const ok = {
	state: 'failed',
	failedCommit: B,
	onlineCommit: A,
	attempts: 2,
	maxAttempts: 2,
	failedAt: '2026-12-20T18:00:00Z',
	cause: 'assemblage'
};

describe('état public de la dernière mise à jour', () => {
	it('échec : commits courts, essais, date, cause en phrase', () => {
		expect(rules.publicUpdateStatus(ok, A)).toEqual({
			failedCommit: 'bbbbbbb',
			onlineCommit: 'aaaaaaa',
			attempts: 2,
			maxAttempts: 2,
			abandoned: true,
			failedAt: '2026-12-20T18:00:00Z',
			cause: rules.CAUSES.assemblage
		});
		expect(rules.publicUpdateStatus({ ...ok, attempts: 1 }, A)?.abandoned).toBe(false);
	});
	it('rien à montrer : pas de fichier, autre état, commit refusé finalement en ligne', () => {
		expect(rules.publicUpdateStatus(null, A)).toBeNull();
		expect(rules.publicUpdateStatus({ ...ok, state: 'ok' }, A)).toBeNull();
		expect(rules.publicUpdateStatus(ok, B)).toBeNull();
	});
	it('valeur inattendue (chemin, message brut, date ou nombre faux) : rien ne sort', () => {
		for (const bad of [
			{ cause: '/opt/kine-app/updater/state : Permission denied' },
			{ cause: 'constructor' },
			{ failedCommit: 'abc' },
			{ attempts: 'deux' },
			{ attempts: 0 },
			{ maxAttempts: 1.5 },
			{ failedAt: 'hier' },
			{ failedAt: '2026-13-45T99:99:99Z' }
		]) {
			expect(rules.publicUpdateStatus({ ...ok, ...bad }, A)).toBeNull();
		}
	});
	it('commit en ligne : celui de la version qui tourne, sinon celui du fichier', () => {
		expect(rules.publicUpdateStatus(ok, '')?.onlineCommit).toBe('aaaaaaa');
		expect(rules.publicUpdateStatus({ ...ok, onlineCommit: '' }, '')?.onlineCommit).toBe('');
	});
});
