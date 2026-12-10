import { describe, expect, it } from 'vitest';
import { fetchGlb, GlbLoadError, isGlb } from './glb.ts';

function glbHeader(): ArrayBuffer {
	const buf = new ArrayBuffer(12);
	const view = new DataView(buf);
	view.setUint32(0, 0x46546c67, true); // « glTF »
	view.setUint32(4, 2, true);
	view.setUint32(8, 12, true);
	return buf;
}

const fakeFetch = (body: BodyInit | null, init: ResponseInit) =>
	(async () => new Response(body, init)) as unknown as typeof fetch;

async function codeOf(promise: Promise<unknown>): Promise<string> {
	try {
		await promise;
		return 'ok';
	} catch (err) {
		return err instanceof GlbLoadError ? err.code : 'other';
	}
}

describe('isGlb', () => {
	it('reconnaît un en-tête glTF 2', () => {
		expect(isGlb(glbHeader())).toBe(true);
		expect(isGlb(new TextEncoder().encode('<!doctype html><html>').buffer as ArrayBuffer)).toBe(
			false
		);
		expect(isGlb(new ArrayBuffer(4))).toBe(false);
	});
});

describe('fetchGlb', () => {
	it('renvoie le fichier quand tout va bien', async () => {
		const buf = await fetchGlb('/a.glb', fakeFetch(glbHeader(), { status: 200 }));
		expect(buf.byteLength).toBe(12);
	});

	it('404 → introuvable', async () => {
		expect(await codeOf(fetchGlb('/a.glb', fakeFetch(null, { status: 404 })))).toBe('not_found');
	});

	it('page HTML renvoyée à la place du fichier (200) → introuvable', async () => {
		const html = fakeFetch('<!doctype html>', {
			status: 200,
			headers: { 'content-type': 'text/html' }
		});
		expect(await codeOf(fetchGlb('/3d/avatar.glb', html))).toBe('not_found');
	});

	it('autre contenu → fichier invalide', async () => {
		const other = fakeFetch('pas un glb', {
			status: 200,
			headers: { 'content-type': 'application/octet-stream' }
		});
		expect(await codeOf(fetchGlb('/a.glb', other))).toBe('invalid');
	});

	it('pas de réseau → erreur réseau', async () => {
		const offline = (async () => {
			throw new TypeError('Failed to fetch');
		}) as unknown as typeof fetch;
		expect(await codeOf(fetchGlb('/a.glb', offline))).toBe('network');
	});
});
