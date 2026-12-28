/**
 * Audit de mise en page sur téléphone et tablette (demande de Nathan du 20/12/2026 : « des
 * décalages de l'affichage et des possibilités de mouvement sur l'appli »).
 *
 * Pour chaque écran, chaque taille (téléphones 360, 390, 412, paysage, tablette), chaque thème
 * (sombre, clair) et, côté patient, avec et sans « lecture facile », il vérifie :
 * - que la page NE BOUGE PAS DE CÔTÉ : rien ne dépasse la largeur de l'écran
 *   (`scrollWidth > clientWidth`), et un défilement horizontal forcé reste à 0 ;
 * - qu'aucun élément visible ne sort de l'écran à gauche ou à droite (hors zones qui défilent
 *   exprès, comme un tableau large dans son cadre) ;
 * - que la mise en page ne saute pas pendant le chargement (CLS, « Cumulative Layout Shift »,
 *   seuil 0,1 de Google « Web Vitals ») ;
 * - que la page ne « rebondit » pas en bloc (overscroll-behavior réglé sur la page) ;
 * - que tourner le mannequin 3D au doigt ne fait pas défiler la page ;
 * - que le zoom de l'utilisateur reste permis (jamais `user-scalable=no`, WCAG 1.4.4).
 * Les téléphones sont émulés avec `isMobile` et `hasTouch` : comme un vrai téléphone, Chrome
 * dézoome alors toute la page si un élément déborde (c'est le « décalage » vu par Nathan).
 *
 * Prérequis : PocketBase lancé avec le build (`npm run build`) et le seed ; Playwright installé à
 * part (`npm i --no-save playwright` puis `npx playwright install chromium` : ce n'est PAS une
 * dépendance du projet, comme pour a11y-audit.mjs).
 * Lancement : cd web && node scripts/layout-audit.mjs [http://127.0.0.1:8090]
 *   [--quick] (une taille de téléphone, sombre seulement) [--shots=<dossier>] (captures ×2)
 * Code de sortie 1 s'il reste un défaut.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const B = args.find((a) => !a.startsWith('--')) ?? 'http://127.0.0.1:8090';
const QUICK = args.includes('--quick');
const SHOTS = args.find((a) => a.startsWith('--shots='))?.slice('--shots='.length);
const PASSWORD = process.env.SEED_PASSWORD || 'demo-kinesuivi';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

/** Seuil « bon » du CLS (web.dev/articles/cls) : au-delà, l'utilisateur voit la page sauter. */
const CLS_MAX = 0.1;

const PHONES = [
	{ name: '360x640', width: 360, height: 640 },
	{ name: '390x844', width: 390, height: 844 },
	{ name: '412x915', width: 412, height: 915 },
	{ name: 'paysage-844x390', width: 844, height: 390 }
];
const TABLET = { name: 'tablette-768x1024', width: 768, height: 1024 };
const DESKTOP = { name: 'ordinateur-1280x800', width: 1280, height: 800, desktop: true };

const PATIENT_VIEWPORTS = QUICK ? [PHONES[0]] : [...PHONES, TABLET];
const KINE_VIEWPORTS = QUICK ? [PHONES[1]] : [PHONES[0], PHONES[1], TABLET, DESKTOP];
const THEMES = QUICK ? ['dark'] : ['dark', 'light'];

const KINE_PAGES = [
	['tableau de bord', '/kine'],
	['nouveau patient', '/kine/patients/new'],
	['fiche patient', '/kine/patients/seedpati0000001'],
	['modifier patient', '/kine/patients/seedpati0000001/edit'],
	['programme', '/kine/programs/seedprog0000001'],
	['nouveau programme', '/kine/programs/new?patient=seedpati0000001'],
	['bibliothèque', '/kine/library'],
	['modèles', '/kine/modeles'],
	['aperçu modèle', '/kine/modeles/seedtmpl0000001?patient=seedpati0000002'],
	['programme depuis modèle', '/kine/programs/new?patient=seedpati0000002&modele=seedtmpl0000003'],
	['copier un programme', '/kine/programs/seedprog0000001/copier'],
	['programme copié', '/kine/programs/new?patient=seedpati0000002&copie=seedprog0000001'],
	['fiche exercice', '/kine/library/seedexer0000001'],
	['modifier exercice', '/kine/library/seedexer0000001/edit'],
	['nouvel exercice', '/kine/library/new'],
	['impression programme', '/kine/patients/seedpati0000001/imprimer/programme'],
	['rapport', '/kine/patients/seedpati0000001/imprimer/rapport'],
	// Étirements et souplesse (D17) : rubrique, routine (35e modèle : « cuisses »), fiche patient
	// avec une routine présélectionnée (34e : « hanches et fessiers »).
	['étirements', '/kine/etirements'],
	['routine', '/kine/modeles/seedtmpl0000035'],
	['fiche patient routine', '/kine/patients/seedpati0000001?routine=seedtmpl0000034'],
	// Rubrique « Tests » (D18)
	['tests', '/kine/tests']
];

/**
 * Avant tout script de la page : thème voulu, pas d'écran de lancement (il couvre la page
 * 1,85 s), lecture facile pour le compte connecté, et mesure des sauts de mise en page.
 */
function initScript({ theme, easy }) {
	try {
		localStorage.setItem('kinesuivi:theme', theme);
		sessionStorage.setItem('kinesuivi:splash', '1');
		if (easy) {
			const auth = JSON.parse(localStorage.getItem('pocketbase_auth') || 'null');
			const id = auth?.record?.id;
			if (id) localStorage.setItem('kinesuivi:easy-read:' + id, '1');
		}
	} catch {
		/* stockage indisponible : l'audit le verra */
	}
	window.__cls = 0;
	window.__shifts = [];
	try {
		new PerformanceObserver((list) => {
			for (const e of list.getEntries()) {
				if (e.hadRecentInput) continue;
				window.__cls += e.value;
				window.__shifts.push({
					value: e.value,
					nodes: (e.sources || [])
						.map((s) => s.node)
						.filter((n) => n && n.nodeType === 1)
						.map(
							(n) =>
								n.tagName.toLowerCase() +
								(n.className ? '.' + String(n.className).split(' ')[0] : '')
						)
				});
			}
		}).observe({ type: 'layout-shift', buffered: true });
	} catch {
		/* navigateur sans layout-shift */
	}
}

/** Mesures dans la page (exécutées par le navigateur). */
function measure() {
	const doc = document.documentElement;
	const vw = doc.clientWidth;
	window.scrollTo(10000, window.scrollY);
	const scrollX = window.scrollX;
	window.scrollTo(0, window.scrollY);
	const clipped = (el) => {
		// Un ancêtre qui coupe ou fait défiler son contenu horizontalement le garde dans son cadre.
		for (let p = el.parentElement; p && p !== doc && p !== document.body; p = p.parentElement) {
			const ox = getComputedStyle(p).overflowX;
			if (ox !== 'visible') return true;
		}
		return false;
	};
	const describe = (el) => {
		const id = el.id ? '#' + el.id : '';
		const cls =
			el.className && typeof el.className === 'string'
				? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
				: '';
		const text = (el.innerText || el.getAttribute('aria-label') || '')
			.trim()
			.replace(/\s+/g, ' ')
			.slice(0, 40);
		return `${el.tagName.toLowerCase()}${id}${cls}${text ? ` « ${text} »` : ''}`;
	};
	const out = [];
	for (const el of document.body.querySelectorAll('*')) {
		if (el.closest('[hidden], #ks-splash, .sr-only, svg')) continue;
		const r = el.getBoundingClientRect();
		if (r.width === 0 || r.height === 0) continue;
		const st = getComputedStyle(el);
		if (st.visibility === 'hidden' || st.display === 'none' || st.position === 'fixed') continue;
		if (r.right <= vw + 1 && r.left >= -1) continue;
		if (clipped(el)) continue;
		// On ne garde que le plus haut élément fautif (ses enfants débordent avec lui).
		const parent = el.parentElement;
		if (parent && parent !== document.body) {
			const pr = parent.getBoundingClientRect();
			if ((pr.right > vw + 1 || pr.left < -1) && !clipped(parent)) continue;
		}
		out.push(`${describe(el)} [${Math.round(r.left)} → ${Math.round(r.right)} pour ${vw}]`);
	}
	const meta = document.querySelector('meta[name=viewport]')?.getAttribute('content') ?? '';
	return {
		viewportWidth: vw,
		innerWidth: window.innerWidth,
		scrollWidth: doc.scrollWidth,
		scrollX,
		offenders: out.slice(0, 8),
		overscroll: getComputedStyle(doc).overscrollBehaviorY,
		zoomBlocked: /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?\b/.test(meta)
	};
}

const results = [];
let shotCount = 0;

async function check(page, label, vp, extra = []) {
	await page.waitForLoadState('networkidle').catch(() => {});
	await page.waitForTimeout(500);
	// Sauts de mise en page relevés AVANT d'ouvrir quoi que ce soit (ouvrir déplace la page).
	const { cls, shifts, shiftCount } = await page.evaluate(() => ({
		cls: window.__cls ?? 0,
		shifts: (window.__shifts ?? []).filter((s) => s.value > 0.01).slice(0, 4),
		shiftCount: (window.__shifts ?? []).length
	}));
	const shot =
		SHOTS && /390x844 · (sombre|clair)( · lecture facile)? · /.test(label)
			? await page.screenshot()
			: null;
	// Pire cas : tous les volets « Voir les données » ouverts (tableaux larges), puis refermés.
	const opened = await page.evaluate(() => {
		const closed = [...document.querySelectorAll('details:not([open])')];
		for (const d of closed) {
			d.dataset.auditOpened = '';
			d.open = true;
		}
		return closed.length;
	});
	if (opened) await page.waitForTimeout(150);
	const m = { ...(await page.evaluate(measure)), cls, shifts };
	if (opened) {
		await page.evaluate(() => {
			for (const d of document.querySelectorAll('details[data-audit-opened]')) {
				d.open = false;
				delete d.dataset.auditOpened;
			}
		});
		// Ouvrir puis refermer les volets par script déplace la page sans « geste » : le navigateur
		// le compterait comme un saut (vu le 21/12 en paysage, où « Comment faire » est au-dessus
		// du bouton « Série faite »). Chez le patient, c'est son toucher qui ouvre le volet, et un
		// déplacement juste après un geste n'entre pas dans le CLS. On rend donc le compteur tel
		// qu'il était avant ces manipulations de l'audit.
		await page.waitForTimeout(150);
		await page.evaluate(
			({ cls, count }) => {
				window.__cls = cls;
				window.__shifts = (window.__shifts ?? []).slice(0, count);
			},
			{ cls, count: shiftCount }
		);
	}
	const problems = [...extra];
	if (m.scrollWidth > m.viewportWidth + 1 || m.scrollX > 0)
		problems.push(
			`la page défile de côté (largeur ${m.scrollWidth} pour ${m.viewportWidth}, décalage ${m.scrollX})`
		);
	if (!vp.desktop && m.innerWidth > vp.width + 1)
		problems.push(`page dézoomée par le téléphone (fenêtre ${m.innerWidth} pour ${vp.width})`);
	for (const o of m.offenders) problems.push('hors écran : ' + o);
	if (m.cls > CLS_MAX)
		problems.push(
			`mise en page qui saute au chargement (CLS ${m.cls.toFixed(3)}) : ${m.shifts.map((s) => s.value.toFixed(3) + ' ' + s.nodes.join(',')).join(' ; ')}`
		);
	if (m.overscroll !== 'none' && !vp.desktop)
		problems.push(`rebond de la page (overscroll-behavior ${m.overscroll})`);
	if (m.zoomBlocked) problems.push('zoom de l’utilisateur bloqué (interdit : WCAG 1.4.4)');
	results.push({ label, problems });
	console.log(
		`${problems.length ? '✗' : '✓'} ${label}${problems.length ? '\n    - ' + problems.join('\n    - ') : ''}`
	);
	if (SHOTS && (shot || problems.length)) {
		const file = `${String(++shotCount).padStart(3, '0')}-${label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
		writeFileSync(join(SHOTS, file), shot ?? (await page.screenshot()));
	}
}

/**
 * Menu de la barre (20/12/2026) : ouvert, il ne doit rien faire déborder ; le focus entre dans
 * le panneau ; Échap le ferme et rend le focus au bouton.
 */
async function checkMenu(page, label, vp) {
	const button = page.getByRole('button', { name: 'Menu', exact: true });
	if (!(await button.count())) return;
	await button.click();
	await page.waitForTimeout(200);
	const state = await page.evaluate(() => {
		const b = document.querySelector('.menu-button');
		const panel = document.getElementById(b?.getAttribute('aria-controls') ?? '');
		return {
			expanded: b?.getAttribute('aria-expanded'),
			focusInside: !!panel && panel.contains(document.activeElement)
		};
	});
	const extra = [];
	if (state.expanded !== 'true') extra.push('menu : aria-expanded ne passe pas à true');
	if (!state.focusInside) extra.push('menu : le focus n’entre pas dans le panneau');
	await check(page, `${label} · menu ouvert`, vp, extra);
	await page.keyboard.press('Escape');
	await page.waitForTimeout(150);
	const after = await page.evaluate(() => {
		const b = document.querySelector('.menu-button');
		return { expanded: b?.getAttribute('aria-expanded'), focused: document.activeElement === b };
	});
	const problems = [];
	if (after.expanded !== 'false') problems.push('menu : Échap ne le ferme pas');
	if (!after.focused) problems.push('menu : le focus ne revient pas au bouton');
	results.push({ label: `${label} · menu fermé par Échap`, problems });
	console.log(
		`${problems.length ? '✗' : '✓'} ${label} · menu fermé par Échap${problems.length ? '\n    - ' + problems.join('\n    - ') : ''}`
	);
}

/** Fait tourner le mannequin au doigt : la page ne doit pas défiler pendant ce temps. */
async function dragViewer(page, label) {
	const canvas = page.locator('.stage canvas').first();
	if (!(await canvas.count())) return;
	await canvas.scrollIntoViewIfNeeded();
	const box = await canvas.boundingBox();
	if (!box) return;
	const before = await page.evaluate(() => [window.scrollX, window.scrollY]);
	const cdp = await page.context().newCDPSession(page);
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	const touch = (type, dx, dy) =>
		cdp.send('Input.dispatchTouchEvent', {
			type,
			touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y: y + dy }]
		});
	await touch('touchStart', 0, 0);
	for (let i = 1; i <= 10; i++) await touch('touchMove', i * 12, -i * 15);
	await touch('touchEnd', 0, 0);
	await page.waitForTimeout(400);
	const after = await page.evaluate(() => [window.scrollX, window.scrollY]);
	const moved = before[0] !== after[0] || before[1] !== after[1];
	const problems = moved
		? [`la page a défilé pendant qu'on tournait le mannequin (${before} → ${after})`]
		: [];
	results.push({ label: label + ' · mannequin tourné au doigt', problems });
	console.log(
		`${moved ? '✗' : '✓'} ${label} · mannequin tourné au doigt${moved ? '\n    - ' + problems[0] : ''}`
	);
}

async function newContext(browser, vp, theme, easy) {
	const context = await browser.newContext({
		viewport: { width: vp.width, height: vp.height },
		deviceScaleFactor: 2,
		isMobile: !vp.desktop,
		hasTouch: !vp.desktop,
		timezoneId: 'Europe/Paris',
		locale: 'fr-FR',
		colorScheme: theme
	});
	await context.addInitScript(initScript, { theme, easy });
	return context;
}

async function login(page, user) {
	await page.goto(B + '/login');
	await page.fill('#email', user);
	await page.fill('#password', PASSWORD);
	await page.click('button[type=submit]');
	await page.waitForURL(/\/(patient|kine)/);
}

async function patientRun(browser, vp, theme, easy) {
	const tag = `patient · ${vp.name} · ${theme === 'dark' ? 'sombre' : 'clair'}${easy ? ' · lecture facile' : ''}`;
	const context = await newContext(browser, vp, theme, easy);
	const p = await context.newPage();
	if (!easy) {
		await p.goto(B + '/login');
		await check(p, `${tag} · connexion`, vp);
		await p.goto(B + '/activer');
		await check(p, `${tag} · activation`, vp);
	}
	await login(p, 'leo');
	// Recharge : le réglage « lecture facile » est posé par le script de départ une fois connecté.
	await p.goto(B + '/patient');
	await p.getByRole('heading', { name: /Bonjour/ }).waitFor();
	await check(p, `${tag} · accueil`, vp);
	await checkMenu(p, `${tag} · accueil`, vp);
	await p.goto(B + '/patient/historique');
	await check(p, `${tag} · historique`, vp);
	await p.goto(B + '/patient/rappels');
	await check(p, `${tag} · rappels`, vp);
	// Routine d'étirement rendue disponible par le kiné (D17) : présentation puis une étape.
	await p.goto(B + '/patient/etirements/seedrout0000001');
	await p.getByRole('button', { name: 'Commencer' }).waitFor();
	await check(p, `${tag} · étirements présentation`, vp);
	await p.getByRole('button', { name: 'Commencer' }).click();
	await p
		.locator('.stage canvas')
		.first()
		.waitFor({ timeout: 15000 })
		.catch(() => {});
	await p.waitForTimeout(1500);
	await check(p, `${tag} · étirements étape`, vp);
	await p.goto(B + '/patient/seance');
	await p.getByRole('radio', { name: '2 sur 10', exact: true }).waitFor();
	await check(p, `${tag} · séance douleur`, vp);
	await p.getByRole('radio', { name: '2 sur 10', exact: true }).click();
	await p.getByRole('button', { name: 'Commencer les exercices' }).click();
	await p
		.locator('.stage canvas')
		.first()
		.waitFor({ timeout: 15000 })
		.catch(() => {});
	await p.waitForTimeout(1500);
	await check(p, `${tag} · séance exercice`, vp);
	await dragViewer(p, tag);
	for (let i = 0; i < 12; i++) {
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
	await check(p, `${tag} · séance fin`, vp);
	await context.close();
}

async function kineRun(browser, vp, theme) {
	const tag = `kiné · ${vp.name} · ${theme === 'dark' ? 'sombre' : 'clair'}`;
	const context = await newContext(browser, vp, theme, false);
	const k = await context.newPage();
	await login(k, 'camille.kine@exemple.test');
	for (const [name, url] of KINE_PAGES) {
		await k.goto(B + url);
		await check(k, `${tag} · ${name}`, vp);
		if (name === 'tableau de bord') await checkMenu(k, `${tag} · ${name}`, vp);
		if (name === 'fiche exercice') await dragViewer(k, `${tag} · ${name}`);
	}
	await context.close();
}

const browser = await chromium.launch();
try {
	for (const vp of PATIENT_VIEWPORTS)
		for (const theme of THEMES)
			for (const easy of QUICK ? [false] : [false, true])
				await patientRun(browser, vp, theme, easy);
	for (const vp of KINE_VIEWPORTS) for (const theme of THEMES) await kineRun(browser, vp, theme);
} finally {
	await browser.close();
}
const failed = results.filter((r) => r.problems.length);
console.log(`\n${results.length} vérifications, ${failed.length} en défaut.`);
process.exit(failed.length ? 1 : 0);
