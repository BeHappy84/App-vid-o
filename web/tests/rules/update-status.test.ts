/**
 * Échec de mise à jour visible dans l'espace kiné (C12) : route GET /api/kinesuivi/update-status
 * (pb_hooks/update_status.pb.js). Kinés seulement ; ne renvoie que l'état vérifié, jamais le
 * contenu brut du fichier écrit par le VPS.
 */
import { rmSync, writeFileSync } from 'node:fs';
import PocketBase, { ClientResponseError } from 'pocketbase';
import { afterEach, describe, expect, inject, it } from 'vitest';
import { DEMO_PASSWORD, EMAIL } from './fixtures.ts';

const url = inject('pbUrl');
const file = inject('updateStatusFile');
const B = 'b'.repeat(40);

async function as(email?: string): Promise<PocketBase> {
	const pb = new PocketBase(url);
	pb.autoCancellation(false);
	if (email) await pb.collection('users').authWithPassword(email, DEMO_PASSWORD);
	return pb;
}

const read = (pb: PocketBase) => pb.send('/api/kinesuivi/update-status', { method: 'GET' });

async function status(pb: PocketBase): Promise<number> {
	return read(pb).then(
		() => 200,
		(e: unknown) => (e as ClientResponseError).status
	);
}

afterEach(() => rmSync(file, { force: true }));

describe('état de la dernière mise à jour (C12)', () => {
	it('kiné : rien à montrer sans fichier', async () => {
		expect(await read(await as(EMAIL.kine1))).toEqual({ status: null });
	});

	it('kiné : échec lu, vérifié et résumé (aucun champ en plus)', async () => {
		writeFileSync(
			file,
			JSON.stringify({
				state: 'failed',
				failedCommit: B,
				onlineCommit: 'a'.repeat(40),
				attempts: 2,
				maxAttempts: 2,
				failedAt: '2026-12-20T18:00:00Z',
				cause: 'demarrage',
				log: '/opt/kine-app/secret : erreur brute'
			})
		);
		const r = await read(await as(EMAIL.kine2));
		expect(r.status).toMatchObject({ failedCommit: 'bbbbbbb', abandoned: true });
		expect(JSON.stringify(r)).not.toContain('/opt');
		expect(JSON.stringify(r)).not.toContain('erreur brute');
	});

	it('fichier illisible : rien à montrer, pas d’erreur', async () => {
		writeFileSync(file, 'pas du json');
		expect(await read(await as(EMAIL.kine1))).toEqual({ status: null });
	});

	it('patient et visiteur : refusé', async () => {
		expect(await status(await as(EMAIL.leo))).toBe(403);
		expect(await status(await as())).toBe(401);
	});
});
