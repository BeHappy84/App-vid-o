/**
 * Cahier de relecture des exercices (tâche B4) → `docs/relecture/` (index.html + une page par
 * région + images). Les images sont capturées dans le VRAI lecteur 3D : pour chaque fiche
 * animée, face et profil, au départ et au moment clé (même moment que la vignette).
 *
 * Prérequis (comme make-thumbnails.mjs) : PocketBase lancé avec le build et le seed ;
 * Playwright installé à part (ce n'est PAS une dépendance du projet).
 * Lancement : cd web && node scripts/make-review-sheet.mjs [http://127.0.0.1:8090] [--text-only]
 * --text-only : régénère seulement les pages (après une correction de texte), sans capture ;
 * les images déjà présentes sont reprises.
 * --only=<slug>,<slug> : capture seulement ces fiches (clips modifiés), pages refaites en entier.
 */
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXERCISE_LIBRARY } from '../../scripts/exercise-library.js';
import { buildClip } from '../src/lib/viewer/clip-builder.ts';
import { EXERCISE_CLIPS } from '../src/lib/viewer/exercise-clips.ts';
import {
	REVIEW_SHOTS,
	buildIndexPage,
	buildRegionPage,
	groupByRegion,
	regionFileName,
	shotFileName
} from '../src/lib/review-sheet.ts';

const args = process.argv.slice(2);
const base = args.find((a) => !a.startsWith('--')) ?? 'http://127.0.0.1:8090';
const textOnly = args.includes('--text-only');
const only = args
	.find((a) => a.startsWith('--only='))
	?.slice('--only='.length)
	.split(',')
	.filter(Boolean);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const clipsDir = resolve(root, 'assets-3d/exercices');
const outDir = resolve(root, 'docs/relecture');
mkdirSync(resolve(outDir, 'images'), { recursive: true });

/** Moment clé : l'image où le corps s'éloigne le plus de la pose de départ. */
function peakTime(slug) {
	const spec = EXERCISE_CLIPS.find((c) => c.slug === slug);
	if (!spec) return 1;
	const { samples } = buildClip(spec);
	const first = samples[0].positions;
	let best = { time: 1, score: -1 };
	for (const s of samples) {
		let score = 0;
		for (const [bone, pos] of s.positions) score += pos.distanceTo(first.get(bone));
		if (score > best.score) best = { time: s.time, score };
	}
	return best.time;
}

const sid = (n) => ('seedexer' + String(n).padStart(7, '0')).slice(0, 15);
const animated = EXERCISE_LIBRARY.filter((ex) => existsSync(resolve(clipsDir, `${ex.slug}.glb`)));

if (!textOnly) {
	const { chromium } = createRequire(import.meta.url)('playwright');
	const browser = await chromium.launch();
	const page = await browser.newPage({
		viewport: { width: 560, height: 900 },
		deviceScaleFactor: 1,
		colorScheme: 'light'
	});
	// Images de l'app en thème clair : réglage « Automatique » (l'app est sombre par défaut).
	await page.addInitScript(() => localStorage.setItem('kinesuivi:theme', 'auto'));
	await page.goto(`${base}/login`);
	await page.fill('#email', 'camille.kine@exemple.test');
	await page.fill('#password', process.env.SEED_PASSWORD ?? 'demo-kinesuivi');
	await page.click('button[type=submit]');
	await page.waitForURL(/kine/);

	const shoot = async (slug, view, moment) => {
		await page.getByRole('group', { name: 'Vue' }).getByRole('button', { name: view }).click();
		await page.waitForTimeout(900); // fin du déplacement de la caméra
		const stage = page.locator('.stage').first();
		await stage.scrollIntoViewIfNeeded();
		const box = await stage.boundingBox();
		const scrollY = await page.evaluate(() => window.scrollY);
		const side = Math.min(box.width, box.height);
		await page.screenshot({
			path: resolve(outDir, shotFileName(slug, view, moment)),
			type: 'jpeg',
			quality: 70,
			fullPage: true,
			scale: 'css',
			clip: {
				x: box.x + (box.width - side) / 2,
				y: scrollY + box.y + (box.height - side) / 2,
				width: side,
				height: side
			}
		});
	};

	for (const ex of animated) {
		if (only && !only.includes(ex.slug)) continue;
		const index = EXERCISE_LIBRARY.indexOf(ex);
		const peak = peakTime(ex.slug);
		await page.goto(`${base}/kine/library/${sid(index + 1)}`);
		const play = page.getByRole('button', { name: /^(Pause|Lecture) de l/ });
		await page.getByRole('button', { name: /^Pause/ }).waitFor();
		// Départ : on arrête l'animation dès qu'elle démarre (quelques centièmes de seconde).
		await play.click();
		await shoot(ex.slug, 'Face', 'depart');
		await shoot(ex.slug, 'Profil', 'depart');
		// Moment clé : on relance, on attend le moment clé, puis on arrête.
		await play.click();
		await page.waitForTimeout(peak * 1000);
		await play.click();
		await shoot(ex.slug, 'Face', 'cle');
		await shoot(ex.slug, 'Profil', 'cle');
		console.log(`✔ ${ex.slug}`);
	}
	await browser.close();
}

// Pages : une par région, plus le sommaire. Une fiche n'a des images que si elles existent.
const shots = new Map();
for (const ex of EXERCISE_LIBRARY) {
	const list = REVIEW_SHOTS.map((s) => ({
		caption: s.caption,
		file: shotFileName(ex.slug, s.view, s.moment)
	})).filter((s) => existsSync(resolve(outDir, s.file)));
	if (list.length) shots.set(ex.slug, list);
}
const regions = groupByRegion(EXERCISE_LIBRARY);
const today = new Date().toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
for (const region of regions) {
	writeFileSync(
		resolve(outDir, regionFileName(region.area)),
		buildRegionPage(region, regions, shots, today)
	);
}
writeFileSync(resolve(outDir, 'index.html'), buildIndexPage(regions, shots, today));
console.log(
	`Cahier écrit dans ${outDir} (${regions.length} régions, ${shots.size} fiches animées).`
);
