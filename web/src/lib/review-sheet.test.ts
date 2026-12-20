import { describe, expect, it } from 'vitest';
import { EXERCISE_LIBRARY } from '../../../scripts/exercise-library.js';
import {
	REVIEW_SHOTS,
	buildIndexPage,
	buildRegionPage,
	escapeHtml,
	groupByRegion,
	regionFileName,
	richTextToPlain,
	shotFileName,
	type ReviewExercise,
	type ReviewShot
} from './review-sheet.ts';

const ex = (
	slug: string,
	areas: string[],
	extra: Partial<ReviewExercise> = {}
): ReviewExercise => ({
	slug,
	title: `Titre ${slug}`,
	body_areas: areas,
	type: 'renforcement',
	level: 1,
	equipment: [],
	start_position: 'Allongé',
	instructions: 'Ligne 1\nLigne 2',
	breathing: 'Souffle',
	common_errors: '',
	precautions: 'Arrête si douleur',
	muscles: 'Quadriceps',
	dosage_reference: '2 × 10',
	sources: ['Source A'],
	...extra
});

describe('cahier de relecture (B4)', () => {
	it('échappe le HTML (aucun texte de fiche ne peut casser la page)', () => {
		expect(escapeHtml(`<b a="1">'&'</b>`)).toBe(
			'&lt;b a=&quot;1&quot;&gt;&#39;&amp;&#39;&lt;/b&gt;'
		);
	});

	it('déroulé enrichi → texte brut, une ligne par paragraphe', () => {
		expect(
			richTextToPlain('<p>Serre les fessiers.</p><p>Tiens 2&nbsp;s &amp; redescends.</p>')
		).toBe('Serre les fessiers.\nTiens 2 s & redescends.');
		expect(richTextToPlain('<ul><li>Un</li><li>Deux</li></ul>')).toBe('• Un\n• Deux');
		expect(richTextToPlain('Texte simple')).toBe('Texte simple');
		const html = buildRegionPage(
			groupByRegion([ex('p', ['genou'], { instructions: '<p>A &lt;b&gt;</p>' })])[0],
			[],
			new Map(),
			'18/12/2026'
		);
		expect(html).toContain('<dd>A &lt;b&gt;</dd>');
		expect(html).not.toContain('&lt;p&gt;');
	});

	it('range par région principale, dans l’ordre des régions de l’app', () => {
		const groups = groupByRegion([
			ex('a', ['global']),
			ex('b', ['genou', 'hanche']),
			ex('c', ['cheville']),
			ex('d', ['genou'])
		]);
		expect(groups.map((g) => g.area)).toEqual(['cheville', 'genou', 'global']);
		expect(groups[1].exercises.map((e) => e.slug)).toEqual(['b', 'd']);
		expect(groups[1].label).toBe('Genou');
	});

	it('couvre toute la bibliothèque, chaque fiche une seule fois', () => {
		const groups = groupByRegion(EXERCISE_LIBRARY as ReviewExercise[]);
		const slugs = groups.flatMap((g) => g.exercises.map((e) => e.slug));
		expect(slugs).toHaveLength(EXERCISE_LIBRARY.length);
		expect(new Set(slugs).size).toBe(slugs.length);
	});

	it('noms de fichiers stables', () => {
		expect(regionFileName('rachis_lombaire')).toBe('rachis-lombaire.html');
		expect(shotFileName('pont-fessier', 'Profil', 'cle')).toBe(
			'images/pont-fessier-profil-cle.jpg'
		);
		expect(REVIEW_SHOTS).toHaveLength(4);
	});

	it('page de région : images avec texte alternatif, texte clinique, sources, cases de relecture', () => {
		const animated = ex('pont', ['hanche'], { title: 'Pont <fessier>' });
		const still = ex('doigts', ['hanche'], { sources: [] });
		const regions = groupByRegion([animated, still]);
		const shots = new Map<string, ReviewShot[]>([
			[
				'pont',
				REVIEW_SHOTS.map((s) => ({
					caption: s.caption,
					file: shotFileName('pont', s.view, s.moment)
				}))
			]
		]);
		const html = buildRegionPage(regions[0], regions, shots, '18/12/2026');
		expect(html).toContain('<html lang="fr">');
		expect(html).toContain('Prototype — données fictives uniquement');
		expect(html).toContain('Pont &lt;fessier&gt;');
		expect(html).not.toContain('Pont <fessier>');
		expect(html).toContain('alt="Pont &lt;fessier&gt;, Profil — moment clé"');
		expect(html).toContain('images/pont-face-depart.jpg');
		expect(html).toContain('Ligne 1\nLigne 2');
		expect(html).toContain('<li>Source A</li>');
		// Fiche sans animation : dit clairement qu'il n'y a rien à voir, pas de case « animation ».
		expect(html).toContain("Pas d'animation pour cette fiche.");
		expect(html.match(/name="animation"/g)).toHaveLength(1);
		expect(html.match(/name="texte"/g)).toHaveLength(2);
		expect(html).toContain('aucune source : à compléter');
		// Chaque zone de remarque a son étiquette.
		expect(html).toContain('<label for="ex-pont-note"');
		expect(html).toContain('id="ex-pont-note"');
		expect(html).toContain('aria-current="page">Hanche (2)</a>');
	});

	it('sommaire : fiches et fiches animées par région', () => {
		const regions = groupByRegion([ex('a', ['genou']), ex('b', ['genou']), ex('c', ['epaule'])]);
		const shots = new Map<string, ReviewShot[]>([['a', [{ caption: 'Face', file: 'x.jpg' }]]]);
		const html = buildIndexPage(regions, shots, '18/12/2026');
		expect(html).toContain('<a href="genou.html">Genou</a></th><td>2</td><td>1</td>');
		expect(html).toContain('<a href="epaule.html">Épaule</a></th><td>1</td><td>0</td>');
		expect(html).toContain('3 fiches');
		expect(html).not.toContain('<script>');
	});
});

describe('page des programmes modèles', () => {
	it('liste les exercices par leur titre, les paliers, les sources et échappe le texte', async () => {
		const { buildTemplatesPage, reviewDosage } = await import('./review-sheet.ts');
		const html = buildTemplatesPage(
			[
				{
					slug: 'essai',
					title: 'Essai <b>',
					condition: 'x',
					category: 'rachis',
					summary: 's',
					goal: '',
					sessions_per_week: 3,
					duration_weeks: 6,
					items: [
						{
							exercise: 'pont-fessier',
							sets: 2,
							reps: 10,
							hold_seconds: 0,
							rest_seconds: 45,
							load: '',
							side: 'a_choisir',
							note: '',
							stages: [{ week: 3, sets: 3, reps: 12, hold_seconds: 0, rest_seconds: 45, load: '' }]
						}
					],
					red_flags: 'r',
					kine_notes: '',
					missing: '',
					for_whom: {
						profile: 'Adulte <test>',
						phase: 'Subaiguë',
						entry: ['Critère 1', 'Critère 2'],
						not_covered: ['Hors champ'],
						refs: [1, 2]
					},
					sources: 'Réf A\nRéf B'
				}
			],
			new Map([['pont-fessier', 'Pont fessier']]),
			new Map([['essai', 'fréquent']]),
			'18/12/2026'
		);
		expect(html).toContain('Essai &lt;b&gt;');
		expect(html).toContain('<strong>Pont fessier</strong> — 2 × 10 · repos 45 s · côté à choisir');
		expect(html).toContain('semaine 3 : 3 × 12 · repos 45 s');
		expect(html).toContain('<li>Réf B</li>');
		expect(html).toContain('<dd>Adulte &lt;test&gt;</dd>');
		expect(html).toContain('<dd>Critère 1 · Critère 2</dd>');
		expect(html).toContain('<dd>1, 2</dd>');
		expect(html).toContain('Prototype — données fictives uniquement');
		expect(reviewDosage({ sets: 3, reps: 0, hold_seconds: 30, rest_seconds: 0, load: '' })).toBe(
			'3 × maintien 30 s'
		);
	});
});
