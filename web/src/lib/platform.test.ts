import { describe, expect, it, vi } from 'vitest';
import { createPlatform, isShareCancel, safeFileName, STORAGE_PREFIX } from './platform.ts';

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
	const android = { isNativePlatform: () => true, getPlatform: () => 'android' };

	it('dans le navigateur : téléchargement', async () => {
		const files: string[] = [];
		const download = (name: string) => void files.push(name);
		const web = createPlatform({ download, shareFile: vi.fn() });
		expect(web.canDownload).toBe(true);
		await web.download('a.csv', 'x', 'text/csv');
		expect(files).toEqual(['a.csv']);
	});

	it('dans l’app native (A10) : fichier partagé, jamais téléchargé', async () => {
		const download = vi.fn();
		const shareFile = vi.fn().mockResolvedValue(undefined);
		const native = createPlatform({ download, shareFile, capacitor: android });
		expect(native.canDownload).toBe(true);
		await native.download('kinesuivi_léo-fictif_séances.csv', '\uFEFFa;b', 'text/csv');
		expect(download).not.toHaveBeenCalled();
		expect(shareFile).toHaveBeenCalledWith('kinesuivi_leo-fictif_seances.csv', '\uFEFFa;b');
	});

	it('dans l’app native sans les plugins : pas d’export proposé', () => {
		expect(createPlatform({ download: vi.fn(), capacitor: android }).canDownload).toBe(false);
	});

	it('feuille de partage fermée : rien ; vraie erreur : remontée', async () => {
		const shareFile = vi
			.fn()
			.mockRejectedValueOnce(new Error('Share canceled'))
			.mockRejectedValueOnce(new Error('Disk full'));
		const native = createPlatform({ shareFile, capacitor: android });
		await expect(native.download('a.csv', 'x', 'text/csv')).resolves.toBeUndefined();
		await expect(native.download('a.csv', 'x', 'text/csv')).rejects.toThrow('Disk full');
	});

	it('nom de fichier sûr : sans accent, sans dossier, jamais vide', () => {
		expect(safeFileName('kinesuivi_rosé-imaginaire_mesures_2026-12-18.csv')).toBe(
			'kinesuivi_rose-imaginaire_mesures_2026-12-18.csv'
		);
		expect(safeFileName('../../etc/passwd')).toBe('_.._etc_passwd');
		expect(safeFileName('')).toBe('export.csv');
	});

	it('reconnaît l’annulation du partage (Android, iOS)', () => {
		expect(isShareCancel(new Error('Share canceled'))).toBe(true);
		expect(isShareCancel('User cancelled')).toBe(true);
		expect(isShareCancel(new Error('Permission denied'))).toBe(false);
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

	it('sans synthèse vocale : bouton absent, aucun appel', () => {
		const p = createPlatform({});
		expect(p.canSpeak).toBe(false);
		const ended = vi.fn();
		p.speak('x', ended);
		expect(ended).toHaveBeenCalledOnce(); // l'écran ne reste pas en « lecture en cours »
	});

	it('dans l’app native (B3) : la voix du téléphone, comme dans le navigateur', () => {
		const speak = vi.fn();
		const native = createPlatform({
			speech: { speak, cancel: vi.fn() },
			capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' }
		});
		expect(native.canSpeak).toBe(true);
		native.speak('x');
		expect(speak).toHaveBeenCalledWith('x', 'fr-FR', expect.any(Function));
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
