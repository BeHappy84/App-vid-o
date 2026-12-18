/**
 * Audit d'accessibilité automatique des écrans patient et kiné (tâche A4).
 *
 * - axe-core (règles WCAG 2.0/2.1/2.2 A et AA + bonnes pratiques) sur chaque écran ;
 * - espace patient : cibles tactiles < 48 px (règle du projet) et débordement à 320 px de large
 *   (WCAG 1.4.10, équivalent d'un zoom à 400 %).
 * Ne remplace PAS l'essai avec un vrai lecteur d'écran (TalkBack, VoiceOver, NVDA) : voir
 * docs/AUDIT_ACCESSIBILITE.md.
 *
 * Prérequis : PocketBase lancé avec le build (`npm run build`) et le seed ; Playwright et
 * axe-core installés à part (`npm i --no-save playwright axe-core` puis
 * `npx playwright install chromium` : ce ne sont PAS des dépendances du projet).
 * Lancement : cd web && node scripts/a11y-audit.mjs [http://127.0.0.1:8090] [--dark]
 * Code de sortie 1 s'il reste un défaut.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const args = process.argv.slice(2);
const B = args.find((a) => !a.startsWith('--')) ?? 'http://127.0.0.1:8090';
// Mode sombre (B1b) : `--dark` rejoue tout l'audit avec le téléphone réglé en sombre.
const colorScheme = args.includes('--dark') ? 'dark' : 'light';

/**
 * Contexte de navigateur dont l'app suit le réglage clair / sombre émulé : depuis la fusion du
 * 18/12/2026, l'app est sombre par défaut (charte « Club ») ; le réglage « Automatique » est
 * donc posé avant le chargement, pour que l'audit clair voie bien le thème clair.
 */
async function themedContext(browser, options) {
	const context = await browser.newContext(options);
	await context.addInitScript(() => localStorage.setItem('kinesuivi:theme', 'auto'));
	return context;
}
const results = [];
async function audit(page, name, { targets = false } = {}) {
	await page.waitForTimeout(600);
	await page.addScriptTag({ content: AXE });
	const r = await page.evaluate(async () => {
		const res = await window.axe.run(document, {
			runOnly: {
				type: 'tag',
				values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']
			}
		});
		return res.violations.map((v) => ({
			id: v.id,
			impact: v.impact,
			help: v.help,
			n: v.nodes.length,
			nodes: v.nodes
				.slice(0, 4)
				.map(
					(x) =>
						x.target.join(' ') + ' :: ' + (x.failureSummary || '').split('\n').slice(1, 2).join('')
				)
		}));
	});
	let small = [];
	if (targets) {
		small = await page.evaluate(() => {
			const out = [];
			for (const el of document.querySelectorAll(
				'a[href], button, input, select, textarea, summary, [role=button], label:has(input[type=radio]), label:has(input[type=checkbox])'
			)) {
				if (el.closest('[hidden], [aria-hidden=true]')) continue;
				const input = el.matches('input[type=radio], input[type=checkbox]');
				if (input && el.closest('label')) continue; // la cible est le label
				const r = el.getBoundingClientRect();
				if (r.width === 0 || r.height === 0) continue;
				const style = getComputedStyle(el);
				if (style.visibility === 'hidden' || style.display === 'none') continue;
				// Lien dans une phrase : exception WCAG 2.5.8 (inline).
				if (el.tagName === 'A' && style.display === 'inline') continue;
				if (r.height < 48 || r.width < 48)
					out.push(
						`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className ? '.' + String(el.className).split(' ')[0] : ''} « ${(el.innerText || el.getAttribute('aria-label') || el.value || '').trim().slice(0, 40)} » ${Math.round(r.width)}×${Math.round(r.height)}`
					);
			}
			return out;
		});
	}
	// Mise en page à 320 px (WCAG 1.4.10) : pages patient seulement.
	let overflow = false;
	if (targets) {
		const width = page.viewportSize().width;
		await page.setViewportSize({ width: 320, height: 640 });
		await page.waitForTimeout(300);
		overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
		await page.setViewportSize({ width, height: 844 });
	}
	results.push({ name, violations: r, small, overflow });
	console.log(
		`\n=== ${name} : ${r.length} règle(s) en défaut${targets ? `, ${small.length} cible(s) < 48 px${overflow ? ', DÉBORDE à 320 px' : ''}` : ''}`
	);
	for (const v of r) {
		console.log(`  [${v.impact}] ${v.id} (${v.n}) ${v.help}`);
		for (const n of v.nodes) console.log('     - ' + n);
	}
	for (const s of small.slice(0, 15)) console.log('  cible: ' + s);
}
(async () => {
	const browser = await chromium.launch();
	// ---------- Patient (téléphone) ----------
	const p = await (
		await themedContext(browser, {
			viewport: { width: 390, height: 844 },
			timezoneId: 'Europe/Paris',
			locale: 'fr-FR',
			colorScheme
		})
	).newPage();
	await p.goto(B + '/login');
	await audit(p, 'Connexion (téléphone)', { targets: true });
	await p.goto(B + '/activer');
	await audit(p, 'Activation du compte (téléphone)', { targets: true });
	await p.goto(B + '/login');
	await p.fill('#email', 'leo');
	await p.fill('#password', 'demo-kinesuivi');
	await p.click('button[type=submit]');
	await p.waitForURL(/\/patient/);
	await p.getByRole('heading', { name: /Bonjour/ }).waitFor();
	await audit(p, 'Patient — accueil', { targets: true });
	await p.goto(B + '/patient/historique');
	await p.waitForTimeout(800);
	await audit(p, 'Patient — historique', { targets: true });
	await p.goto(B + '/patient/rappels');
	await audit(p, 'Patient — rappels', { targets: true });
	await p.goto(B + '/patient/seance');
	await p.getByRole('radio', { name: '2 sur 10', exact: true }).waitFor();
	await audit(p, 'Patient — séance : douleur avant', { targets: true });
	await p.getByRole('radio', { name: '2 sur 10', exact: true }).click();
	await p.getByRole('button', { name: 'Commencer les exercices' }).click();
	await p.waitForTimeout(1500);
	await audit(p, 'Patient — séance : exercice', { targets: true });
	for (let i = 0; i < 8; i++) {
		if (await p.getByText('Fin de séance').isVisible()) break;
		const next = p.getByRole('button', { name: /Exercice suivant|Terminer la séance/ }).first();
		if (await next.isVisible()) {
			await next.click();
			continue;
		}
		await p.getByRole('button', { name: /Fait$/ }).first().click();
		await p.waitForTimeout(300);
	}
	await p.getByText('Fin de séance').waitFor();
	await audit(p, 'Patient — séance : fin', { targets: true });
	// Rose : pause
	const r = await (
		await themedContext(browser, {
			viewport: { width: 390, height: 844 },
			timezoneId: 'Europe/Paris',
			locale: 'fr-FR',
			colorScheme
		})
	).newPage();
	await r.goto(B + '/login');
	await r.fill('#email', 'rose');
	await r.fill('#password', 'demo-kinesuivi');
	await r.click('button[type=submit]');
	await r.waitForURL(/\/patient/);
	await r.getByRole('heading', { name: /Bonjour/ }).waitFor();
	await audit(r, 'Patient — accueil en pause (Rose)', { targets: true });
	// ---------- Kiné (tablette) ----------
	const k = await (
		await themedContext(browser, {
			viewport: { width: 1024, height: 1366 },
			timezoneId: 'Europe/Paris',
			locale: 'fr-FR',
			colorScheme
		})
	).newPage();
	await k.goto(B + '/login');
	await k.fill('#email', 'camille.kine@exemple.test');
	await k.fill('#password', 'demo-kinesuivi');
	await k.click('button[type=submit]');
	await k.waitForURL(/\/kine/);
	const pages = [
		['Kiné — tableau de bord', '/kine'],
		['Kiné — page introuvable (404)', '/kine/patients'],
		['Kiné — nouveau patient', '/kine/patients/new'],
		['Kiné — fiche patient (Léo)', '/kine/patients/seedpati0000001'],
		['Kiné — modifier patient', '/kine/patients/seedpati0000001/edit'],
		['Kiné — programme (éditeur)', '/kine/programs/seedprog0000001'],
		['Kiné — nouveau programme', '/kine/programs/new?patient=seedpati0000001'],
		['Kiné — bibliothèque', '/kine/library'],
		['Kiné — programmes modèles', '/kine/modeles'],
		['Kiné — aperçu d’un modèle', '/kine/modeles/seedtmpl0000001?patient=seedpati0000002'],
		[
			'Kiné — programme depuis un modèle',
			'/kine/programs/new?patient=seedpati0000002&modele=seedtmpl0000003'
		],
		['Kiné — fiche exercice', '/kine/library/seedexer0000001'],
		['Kiné — nouvel exercice', '/kine/library/new'],
		['Kiné — impression programme', '/kine/patients/seedpati0000001/imprimer/programme'],
		['Kiné — rapport imprimable', '/kine/patients/seedpati0000001/imprimer/rapport']
	];
	for (const [name, url] of pages) {
		await k.goto(B + url);
		await k.waitForTimeout(1200);
		await audit(k, name);
	}
	const failed = results.filter((r) => r.violations.length > 0 || r.small.length > 0 || r.overflow);
	console.log(`\n${results.length} écrans audités, ${failed.length} avec des défauts.`);
	process.exitCode = failed.length > 0 ? 1 : 0;
	await browser.close();
})().catch((e) => {
	console.error(e);
	process.exit(1);
});
