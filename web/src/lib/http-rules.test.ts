/** Compression et cache des réponses (pb/pb_hooks/lib/http-rules.js, tâche A5). */
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

interface Rules {
	shouldCompress(path: string): boolean;
	cacheControl(path: string): string | null;
}

const rules = createRequire(import.meta.url)('../../../pb/pb_hooks/lib/http-rules.js') as Rules;

describe('compression gzip', () => {
	it('compresse l’app et l’API', () => {
		for (const p of [
			'/',
			'/login',
			'/_app/immutable/chunks/a1b2.js',
			'/_app/immutable/assets/0.css'
		]) {
			expect(rules.shouldCompress(p)).toBe(true);
		}
		expect(rules.shouldCompress('/api/collections/sessions/records')).toBe(true);
	});

	it('ne touche ni aux fichiers envoyés (lecture par morceaux), ni au temps réel, ni aux images', () => {
		expect(rules.shouldCompress('/api/files/pbc_1/rec/clip.glb')).toBe(false);
		expect(rules.shouldCompress('/api/files/pbc_1/rec/vignette.jpg')).toBe(false);
		expect(rules.shouldCompress('/api/realtime')).toBe(false);
		expect(rules.shouldCompress('/icons/icon-512.png')).toBe(false);
		expect(rules.shouldCompress('/3d/avatar.glb')).toBe(false);
	});
});

describe('cache du navigateur', () => {
	it('fichiers à empreinte : un an ; page et service worker : toujours revérifiés', () => {
		expect(rules.cacheControl('/_app/immutable/chunks/a1b2.js')).toBe(
			'public, max-age=31536000, immutable'
		);
		expect(rules.cacheControl('/')).toBe('no-cache');
		expect(rules.cacheControl('/patient/seance')).toBe('no-cache');
		expect(rules.cacheControl('/sw.js')).toBe('no-cache');
		expect(rules.cacheControl('/_app/version.json')).toBe('no-cache');
	});

	it('mise à jour de l’app native : paquet gardé longtemps, manifeste toujours revérifié', () => {
		expect(rules.cacheControl('/app-update/bundle-20261218153012-abc1234.zip')).toBe(
			'public, max-age=31536000, immutable'
		);
		expect(rules.cacheControl('/app-update/manifest.json')).toBe('no-cache');
		expect(rules.cacheControl('/app-update/bundle-latest.zip')).toBe('no-cache');
		expect(rules.shouldCompress('/app-update/bundle-20261218153012-abc1234.zip')).toBe(false);
	});

	it('API et admin : on n’impose rien', () => {
		expect(rules.cacheControl('/api/collections/sessions/records')).toBeNull();
		expect(rules.cacheControl('/api/files/x/y/z.glb')).toBeNull();
		expect(rules.cacheControl('/_/')).toBeNull();
	});
});
