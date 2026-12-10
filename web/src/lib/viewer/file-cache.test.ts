import { describe, expect, it, vi } from 'vitest';
import {
	FILE_CACHE_MAX_ENTRIES,
	createCachedFetch,
	isCacheableFile,
	type CacheBackend
} from './file-cache.ts';

function fakeCaches() {
	const store = new Map<string, Response>();
	const backend: CacheBackend = {
		open: async () => ({
			match: async (url) => store.get(url)?.clone(),
			put: async (url, response) => void store.set(url, response),
			keys: async () => [...store.keys()].map((url) => ({ url })),
			delete: async (url) => store.delete(url)
		})
	};
	return { store, backend };
}

const CLIP = 'https://kine.exemple.test/api/files/exercises/abc/squat_x1y2.glb';

describe('cache des animations (app native)', () => {
	it('ne garde que les fichiers d’exercices', () => {
		expect(isCacheableFile(CLIP)).toBe(true);
		expect(isCacheableFile('/api/files/exercises/abc/v.png')).toBe(true);
		expect(isCacheableFile('https://kine.exemple.test/api/collections/sessions/records')).toBe(
			false
		);
		expect(isCacheableFile('/3d/avatar.glb')).toBe(false);
	});

	it('télécharge une fois, puis sert le fichier sans réseau', async () => {
		const { backend } = fakeCaches();
		const network = vi.fn(async () => new Response('glb', { status: 200 }));
		const cachedFetch = createCachedFetch(backend, network as unknown as typeof fetch);
		expect(await (await cachedFetch(CLIP)).text()).toBe('glb');
		expect(await (await cachedFetch(CLIP)).text()).toBe('glb');
		expect(network).toHaveBeenCalledOnce();
	});

	it('ne garde pas les erreurs', async () => {
		const { backend, store } = fakeCaches();
		const network = vi.fn(async () => new Response('', { status: 404 }));
		const cachedFetch = createCachedFetch(backend, network as unknown as typeof fetch);
		expect((await cachedFetch(CLIP)).status).toBe(404);
		expect(store.size).toBe(0);
	});

	it('ne garde jamais les données', async () => {
		const { backend, store } = fakeCaches();
		const network = vi.fn(async () => new Response('{}', { status: 200 }));
		const cachedFetch = createCachedFetch(backend, network as unknown as typeof fetch);
		await cachedFetch('https://kine.exemple.test/api/collections/programs/records');
		expect(store.size).toBe(0);
	});

	it(`garde au plus ${FILE_CACHE_MAX_ENTRIES} fichiers, les plus récents`, async () => {
		const { backend, store } = fakeCaches();
		const network = vi.fn(async () => new Response('x', { status: 200 }));
		const cachedFetch = createCachedFetch(backend, network as unknown as typeof fetch);
		for (let i = 0; i < FILE_CACHE_MAX_ENTRIES + 3; i++) await cachedFetch(`/api/files/e/${i}.glb`);
		expect(store.size).toBe(FILE_CACHE_MAX_ENTRIES);
		expect(store.has('/api/files/e/0.glb')).toBe(false);
		expect(store.has(`/api/files/e/${FILE_CACHE_MAX_ENTRIES + 2}.glb`)).toBe(true);
	});

	it('sans cache disponible, c’est le téléchargement normal', async () => {
		const network = vi.fn(async () => new Response('x'));
		expect(createCachedFetch(undefined, network as unknown as typeof fetch)).toBe(network);
	});

	it('un cache en panne ne bloque pas le téléchargement', async () => {
		const broken: CacheBackend = {
			open: async () => {
				throw new Error('quota');
			}
		};
		const network = vi.fn(async () => new Response('glb'));
		const cachedFetch = createCachedFetch(broken, network as unknown as typeof fetch);
		expect(await (await cachedFetch(CLIP)).text()).toBe('glb');
	});
});
