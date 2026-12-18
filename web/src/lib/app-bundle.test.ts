/**
 * Paquet de mise à jour à chaud (C7) : zip écrit par scripts/make-app-bundle.mjs, version de
 * l'interface, et garde-fou « code natif changé = nouvelle APK obligatoire ».
 */
import { generateKeyPairSync, sign, verify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { VERSION_PATTERN, versionFrom } from '../../scripts/app-version.mjs';
import { makeZip, readMinNativeVersion } from '../../scripts/make-app-bundle.mjs';

/** Relit un zip (en-têtes locaux) : nom → contenu. */
function readZip(zip: Buffer): Map<string, Buffer> {
	const files = new Map<string, Buffer>();
	let at = 0;
	while (zip.readUInt32LE(at) === 0x04034b50) {
		const method = zip.readUInt16LE(at + 8);
		const size = zip.readUInt32LE(at + 18);
		const nameLength = zip.readUInt16LE(at + 26);
		const extra = zip.readUInt16LE(at + 28);
		const name = zip.subarray(at + 30, at + 30 + nameLength).toString('utf8');
		const start = at + 30 + nameLength + extra;
		const body = zip.subarray(start, start + size);
		files.set(name, method === 8 ? inflateRawSync(body) : Buffer.from(body));
		at = start + size;
	}
	return files;
}

describe('makeZip', () => {
	const entries = [
		{ name: 'index.html', data: Buffer.from('<!doctype html><p>KinéSuivi</p>'.repeat(50)) },
		{ name: '_app/immutable/a.js', data: Buffer.from('console.log(1)') },
		{ name: '3d/avatar.glb', data: Buffer.alloc(0) }
	];

	it('écrit un zip relisible, fichier par fichier', () => {
		const files = readZip(makeZip(entries));
		expect([...files.keys()]).toEqual(entries.map((e) => e.name));
		for (const e of entries) expect(files.get(e.name)?.equals(e.data)).toBe(true);
	});

	it('est reproductible (mêmes octets pour le même contenu)', () => {
		expect(makeZip(entries).equals(makeZip(entries))).toBe(true);
	});

	it('refuse un chemin qui sortirait du dossier', () => {
		expect(() => makeZip([{ name: '../evil.js', data: Buffer.from('x') }])).toThrow();
		expect(() => makeZip([{ name: '/etc/passwd', data: Buffer.from('x') }])).toThrow();
	});

	it('signature SHA256withRSA (format du plugin) vérifiable avec la clé publique', () => {
		const zip = makeZip(entries);
		const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
		const signature = sign('sha256', zip, privateKey);
		expect(verify('sha256', zip, publicKey, signature)).toBe(true);
		const tampered = Buffer.from(zip);
		tampered[40] ^= 1;
		expect(verify('sha256', tampered, publicKey, signature)).toBe(false);
	});
});

describe('version de l’interface', () => {
	it('date du commit en UTC + 7 caractères du commit', () => {
		// 18/12/2026 15:30:12 UTC
		const v = versionFrom(Date.UTC(2026, 11, 18, 15, 30, 12) / 1000, 'ABC1234def'.padEnd(40, '0'));
		expect(v).toBe('20261218153012-abc1234');
		expect(VERSION_PATTERN.test(v)).toBe(true);
	});

	it('la version du build de test est bien fixée (constante du build)', () => {
		expect(typeof __APP_VERSION__).toBe('string');
	});
});

describe('compatibilité native (native-compat.json)', () => {
	const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
		dependencies: Record<string, string>;
	};
	const compat = JSON.parse(
		readFileSync(new URL('../../native-compat.json', import.meta.url), 'utf8')
	) as { minNativeVersion: number; nativePlugins: Record<string, string> };

	it('liste exactement les paquets natifs de package.json', () => {
		const native = Object.fromEntries(
			Object.entries(pkg.dependencies).filter(([name]) =>
				/^@(capacitor|capacitor-community|capawesome)\//.test(name)
			)
		);
		// Si ce test échoue : un plugin natif a été ajouté ou mis à jour. Les APK déjà installées
		// n'ont pas ce code natif : augmente versionCode (web/android/app/build.gradle) ET
		// minNativeVersion (native-compat.json), puis recopie la liste.
		expect(compat.nativePlugins).toEqual(native);
	});

	it('l’APK construite depuis ce dépôt accepte ses propres mises à jour', () => {
		const gradle = readFileSync(new URL('../../android/app/build.gradle', import.meta.url), 'utf8');
		const versionCode = Number(/versionCode\s+(\d+)/.exec(gradle)?.[1]);
		expect(versionCode).toBeGreaterThanOrEqual(compat.minNativeVersion);
		expect(readMinNativeVersion()).toBe(compat.minNativeVersion);
	});
});
