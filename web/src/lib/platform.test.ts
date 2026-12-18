import { describe, expect, it, vi } from 'vitest';
import { createPlatform, STORAGE_PREFIX } from './platform.ts';

function fakeStorage() {
	const data = new Map<string, string>();
	return {
		data,
		getItem: (k: string) => data.get(k) ?? null,
		setItem: (k: string, v: string) => void data.set(k, v),
		removeItem: (k: string) => void data.delete(k)
	};
}

describe('détection de la plateforme', () => {
	it("considère l'app comme web sans Capacitor", () => {
		const p = createPlatform({});
		expect(p.name).toBe('web');
		expect(p.isNative).toBe(false);
	});

	it('détecte Android et iOS via Capacitor', () => {
		for (const os of ['android', 'ios'] as const) {
			const p = createPlatform({
				capacitor: { isNativePlatform: () => true, getPlatform: () => os }
			});
			expect(p.name).toBe(os);
			expect(p.isNative).toBe(true);
		}
	});

	it('reste web si Capacitor est présent mais pas natif (ex. Capacitor web)', () => {
		const p = createPlatform({
			capacitor: { isNativePlatform: () => false, getPlatform: () => 'web' }
		});
		expect(p.isNative).toBe(false);
	});
});

describe('service worker', () => {
	it('est autorisé en PWA si le navigateur le supporte', () => {
		expect(createPlatform({ hasServiceWorker: true }).canUseServiceWorker).toBe(true);
	});

	it("n'est jamais utilisé dans l'app native", () => {
		const p = createPlatform({
			hasServiceWorker: true,
			capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' }
		});
		expect(p.canUseServiceWorker).toBe(false);
	});
});

describe('stockage', () => {
	it('préfixe les clés', () => {
		const backend = fakeStorage();
		const p = createPlatform({ storage: backend });
		p.storage.set('theme', 'clair');
		expect(backend.data.get(STORAGE_PREFIX + 'theme')).toBe('clair');
		expect(p.storage.get('theme')).toBe('clair');
		p.storage.remove('theme');
		expect(p.storage.get('theme')).toBeNull();
	});

	it('se replie en mémoire si le stockage du navigateur échoue', () => {
		const broken = {
			getItem: () => {
				throw new Error('bloqué');
			},
			setItem: () => {
				throw new Error('quota');
			},
			removeItem: () => {
				throw new Error('bloqué');
			}
		};
		const p = createPlatform({ storage: broken });
		p.storage.set('a', '1');
		expect(p.storage.get('a')).toBe('1');
	});

	it('fonctionne sans aucun stockage (mémoire)', () => {
		const p = createPlatform({});
		p.storage.set('a', '1');
		expect(p.storage.get('a')).toBe('1');
	});
});

describe('liens', () => {
	const p = createPlatform({ origin: 'https://kine.exemple.fr' });

	it('distingue liens internes et externes', () => {
		expect(p.isExternalUrl('/patient/seance')).toBe(false);
		expect(p.isExternalUrl('https://kine.exemple.fr/kine')).toBe(false);
		expect(p.isExternalUrl('https://www.has-sante.fr')).toBe(true);
		expect(p.isExternalUrl('mailto:kine@exemple.fr')).toBe(true);
	});

	it('ouvre les liens externes hors de l’app, sans accès à notre page', () => {
		const open = vi.fn();
		createPlatform({ open }).openExternal('https://exemple.org');
		expect(open).toHaveBeenCalledWith('https://exemple.org', '_blank', 'noopener,noreferrer');
	});
});

describe('vibration et écran allumé', () => {
	it('sans support, ne plante pas', async () => {
		const p = createPlatform({});
		p.vibrate(200);
		const release = await p.keepScreenOn();
		expect(() => release()).not.toThrow();
	});

	it('utilise les fonctions de l’appareil quand elles existent', async () => {
		const calls: unknown[] = [];
		let released = false;
		const p = createPlatform({
			vibrate: (x) => (calls.push(x), true),
			requestWakeLock: async () => ({
				release: async () => {
					released = true;
				}
			})
		});
		p.vibrate([100, 50, 100]);
		expect(calls).toEqual([[100, 50, 100]]);
		const release = await p.keepScreenOn();
		release();
		await Promise.resolve();
		expect(released).toBe(true);
	});

	it('un refus de garder l’écran allumé est sans conséquence', async () => {
		const p = createPlatform({ requestWakeLock: () => Promise.reject(new Error('refusé')) });
		const release = await p.keepScreenOn();
		expect(() => release()).not.toThrow();
	});

	it('impression : dans le navigateur oui, dans l’app native non', () => {
		let printed = 0;
		const print = () => void printed++;
		const web = createPlatform({ print });
		expect(web.canPrint).toBe(true);
		web.print();
		expect(printed).toBe(1);
		const native = createPlatform({
			print,
			capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' }
		});
		expect(native.canPrint).toBe(false);
		native.print();
		expect(printed).toBe(1);
	});
});

describe('export de fichiers (CSV)', () => {
	it('dans le navigateur oui, dans l’app native non', () => {
		const files: string[] = [];
		const download = (name: string) => void files.push(name);
		const web = createPlatform({ download });
		expect(web.canDownload).toBe(true);
		web.download('a.csv', 'x', 'text/csv');
		const native = createPlatform({
			download,
			capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' }
		});
		expect(native.canDownload).toBe(false);
		native.download('b.csv', 'x', 'text/csv');
		expect(files).toEqual(['a.csv']);
	});
});

describe('lecture à voix haute (lecture facile)', () => {
	it('dans le navigateur : coupe la lecture en cours puis lit en français', () => {
		const calls: string[] = [];
		const speech = {
			speak: (text: string, lang: string) => void calls.push(`${lang}:${text}`),
			cancel: () => void calls.push('cancel')
		};
		const web = createPlatform({ speech });
		expect(web.canSpeak).toBe(true);
		web.speak('Bonjour');
		web.stopSpeaking();
		expect(calls).toEqual(['cancel', 'fr-FR:Bonjour', 'cancel']);
	});

	it('sans synthèse vocale, ou dans l’app native : bouton absent, aucun appel', () => {
		expect(createPlatform({}).canSpeak).toBe(false);
		const speak = vi.fn();
		const native = createPlatform({
			speech: { speak, cancel: vi.fn() },
			capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' }
		});
		expect(native.canSpeak).toBe(false);
		native.speak('x');
		expect(speak).not.toHaveBeenCalled();
	});

	it('une voix qui plante ne casse pas l’app', () => {
		const web = createPlatform({
			speech: {
				speak: () => {
					throw new Error('pas de voix');
				},
				cancel: () => undefined
			}
		});
		const ended = vi.fn();
		expect(() => web.speak('x', ended)).not.toThrow();
		expect(ended).toHaveBeenCalledOnce();
	});
});

describe('cache des fichiers d’exercices', () => {
	const caches = { open: vi.fn() };

	it('tenu par l’app seulement en natif (la PWA a son service worker)', () => {
		expect(createPlatform({ caches }).fileCache).toBeUndefined();
		const native = createPlatform({
			caches,
			capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' }
		});
		expect(native.fileCache).toBe(caches);
	});
});

describe('rappels de séance', () => {
	it('indisponibles dans le navigateur, même si le plugin est fourni', async () => {
		const p = createPlatform({ loadReminderBackend: vi.fn() });
		expect(p.canScheduleReminders).toBe(false);
		expect(await p.reminderPermission(true)).toBe('unavailable');
	});
});

describe('barres système en mode sombre (B1b)', () => {
	it('en natif : icônes claires en sombre, sombres en clair ; un échec est ignoré', async () => {
		const setSystemBarsStyle = vi.fn().mockRejectedValueOnce(new Error('plugin absent'));
		const native = createPlatform({
			setSystemBarsStyle,
			capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' }
		});
		native.setSystemBarsDark(true);
		setSystemBarsStyle.mockResolvedValue(undefined);
		native.setSystemBarsDark(false);
		expect(setSystemBarsStyle.mock.calls).toEqual([['DARK'], ['LIGHT']]);
		await Promise.resolve();
	});

	it('dans le navigateur : rien', () => {
		const setSystemBarsStyle = vi.fn();
		createPlatform({ setSystemBarsStyle }).setSystemBarsDark(true);
		expect(setSystemBarsStyle).not.toHaveBeenCalled();
	});
});
