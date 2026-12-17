import { describe, expect, it, vi } from 'vitest';
import {
	createPlatform,
	plainBackend,
	REMINDER_CHANNEL_ID,
	type ReminderBackend
} from './platform.ts';
import { REMINDER_STORAGE_KEY, TEST_DELAY_MS, createReminderSync } from './reminder-sync.ts';
import {
	ALL_REMINDER_IDS,
	DATED_REMINDER_IDS,
	TEST_REMINDER_ID,
	type ReminderSettings
} from './reminders.ts';

function fakeStorage() {
	const data = new Map<string, string>();
	return {
		data,
		getItem: (k: string) => data.get(k) ?? null,
		setItem: (k: string, v: string) => void data.set(k, v),
		removeItem: (k: string) => void data.delete(k)
	};
}

/** Faux plugin de notifications : garde la liste des notifications programmées. */
function fakeBackend(permission: { now: string; afterAsk: string }) {
	const scheduled = new Map<number, unknown>();
	const backend = {
		scheduled,
		listeners: [] as Array<() => void>,
		checkPermissions: vi.fn(async () => ({ display: permission.now })),
		requestPermissions: vi.fn(async () => {
			permission.now = permission.afterAsk;
			return { display: permission.now };
		}),
		schedule: vi.fn(async ({ notifications }: Parameters<ReminderBackend['schedule']>[0]) => {
			for (const n of notifications) scheduled.set(n.id, n);
		}),
		cancel: vi.fn(async ({ notifications }: { notifications: { id: number }[] }) => {
			for (const n of notifications) scheduled.delete(n.id);
		}),
		createChannel: vi.fn(async () => undefined),
		addListener: vi.fn(async (_event: string, listener: () => void) => {
			backend.listeners.push(listener);
			return {};
		})
	};
	return backend;
}

function setup(os: 'android' | 'ios' | 'web', permission = { now: 'prompt', afterAsk: 'granted' }) {
	const storage = fakeStorage();
	const backend = fakeBackend(permission);
	const platform = createPlatform({
		capacitor: { isNativePlatform: () => os !== 'web', getPlatform: () => os },
		storage,
		loadReminderBackend: async () => backend
	});
	return { storage, backend, platform, sync: createReminderSync(platform) };
}

const MON_WED: ReminderSettings = { enabled: true, time: '07:45', days: [1, 3] };

describe('rappels : disponibilité', () => {
	it("n'existent pas dans le navigateur (PWA)", async () => {
		const { sync, backend } = setup('web');
		expect(sync.available).toBe(false);
		expect(await sync.save(MON_WED)).toEqual({ status: 'unavailable' });
		expect(backend.schedule).not.toHaveBeenCalled();
	});

	it('existent sur Android et iOS', () => {
		expect(setup('android').sync.available).toBe(true);
		expect(setup('ios').sync.available).toBe(true);
	});
});

describe('rappels : enregistrement', () => {
	it('demande l’autorisation, programme chaque semaine et garde les réglages', async () => {
		const { sync, backend, storage } = setup('android');
		const result = await sync.save(MON_WED);
		expect(result.status).toBe('saved');
		expect(backend.requestPermissions).toHaveBeenCalledOnce();
		expect([...backend.scheduled.keys()]).toEqual([7001, 7003]);
		expect(backend.scheduled.get(7001)).toMatchObject({
			channelId: REMINDER_CHANNEL_ID,
			schedule: { on: { weekday: 2, hour: 7, minute: 45 }, allowWhileIdle: true }
		});
		expect(storage.data.has('kinesuivi:' + REMINDER_STORAGE_KEY)).toBe(true);
		expect(sync.load()).toEqual(MON_WED);
	});

	it('crée le canal « Rappels de séance » sur Android seulement', async () => {
		const android = setup('android');
		await android.sync.save(MON_WED);
		expect(android.backend.createChannel).toHaveBeenCalledWith(
			expect.objectContaining({ id: REMINDER_CHANNEL_ID, name: 'Rappels de séance' })
		);
		const ios = setup('ios');
		await ios.sync.save(MON_WED);
		expect(ios.backend.createChannel).not.toHaveBeenCalled();
		expect(ios.backend.scheduled.get(7001)).not.toHaveProperty('channelId');
	});

	it('remplace complètement les anciens rappels', async () => {
		const { sync, backend } = setup('android');
		await sync.save({ enabled: true, time: '18:00', days: [1, 2, 3, 4, 5, 6, 7] });
		await sync.save({ enabled: true, time: '09:00', days: [6] });
		expect([...backend.scheduled.keys()]).toEqual([7006]);
	});

	it('désactiver annule tout sans demander d’autorisation', async () => {
		const { sync, backend } = setup('android', { now: 'granted', afterAsk: 'granted' });
		await sync.save(MON_WED);
		const result = await sync.save({ ...MON_WED, enabled: false });
		expect(result.status).toBe('saved');
		expect(backend.scheduled.size).toBe(0);
		expect(backend.requestPermissions).not.toHaveBeenCalled();
		expect(sync.load().enabled).toBe(false);
	});

	it('notifications refusées → rien n’est programmé ni enregistré', async () => {
		const { sync, backend, storage } = setup('android', { now: 'prompt', afterAsk: 'denied' });
		expect(await sync.save(MON_WED)).toEqual({ status: 'denied' });
		expect(backend.scheduled.size).toBe(0);
		expect(storage.data.size).toBe(0);
	});

	it('refuse des réglages incomplets', async () => {
		const { sync, backend } = setup('android');
		expect(await sync.save({ ...MON_WED, days: [] })).toEqual({
			status: 'invalid',
			message: 'Choisis au moins un jour.'
		});
		expect(backend.schedule).not.toHaveBeenCalled();
	});

	it('une panne du plugin donne une erreur, sans planter', async () => {
		const { sync, backend } = setup('android');
		backend.schedule.mockRejectedValueOnce(new Error('panne'));
		vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		expect(await sync.save(MON_WED)).toEqual({ status: 'error' });
	});
});

describe('rappels : démarrage, test et déconnexion', () => {
	it('reprogramme au démarrage sans jamais reposer la question', async () => {
		const { sync, backend, storage } = setup('android', { now: 'granted', afterAsk: 'granted' });
		storage.setItem('kinesuivi:' + REMINDER_STORAGE_KEY, JSON.stringify(MON_WED));
		await sync.resync();
		expect([...backend.scheduled.keys()]).toEqual([7001, 7003]);
		expect(backend.requestPermissions).not.toHaveBeenCalled();
	});

	it('ne reprogramme rien si l’autorisation a été retirée entre-temps', async () => {
		const { sync, backend, storage } = setup('android', { now: 'denied', afterAsk: 'denied' });
		storage.setItem('kinesuivi:' + REMINDER_STORAGE_KEY, JSON.stringify(MON_WED));
		await sync.resync();
		expect(backend.schedule).not.toHaveBeenCalled();
	});

	it('le bouton « Tester » programme une notification unique quelques secondes plus tard', async () => {
		const { sync, backend } = setup('android');
		const before = Date.now();
		expect(await sync.test()).toBe('scheduled');
		const n = backend.scheduled.get(TEST_REMINDER_ID) as { schedule: { at: Date } };
		expect(n.schedule.at.getTime()).toBeGreaterThanOrEqual(before + TEST_DELAY_MS);
	});

	it('la déconnexion efface les réglages et tous les rappels', async () => {
		const { sync, backend, storage } = setup('android');
		await sync.save(MON_WED);
		await sync.test();
		await sync.clear();
		expect(backend.scheduled.size).toBe(0);
		expect(storage.data.size).toBe(0);
		expect(backend.cancel).toHaveBeenLastCalledWith({
			notifications: [...ALL_REMINDER_IDS, ...DATED_REMINDER_IDS, TEST_REMINDER_ID].map((id) => ({
				id
			}))
		});
	});

	it('toucher une notification prévient l’app', async () => {
		const { platform, backend } = setup('android');
		const opened = vi.fn();
		platform.onReminderOpened(opened);
		await vi.waitFor(() => expect(backend.listeners).toHaveLength(1));
		backend.listeners[0]?.();
		expect(opened).toHaveBeenCalledOnce();
	});
});

describe('rappels et pause datée du kiné (A11)', () => {
	// Jeudi 17 décembre 2026, 10 h.
	const NOW = new Date(2026, 11, 17, 10, 0);
	const DAILY: ReminderSettings = { enabled: true, time: '18:00', days: [1, 2, 3, 4, 5, 6, 7] };

	function setupAt(now: Date) {
		const base = setup('android', { now: 'granted', afterAsk: 'granted' });
		return { ...base, sync: createReminderSync(base.platform, () => now) };
	}

	const scheduledDays = (scheduled: Map<number, unknown>) =>
		[...scheduled.values()]
			.map((n) => (n as { schedule: { at?: Date } }).schedule.at)
			.filter((at): at is Date => at instanceof Date)
			.map((at) => `${at.getMonth() + 1}/${at.getDate()}`);

	it('une pause posée par le kiné remplace les rappels hebdomadaires par des rappels datés', async () => {
		const { sync, backend } = setupAt(NOW);
		await sync.save(DAILY);
		expect(backend.scheduled.has(7001)).toBe(true);
		await sync.setPause({ start: '2026-12-20', end: '2026-12-27' });
		expect(backend.scheduled.has(7001)).toBe(false);
		const days = scheduledDays(backend.scheduled);
		expect(days.slice(0, 4)).toEqual(['12/17', '12/18', '12/19', '12/28']);
		expect(days).not.toContain('12/24');
	});

	it('même pause transmise deux fois : rien n’est reprogrammé', async () => {
		const { sync, backend } = setupAt(NOW);
		await sync.save(DAILY);
		await sync.setPause({ start: '2026-12-20', end: '2026-12-27' });
		const calls = backend.schedule.mock.calls.length;
		await sync.setPause({ start: '2026-12-20', end: '2026-12-27' });
		expect(backend.schedule.mock.calls.length).toBe(calls);
	});

	it('pause retirée : retour aux rappels hebdomadaires, plus aucun rappel daté', async () => {
		const { sync, backend } = setupAt(NOW);
		await sync.save(DAILY);
		await sync.setPause({ start: '2026-12-20', end: '2026-12-27' });
		await sync.setPause(null);
		expect(backend.scheduled.has(7001)).toBe(true);
		expect(DATED_REMINDER_IDS.some((id) => backend.scheduled.has(id))).toBe(false);
	});

	it('la pause est retenue sur le téléphone : la reprogrammation au démarrage la respecte', async () => {
		const { sync, backend, platform } = setupAt(NOW);
		await sync.save(DAILY);
		await sync.setPause({ start: '2026-12-20', end: '2026-12-27' });
		const again = createReminderSync(platform, () => NOW);
		await again.resync();
		expect(backend.scheduled.has(7001)).toBe(false);
		expect(scheduledDays(backend.scheduled)).not.toContain('12/24');
	});

	it('rappels désactivés par le patient : une pause ne programme rien', async () => {
		const { sync, backend } = setupAt(NOW);
		await sync.setPause({ start: '2026-12-20', end: '2026-12-27' });
		expect(backend.scheduled.size).toBe(0);
	});
});

describe('piège du plugin Capacitor (objet qui répond à tout, même à `then`)', () => {
	/** Imite un plugin Capacitor : chaque propriété est une méthode, `then` compris. */
	function capacitorLikeProxy(real: ReminderBackend): ReminderBackend {
		return new Proxy(real, {
			get: (target, prop) =>
				prop in target ? target[prop as keyof ReminderBackend] : () => new Promise(() => undefined) // méthode « native » qui ne répond jamais
		});
	}

	it('avec plainBackend, l’enregistrement aboutit au lieu d’attendre pour toujours', async () => {
		const backend = fakeBackend({ now: 'granted', afterAsk: 'granted' });
		const platform = createPlatform({
			capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
			storage: fakeStorage(),
			loadReminderBackend: async () => plainBackend(capacitorLikeProxy(backend))
		});
		const result = await createReminderSync(platform).save(MON_WED);
		expect(result.status).toBe('saved');
		expect(backend.scheduled.size).toBe(2);
	});
});
