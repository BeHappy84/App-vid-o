/**
 * Seed relançable un autre jour sur la même base (C15, 20/12/2026) : les jours du carnet
 * d'activité de démo sont recalculés à chaque seed ; avant, la 2e exécution le lendemain
 * échouait sur l'index unique (patient, jour, type) de `daily_activities`.
 *
 * Base et serveur à part (ce fichier ne touche pas au PocketBase des autres tests de règles).
 */
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import PocketBase from 'pocketbase';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seed } from '../../../scripts/seed.js';
import { DEMO_PASSWORD, SUPERUSER } from './fixtures.ts';

const PB_DIR = resolve(import.meta.dirname, '../../../pb');
const BINARY = join(PB_DIR, process.platform === 'win32' ? 'pocketbase.exe' : 'pocketbase');
let dataDir = '';
let server: ChildProcess | null = null;
let url = '';

function freePort(): Promise<number> {
	return new Promise((ok, ko) => {
		const srv = createServer();
		srv.on('error', ko);
		srv.listen(0, '127.0.0.1', () => {
			const a = srv.address();
			const port = typeof a === 'object' && a ? a.port : 0;
			srv.close(() => ok(port));
		});
	});
}

beforeAll(async () => {
	dataDir = mkdtempSync(join(tmpdir(), 'kinesuivi-seed-'));
	const common = ['--dir', dataDir, '--migrationsDir', join(PB_DIR, 'pb_migrations')];
	await promisify(execFile)(BINARY, [
		'superuser',
		'upsert',
		SUPERUSER.email,
		SUPERUSER.password,
		...common
	]);
	const port = await freePort();
	url = `http://127.0.0.1:${port}`;
	server = spawn(
		BINARY,
		['serve', `--http=127.0.0.1:${port}`, '--hooksDir', join(PB_DIR, 'pb_hooks'), ...common],
		{
			stdio: 'ignore'
		}
	);
	const deadline = Date.now() + 30_000;
	for (;;) {
		try {
			if ((await fetch(`${url}/api/health`)).ok) break;
		} catch {
			// pas encore prêt
		}
		if (Date.now() > deadline) throw new Error('PocketBase ne répond pas');
		await new Promise((r) => setTimeout(r, 150));
	}
}, 60_000);

afterAll(async () => {
	if (server) {
		const s = server;
		s.kill();
		if (s.exitCode === null) await new Promise((r) => s.once('exit', r));
	}
	if (dataDir) rmSync(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

async function activities(): Promise<
	Array<{ id: string; patient: string; day: string; kind: string; minutes: number }>
> {
	const pb = new PocketBase(url);
	pb.autoCancellation(false);
	await pb.collection('_superusers').authWithPassword(SUPERUSER.email, SUPERUSER.password);
	return pb.collection('daily_activities').getFullList({ sort: 'day' });
}

describe('seed relancé sur la même base', () => {
	it('trois jours de suite : aucune erreur, aucun doublon, une saisie de patient gardée', async () => {
		const day0 = new Date('2026-12-18T10:00:00');
		const opts = { url, ...SUPERUSER, demoPassword: DEMO_PASSWORD };
		await seed({ ...opts, now: day0 });
		const first = await activities();
		expect(first.length).toBeGreaterThan(0);

		// Une saisie du patient (identifiant non « seed ») sur un jour que la démo réutilisera.
		const pb = new PocketBase(url);
		pb.autoCancellation(false);
		await pb.collection('_superusers').authWithPassword(SUPERUSER.email, SUPERUSER.password);
		const target = first[first.length - 1];
		const next = new Date(target.day + 'T12:00:00');
		next.setDate(next.getDate() + 1);
		const nextDay = next.toISOString().slice(0, 10);
		const mine = await pb.collection('daily_activities').create({
			patient: target.patient,
			day: nextDay,
			kind: 'marche',
			minutes: 7
		});

		for (const offset of [1, 2]) {
			const now = new Date(day0);
			now.setDate(now.getDate() + offset);
			await seed({ ...opts, now });
			const rows = await activities();
			// Doublon = même patient, même jour, même activité (index unique de la collection) ;
			// depuis D14 la démo note aussi du vélo et une autre activité.
			const keys = rows.map((r) => `${r.patient}|${r.day}|${r.kind}`);
			expect(new Set(keys).size).toBe(keys.length);
			// La démo a toujours le même nombre de lignes ; la saisie du patient n'est jamais effacée.
			expect(rows.filter((r) => r.id.startsWith('seedacti')).length).toBeLessThanOrEqual(
				first.length
			);
			expect(rows.some((r) => r.id === mine.id)).toBe(true);
		}
	}, 240_000);
});
