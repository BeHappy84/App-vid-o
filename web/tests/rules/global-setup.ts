/**
 * Prépare un PocketBase jetable pour les tests de règles :
 *   1. dossier de données temporaire (ta base locale pb/pb_data n'est jamais touchée) ;
 *   2. création d'un superuser de test (ce qui applique aussi les migrations) ;
 *   3. démarrage du serveur sur un port libre, avec nos hooks ;
 *   4. injection des données de démo (scripts/seed.js).
 * À la fin, le serveur est arrêté et le dossier supprimé.
 */
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import type { TestProject } from 'vitest/node';
import { seed } from '../../../scripts/seed.js';
import { DEMO_PASSWORD, SUPERUSER } from './fixtures.ts';

const PB_DIR = resolve(import.meta.dirname, '../../../pb');
const BINARY = join(PB_DIR, process.platform === 'win32' ? 'pocketbase.exe' : 'pocketbase');

declare module 'vitest' {
	export interface ProvidedContext {
		/** Fichier d'état de mise à jour lu par le serveur (C12) : les tests l'écrivent. */
		updateStatusFile: string;
		pbUrl: string;
	}
}

/** Demande au système un port TCP libre. */
function freePort(): Promise<number> {
	return new Promise((resolvePort, reject) => {
		const srv = createServer();
		srv.unref();
		srv.on('error', reject);
		srv.listen(0, '127.0.0.1', () => {
			const address = srv.address();
			const port = typeof address === 'object' && address ? address.port : 0;
			srv.close(() => resolvePort(port));
		});
	});
}

async function waitForHealth(url: string, server: ChildProcess, timeoutMs = 20_000): Promise<void> {
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		if (server.exitCode !== null) {
			throw new Error(
				`PocketBase s'est arrêté (code ${server.exitCode}) : voir le message ci-dessus.`
			);
		}
		try {
			const res = await fetch(`${url}/api/health`);
			if (res.ok) return;
		} catch {
			// pas encore prêt
		}
		await new Promise((r) => setTimeout(r, 150));
	}
	throw new Error(`PocketBase ne répond pas sur ${url}`);
}

export default async function setup(project: TestProject) {
	if (!existsSync(BINARY)) {
		throw new Error(
			`PocketBase introuvable (${BINARY}). Lance d'abord scripts/get-pocketbase.ps1 (Windows) ou .sh.`
		);
	}

	const dataDir = await mkdtemp(join(tmpdir(), 'kinesuivi-rules-'));
	const common = ['--dir', dataDir, '--migrationsDir', join(PB_DIR, 'pb_migrations')];

	await promisify(execFile)(BINARY, [
		'superuser',
		'upsert',
		SUPERUSER.email,
		SUPERUSER.password,
		...common
	]);

	const updateStatusFile = join(dataDir, 'update-status.json');
	const port = await freePort();
	const url = `http://127.0.0.1:${port}`;
	const server: ChildProcess = spawn(
		BINARY,
		['serve', `--http=127.0.0.1:${port}`, '--hooksDir', join(PB_DIR, 'pb_hooks'), ...common],
		{
			stdio: ['ignore', 'ignore', 'inherit'],
			env: { ...process.env, KINESUIVI_UPDATE_STATUS_FILE: updateStatusFile }
		}
	);

	try {
		await waitForHealth(url, server);
		await seed({ url, ...SUPERUSER, demoPassword: DEMO_PASSWORD });
	} catch (err) {
		server.kill();
		await rm(dataDir, { recursive: true, force: true });
		throw err;
	}

	project.provide('pbUrl', url);
	project.provide('updateStatusFile', updateStatusFile);

	return async () => {
		server.kill();
		await new Promise((r) => server.once('exit', r).once('error', r));
		await rm(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
	};
}
