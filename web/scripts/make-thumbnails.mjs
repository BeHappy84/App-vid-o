/**
 * Vignettes des exercices de démo, capturées dans le VRAI lecteur 3D (même rendu que l'app).
 *
 * Outil ponctuel, pas nécessaire au quotidien : les vignettes produites sont commitées dans
 * `assets-3d/exercices/<slug>.jpg` et le seed les envoie dans PocketBase.
 *
 * Prérequis : PocketBase lancé avec le build (`npm run build`) et le seed ; Playwright
 * installé à part (`npx playwright install chromium`, ce n'est PAS une dépendance du projet).
 * Lancement : cd web && node scripts/make-thumbnails.mjs [http://127.0.0.1:8090]
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXERCISE_LIBRARY } from '../../scripts/exercise-library.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] ?? 'http://127.0.0.1:8090';
const outDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../assets-3d/exercices');
mkdirSync(outDir, { recursive: true });

/** Moment le plus parlant de chaque répétition (secondes depuis le début du clip). */
const PEAK = {
	'pont-fessier': 2,
	'assis-debout-chaise': 0.9,
	'elevation-jambe-tendue': 1.6,
	'flexion-extension-genou-assis': 2,
	'rotation-externe-epaule-elastique': 1.5,
	'contraction-statique-quadriceps': 1.5,
	'glissement-talon': 1.8,
	'elevation-talons-debout': 1.2,
	'equilibre-unipodal': 2,
	'abduction-hanche-couche-cote': 1.8,
	'quadrupedie-bras-jambe-opposes': 1.6,
	'dos-rond-dos-creux': 1.5,
	'pendulaire-epaule': 0.6,
	'rentree-menton': 1.4,
	'etirement-mollet-mur': 2
};

const sid = (n) => ('seedexer' + String(n).padStart(7, '0')).slice(0, 15);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 560, height: 900 }, deviceScaleFactor: 1 });
await page.goto(`${base}/login`);
await page.fill('#email', 'camille.kine@exemple.test');
await page.fill('#password', process.env.SEED_PASSWORD ?? 'demo-kinesuivi');
await page.click('button[type=submit]');
await page.waitForURL(/kine/);

for (const [i, ex] of EXERCISE_LIBRARY.entries()) {
	await page.goto(`${base}/kine/library/${sid(i + 1)}`);
	const stage = page.locator('.stage').first();
	// Le bouton « Mettre en pause » apparaît quand le clip est chargé et joue.
	const pause = page.getByRole('button', { name: 'Mettre en pause' });
	await pause.waitFor();
	await page.waitForTimeout((PEAK[ex.slug] ?? 1) * 1000);
	await pause.click();
	await stage.scrollIntoViewIfNeeded();
	const box = await stage.boundingBox();
	const scrollY = await page.evaluate(() => window.scrollY);
	const side = Math.min(box.width, box.height);
	await page.screenshot({
		path: resolve(outDir, `${ex.slug}.jpg`),
		type: 'jpeg',
		quality: 82,
		fullPage: true,
		clip: {
			x: box.x + (box.width - side) / 2,
			y: scrollY + box.y + (box.height - side) / 2,
			width: side,
			height: side
		}
	});
	console.log(`✔ ${ex.slug}.jpg`);
}
await browser.close();
