/**
 * Contrôle à l'image d'un clip (C6, D3c) : N images réparties sur une boucle (variable N, 6 par
 * défaut), dans le VRAI lecteur 3D, pour chaque vue demandée. PocketBase lancé avec le build et
 * le seed ; Playwright installé à part (pas une dépendance du projet).
 * Lancement : cd web && node scripts/clip-frames.mjs <dossier> Profil,Face <slug> [<slug>…]
 * Images : <dossier>/<slug>-<vue>-<i>.png (à mettre côte à côte pour juger le geste).
 */
import { createRequire } from 'node:module';
import { EXERCISE_LIBRARY } from '../../scripts/exercise-library.js';
import { EXERCISE_CLIPS } from '../src/lib/viewer/exercise-clips.ts';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, views, ...slugs] = process.argv.slice(2);
const sid = (n) => ('seedexer' + String(n).padStart(7, '0')).slice(0, 15);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 560, height: 900 }, deviceScaleFactor: 1 });
await page.addInitScript(() => localStorage.setItem('kinesuivi:splash', 'off'));
await page.goto('http://127.0.0.1:8090/login');
await page.fill('#email', 'camille.kine@exemple.test');
await page.fill('#password', process.env.SEED_PASSWORD ?? 'demo-kinesuivi');
await page.click('button[type=submit]');
await page.waitForURL(/kine/);
for (const slug of slugs) {
	const ex = EXERCISE_LIBRARY.find((e) => e.slug === slug);
	const dur = EXERCISE_CLIPS.find((c) => c.slug === slug).duration;
	await page.goto(`http://127.0.0.1:8090/kine/library/${sid(EXERCISE_LIBRARY.indexOf(ex) + 1)}`);
	const play = page.getByRole('button', { name: /^(Pause|Lecture) de l/ });
	await page.getByRole('button', { name: /^Pause/ }).waitFor();
	for (const view of views.split(',')) {
		await page.getByRole('group', { name: 'Vue' }).getByRole('button', { name: view }).click();
		await page.waitForTimeout(900);
		const stage = page.locator('.stage').first();
		await stage.scrollIntoViewIfNeeded();
		const n = Number(process.env.N ?? 6);
		for (let i = 0; i < n; i++) {
			// Photo, puis lecture pendant 1/N de boucle et pause.
			await page.waitForTimeout(50);
			await stage.screenshot({ path: `${out}/${slug}-${view}-${i}.png` });
			await play.click();
			await page.waitForTimeout((dur * 1000) / n);
			await play.click();
		}
	}
	console.log('ok', slug);
}
await browser.close();
