import { describe, expect, it } from 'vitest';
import {
	compareVersions,
	decideUpdate,
	describeDecision,
	isSessionPath,
	parseManifest,
	updateUrl,
	type UpdateInput,
	type UpdateManifest
} from './app-update.ts';

const V1 = '20261218100000-aaaaaaa';
const V2 = '20261218153012-abc1234';
const SIG = 'A'.repeat(512);

function manifest(over: Partial<UpdateManifest> = {}): UpdateManifest {
	const version = over.version ?? V2;
	return {
		format: 1,
		version,
		minNativeVersion: 2,
		file: `bundle-${version}.zip`,
		size: 5_000_000,
		checksum: 'a'.repeat(64),
		signature: SIG,
		...over
	};
}

function input(over: Partial<UpdateInput> = {}): UpdateInput {
	return {
		signedApp: true,
		running: V1,
		nativeVersion: 2,
		manifest: manifest(),
		downloaded: [],
		blocked: [],
		next: null,
		inSession: false,
		...over
	};
}

describe('compareVersions', () => {
	it('compare par la date du commit', () => {
		expect(compareVersions(V1, V2)).toBe(-1);
		expect(compareVersions(V2, V1)).toBe(1);
		expect(compareVersions(V2, V2)).toBe(0);
	});
	it('même date, autre commit, ou version « dev » : on ne tranche pas', () => {
		expect(compareVersions('20261218100000-bbbbbbb', V1)).toBeNull();
		expect(compareVersions('dev', V1)).toBeNull();
		expect(compareVersions(V1, '2026-12-18')).toBeNull();
	});
});

describe('parseManifest', () => {
	it('accepte un manifeste complet', () => {
		expect(parseManifest({ ...manifest(), commit: 'abc', extra: 1 })).toEqual({
			...manifest(),
			commit: 'abc'
		});
	});
	it('refuse un manifeste SANS signature (ou signature trop courte)', () => {
		const { signature: _drop, ...unsigned } = manifest();
		expect(parseManifest(unsigned)).toBeNull();
		expect(parseManifest({ ...manifest(), signature: '' })).toBeNull();
		expect(parseManifest({ ...manifest(), signature: 'abc=' })).toBeNull();
	});
	it('refuse un champ suspect', () => {
		expect(parseManifest(null)).toBeNull();
		expect(parseManifest('<!doctype html>')).toBeNull(); // page de l'app renvoyée à la place
		expect(parseManifest({ ...manifest(), format: 2 })).toBeNull();
		expect(parseManifest({ ...manifest(), version: 'dev' })).toBeNull();
		expect(parseManifest({ ...manifest(), file: '../../evil.zip' })).toBeNull();
		expect(parseManifest({ ...manifest(), file: 'https://ailleurs.test/x.zip' })).toBeNull();
		expect(parseManifest({ ...manifest(), checksum: 'xyz' })).toBeNull();
		expect(parseManifest({ ...manifest(), minNativeVersion: 0 })).toBeNull();
		expect(parseManifest({ ...manifest(), minNativeVersion: '2' })).toBeNull();
		expect(parseManifest({ ...manifest(), size: 0 })).toBeNull();
		expect(parseManifest({ ...manifest(), size: 500 * 1024 * 1024 })).toBeNull();
	});
});

describe('updateUrl', () => {
	it('construit l’adresse sur le serveur, en HTTPS seulement', () => {
		expect(updateUrl('https://kine.exemple.fr', 'manifest.json')).toBe(
			'https://kine.exemple.fr/app-update/manifest.json'
		);
		expect(updateUrl('https://kine.exemple.fr/', `bundle-${V2}.zip`)).toBe(
			`https://kine.exemple.fr/app-update/bundle-${V2}.zip`
		);
		expect(updateUrl('http://kine.exemple.fr', 'manifest.json')).toBeNull();
		expect(updateUrl('/', 'manifest.json')).toBeNull();
		expect(updateUrl('https://kine.exemple.fr', '../x.zip')).toBeNull();
	});
});

describe('isSessionPath', () => {
	it('reconnaît la séance en cours', () => {
		expect(isSessionPath('/patient/seance')).toBe(true);
		expect(isSessionPath('/patient/seance/abc')).toBe(true);
		expect(isSessionPath('/patient')).toBe(false);
		expect(isSessionPath('/patient/seances-passees')).toBe(false);
	});
});

describe('decideUpdate', () => {
	it('nouvelle version compatible : téléchargement', () => {
		expect(decideUpdate(input())).toEqual({ action: 'download', version: V2 });
	});
	it('déjà téléchargée : seulement la choisir pour le prochain démarrage', () => {
		expect(decideUpdate(input({ downloaded: [V2] }))).toEqual({ action: 'activate', version: V2 });
	});
	it('APK sans clé publique : jamais de mise à jour', () => {
		expect(decideUpdate(input({ signedApp: false }))).toEqual({
			action: 'none',
			reason: 'unsigned-app'
		});
	});
	it('jamais pendant une séance', () => {
		expect(decideUpdate(input({ inSession: true }))).toEqual({
			action: 'none',
			reason: 'in-session'
		});
	});
	it('APK trop ancienne pour cette interface (minNativeVersion)', () => {
		expect(decideUpdate(input({ nativeVersion: 1 }))).toEqual({
			action: 'none',
			reason: 'native-too-old'
		});
		expect(decideUpdate(input({ nativeVersion: Number.NaN }))).toEqual({
			action: 'none',
			reason: 'native-too-old'
		});
	});
	it('même version, version plus ancienne ou ambiguë : rien', () => {
		expect(decideUpdate(input({ running: V2 })).action).toBe('none');
		expect(decideUpdate(input({ running: V2, manifest: manifest({ version: V1 }) }))).toEqual({
			action: 'none',
			reason: 'older-version'
		});
		expect(
			decideUpdate(input({ manifest: manifest({ version: '20261218100000-bbbbbbb' }) }))
		).toEqual({ action: 'none', reason: 'older-version' });
	});
	it('paquet bloqué après un démarrage raté : jamais repris', () => {
		expect(decideUpdate(input({ blocked: [V2], downloaded: [V2] }))).toEqual({
			action: 'none',
			reason: 'blocked'
		});
	});
	it('déjà choisi pour le prochain démarrage : rien de plus', () => {
		expect(decideUpdate(input({ next: V2 }))).toEqual({ action: 'none', reason: 'already-next' });
	});
	it('interface de développement ou pas de manifeste : rien', () => {
		expect(decideUpdate(input({ running: 'dev' })).action).toBe('none');
		expect(decideUpdate(input({ manifest: null }))).toEqual({
			action: 'none',
			reason: 'no-manifest'
		});
	});
	it('chaque décision a une phrase pour l’écran', () => {
		expect(describeDecision({ action: 'download', version: V2 })).toMatch(/prochain démarrage/);
		expect(describeDecision({ action: 'none', reason: 'same-version' })).toMatch(/dernière/);
	});
});
