/**
 * Vignettes des exercices de démo, capturées dans le VRAI lecteur 3D (même rendu que l'app).
 *
 * Outil ponctuel, pas nécessaire au quotidien : les vignettes produites sont commitées dans
 * `assets-3d/exercices/<slug>.jpg` et le seed les envoie dans PocketBase.
 *
 * Prérequis : PocketBase lancé avec le build (`npm run build`) et le seed ; Playwright
 * installé à part (`npx playwright install chromium`, ce n'est PAS une dépendance du projet).
 * Lancement : cd web && node scripts/make-thumbnails.mjs [http://127.0.0.1:8090] [--all|--floor]
 * Par défaut, seules les vignettes manquantes (ou plus anciennes que leur clip Blender) sont
 * créées (--all : toutes ; --floor : celles des exercices au sol, tronc horizontal, dont la vue
 * de départ a changé avec A3) ; les fiches sans animation (pas de .glb) sont ignorées. Toujours
 * en thème clair (images de l'app). Un clip fait dans Blender (assets-3d/exercices-blender/)
 * passe avant le clip généré (exercise-assets.js) : le seed doit avoir été relancé pour que
 * l'app le montre.
 */
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { animationFile, GENERATED_DIR } from '../../scripts/exercise-assets.js';
import { EXERCISE_LIBRARY } from '../../scripts/exercise-library.js';
import { prepareClip } from '../src/lib/viewer/clip.ts';
import { buildClip } from '../src/lib/viewer/clip-builder.ts';
import { EXERCISE_CLIPS } from '../src/lib/viewer/exercise-clips.ts';
import { createBones } from '../src/lib/viewer/mannequin.ts';
import { bodyYaw } from '../src/lib/viewer/views.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2);
const base = args.find((a) => !a.startsWith('--')) ?? 'http://127.0.0.1:8090';
const all = args.includes('--all');
const floorOnly = args.includes('--floor');
const outDir = GENERATED_DIR;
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

/** Image où le corps s'éloigne le plus de sa pose de départ, lue dans un fichier .glb. */
async function peakTimeFromFile(path) {
	const buf = readFileSync(path);
	const gltf = await new GLTFLoader().parseAsync(
		buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
		''
	);
	const bones = createBones();
	const root = bones.get('root');
	const { clip } = prepareClip(gltf.animations, gltf.scene, bones);
	const mixer = new THREE.AnimationMixer(root);
	mixer.clipAction(clip).play();
	const positions = () => {
		root.updateMatrixWorld(true);
		return [...bones.values()].map((b) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld));
	};
	mixer.setTime(0);
	const first = positions();
	let best = { time: clip.duration / 2, score: -1 };
	for (let time = 0; time < clip.duration; time += 1 / 30) {
		mixer.setTime(time);
		const score = positions().reduce((sum, p, i) => sum + p.distanceTo(first[i]), 0);
		if (score > best.score) best = { time, score };
	}
	return best.time;
}

/** Moment de la vignette : réglé à la main, sinon calculé sur le clip utilisé. */
async function peakTime(slug, animation) {
	if (animation.source === 'blender') return peakTimeFromFile(animation.path);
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
// Images de l'app en thème clair : réglage « Automatique » (l'app est sombre par défaut).
await page.addInitScript(() => localStorage.setItem('kinesuivi:theme', 'auto'));
// Zone 3D carrée pendant la capture (4:5 dans l'app) : la caméra cadre alors le corps entier
// dans le carré de la vignette, au lieu d'un carré découpé au milieu (pieds et tête coupés).
// Le bandeau « Prototype » (collant en haut de page) est masqué : il recouvrirait l'image.
await page.addInitScript(() => {
	document.addEventListener('DOMContentLoaded', () => {
		const style = document.createElement('style');
		style.textContent =
			'.stage { aspect-ratio: 1 / 1 !important; max-height: none !important; } .banner { display: none !important; }';
		document.head.append(style);
	});
});
await page.goto(`${base}/login`);
await page.fill('#email', 'camille.kine@exemple.test');
await page.fill('#password', process.env.SEED_PASSWORD ?? 'demo-kinesuivi');
await page.click('button[type=submit]');
await page.waitForURL(/kine/);

for (const [i, ex] of EXERCISE_LIBRARY.entries()) {
	const animation = animationFile(ex.slug);
	if (!animation) continue;
	const jpg = resolve(outDir, `${ex.slug}.jpg`);
	// Clip Blender plus récent que sa vignette : elle est refaite. (Pas pour les clips générés :
	// make:clips les réécrit tous, même inchangés.)
	const upToDate =
		existsSync(jpg) &&
		(animation.source === 'generated' || statSync(jpg).mtimeMs >= statSync(animation.path).mtimeMs);
	if (floorOnly) {
		if (!isFloorExercise(ex.slug)) continue;
	} else if (!all && upToDate) continue;
	// Calculé avant de charger la page : le clip démarre dès que le lecteur est prêt.
	const peak = await peakTime(ex.slug, animation);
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
