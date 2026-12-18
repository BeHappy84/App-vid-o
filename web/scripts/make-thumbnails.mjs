/**
 * Vignettes des exercices de démo, capturées dans le VRAI lecteur 3D (même rendu que l'app).
 *
 * Outil ponctuel, pas nécessaire au quotidien : les vignettes produites sont commitées dans
 * `assets-3d/exercices/<slug>.jpg` et le seed les envoie dans PocketBase.
 *
 * Prérequis : PocketBase lancé avec le build (`npm run build`) et le seed ; Playwright
 * installé à part (`npx playwright install chromium`, ce n'est PAS une dépendance du projet).
 * Lancement : cd web && node scripts/make-thumbnails.mjs [http://127.0.0.1:8090] [--all|--floor]
 * Par défaut, seules les vignettes manquantes sont créées (--all : toutes ; --floor : celles
 * des exercices au sol, tronc horizontal, dont la vue de départ a changé avec A3) ; les fiches
 * sans animation (pas de .glb) sont ignorées. Toujours en thème clair (images de l'app).
 */
import { createRequire } from 'node:module';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXERCISE_LIBRARY } from '../../scripts/exercise-library.js';
import { buildClip } from '../src/lib/viewer/clip-builder.ts';
import { EXERCISE_CLIPS } from '../src/lib/viewer/exercise-clips.ts';
import { bodyYaw } from '../src/lib/viewer/views.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2);
const base = args.find((a) => !a.startsWith('--')) ?? 'http://127.0.0.1:8090';
const all = args.includes('--all');
const floorOnly = args.includes('--floor');
const outDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../assets-3d/exercices');
mkdirSync(outDir, { recursive: true });

/**
 * Moment le plus parlant de chaque répétition (secondes depuis le début du clip). Pour les
 * clips absents de cette liste : l'image où le corps s'éloigne le plus de la pose de départ.
 */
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

function peakTime(slug) {
	if (PEAK[slug] !== undefined) return PEAK[slug];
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

/** Exercice au sol : tronc horizontal à la pose de départ (même calcul que le lecteur). */
function isFloorExercise(slug) {
	const spec = EXERCISE_CLIPS.find((c) => c.slug === slug);
	if (!spec) return false;
	const first = buildClip(spec).samples[0].positions;
	const pelvis = first.get('pelvis');
	const head = first.get('head');
	return Boolean(pelvis && head && bodyYaw(pelvis.toArray(), head.toArray()) !== 0);
}

const sid = (n) => ('seedexer' + String(n).padStart(7, '0')).slice(0, 15);
const browser = await chromium.launch();
const page = await browser.newPage({
	viewport: { width: 560, height: 900 },
	deviceScaleFactor: 1,
	colorScheme: 'light'
});
await page.goto(`${base}/login`);
await page.fill('#email', 'camille.kine@exemple.test');
await page.fill('#password', process.env.SEED_PASSWORD ?? 'demo-kinesuivi');
await page.click('button[type=submit]');
await page.waitForURL(/kine/);

for (const [i, ex] of EXERCISE_LIBRARY.entries()) {
	if (!existsSync(resolve(outDir, `${ex.slug}.glb`))) continue;
	if (floorOnly) {
		if (!isFloorExercise(ex.slug)) continue;
	} else if (!all && existsSync(resolve(outDir, `${ex.slug}.jpg`))) continue;
	// Calculé avant de charger la page : le clip démarre dès que le lecteur est prêt.
	const peak = peakTime(ex.slug);
	await page.goto(`${base}/kine/library/${sid(i + 1)}`);
	const stage = page.locator('.stage').first();
	// Le bouton « Pause » apparaît quand le clip est chargé et joue.
	const pause = page.getByRole('button', { name: /^Pause/ });
	await pause.waitFor();
	await page.waitForTimeout(peak * 1000);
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
