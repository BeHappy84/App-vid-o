import { describe, expect, it } from 'vitest';
import { createAppUpdater, type AppUpdateDeps, type LiveUpdateBackend } from './app-update-sync.ts';

const V1 = '20261218100000-aaaaaaa';
const V2 = '20261218153012-abc1234';
const MANIFEST = {
	format: 1,
	version: V2,
	minNativeVersion: 2,
	file: `bundle-${V2}.zip`,
	size: 1234,
	checksum: 'b'.repeat(64),
	signature: 'S'.repeat(400)
};

function fakeBackend(
	over: { versionCode?: string; downloaded?: string[]; blocked?: string[] } = {}
) {
	const calls: string[] = [];
	const backend: LiveUpdateBackend = {
		ready: async () => {
			calls.push('ready');
			return { currentBundleId: null, previousBundleId: null, rollback: false };
		},
		getVersionCode: async () => ({ versionCode: over.versionCode ?? '2' }),
		getDownloadedBundles: async () => ({ bundleIds: over.downloaded ?? [] }),
		getBlockedBundles: async () => ({ bundleIds: over.blocked ?? [] }),
		getNextBundle: async () => ({ bundleId: null }),
		downloadBundle: async (o) => {
			calls.push(
				`download ${o.bundleId} ${o.url} ${o.checksum.slice(0, 2)} ${o.signature.slice(0, 2)}`
			);
		},
		setNextBundle: async (o) => {
			calls.push(`next ${o.bundleId}`);
		}
	};
	return { backend, calls };
}

function deps(backend: LiveUpdateBackend, over: Partial<AppUpdateDeps> = {}): AppUpdateDeps {
	return {
		backend,
		signedApp: true,
		running: V1,
		serverUrl: 'https://kine.exemple.fr',
		fetchJson: async () => MANIFEST,
		currentPath: () => '/patient',
		...over
	};
}

describe('createAppUpdater', () => {
	it('ready() d’abord, puis téléchargement vérifié et choix pour le prochain démarrage', async () => {
		const { backend, calls } = fakeBackend();
		const fetched: string[] = [];
		const updater = createAppUpdater(
			deps(backend, { fetchJson: async (url) => (fetched.push(url), MANIFEST) })
		);
		const state = await updater.check();
		expect(fetched).toEqual(['https://kine.exemple.fr/app-update/manifest.json']);
		expect(calls).toEqual([
			'ready',
			`download ${V2} https://kine.exemple.fr/app-update/bundle-${V2}.zip bb SS`,
			`next ${V2}`
		]);
		expect(state.decision).toEqual({ action: 'download', version: V2 });
		expect(state.message).toMatch(/prochain démarrage/);
	});

	it('ready() n’est appelé qu’une fois, même avec plusieurs vérifications', async () => {
		const { backend, calls } = fakeBackend({ downloaded: [V2] });
		const updater = createAppUpdater(deps(backend));
		await updater.ready();
		await updater.check();
		await updater.check();
		expect(calls.filter((c) => c === 'ready')).toHaveLength(1);
	});

	it('pendant une séance : ni téléchargement ni bascule', async () => {
		const { backend, calls } = fakeBackend();
		const updater = createAppUpdater(deps(backend, { currentPath: () => '/patient/seance' }));
		const state = await updater.check();
		expect(calls).toEqual(['ready']);
		expect(state.decision).toEqual({ action: 'none', reason: 'in-session' });
	});

	it('séance commencée PENDANT le téléchargement : le paquet attend, pas de bascule', async () => {
		const { backend, calls } = fakeBackend();
		let path = '/patient';
		const slow: LiveUpdateBackend = {
			...backend,
			downloadBundle: async (o) => {
				await backend.downloadBundle(o);
				path = '/patient/seance';
			}
		};
		const state = await createAppUpdater(deps(slow, { currentPath: () => path })).check();
		expect(calls.some((c) => c.startsWith('next'))).toBe(false);
		expect(state.decision).toEqual({ action: 'none', reason: 'in-session' });
	});

	it('APK sans clé publique : rien n’est téléchargé', async () => {
		const { backend, calls } = fakeBackend();
		const state = await createAppUpdater(deps(backend, { signedApp: false })).check();
		expect(calls).toEqual(['ready']);
		expect(state.decision?.action).toBe('none');
	});

	it('APK trop ancienne : rien n’est téléchargé', async () => {
		const { backend, calls } = fakeBackend({ versionCode: '1' });
		const state = await createAppUpdater(deps(backend)).check();
		expect(calls).toEqual(['ready']);
		expect(state.decision).toEqual({ action: 'none', reason: 'native-too-old' });
	});

	it('hors ligne : pas d’erreur, simplement rien', async () => {
		const { backend } = fakeBackend();
		const state = await createAppUpdater(
			deps(backend, {
				fetchJson: async () => {
					throw new Error('Failed to fetch');
				}
			})
		).check();
		expect(state.decision).toEqual({ action: 'none', reason: 'no-manifest' });
	});

	it('signature refusée par le plugin : erreur notée, pas de bascule, l’app continue', async () => {
		const { backend, calls } = fakeBackend();
		const refusing: LiveUpdateBackend = {
			...backend,
			downloadBundle: async () => {
				throw new Error('Signature verification failed.');
			}
		};
		const state = await createAppUpdater(deps(refusing)).check();
		expect(state.error).toMatch(/Signature/);
		expect(calls.some((c) => c.startsWith('next'))).toBe(false);
	});

	it('retour arrière du plugin (démarrage raté) : signalé', async () => {
		const { backend } = fakeBackend();
		const rolledBack: LiveUpdateBackend = {
			...backend,
			ready: async () => ({ currentBundleId: null, previousBundleId: V2, rollback: true })
		};
		const updater = createAppUpdater(deps(rolledBack));
		await updater.ready();
		expect(updater.state.rolledBack).toBe(true);
	});

	it('deux vérifications en même temps : une seule exécution', async () => {
		const { backend, calls } = fakeBackend();
		const updater = createAppUpdater(deps(backend));
		await Promise.all([updater.check(), updater.check()]);
		expect(calls.filter((c) => c.startsWith('download'))).toHaveLength(1);
	});
});
