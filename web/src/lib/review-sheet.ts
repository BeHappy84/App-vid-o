/**
 * Cahier de relecture des exercices (tâche B4, prépare N1) : pages HTML statiques, une par
 * région, avec pour chaque fiche les images de l'animation (face et profil, départ et moment
 * clé) et TOUT le texte clinique (consignes, muscles, repère de dosage, sources).
 *
 * Logique pure (testée) : le script `web/scripts/make-review-sheet.mjs` capture les images
 * dans le vrai lecteur 3D et écrit ces pages dans `docs/relecture/`. Les pages s'ouvrent sans
 * serveur (double-clic) ; les coches et remarques de Nathan restent dans son navigateur
 * (localStorage) et se copient d'un bouton pour être collées dans un message ou une issue.
 * Outil de relecture du kiné, pas une page de l'app : rien n'est envoyé nulle part.
 */
import {
	BODY_AREA_LABELS,
	EQUIPMENT_LABELS,
	EXERCISE_TYPE_LABELS,
	LEVEL_LABELS
} from './labels.ts';
import type { BodyArea, Equipment, ExerciseType } from './types.ts';

/** Champs d'une fiche de la bibliothèque de démo (`scripts/exercise-library.js`). */
export interface ReviewExercise {
	slug: string;
	title: string;
	body_areas: string[];
	type: string;
	level: number;
	equipment: string[];
	start_position: string;
	instructions: string;
	breathing: string;
	common_errors: string;
	precautions: string;
	muscles: string;
	dosage_reference: string;
	sources: string[];
}

/** Une image de l'animation : légende lisible et chemin relatif à la page. */
export interface ReviewShot {
	caption: string;
	file: string;
}

export interface ReviewRegion {
	area: string;
	label: string;
	exercises: ReviewExercise[];
}

/** Images capturées pour chaque fiche : 2 vues × 2 moments. */
export const REVIEW_SHOTS = [
	{ view: 'Face', moment: 'depart', caption: 'Face — départ' },
	{ view: 'Face', moment: 'cle', caption: 'Face — moment clé' },
	{ view: 'Profil', moment: 'depart', caption: 'Profil — départ' },
	{ view: 'Profil', moment: 'cle', caption: 'Profil — moment clé' }
] as const;

export function shotFileName(slug: string, view: string, moment: string): string {
	return `images/${slug}-${view.toLowerCase()}-${moment}.jpg`;
}

export function escapeHtml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

/**
 * Texte brut d'un champ enrichi (le déroulé est stocké en HTML simple : <p>, <li>…) :
 * un paragraphe par ligne, puces pour les listes, entités courantes décodées. Le résultat
 * est ensuite échappé comme tout le reste : aucune balise de la fiche n'arrive dans la page.
 */
export function richTextToPlain(value: string): string {
	return value
		.replace(/<li[^>]*>/gi, '• ')
		.replace(/<\/(p|li|h\d)>|<br\s*\/?>/gi, '\n')
		.replace(/<[^>]*>/g, '')
		.replaceAll('&nbsp;', ' ')
		.replaceAll('&lt;', '<')
		.replaceAll('&gt;', '>')
		.replaceAll('&quot;', '"')
		.replaceAll('&#39;', "'")
		.replaceAll('&amp;', '&')
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean)
		.join('\n');
}

function areaLabel(area: string): string {
	return BODY_AREA_LABELS[area as BodyArea] ?? area;
}

/**
 * Range les fiches par région principale (première zone du corps), dans l'ordre des régions
 * de l'app ; l'ordre des fiches dans une région est celui de la bibliothèque.
 */
export function groupByRegion(exercises: readonly ReviewExercise[]): ReviewRegion[] {
	const order = Object.keys(BODY_AREA_LABELS);
	const groups = new Map<string, ReviewExercise[]>();
	for (const ex of exercises) {
		const area = ex.body_areas[0] ?? 'global';
		groups.set(area, [...(groups.get(area) ?? []), ex]);
	}
	const rank = (area: string) => {
		const i = order.indexOf(area);
		return i === -1 ? order.length : i;
	};
	return [...groups.entries()]
		.sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
		.map(([area, list]) => ({ area, label: areaLabel(area), exercises: list }));
}

export function regionFileName(area: string): string {
	return `${area.replaceAll('_', '-')}.html`;
}

const STYLE = `
:root { color-scheme: light; --ink: #1b1f23; --muted: #4a535c; --line: #7b858f; --soft: #f2f5f7; --accent: #1f5f78; }
* { box-sizing: border-box; }
body { margin: 0 auto; max-width: 1100px; padding: 1rem; font: 17px/1.5 system-ui, sans-serif; color: var(--ink); background: #fff; }
a { color: var(--accent); }
a:focus-visible, button:focus-visible, input:focus-visible, textarea:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.banner { background: #fff4d6; border: 2px solid #8a6100; padding: .4rem .8rem; border-radius: 6px; font-weight: 600; }
nav ul { display: flex; flex-wrap: wrap; gap: .5rem; padding: 0; list-style: none; }
nav a { display: inline-block; min-height: 44px; padding: .5rem .8rem; border: 2px solid var(--line); border-radius: 6px; text-decoration: none; }
nav a[aria-current='page'] { background: var(--accent); color: #fff; border-color: var(--accent); }
.card { border: 2px solid var(--line); border-radius: 10px; padding: 1rem; margin: 1.5rem 0; break-inside: avoid; }
.card h2 { margin: 0 0 .25rem; }
.meta { color: var(--muted); margin: 0 0 .75rem; }
.shots { display: grid; grid-template-columns: repeat(4, 1fr); gap: .5rem; margin: 0 0 1rem; }
.shots figure { margin: 0; text-align: center; }
.shots img { width: 100%; height: auto; border: 1px solid var(--line); border-radius: 6px; background: var(--soft); }
.shots figcaption { font-size: .9rem; color: var(--muted); }
.noanim { background: var(--soft); border: 2px dashed var(--line); padding: .75rem; border-radius: 6px; }
dl { display: grid; grid-template-columns: 12rem minmax(0, 1fr); gap: .4rem 1rem; margin: 0; }
dt { font-weight: 700; }
dd { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
.review { margin-top: 1rem; padding-top: .75rem; border-top: 2px solid var(--line); }
.review label { display: inline-flex; align-items: center; gap: .5rem; min-height: 44px; margin-right: 1.5rem; }
.review input[type=checkbox] { width: 24px; height: 24px; }
.review textarea { width: 100%; min-height: 4rem; font: inherit; border: 2px solid var(--line); border-radius: 6px; padding: .5rem; }
.actions { position: sticky; bottom: 0; background: #fff; border-top: 2px solid var(--line); padding: .75rem 0; display: flex; flex-wrap: wrap; gap: .75rem; align-items: center; }
.actions button { min-height: 48px; padding: .5rem 1rem; font: inherit; font-weight: 600; border-radius: 6px; border: 2px solid var(--accent); background: var(--accent); color: #fff; cursor: pointer; }
table { border-collapse: collapse; width: 100%; }
th, td { border: 1px solid var(--line); padding: .4rem .6rem; text-align: left; }
@media (max-width: 700px) { .shots { grid-template-columns: repeat(2, 1fr); } dl { grid-template-columns: 1fr; } }
@media print { nav, .actions, .review textarea:placeholder-shown { display: none; } body { font-size: 12px; } .card { margin: .6rem 0; } }
`;

/**
 * Script des pages : garde coches et remarques dans le navigateur et prépare le texte à
 * copier (« slug — à revoir : animation — remarque »). Écrit en JS simple (pas de module) pour
 * fonctionner en ouvrant le fichier directement.
 */
const SCRIPT = `
(function () {
  var KEY = 'kinesuivi-relecture:';
  var cards = document.querySelectorAll('[data-slug]');
  cards.forEach(function (card) {
    var slug = card.getAttribute('data-slug');
    card.querySelectorAll('input, textarea').forEach(function (field) {
      var key = KEY + slug + ':' + field.name;
      var saved = localStorage.getItem(key);
      if (saved !== null) {
        if (field.type === 'checkbox') field.checked = saved === '1'; else field.value = saved;
      }
      field.addEventListener('input', function () {
        localStorage.setItem(key, field.type === 'checkbox' ? (field.checked ? '1' : '0') : field.value);
      });
    });
  });
  var status = document.getElementById('copy-status');
  var button = document.getElementById('copy-notes');
  if (!button) return;
  button.addEventListener('click', function () {
    var lines = [];
    cards.forEach(function (card) {
      var slug = card.getAttribute('data-slug');
      var anim = card.querySelector('input[name=animation]');
      var text = card.querySelector('input[name=texte]');
      var note = card.querySelector('textarea').value.trim();
      var todo = [];
      if (anim && !anim.checked) todo.push('animation');
      if (text && !text.checked) todo.push('texte');
      var touched = (anim && anim.checked) || (text && text.checked) || note;
      if (!touched) return; // fiche pas encore relue
      lines.push(slug + ' — ' + (todo.length ? 'à revoir : ' + todo.join(' + ') : 'validé') + (note ? ' — ' + note : ''));
    });
    var out = lines.length ? lines.join('\\n') : 'Rien à signaler sur cette page.';
    var done = function (msg) { status.textContent = msg; };
    if (navigator.clipboard) {
      navigator.clipboard.writeText(out).then(function () { done(lines.length + ' ligne(s) copiée(s).'); }, function () { window.prompt('Copie ce texte :', out); });
    } else {
      window.prompt('Copie ce texte :', out);
    }
  });
})();
`;

function page(title: string, nav: string, body: string, withScript: boolean): string {
	return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${STYLE}</style>
</head>
<body>
<header>
<p class="banner">Prototype — données fictives uniquement. Contenu clinique « à valider » par un kiné.</p>
${nav}
</header>
<main>
${body}
</main>
${withScript ? `<script>${SCRIPT}</script>` : ''}
</body>
</html>
`;
}

function navigation(regions: readonly ReviewRegion[], current: string | null): string {
	const items = [
		`<li><a href="index.html"${current === null ? ' aria-current="page"' : ''}>Sommaire</a></li>`,
		...regions.map(
			(r) =>
				`<li><a href="${regionFileName(r.area)}"${r.area === current ? ' aria-current="page"' : ''}>${escapeHtml(r.label)} (${r.exercises.length})</a></li>`
		)
	];
	return `<nav aria-label="Régions"><ul>${items.join('')}</ul></nav>`;
}

function labelOf<T extends string>(labels: Record<T, string>, value: string): string {
	return labels[value as T] ?? value;
}

function exerciseCard(ex: ReviewExercise, shots: readonly ReviewShot[] | undefined): string {
	const id = `ex-${ex.slug}`;
	const equipment = ex.equipment.length
		? ex.equipment.map((e) => labelOf<Equipment>(EQUIPMENT_LABELS, e)).join(', ')
		: 'aucun';
	const meta = [
		labelOf<ExerciseType>(EXERCISE_TYPE_LABELS, ex.type),
		LEVEL_LABELS[ex.level] ?? `niveau ${ex.level}`,
		`matériel : ${equipment}`,
		`zones : ${ex.body_areas.map(areaLabel).join(', ')}`
	].join(' · ');
	const images =
		shots && shots.length
			? `<div class="shots">${shots
					.map(
						(s) =>
							`<figure><img src="${escapeHtml(s.file)}" alt="${escapeHtml(`${ex.title}, ${s.caption}`)}" loading="lazy" width="240" height="240"><figcaption>${escapeHtml(s.caption)}</figcaption></figure>`
					)
					.join('')}</div>`
			: `<p class="noanim">Pas d'animation pour cette fiche.</p>`;
	const fields: [string, string][] = [
		['Position de départ', ex.start_position],
		['Déroulé', richTextToPlain(ex.instructions)],
		['Respiration', ex.breathing],
		['Erreurs fréquentes', ex.common_errors],
		['Précautions', ex.precautions],
		['Muscles', ex.muscles],
		['Repère de dosage (kiné)', ex.dosage_reference]
	];
	const list = fields
		.map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v || '—')}</dd>`)
		.join('');
	const sources = ex.sources.length
		? `<dt>Sources</dt><dd><ul>${ex.sources.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul></dd>`
		: `<dt>Sources</dt><dd>— (aucune source : à compléter)</dd>`;
	const animCheck = shots?.length
		? `<label><input type="checkbox" name="animation"> Animation correcte</label>`
		: '';
	return `<article class="card" id="${id}" data-slug="${escapeHtml(ex.slug)}" aria-labelledby="${id}-t">
<h2 id="${id}-t">${escapeHtml(ex.title)}</h2>
<p class="meta">${escapeHtml(meta)} · <code>${escapeHtml(ex.slug)}</code></p>
${images}
<dl>${list}${sources}</dl>
<div class="review">
${animCheck}<label><input type="checkbox" name="texte"> Texte correct</label>
<label for="${id}-note" style="display:block">Remarque</label>
<textarea id="${id}-note" name="note" placeholder="Ce qui ne va pas (facultatif)"></textarea>
</div>
</article>`;
}

/** Page d'une région : toutes ses fiches, puis le bouton qui copie les remarques. */
export function buildRegionPage(
	region: ReviewRegion,
	regions: readonly ReviewRegion[],
	shots: ReadonlyMap<string, readonly ReviewShot[]>,
	generatedOn: string
): string {
	const body = `<h1>Relecture — ${escapeHtml(region.label)}</h1>
<p>${region.exercises.length} fiche(s). Images générées le ${escapeHtml(generatedOn)} dans le lecteur 3D de l'app. Coche ce qui est correct ; tes coches et remarques restent dans ce navigateur.</p>
${region.exercises.map((ex) => exerciseCard(ex, shots.get(ex.slug))).join('\n')}
<div class="actions"><button type="button" id="copy-notes">Copier mes remarques de cette page</button><span id="copy-status" role="status"></span></div>`;
	return page(`Relecture — ${region.label}`, navigation(regions, region.area), body, true);
}

/** Sommaire : une ligne par région avec le nombre de fiches et de fiches animées. */
export function buildIndexPage(
	regions: readonly ReviewRegion[],
	shots: ReadonlyMap<string, readonly ReviewShot[]>,
	generatedOn: string
): string {
	const rows = regions
		.map((r) => {
			const animated = r.exercises.filter((ex) => shots.get(ex.slug)?.length).length;
			return `<tr><th scope="row"><a href="${regionFileName(r.area)}">${escapeHtml(r.label)}</a></th><td>${r.exercises.length}</td><td>${animated}</td></tr>`;
		})
		.join('');
	const total = regions.reduce((n, r) => n + r.exercises.length, 0);
	const body = `<h1>Cahier de relecture des exercices</h1>
<p>${total} fiches, rangées par région principale. Pour chaque fiche : l'animation (face et profil, au départ et au moment clé) et tout le texte clinique, sources comprises. Images générées le ${escapeHtml(generatedOn)}.</p>
<p><a href="modeles.html">Relire aussi les programmes modèles</a> (page à part).</p>
<table><caption>Fiches par région</caption><thead><tr><th scope="col">Région</th><th scope="col">Fiches</th><th scope="col">Animées</th></tr></thead><tbody>${rows}</tbody></table>`;
	return page('Cahier de relecture des exercices', navigation(regions, null), body, false);
}

// ---------------------------------------------------------------------------
// Programmes modèles (18/12/2026) : page « modeles.html » du cahier de relecture
// ---------------------------------------------------------------------------

/** Dosage d'un modèle (mêmes champs que program_items ; 0 = non utilisé). */
interface ReviewDosage {
	sets: number;
	reps: number;
	hold_seconds: number;
	rest_seconds: number;
	load: string;
}

/** Programme modèle tel qu'écrit dans `scripts/program-templates/`. */
export interface ReviewTemplate {
	slug: string;
	title: string;
	condition: string;
	category: string;
	summary: string;
	goal: string;
	sessions_per_week: number;
	duration_weeks: number;
	items: (ReviewDosage & {
		exercise: string;
		side: string;
		note: string;
		stages: (ReviewDosage & { week: number })[];
	})[];
	red_flags: string;
	kine_notes: string;
	missing: string;
	/** « Pour qui » (20/12/2026) : absent d'un modèle plus ancien. */
	for_whom?: {
		profile: string;
		phase: string;
		entry: string[];
		not_covered: string[];
		refs: number[];
	};
	sources: string;
}

/** « 3 × 10 · maintien 5 s · repos 45 s · élastique rouge » (texte court du cahier). */
export function reviewDosage(d: ReviewDosage): string {
	const head = d.reps ? `${d.sets} × ${d.reps}` : `${d.sets} ×`;
	const rest = [
		d.hold_seconds ? `maintien ${d.hold_seconds} s` : '',
		d.rest_seconds ? `repos ${d.rest_seconds} s` : '',
		d.load
	].filter(Boolean);
	// « 3 × maintien 30 s » : sans répétitions, le maintien suit directement le nombre de séries.
	if (!d.reps && d.hold_seconds) return [`${head} ${rest[0]}`, ...rest.slice(1)].join(' · ');
	return [head, ...rest].join(' · ');
}

const SIDE_TEXT: Record<string, string> = {
	les_deux: 'les deux côtés',
	sans_objet: 'sans objet',
	a_choisir: 'côté à choisir'
};

function templateCard(
	t: ReviewTemplate,
	titles: ReadonlyMap<string, string>,
	frequency: string
): string {
	const id = `modele-${t.slug}`;
	const items = t.items
		.map((i) => {
			const stages = i.stages
				.map((s) => `<li>semaine ${s.week} : ${escapeHtml(reviewDosage(s))}</li>`)
				.join('');
			return `<li><strong>${escapeHtml(titles.get(i.exercise) ?? i.exercise)}</strong> — ${escapeHtml(reviewDosage(i))} · ${escapeHtml(SIDE_TEXT[i.side] ?? i.side)}${i.note ? ` · consigne : ${escapeHtml(i.note)}` : ''}${stages ? `<ul>${stages}</ul>` : ''}</li>`;
		})
		.join('');
	const fw = t.for_whom;
	const fields: [string, string][] = [
		['Situation', t.condition],
		['Résumé', t.summary],
		['Profil visé', fw?.profile ?? ''],
		['Stade ou phase', fw?.phase ?? ''],
		['À vérifier avant de l’utiliser', fw?.entry.join(' · ') ?? ''],
		['Ne couvre pas', fw?.not_covered.join(' · ') ?? ''],
		['« Pour qui » d’après les sources n°', fw?.refs.join(', ') ?? ''],
		['Objectif proposé', t.goal],
		['Fréquence', `${t.sessions_per_week} séances par semaine, ${t.duration_weeks} semaines`],
		['Précautions et contre-indications', t.red_flags],
		['Notes pour le kiné', t.kine_notes],
		['Absent de la bibliothèque', t.missing],
		['Pourquoi dans la liste', frequency]
	];
	const list = fields
		.map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v || '—')}</dd>`)
		.join('');
	const sources = `<dt>Sources</dt><dd><ul>${t.sources
		.split('\n')
		.map((s) => `<li>${escapeHtml(s)}</li>`)
		.join('')}</ul></dd>`;
	return `<article class="card" id="${id}" data-slug="${escapeHtml(id)}" aria-labelledby="${id}-t">
<h2 id="${id}-t">${escapeHtml(t.title)}</h2>
<p class="meta">${escapeHtml(t.category)} · <code>${escapeHtml(t.slug)}</code> · ${t.items.length} exercices</p>
<dl><dt>Exercices</dt><dd><ol>${items}</ol></dd>${list}${sources}</dl>
<div class="review">
<label><input type="checkbox" name="texte"> Modèle correct</label>
<label for="${id}-note" style="display:block">Remarque</label>
<textarea id="${id}-note" name="note" placeholder="Ce qui ne va pas (facultatif)"></textarea>
</div>
</article>`;
}

/** Page de relecture des programmes modèles (texte seul, sans capture). */
export function buildTemplatesPage(
	templates: readonly ReviewTemplate[],
	exerciseTitles: ReadonlyMap<string, string>,
	frequency: ReadonlyMap<string, string>,
	generatedOn: string
): string {
	const nav = `<nav aria-label="Cahier"><ul><li><a href="index.html">Sommaire des exercices</a></li><li><a href="modeles.html" aria-current="page">Programmes modèles (${templates.length})</a></li></ul></nav>`;
	const body = `<h1>Relecture — programmes modèles</h1>
<p>${templates.length} modèle(s), page générée le ${escapeHtml(generatedOn)}. Dans l'app, le kiné choisit lui-même un modèle et le copie dans le programme d'un patient avant de l'adapter : l'app ne propose jamais un modèle à partir d'un diagnostic. Coche ce qui est correct ; tes remarques restent dans ce navigateur.</p>
${templates.map((t) => templateCard(t, exerciseTitles, frequency.get(t.slug) ?? '')).join('\n')}
<div class="actions"><button type="button" id="copy-notes">Copier mes remarques de cette page</button><span id="copy-status" role="status"></span></div>`;
	return page('Relecture — programmes modèles', nav, body, true);
}
