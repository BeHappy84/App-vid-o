/**
 * Synchronisation du contenu de référence à la mise en ligne (pb_hooks/reference_content.pb.js),
 * essayée dans un VRAI PocketBase, comme sur le VPS : une « version » (hooks + migrations +
 * paquet pb_content/ fabriqué par scripts/make-reference-content.js) démarre sur une base qui a
 * déjà des comptes, des patients, des programmes et des séances (seed de démo).
 *
 * Vérifie : contenu créé ou mis à jour, rien ne bouge au redémarrage (idempotence), fiche
 * modifiée ou validée par un kiné jamais écrasée, AUCUNE donnée de kiné ou de patient modifiée,
 * et le seed relancé ensuite ne crée pas de doublon.
 *
 * Base et serveur à part (ce fichier n'utilise pas le PocketBase des autres tests de règles).
 */
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import PocketBase from 'pocketbase';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seed } from '../../../scripts/seed.js';
import { DEMO_PASSWORD, EMAIL, ID, SUPERUSER } from './fixtures.ts';

const ROOT = resolve(import.meta.dirname, '../../..');
const BINARY = join(ROOT, 'pb', process.platform === 'win32' ? 'pocketbase.exe' : 'pocketbase');

/** Collections des kinés et des patients : la synchronisation ne doit JAMAIS y écrire. */
const USER_COLLECTIONS = [
	'users',
	'patients',
	'patient_notes',
	'invitations',
	'programs',
	'program_items',
	'sessions',
	'session_items',
	'alerts',
	'daily_activities',
	'assessments',
	'item_stages'
];

interface Manifest {
	format: number;
	fingerprint: string;
	exercises: Array<{
		slug: string;
		fields: Record<string, unknown>;
		animation: { file: string; sha256: string } | null;
	}>;
	templates: Array<{ slug: string; fields: Record<string, unknown> }>;
}

let work = '';
let release = '';
let dataDir = '';
let server: ChildProcess | null = null;
let output = '';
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

/** Démarre PocketBase sur la « version » ; renvoie le résumé de synchronisation affiché. */
async function start(): Promise<Record<string, unknown> | null> {
	const port = await freePort();
	url = `http://127.0.0.1:${port}`;
	output = '';
	server = spawn(
		BINARY,
		[
			'serve',
			`--http=127.0.0.1:${port}`,
			'--dir',
			dataDir,
			'--migrationsDir',
			join(release, 'pb_migrations'),
			'--hooksDir',
			join(release, 'pb_hooks')
		],
		{ stdio: ['ignore', 'pipe', 'pipe'] }
	);
	server.stdout?.on('data', (d) => (output += String(d)));
	server.stderr?.on('data', (d) => (output += String(d)));
	const deadline = Date.now() + 60_000;
	for (;;) {
		if (server.exitCode !== null) throw new Error(`PocketBase arrêté :\n${output}`);
		try {
			if ((await fetch(`${url}/api/health`)).ok) break;
		} catch {
			// pas encore prêt
		}
		if (Date.now() > deadline) throw new Error(`PocketBase ne répond pas :\n${output}`);
		await new Promise((r) => setTimeout(r, 150));
	}
	const line = output.split('\n').find((l) => l.includes('[contenu de référence]'));
	if (!line) return null;
	const json = line.slice(line.indexOf(']') + 1).trim();
	return json.startsWith('{') ? (JSON.parse(json) as Record<string, unknown>) : { raw: json };
}

async function stop(): Promise<void> {
	if (!server) return;
	const s = server;
	server = null;
	s.kill();
	if (s.exitCode === null) await new Promise((r) => s.once('exit', r));
}

async function admin(): Promise<PocketBase> {
	const pb = new PocketBase(url);
	pb.autoCancellation(false);
	await pb.collection('_superusers').authWithPassword(SUPERUSER.email, SUPERUSER.password);
	return pb;
}

/** id → date de modification, pour toutes les collections des kinés et des patients. */
async function userDataSnapshot(pb: PocketBase): Promise<Record<string, string>> {
	const out: Record<string, string> = {};
	for (const c of USER_COLLECTIONS) {
		for (const r of await pb.collection(c).getFullList({ fields: 'id,updated' })) {
			out[`${c}/${r.id}`] = String(r.updated);
		}
	}
	return out;
}

async function exercise(pb: PocketBase, slug: string) {
	return pb.collection('exercises').getFirstListItem(`slug = "${slug}"`);
}

function readManifest(): Manifest {
	return JSON.parse(readFileSync(join(release, 'pb_content/manifest.json'), 'utf8')) as Manifest;
}

/** Nouvelle version du contenu : le paquet est modifié, son empreinte recalculée. */
function writeManifest(m: Manifest): void {
	const { fingerprint: _f, ...body } = m;
	const fingerprint = createHash('sha256').update(JSON.stringify(body)).digest('hex');
	writeFileSync(
		join(release, 'pb_content/manifest.json'),
		JSON.stringify({ ...body, fingerprint })
	);
}

beforeAll(async () => {
	work = mkdtempSync(join(tmpdir(), 'kinesuivi-refsync-'));
	release = join(work, 'release');
	dataDir = join(work, 'data');
	cpSync(join(ROOT, 'pb/pb_hooks'), join(release, 'pb_hooks'), { recursive: true });
	cpSync(join(ROOT, 'pb/pb_migrations'), join(release, 'pb_migrations'), { recursive: true });
	await promisify(execFile)(BINARY, [
		'superuser',
		'upsert',
		SUPERUSER.email,
		SUPERUSER.password,
		'--dir',
		dataDir,
		'--migrationsDir',
		join(release, 'pb_migrations')
	]);
	// Base « déjà en ligne » : sans paquet, rien n'est synchronisé ; le seed de démo la remplit.
	expect(await start()).toBeNull();
	await seed({ url, ...SUPERUSER, demoPassword: DEMO_PASSWORD });
	await stop();
}, 180_000);

afterAll(async () => {
	await stop();
	if (work) rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

describe('synchronisation du contenu de référence', () => {
	let before: Record<string, string> = {};

	it('première mise en ligne avec paquet : contenu remis à jour, données des kinés intactes', async () => {
		// L'état « en ligne » : une fiche au texte périmé, un modèle validé par Nathan dans l'admin,
		// un modèle et un dosage absents (base remplie avant qu'ils existent).
		await start();
		let pb = await admin();
		const stale = await exercise(pb, 'glissement-talon');
		await pb.collection('exercises').update(stale.id, { title: 'Ancien titre' });
		await pb
			.collection('program_templates')
			.update(ID.template(1), { status: 'valide', goal: 'Relu.' });
		await pb.collection('program_templates').delete(ID.template(2));
		await pb.collection('exercise_dosages').delete(ID.dosage(3));
		// Repère recopié par la migration A1 (base d'avant le 17/12) : identifiant aléatoire.
		await pb.collection('exercise_dosages').delete(ID.dosage(4));
		const migrated = await pb
			.collection('exercise_dosages')
			.create({ exercise: ID.exercise(4), dosage_reference: 'Ancien repère.' });
		before = await userDataSnapshot(pb);
		await stop();

		await promisify(execFile)(process.execPath, [
			join(ROOT, 'scripts/make-reference-content.js'),
			join(release, 'pb_content')
		]);
		const summary = await start();
		expect(summary).toMatchObject({ status: 'synced', errors: [] });
		expect(summary?.created).toBe(2); // le modèle et le dosage absents
		expect(summary?.kept).toEqual([expect.stringContaining(`modèle`)]);

		pb = await admin();
		expect((await exercise(pb, 'glissement-talon')).title).not.toBe('Ancien titre');
		const kept = await pb.collection('program_templates').getOne(ID.template(1));
		expect(kept).toMatchObject({ status: 'valide', goal: 'Relu.' });
		expect(await pb.collection('program_templates').getFullList()).toHaveLength(
			readManifest().templates.length
		);
		expect(await pb.collection('exercise_dosages').getOne(ID.dosage(3))).toBeTruthy();
		expect((await pb.collection('exercise_dosages').getOne(migrated.id)).dosage_reference).not.toBe(
			'Ancien repère.'
		);
		expect(await userDataSnapshot(pb)).toEqual(before);
		await stop();
	}, 120_000);

	it('redémarrage sans nouveau paquet : rien n’est réécrit', async () => {
		await start();
		const pb = await admin();
		const stamps = (await pb.collection('exercises').getFullList({ fields: 'id,updated' })).map(
			(r) => `${r.id}:${r.updated}`
		);
		await stop();
		expect(await start()).toMatchObject({ status: 'unchanged' });
		const again = await admin();
		const after = (await again.collection('exercises').getFullList({ fields: 'id,updated' })).map(
			(r) => `${r.id}:${r.updated}`
		);
		expect(after).toEqual(stamps);
		await stop();
	}, 120_000);

	it('nouvelle version : fiche modifiée par un kiné gardée, les autres mises à jour', async () => {
		await start();
		const pb = await admin();
		const kine = new PocketBase(url);
		kine.autoCancellation(false);
		await kine.collection('users').authWithPassword(EMAIL.kine1, DEMO_PASSWORD);
		const mine = await exercise(pb, 'pont-fessier');
		await kine.collection('exercises').update(mine.id, { instructions: '<p>Ma version.</p>' });
		const oldClip = (await exercise(pb, 'glissement-talon')).animation;
		before = await userDataSnapshot(pb);
		await stop();

		const m = readManifest();
		for (const ex of m.exercises) {
			if (ex.slug === 'pont-fessier' || ex.slug === 'glissement-talon') {
				ex.fields.common_errors = `${String(ex.fields.common_errors)} (version 2)`;
			}
			if (ex.slug === 'glissement-talon' && ex.animation) {
				// Clip corrigé : un autre fichier du paquet, nouvelle empreinte.
				const other = m.exercises.find((e) => e.animation && e.slug !== 'glissement-talon');
				ex.animation = { ...other!.animation! };
			}
		}
		writeManifest(m);
		const summary = await start();
		expect(summary).toMatchObject({ status: 'synced', updated: 1, created: 0, errors: [] });
		expect(summary?.kept).toEqual(
			expect.arrayContaining([expect.stringContaining('exercice pont-fessier')])
		);

		const after = await admin();
		const kineVersion = await exercise(after, 'pont-fessier');
		expect(kineVersion.instructions).toBe('<p>Ma version.</p>');
		expect(kineVersion.common_errors).not.toContain('(version 2)');
		const updated = await exercise(after, 'glissement-talon');
		expect(updated.common_errors).toContain('(version 2)');
		expect(updated.animation).not.toBe(oldClip);
		expect(await userDataSnapshot(after)).toEqual(before);
		await stop();
	}, 120_000);

	it('seed relancé après : aucun doublon, la synchronisation reprend la main', async () => {
		await start();
		await seed({ url, ...SUPERUSER, demoPassword: DEMO_PASSWORD });
		const pb = await admin();
		const slugs = (await pb.collection('exercises').getFullList({ fields: 'slug' })).map(
			(r) => r.slug
		);
		expect(new Set(slugs).size).toBe(slugs.length);
		expect(await pb.collection('reference_sync').getFullList()).toEqual([]);
		await stop();
		// Même paquet, mémoire effacée par le seed : les fiches du seed sont reprises.
		const summary = await start();
		expect(summary).toMatchObject({ status: 'synced', errors: [] });
		expect((summary?.kept as string[]).filter((k) => k.startsWith('exercice'))).toEqual([]);
		await stop();
	}, 180_000);
});
