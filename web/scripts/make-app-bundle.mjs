#!/usr/bin/env node
/**
 * Paquet de l'interface native pour la mise à jour à chaud (C7).
 *
 *   node scripts/make-app-bundle.mjs <dossier-de-sortie>
 *
 * Zippe `build-native/` (fait juste avant par `vite build --mode native`) en
 * `bundle-<version>.zip` et écrit `bundle-meta.json` (version, taille, SHA-256, version
 * minimale de l'APK). La SIGNATURE n'est pas faite ici : la clé privée ne quitte jamais le
 * VPS, c'est `deploy/server/publish-app-update.sh` qui signe et écrit le manifeste public.
 *
 * Zip écrit à la main (Node seul, sans `zip` ni Python : marche aussi sous Windows dans Git
 * Bash) et reproductible : fichiers triés, date fixe, mêmes octets pour le même build.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';
import { VERSION_PATTERN, computeAppVersion } from './app-version.mjs';

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Tous les fichiers d'un dossier (chemins relatifs avec « / »), triés.
 * @param {string} root
 * @returns {string[]}
 */
export function listFiles(root) {
	/** @type {string[]} */
	const out = [];
	const walk = (/** @type {string} */ dir) => {
		for (const name of readdirSync(dir)) {
			const full = join(dir, name);
			if (statSync(full).isDirectory()) walk(full);
			else out.push(relative(root, full).split(sep).join('/'));
		}
	};
	walk(root);
	return out.sort();
}

/**
 * Archive zip (méthode « deflate », ou « stockée » si la compression ne gagne rien).
 * @param {{ name: string, data: Buffer }[]} entries
 */
export function makeZip(entries) {
	const DOS_TIME = 0; // 00:00:00
	const DOS_DATE = (0 << 9) | (1 << 5) | 1; // 1980-01-01 : date fixe = archive reproductible
	const locals = [];
	const centrals = [];
	let offset = 0;
	for (const { name, data } of entries) {
		if (name.startsWith('/') || name.split('/').includes('..')) {
			throw new Error(`Chemin refusé dans le paquet : ${name}`);
		}
		const nameBuf = Buffer.from(name, 'utf8');
		const deflated = deflateRawSync(data, { level: 9 });
		const stored = deflated.length >= data.length;
		const body = stored ? data : deflated;
		const crc = crc32(data);
		const local = Buffer.alloc(30);
		local.writeUInt32LE(0x04034b50, 0);
		local.writeUInt16LE(20, 4); // version nécessaire
		local.writeUInt16LE(0x0800, 6); // noms en UTF-8
		local.writeUInt16LE(stored ? 0 : 8, 8);
		local.writeUInt16LE(DOS_TIME, 10);
		local.writeUInt16LE(DOS_DATE, 12);
		local.writeUInt32LE(crc, 14);
		local.writeUInt32LE(body.length, 18);
		local.writeUInt32LE(data.length, 22);
		local.writeUInt16LE(nameBuf.length, 26);
		local.writeUInt16LE(0, 28);
		const central = Buffer.alloc(46);
		central.writeUInt32LE(0x02014b50, 0);
		central.writeUInt16LE(20, 4);
		central.writeUInt16LE(20, 6);
		central.writeUInt16LE(0x0800, 8);
		central.writeUInt16LE(stored ? 0 : 8, 10);
		central.writeUInt16LE(DOS_TIME, 12);
		central.writeUInt16LE(DOS_DATE, 14);
		central.writeUInt32LE(crc, 16);
		central.writeUInt32LE(body.length, 20);
		central.writeUInt32LE(data.length, 24);
		central.writeUInt16LE(nameBuf.length, 28);
		central.writeUInt32LE(offset, 42);
		locals.push(local, nameBuf, body);
		centrals.push(central, nameBuf);
		offset += local.length + nameBuf.length + body.length;
	}
	const centralSize = centrals.reduce((n, b) => n + b.length, 0);
	if (offset > 0xffffffff || entries.length > 0xffff)
		throw new Error('Paquet trop gros pour zip32');
	const end = Buffer.alloc(22);
	end.writeUInt32LE(0x06054b50, 0);
	end.writeUInt16LE(entries.length, 8);
	end.writeUInt16LE(entries.length, 10);
	end.writeUInt32LE(centralSize, 12);
	end.writeUInt32LE(offset, 16);
	return Buffer.concat([...locals, ...centrals, end]);
}

/**
 * Version minimale de l'APK pour cette interface (web/native-compat.json).
 * @returns {number}
 */
export function readMinNativeVersion(web = WEB) {
	const compat = JSON.parse(readFileSync(join(web, 'native-compat.json'), 'utf8'));
	const min = compat.minNativeVersion;
	if (!Number.isInteger(min) || min < 1)
		throw new Error('native-compat.json : minNativeVersion invalide');
	return min;
}

function main() {
	const outDir = process.argv[2];
	if (!outDir) {
		console.error('Usage : node scripts/make-app-bundle.mjs <dossier-de-sortie>');
		process.exit(2);
	}
	const buildDir = join(WEB, 'build-native');
	const files = listFiles(buildDir);
	if (!files.includes('index.html')) {
		console.error(
			'build-native/index.html introuvable : lance d’abord « vite build --mode native ».'
		);
		process.exit(1);
	}
	const version = computeAppVersion(WEB);
	if (!VERSION_PATTERN.test(version)) {
		console.error(`Version « ${version} » : pas de paquet de mise à jour sans commit Git.`);
		process.exit(1);
	}
	// L'interface doit porter la même version que le paquet (sinon le téléphone redemanderait
	// sans fin la même mise à jour) : vérifiée dans le code construit.
	const app = readdirSync(join(buildDir, '_app'), { recursive: true })
		.filter((f) => String(f).endsWith('.js'))
		.some((f) => readFileSync(join(buildDir, '_app', String(f)), 'utf8').includes(version));
	if (!app) {
		console.error(`La version ${version} est absente de build-native : refais le build natif.`);
		process.exit(1);
	}
	const zip = makeZip(files.map((name) => ({ name, data: readFileSync(join(buildDir, name)) })));
	mkdirSync(outDir, { recursive: true });
	const file = `bundle-${version}.zip`;
	writeFileSync(join(outDir, file), zip);
	const meta = {
		format: 1,
		version,
		minNativeVersion: readMinNativeVersion(),
		file,
		size: zip.length,
		checksum: createHash('sha256').update(zip).digest('hex')
	};
	writeFileSync(join(outDir, 'bundle-meta.json'), JSON.stringify(meta, null, '\t') + '\n');
	console.log(`Paquet ${file} (${(zip.length / 1e6).toFixed(1)} Mo, ${files.length} fichiers).`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
