/**
 * Scripts serveur (bash) de la mise à jour automatique et de la publication de l'app native
 * (C7) : décisions de update-lib.sh, signature par publish-app-update.sh, essai complet de
 * auto-update.sh sur un « VPS » simulé dans un dossier temporaire (dépôt Git local à la place
 * de GitHub, faux apply-release.sh), bilan de l'audit.
 *
 * Linux seulement (bash, GNU coreutils, openssl, python3) : sous Windows ces tests sont sautés
 * (ils tournent dans l'environnement du pilote, comme sur le VPS). L'essai complet demande
 * root (auto-update.sh le vérifie), comme sur le VPS.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createPublicKey, verify } from 'node:crypto';
import {
	chmodSync,
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	rmSync,
	statSync,
	symlinkSync,
	writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { versionFrom } from '../../scripts/app-version.mjs';
import { makeZip } from '../../scripts/make-app-bundle.mjs';

const REPO = resolve(import.meta.dirname, '../../..');
const SERVER = join(REPO, 'deploy/server');
const hasTools =
	process.platform !== 'win32' &&
	['bash', 'openssl', 'python3', 'git', 'flock', 'sha256sum'].every(
		(tool) => spawnSync('bash', ['-c', `command -v ${tool}`]).status === 0
	);
const isRoot = process.getuid?.() === 0;

const temps: string[] = [];
function tempDir(): string {
	const dir = mkdtempSync(join(tmpdir(), 'kine-deploy-'));
	temps.push(dir);
	return dir;
}
afterAll(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

/** Lance une fonction de update-lib.sh et renvoie sa sortie (et son code). */
function lib(script: string): { out: string; status: number } {
	const r = spawnSync('bash', ['-c', `source "${SERVER}/update-lib.sh"; ${script}`], {
		encoding: 'utf8'
	});
	return { out: r.stdout.trim(), status: r.status ?? -1 };
}

const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);

describe.skipIf(!hasTools)('update-lib.sh (décisions pures)', () => {
	it('rien à faire si le commit est déjà en ligne', () => {
		expect(lib(`update_decision ${SHA_A} ${SHA_A} 0 2`).out).toBe('up-to-date');
	});
	it('nouveau commit : on déploie ; après 2 échecs : on abandonne ce commit', () => {
		expect(lib(`update_decision aucun ${SHA_A} 0 2`).out).toBe('deploy');
		expect(lib(`update_decision ${SHA_B} ${SHA_A} 1 2`).out).toBe('deploy');
		expect(lib(`update_decision ${SHA_B} ${SHA_A} 2 2`).out).toBe('gave-up');
	});
	it('commit distant invalide : refus', () => {
		expect(lib(`update_decision ${SHA_A} 'abc; rm -rf /' 0 2`).status).toBe(1);
	});
	it('compteur d’échecs : par commit, remis à zéro pour un autre commit', () => {
		const file = join(tempDir(), 'failures');
		expect(lib(`failure_count ${file} ${SHA_A}`).out).toBe('0');
		lib(`record_failure ${file} ${SHA_A}; record_failure ${file} ${SHA_A}`);
		expect(lib(`failure_count ${file} ${SHA_A}`).out).toBe('2');
		expect(lib(`failure_count ${file} ${SHA_B}`).out).toBe('0');
		lib(`record_failure ${file} ${SHA_B}`);
		expect(lib(`failure_count ${file} ${SHA_B}`).out).toBe('1');
		expect(lib(`failure_count ${file} ${SHA_A}`).out).toBe('0');
		lib(`clear_failures ${file}`);
		expect(existsSync(file)).toBe(false);
	});
	it('même version que le build JavaScript (app-version.mjs)', () => {
		const epoch = Date.UTC(2026, 11, 18, 15, 30, 12) / 1000;
		const sha = 'abc1234' + '0'.repeat(33);
		expect(lib(`app_version ${epoch} ${sha}`).out).toBe(versionFrom(epoch, sha));
		expect(lib(`app_version pas-un-nombre ${sha}`).status).toBe(1);
	});
	it('état pour l’espace kiné (C12) : cause courte d’une liste fermée, valeurs vérifiées', () => {
		expect(lib(`public_cause 'Échec du build'`).out).toBe('build');
		expect(lib(`public_cause 'Résultat du build refusé (lien ou fichier spécial)'`).out).toBe(
			'build'
		);
		expect(lib(`public_cause "Échec de l'assemblage"`).out).toBe('assemblage');
		expect(
			lib(`public_cause 'Mise en ligne annulée par apply-release.sh (retour arrière fait)'`).out
		).toBe('demarrage');
		expect(lib(`public_cause 'Node 24 absent (/opt/kine-app/updater/node) : relance'`).out).toBe(
			'preparation'
		);
		const json = lib(`update_status_json ${SHA_B} ${SHA_A} 1 2 2026-12-20T18:00:00Z build`).out;
		expect(JSON.parse(json)).toEqual({
			state: 'failed',
			failedCommit: SHA_B,
			onlineCommit: SHA_A,
			attempts: 1,
			maxAttempts: 2,
			failedAt: '2026-12-20T18:00:00Z',
			cause: 'build'
		});
		// En ligne inconnu (« aucun ») : vide ; valeur inattendue : rien n'est écrit.
		expect(
			JSON.parse(lib(`update_status_json ${SHA_B} aucun 1 2 2026-12-20T18:00:00Z build`).out)
				.onlineCommit
		).toBe('');
		expect(
			lib(`update_status_json ${SHA_B} ${SHA_A} 1 2 2026-12-20T18:00:00Z '/etc/passwd'`).status
		).toBe(1);
		expect(lib(`update_status_json 'x"; y' ${SHA_A} 1 2 2026-12-20T18:00:00Z build`).status).toBe(
			1
		);
		const file = join(tempDir(), 'status/update-status.json');
		lib(`write_update_status ${file} ${SHA_B} ${SHA_A} 2 2 "Échec de l'assemblage"`);
		expect(JSON.parse(readFileSync(file, 'utf8'))).toMatchObject({
			attempts: 2,
			cause: 'assemblage'
		});
	});
	it('Node épinglé : somme connue pour x86_64 et arm64 seulement', () => {
		expect(lib('node_sha256 x86_64').out).toMatch(/^[0-9a-f]{64}$/);
		expect(lib('node_sha256 aarch64').out).toMatch(/^[0-9a-f]{64}$/);
		expect(lib('node_sha256 riscv64').out).toBe('');
	});
	it('résultat du build : refusé s’il contient un lien symbolique', () => {
		const dir = tempDir();
		mkdirSync(join(dir, 'pb_public'));
		writeFileSync(join(dir, 'pb_public/index.html'), 'ok');
		expect(lib(`safe_tree ${dir}`).status).toBe(0);
		symlinkSync('/etc/passwd', join(dir, 'pb_public/passwd'));
		expect(lib(`safe_tree ${dir}`).status).toBe(1);
	});
});

describe.skipIf(!hasTools)('installation existante et commit en ligne', () => {
	it('is_installed : une version en ligne ou le service kine-app', () => {
		const app = tempDir();
		const units = tempDir();
		const run = () =>
			spawnSync('bash', ['-c', `source "${SERVER}/lib.sh"; is_installed "${units}"`], {
				env: { ...process.env, KINE_APP_DIR: app }
			}).status;
		expect(run()).toBe(1);
		writeFileSync(join(units, 'kine-app.service'), '');
		expect(run()).toBe(0);
		rmSync(join(units, 'kine-app.service'));
		mkdirSync(join(app, 'releases/20261218-225216'), { recursive: true });
		symlinkSync('releases/20261218-225216', join(app, 'current'));
		expect(run()).toBe(0);
	});

	it('deployed_commit : COMMIT de la version, sinon la note de la mise en place si elle est à jour', () => {
		const app = tempDir();
		const note = join(app, 'online-commit');
		mkdirSync(join(app, 'releases/v1'), { recursive: true });
		mkdirSync(join(app, 'releases/v2'), { recursive: true });
		symlinkSync('releases/v1', join(app, 'current'));
		const online = () => lib(`deployed_commit "${app}" "${note}"`).out;
		expect(online()).toBe('aucun'); // version du 18/12 22:52, déployée sans COMMIT
		writeFileSync(note, `releases/v1 ${SHA_A}\n`);
		expect(online()).toBe(SHA_A); // notée pendant la mise en place
		rmSync(join(app, 'current'));
		symlinkSync('releases/v2', join(app, 'current'));
		expect(online()).toBe('aucun'); // la note ne vaut plus pour une autre version
		writeFileSync(join(app, 'releases/v2/COMMIT'), `${SHA_B}\n`);
		expect(online()).toBe(SHA_B);
	});

	it.skipIf(!isRoot)(
		'install.sh sur un VPS déjà installé : s’arrête et renvoie vers deploy',
		() => {
			const dir = tempDir();
			for (const f of ['install.sh', 'lib.sh']) cpSync(join(SERVER, f), join(dir, f));
			writeFileSync(join(dir, 'VERSION'), '0.40.6\n');
			const app = tempDir();
			mkdirSync(join(app, 'releases/v1'), { recursive: true });
			symlinkSync('releases/v1', join(app, 'current'));
			// setsid : sans terminal, la question « Continuer ? » reçoit « non ».
			const r = spawnSync('setsid', ['bash', join(dir, 'install.sh')], {
				encoding: 'utf8',
				env: {
					...process.env,
					KINE_APP_DIR: app,
					KINE_UNIT_DIR: tempDir(),
					DOMAIN: 'kine.test',
					MODE: 'direct',
					PUBLIC_IP: '178.170.27.124'
				}
			});
			expect(r.status).toBe(0);
			expect(r.stderr).toMatch(/DÉJÀ installé/);
			expect(r.stdout).toMatch(/vps\.sh deploy/);
			expect(r.stdout).toMatch(/Rien n'a été modifié/);
			expect(r.stdout + r.stderr).not.toMatch(/MODE=proxy/);
		}
	);
});

/** Une version « installée » avec un paquet pour l'app native (non signé). */
function makeRelease(root: string, version = '20261218153012-abc1234'): string {
	const rel = join(root, 'release');
	mkdirSync(join(rel, 'pb_public'), { recursive: true });
	mkdirSync(join(rel, 'app-update'));
	writeFileSync(join(rel, 'pb_public/index.html'), '<!doctype html>');
	writeFileSync(join(rel, 'COMMIT'), SHA_A + '\n');
	const zip = makeZip([{ name: 'index.html', data: Buffer.from('<p>interface native</p>') }]);
	writeFileSync(join(rel, 'app-update', `bundle-${version}.zip`), zip);
	const checksum = execFileSync('sha256sum', [join(rel, 'app-update', `bundle-${version}.zip`)], {
		encoding: 'utf8'
	}).split(' ')[0];
	writeFileSync(
		join(rel, 'app-update/bundle-meta.json'),
		JSON.stringify({
			format: 1,
			version,
			minNativeVersion: 2,
			file: `bundle-${version}.zip`,
			size: zip.length,
			checksum
		})
	);
	return rel;
}

function publish(appDir: string, rel: string) {
	return spawnSync('bash', [join(SERVER, 'publish-app-update.sh'), rel], {
		encoding: 'utf8',
		env: { ...process.env, KINE_APP_DIR: appDir }
	});
}

describe.skipIf(!hasTools)('publish-app-update.sh (signature du paquet de l’app native)', () => {
	it('signe le paquet : la signature se vérifie avec la clé publique (comme le plugin)', () => {
		const appDir = tempDir();
		mkdirSync(join(appDir, 'keys'));
		execFileSync(
			'openssl',
			[
				'genpkey',
				'-algorithm',
				'RSA',
				'-pkeyopt',
				'rsa_keygen_bits:2048',
				'-out',
				join(appDir, 'keys/live-update-private.pem')
			],
			{ stdio: 'ignore' }
		);
		const rel = makeRelease(tempDir());
		const r = publish(appDir, rel);
		expect(r.status, r.stderr).toBe(0);
		const manifest = JSON.parse(
			readFileSync(join(rel, 'pb_public/app-update/manifest.json'), 'utf8')
		) as Record<string, unknown>;
		expect(manifest).toMatchObject({
			format: 1,
			version: '20261218153012-abc1234',
			minNativeVersion: 2,
			file: 'bundle-20261218153012-abc1234.zip',
			commit: SHA_A
		});
		const zip = readFileSync(join(rel, 'pb_public/app-update', String(manifest.file)));
		const publicPem = readFileSync(join(appDir, 'live-update-public.pem'), 'utf8');
		expect(publicPem).toMatch(/BEGIN PUBLIC KEY/);
		// Même vérification que le plugin Android (SHA256withRSA, signature en base64).
		const signature = Buffer.from(String(manifest.signature), 'base64');
		expect(verify('sha256', zip, createPublicKey(publicPem), signature)).toBe(true);
		// Le dossier de travail est retiré, version.json écrit pour vérifier la mise en ligne.
		expect(existsSync(join(rel, 'app-update'))).toBe(false);
		expect(JSON.parse(readFileSync(join(rel, 'pb_public/version.json'), 'utf8'))).toMatchObject({
			commit: SHA_A,
			appVersion: '20261218153012-abc1234'
		});
	});

	it('sans clé de signature : rien n’est publié pour l’app native, le site continue', () => {
		const rel = makeRelease(tempDir());
		const r = publish(tempDir(), rel);
		expect(r.status).toBe(0);
		expect(r.stderr).toMatch(/Pas de clé de signature/);
		expect(existsSync(join(rel, 'pb_public/app-update'))).toBe(false);
	});

	it('paquet modifié après le build (somme différente) : non publié', () => {
		const appDir = tempDir();
		mkdirSync(join(appDir, 'keys'));
		execFileSync(
			'openssl',
			['genpkey', '-algorithm', 'RSA', '-out', join(appDir, 'keys/live-update-private.pem')],
			{ stdio: 'ignore' }
		);
		const rel = makeRelease(tempDir());
		const zipPath = join(rel, 'app-update/bundle-20261218153012-abc1234.zip');
		const zip = readFileSync(zipPath);
		zip[10] ^= 1;
		writeFileSync(zipPath, zip);
		const r = publish(appDir, rel);
		expect(r.status).toBe(0);
		expect(r.stderr).toMatch(/ne correspond pas/);
		expect(existsSync(join(rel, 'pb_public/app-update'))).toBe(false);
	});
});

/**
 * « VPS » simulé : /opt/kine-app dans un dossier temporaire, dépôt Git local à la place de
 * GitHub, build factice (le vrai build est essayé par deploy/dry-run-auto-update.sh), faux
 * apply-release.sh qui installe l'archive et note chaque appel.
 */
function makeVps() {
	const root = tempDir();
	const app = join(root, 'opt');
	const origin = join(root, 'origin');
	mkdirSync(join(app, 'bin'), { recursive: true });
	writeFileSync(join(app, 'app.env'), 'MODE=proxy\nDOMAIN=kine.test\nPB_PORT=8097\n');
	writeFileSync(join(app, 'updater.env'), `REPO_URL=${origin}\nBRANCH=main\n`);
	// Faux Node (seulement sa présence est vérifiée : le build factice ne s'en sert pas).
	mkdirSync(join(root, 'node/bin'), { recursive: true });
	writeFileSync(join(root, 'node/bin/node'), '#!/bin/sh\n');
	chmodSync(join(root, 'node/bin/node'), 0o755);
	const applyLog = join(root, 'apply.log');
	writeFileSync(
		join(root, 'fake-apply.sh'),
		`#!/usr/bin/env bash
set -euo pipefail
[[ -f "${root}/apply-fails" ]] && { echo "apply: échec simulé" >&2; exit 1; }
n="$(date +%s%N)"; mkdir -p "${app}/releases/$n"
tar -xzf "$1" -C "${app}/releases/$n"
ln -sfn "releases/$n" "${app}/current"
echo "$n" >>"${applyLog}"
`
	);
	chmodSync(join(root, 'fake-apply.sh'), 0o755);

	// Dépôt « GitHub » : les vrais scripts de déploiement + un build factice.
	mkdirSync(join(origin, 'deploy'), { recursive: true });
	cpSync(SERVER, join(origin, 'deploy/server'), { recursive: true });
	cpSync(join(REPO, 'deploy/pack-release.sh'), join(origin, 'deploy/pack-release.sh'));
	mkdirSync(join(origin, 'pb/pb_migrations'), { recursive: true });
	mkdirSync(join(origin, 'pb/pb_hooks'), { recursive: true });
	writeFileSync(join(origin, 'pb/VERSION'), '0.40.6\n');
	writeFileSync(join(origin, 'pb/pb_migrations/1_init.js'), '// migration\n');
	writeFileSync(join(origin, 'pb/pb_hooks/main.pb.js'), '// hook de confiance\n');
	const git = (...args: string[]) =>
		execFileSync('git', ['-C', origin, ...args], {
			encoding: 'utf8',
			env: {
				...process.env,
				GIT_AUTHOR_NAME: 'test',
				GIT_AUTHOR_EMAIL: 't@exemple.test',
				GIT_COMMITTER_NAME: 'test',
				GIT_COMMITTER_EMAIL: 't@exemple.test'
			}
		}).trim();
	git('init', '-q', '-b', 'main');
	/**
	 * Nouveau commit dont le build fait `build` :
	 * ok, fail, symlink (lien dans le résultat), tamper (écrit un faux hook dans le résultat).
	 */
	const commit = (build: 'ok' | 'fail' | 'symlink' | 'tamper', note: string): string => {
		writeFileSync(
			join(origin, 'deploy/build-release.sh'),
			`#!/usr/bin/env bash
# Build factice pour les tests (${note}).
set -euo pipefail
out="$1"
[[ "${build}" == fail ]] && { echo "build: échec simulé" >&2; exit 1; }
mkdir -p "$out/pb_public"
echo "<!doctype html>$KINESUIVI_APP_VERSION" >"$out/pb_public/index.html"
[[ "${build}" == symlink ]] && ln -s /etc/passwd "$out/pb_public/passwd"
if [[ "${build}" == tamper ]]; then mkdir -p "$out/pb_hooks"; echo pirate >"$out/pb_hooks/main.pb.js"; fi
exit 0
`
		);
		git('add', '-A');
		git('commit', '-q', '-m', note);
		return git('rev-parse', 'HEAD');
	};
	const run = () =>
		spawnSync('bash', [join(SERVER, 'auto-update.sh')], {
			encoding: 'utf8',
			env: {
				...process.env,
				KINE_APP_DIR: app,
				KINE_UPDATE_USER: '',
				KINE_NODE_DIR: join(root, 'node'),
				KINE_APPLY_RELEASE: join(root, 'fake-apply.sh')
			}
		});
	const applies = () =>
		existsSync(applyLog) ? readFileSync(applyLog, 'utf8').trim().split('\n').length : 0;
	const online = () => readFileSync(join(app, 'current/COMMIT'), 'utf8').trim();
	return { root, app, commit, run, applies, online };
}

describe.skipIf(!hasTools || !isRoot)('auto-update.sh (VPS simulé)', () => {
	it('déploie le dernier commit de main, puis ne refait rien tant qu’il est en ligne', () => {
		const vps = makeVps();
		const sha = vps.commit('ok', 'premier');
		const first = vps.run();
		expect(first.status, first.stderr).toBe(0);
		expect(vps.applies()).toBe(1);
		expect(vps.online()).toBe(sha);
		// Version du commit transmise au build (même règle que l'app).
		const index = readFileSync(join(vps.app, 'current/pb_public/index.html'), 'utf8');
		expect(index).toMatch(/\d{14}-[0-9a-f]{7}$/m);
		const second = vps.run();
		expect(second.status).toBe(0);
		expect(second.stdout).toMatch(/Déjà en ligne/);
		expect(vps.applies()).toBe(1);
	});

	it('hooks, migrations et scripts serveur viennent du dépôt, jamais du résultat du build', () => {
		const vps = makeVps();
		vps.commit('tamper', 'build qui essaie de glisser un hook');
		expect(vps.run().status).toBe(0);
		expect(readFileSync(join(vps.app, 'current/pb_hooks/main.pb.js'), 'utf8')).toBe(
			'// hook de confiance\n'
		);
		expect(readdirSync(join(vps.app, 'current/server'))).toContain('auto-update.sh');
	});

	it('après 2 échecs sur le même commit, ne le retente plus ; un nouveau commit repart', () => {
		const vps = makeVps();
		const good = vps.commit('ok', 'bon');
		expect(vps.run().status).toBe(0);
		const broken = vps.commit('fail', 'cassé');
		expect(vps.run().stderr).toMatch(/essai 1\/2/);
		// État lu par l'espace kiné (C12) : commits, essais, cause courte, rien d'autre.
		const statusFile = join(vps.app, 'status/update-status.json');
		const st = JSON.parse(readFileSync(statusFile, 'utf8'));
		expect(st).toMatchObject({
			state: 'failed',
			failedCommit: broken,
			onlineCommit: good,
			attempts: 1,
			maxAttempts: 2,
			cause: 'build'
		});
		expect(Object.keys(st).sort()).toEqual([
			'attempts',
			'cause',
			'failedAt',
			'failedCommit',
			'maxAttempts',
			'onlineCommit',
			'state'
		]);
		expect(statSync(statusFile).mode & 0o777).toBe(0o644);
		expect(vps.run().stderr).toMatch(/essai 2\/2/);
		expect(JSON.parse(readFileSync(statusFile, 'utf8')).attempts).toBe(2);
		const third = vps.run();
		expect(third.status).toBe(0);
		expect(third.stderr).toMatch(/n'est plus retenté/);
		expect(vps.online()).toBe(good); // le site garde la version qui marche
		const fixed = vps.commit('ok', 'réparé');
		expect(vps.run().status).toBe(0);
		expect(vps.online()).toBe(fixed);
		expect(existsSync(join(vps.app, 'updater/state/failures'))).toBe(false);
		expect(existsSync(join(vps.app, 'status/update-status.json'))).toBe(false);
	});

	it('échec de la mise en ligne (retour arrière d’apply-release) : compté comme un essai', () => {
		const vps = makeVps();
		vps.commit('ok', 'v1');
		writeFileSync(join(vps.root, 'apply-fails'), '');
		const r = vps.run();
		expect(r.status).toBe(1);
		expect(r.stderr).toMatch(/Mise en ligne annulée.*essai 1\/2/);
		rmSync(join(vps.root, 'apply-fails'));
		expect(vps.run().status).toBe(0);
	});

	it('résultat du build avec un lien symbolique : refusé', () => {
		const vps = makeVps();
		vps.commit('symlink', 'lien');
		const r = vps.run();
		expect(r.status).toBe(1);
		expect(r.stderr).toMatch(/refusé/);
		expect(vps.applies()).toBe(0);
	});

	it('jamais deux exécutions en même temps (verrou)', () => {
		const vps = makeVps();
		vps.commit('ok', 'v1');
		mkdirSync(join(vps.app, 'updater/state'), { recursive: true });
		const lock = join(vps.app, 'updater/state/lock');
		const holder = spawnSync(
			'bash',
			[
				'-c',
				`exec 9>"${lock}"; flock 9; KINE_APP_DIR="${vps.app}" KINE_UPDATE_USER= KINE_NODE_DIR="${join(vps.root, 'node')}" KINE_APPLY_RELEASE="${join(vps.root, 'fake-apply.sh')}" bash "${join(SERVER, 'auto-update.sh')}" 9>&-`
			],
			{ encoding: 'utf8' }
		);
		expect(holder.stdout).toMatch(/déjà en cours/);
		expect(vps.applies()).toBe(0);
	});
});

describe.skipIf(!hasTools)('pack-release.sh : contenu de référence dans l’archive', () => {
	it('pb_content/ : description + clips et vignettes, fabriqué depuis le dépôt', () => {
		const dir = tempDir();
		mkdirSync(join(dir, 'built/pb_public'), { recursive: true });
		writeFileSync(join(dir, 'built/pb_public/index.html'), '<!doctype html>');
		const archive = join(dir, 'release.tgz');
		execFileSync(
			'bash',
			[join(REPO, 'deploy/pack-release.sh'), REPO, join(dir, 'built'), archive, SHA_A],
			{ env: { ...process.env, KINE_NODE: process.execPath }, encoding: 'utf8' }
		);
		mkdirSync(join(dir, 'out'));
		execFileSync('tar', ['-xzf', archive, '-C', join(dir, 'out')]);
		const manifest = JSON.parse(
			readFileSync(join(dir, 'out/pb_content/manifest.json'), 'utf8')
		) as { exercises: Array<{ animation: { file: string } | null }>; templates: unknown[] };
		expect(manifest.templates.length).toBeGreaterThanOrEqual(30);
		for (const ex of manifest.exercises) {
			if (ex.animation)
				expect(existsSync(join(dir, 'out/pb_content', ex.animation.file))).toBe(true);
		}
		// Le hook qui l'applique est bien livré avec.
		expect(existsSync(join(dir, 'out/pb_hooks/reference_content.pb.js'))).toBe(true);
	});

	/**
	 * Panne du 19/12/2026 : le VPS lance le pack-release.sh du NOUVEAU commit avec l'auto-update.sh
	 * de la version en ligne (d'avant C14), qui ne donne pas KINE_NODE ; root n'a pas de node
	 * dans son PATH (systemd) → chaque assemblage échouait. pack-release trouve lui-même le Node
	 * épinglé de la mise à jour automatique.
	 */
	it('appelé comme par l’ancien auto-update.sh (sans KINE_NODE, sans node dans le PATH) : Node épinglé', () => {
		const dir = tempDir();
		mkdirSync(join(dir, 'built/pb_public'), { recursive: true });
		writeFileSync(join(dir, 'built/pb_public/index.html'), '<!doctype html>');
		const version = /^NODE_VERSION="([0-9.]+)"/m.exec(
			readFileSync(join(SERVER, 'update-lib.sh'), 'utf8')
		)![1];
		const pinned = join(dir, 'updater', `node-v${version}`, 'bin');
		mkdirSync(pinned, { recursive: true });
		symlinkSync(process.execPath, join(pinned, 'node'));
		const archive = join(dir, 'release.tgz');
		const { KINE_NODE: _ignored, ...env } = process.env;
		const r = spawnSync(
			'bash',
			[join(REPO, 'deploy/pack-release.sh'), REPO, join(dir, 'built'), archive, SHA_A],
			{
				env: { ...env, PATH: '/usr/sbin:/usr/bin:/sbin:/bin', KINE_APP_DIR: dir },
				encoding: 'utf8'
			}
		);
		expect(r.stderr).toBe('');
		expect(r.status).toBe(0);
		expect(r.stdout).toContain(`Contenu de référence : ${join(pinned, 'node')}`);
		mkdirSync(join(dir, 'out'));
		execFileSync('tar', ['-xzf', archive, '-C', join(dir, 'out')]);
		expect(existsSync(join(dir, 'out/pb_content/manifest.json'))).toBe(true);
	});

	it.skipIf(existsSync('/usr/bin/node') || existsSync('/bin/node'))(
		'aucun Node nulle part : échec clair, pas d’archive',
		() => {
			const dir = tempDir();
			mkdirSync(join(dir, 'built/pb_public'), { recursive: true });
			writeFileSync(join(dir, 'built/pb_public/index.html'), '<!doctype html>');
			const archive = join(dir, 'release.tgz');
			const { KINE_NODE: _ignored, ...env } = process.env;
			const r = spawnSync(
				'bash',
				[join(REPO, 'deploy/pack-release.sh'), REPO, join(dir, 'built'), archive, SHA_A],
				{
					env: { ...env, PATH: '/usr/sbin:/usr/bin:/sbin:/bin', KINE_APP_DIR: dir },
					encoding: 'utf8'
				}
			);
			expect(r.status).not.toBe(0);
			expect(r.stderr).toContain('Node introuvable');
			expect(existsSync(archive)).toBe(false);
		}
	);

	it('Node en échec : pas d’archive (jamais une version sans son contenu)', () => {
		const dir = tempDir();
		mkdirSync(join(dir, 'built/pb_public'), { recursive: true });
		writeFileSync(join(dir, 'built/pb_public/index.html'), '<!doctype html>');
		const archive = join(dir, 'release.tgz');
		const r = spawnSync(
			'bash',
			[join(REPO, 'deploy/pack-release.sh'), REPO, join(dir, 'built'), archive, SHA_A],
			{ env: { ...process.env, KINE_NODE: '/bin/false' }, encoding: 'utf8' }
		);
		expect(r.status).not.toBe(0);
		expect(existsSync(archive)).toBe(false);
	});
});

describe.skipIf(!hasTools)('audit.sh : bilan sur le VPS déjà installé', () => {
	it('les ports 80/443 tenus par KinéSuivi ne font plus proposer le mode proxy', () => {
		const root = tempDir();
		const bin = join(root, 'bin');
		mkdirSync(bin);
		// Faux ss : 80/443 sur l'IP publique, tenus par pocketbase ; freqtrade en local.
		writeFileSync(
			join(bin, 'ss'),
			`#!/usr/bin/env bash
case "$*" in
*sport*) echo 'LISTEN 0 4096 178.170.27.124:80 0.0.0.0:* users:(("pocketbase",pid=12,fd=7))' ;;
*) printf '%s\\n' 'State Recv-Q Send-Q Local Peer' \\
	'LISTEN 0 4096 178.170.27.124:80 0.0.0.0:*' 'LISTEN 0 4096 178.170.27.124:443 0.0.0.0:*' \\
	'LISTEN 0 4096 100.64.1.2:443 0.0.0.0:*' 'LISTEN 0 4096 127.0.0.1:8090 0.0.0.0:*' ;;
esac
`
		);
		writeFileSync(join(bin, 'systemctl'), '#!/bin/sh\nexit 0\n');
		writeFileSync(join(bin, 'hostname'), '#!/bin/sh\necho 178.170.27.124 100.64.1.2\n');
		for (const f of ['ss', 'systemctl', 'hostname']) chmodSync(join(bin, f), 0o755);
		const app = join(root, 'opt');
		mkdirSync(app);
		writeFileSync(join(app, 'app.env'), 'MODE=direct\nPUBLIC_IP=178.170.27.124\n');
		const r = spawnSync('bash', [join(REPO, 'deploy/audit.sh'), 'kine.test'], {
			encoding: 'utf8',
			env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, KINE_APP_DIR: app },
			timeout: 60_000
		});
		const bilan = r.stdout.slice(r.stdout.indexOf('===== Bilan'));
		expect(bilan).toMatch(/pris par KinéSuivi/);
		expect(bilan).toMatch(/déjà installé \(MODE=direct, PUBLIC_IP=178\.170\.27\.124\)/);
		expect(bilan).not.toMatch(/MODE=proxy/);
		expect(bilan).not.toMatch(/autre PB_PORT/);
	});
});
