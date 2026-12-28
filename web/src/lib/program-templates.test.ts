/**
 * Programmes modèles : contenu (scripts/program-templates/) et logique pure
 * (program-templates.ts, plus les ajouts de program-draft.ts).
 */
import { describe, expect, it } from 'vitest';
import { EXERCISE_LIBRARY } from '../../../scripts/exercise-library.js';
import { REF } from '../../../scripts/exercises/refs.js';
import { normalizeItem } from '../../../scripts/program-templates/helpers.js';
import { PROGRAM_TEMPLATES, TEMPLATE_FREQUENCY } from '../../../scripts/program-templates/index.js';
import { planProgramSave, validateDraft, type ProgramFields } from './program-draft.ts';
import {
	draftFromTemplate,
	filterTemplates,
	stageDay,
	stagesToCreate
} from './program-templates.ts';
import { TEMPLATE_CATEGORIES, type ProgramTemplate } from './types.ts';

const slugs = new Set(EXERCISE_LIBRARY.map((e) => e.slug));
const verifiedRefs = new Set(Object.values(REF));
const isInt = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

describe('contenu des modèles', () => {
	it('slugs uniques, catégories connues, tout « à valider »', () => {
		const all = PROGRAM_TEMPLATES.map((t) => t.slug);
		// Les 30 situations choisies le 18/12/2026 (justification : docs/JOURNAL.md), puis les
		// routines d'étirement par zone (D17, catégorie « souplesse »), puis les lots 7 et 8 (D19).
		expect(PROGRAM_TEMPLATES.filter((t) => t.category !== 'souplesse')).toHaveLength(38);
		expect(PROGRAM_TEMPLATES.filter((t) => t.category === 'souplesse')).toHaveLength(8);
		expect(new Set(all).size).toBe(all.length);
		for (const t of PROGRAM_TEMPLATES) {
			expect(t.slug).toMatch(/^[a-z0-9-]+$/);
			expect(TEMPLATE_CATEGORIES).toContain(t.category);
			expect(t.status).toBe('a_valider');
			expect(t.title.length).toBeLessThanOrEqual(150);
			expect(t.summary.length).toBeLessThanOrEqual(2000);
			expect(t.red_flags.length).toBeGreaterThan(0);
			expect(t.red_flags.length).toBeLessThanOrEqual(3000);
			expect(t.kine_notes.length).toBeLessThanOrEqual(3000);
			expect(t.missing.length).toBeLessThanOrEqual(1000);
			expect(isInt(t.sessions_per_week, 1, 14)).toBe(true);
			expect(isInt(t.duration_weeks, 1, 52)).toBe(true);
		}
	});

	it('n’utilise que des exercices de la bibliothèque', () => {
		for (const t of PROGRAM_TEMPLATES) {
			expect(t.items.length, t.slug).toBeGreaterThanOrEqual(3);
			for (const i of t.items)
				expect(slugs.has(i.exercise), `${t.slug} : ${i.exercise}`).toBe(true);
			const used = t.items.map((i) => i.exercise);
			expect(new Set(used).size, `${t.slug} : exercice en double`).toBe(used.length);
		}
	});

	it('dosages et paliers dans les bornes de program_items et item_stages', () => {
		for (const t of PROGRAM_TEMPLATES) {
			for (const i of t.items) {
				const where = `${t.slug} / ${i.exercise}`;
				for (const d of [i, ...i.stages]) {
					expect(isInt(d.sets, 1, 20), where).toBe(true);
					expect(isInt(d.reps, 0, 200), where).toBe(true);
					expect(isInt(d.hold_seconds, 0, 600), where).toBe(true);
					expect(isInt(d.rest_seconds, 0, 600), where).toBe(true);
					expect(d.reps + d.hold_seconds, `${where} : ni répétitions ni maintien`).toBeGreaterThan(
						0
					);
				}
				expect(['les_deux', 'sans_objet', 'a_choisir']).toContain(i.side);
				let previous = 1;
				for (const s of i.stages) {
					expect(s.week, `${where} : palier après le début`).toBeGreaterThan(previous);
					expect(s.week, `${where} : palier dans la durée`).toBeLessThanOrEqual(t.duration_weeks);
					previous = s.week;
				}
			}
		}
	});

	it('cite des sources vérifiées (refs.js) et justifie sa présence dans la liste', () => {
		for (const t of PROGRAM_TEMPLATES) {
			const lines = t.sources.split('\n');
			expect(lines.length, t.slug).toBeGreaterThanOrEqual(2);
			for (const line of lines) expect(verifiedRefs.has(line), `${t.slug} : ${line}`).toBe(true);
		}
		for (const f of TEMPLATE_FREQUENCY) expect(f.frequency, f.slug).toMatch(/https:\/\//);
	});

	it('« Pour qui » complet pour chaque modèle, appuyé sur ses propres sources', () => {
		for (const t of PROGRAM_TEMPLATES) {
			const fw = t.for_whom;
			expect(fw, t.slug).toBeDefined();
			expect(fw.profile.length, t.slug).toBeGreaterThan(10);
			expect(fw.phase.length, t.slug).toBeGreaterThan(5);
			expect(fw.entry.length, t.slug).toBeGreaterThan(0);
			expect(fw.not_covered.length, t.slug).toBeGreaterThan(0);
			const nbSources = t.sources.split('\n').length;
			expect(fw.refs.length, t.slug).toBeGreaterThan(0);
			for (const r of fw.refs) expect(isInt(r, 1, nbSources), `${t.slug} : source ${r}`).toBe(true);
			for (const line of [...fw.entry, ...fw.not_covered]) expect(line.length).toBeGreaterThan(5);
			// Taille stockée (champ JSON limité à 20 000 octets par la migration).
			expect(JSON.stringify(fw).length, t.slug).toBeLessThan(20000);
		}
	});

	it('« Pour qui » décrit le modèle : ni suggestion selon un diagnostic, ni seuil', () => {
		// Règle 3 : l'app ne propose jamais un modèle à partir d'un diagnostic ; les seuils
		// (effort, FC, saturation) restent fixés par le kiné dans le programme.
		const suggestion =
			/recommand|choisi[rs]? ce modèle|à proposer|indiqué (pour|chez)|idéal|convient à tous/i;
		const threshold = /\d+\s*(bpm|batt)|spo2\s*[<>≤≥]|borg\s*[<>≤≥]|fc\s*[<>≤≥]/i;
		for (const t of PROGRAM_TEMPLATES) {
			const text = [
				t.for_whom.profile,
				t.for_whom.phase,
				...t.for_whom.entry,
				...t.for_whom.not_covered
			];
			for (const line of text) {
				expect(line, `${t.slug} : ${line}`).not.toMatch(suggestion);
				expect(line, `${t.slug} : ${line}`).not.toMatch(threshold);
			}
		}
	});
});

// ---------------------------------------------------------------------------

const exercises = [
	{ id: 'ex1', slug: 'pont-fessier', title: 'Pont fessier', status: 'a_valider' as const },
	{ id: 'ex2', slug: 'marche-rapide', title: 'Marche active', status: 'valide' as const }
];

const template = {
	id: 'tpl1',
	title: 'Modèle test',
	goal: 'Objectif',
	sessions_per_week: 4,
	items: [
		{
			exercise: 'pont-fessier',
			sets: 2,
			reps: 10,
			hold_seconds: 0,
			rest_seconds: 45,
			side: 'a_choisir',
			load: '',
			note: 'Consigne',
			stages: [
				{ week: 3, sets: 3, reps: 12, hold_seconds: 0, rest_seconds: 45, load: '', note: '' }
			]
		},
		{
			exercise: 'inconnu',
			sets: 1,
			reps: 5,
			hold_seconds: 0,
			rest_seconds: 0,
			side: 'les_deux',
			load: '',
			note: '',
			stages: []
		},
		{
			exercise: 'marche-rapide',
			sets: 1,
			reps: 0,
			hold_seconds: 600,
			rest_seconds: 0,
			side: 'sans_objet',
			load: '',
			note: '',
			stages: []
		}
	]
} satisfies Pick<ProgramTemplate, 'id' | 'title' | 'goal' | 'sessions_per_week' | 'items'>;

function keys() {
	let n = 0;
	return () => `k${++n}`;
}

describe('brouillon depuis un modèle', () => {
	it('copie réglages, exercices et paliers ; signale les exercices absents', () => {
		const d = draftFromTemplate(template, exercises, keys());
		expect(d).toMatchObject({ title: 'Modèle test', goal: 'Objectif', sessionsPerWeek: 4 });
		expect(d.items.map((i) => i.exercise.id)).toEqual(['ex1', 'ex2']);
		expect(d.items.every((i) => i.id === null && i.status === 'actif')).toBe(true);
		expect(d.items[0]).toMatchObject({ sets: 2, reps: 10, custom_instructions: 'Consigne' });
		expect(d.unknown).toEqual(['inconnu']);
		expect(d.stages).toEqual([
			expect.objectContaining({ itemKey: 'k1', week: 3, sets: 3, reps: 12 })
		]);
	});

	it('côté « à choisir » : le kiné doit le préciser avant d’enregistrer', () => {
		const d = draftFromTemplate(template, exercises, keys());
		expect(d.items[0]).toMatchObject({ side: 'les_deux', needsSide: true });
		expect(d.items[1]).toMatchObject({ side: 'sans_objet', needsSide: false });
		const errors = validateDraft(fields(), d.items);
		expect(errors.items.k1?.side).toMatch(/côté/);
		expect(validateDraft(fields(), [{ ...d.items[0], needsSide: false }]).items).toEqual({});
	});

	it('dates des paliers : semaine N = début + 7 × (N − 1) jours', () => {
		expect(stageDay('2026-12-21', 1)).toBe('2026-12-21');
		expect(stageDay('2026-12-21', 3)).toBe('2027-01-04');
		expect(stageDay('2026-03-23', 2)).toBe('2026-03-30'); // passage à l'heure d'été
	});

	it('ne crée que les paliers des exercices encore dans le brouillon', () => {
		const d = draftFromTemplate(template, exercises, keys());
		expect(stagesToCreate(d.stages, new Set(['k2']), '2026-12-21')).toEqual([]);
		expect(stagesToCreate(d.stages, new Set(['k1']), '2026-12-21')).toEqual([
			{
				itemKey: 'k1',
				due_day: '2027-01-04',
				sets: 3,
				reps: 12,
				hold_seconds: 0,
				rest_seconds: 45,
				load: '',
				note: ''
			}
		]);
	});
});

function fields(): ProgramFields {
	return {
		title: 'Programme',
		goal: '',
		start_date: '2026-12-21 00:00:00.000Z',
		end_date: '',
		active: false,
		sessions_per_week: 3,
		pain_threshold: 6,
		auto_pause_on_pain: true,
		inactivity_days_alert: 4,
		effort_threshold: 0,
		activity_goal_minutes: 0,
		pause_start: '',
		pause_end: '',
		pause_note: '',
		safety_note: '',
		ask_heart_rate: false,
		hr_target_min: 0,
		hr_target_max: 0,
		hr_alert: 0,
		ask_dyspnea: false,
		dyspnea_alert: 0,
		ask_spo2: false,
		spo2_alert: 0
	};
}

describe('enregistrement d’une copie de modèle', () => {
	it('programme inactif + exercices + paliers dans la même transaction, rien d’autre modifié', () => {
		const d = draftFromTemplate(template, exercises, keys());
		const items = d.items.map((i) => ({ ...i, needsSide: false }));
		let n = 0;
		const ops = planProgramSave({
			program: null,
			newProgramId: 'prog1',
			patientId: 'pat1',
			kineId: 'kine1',
			fields: fields(),
			originalItems: [],
			items,
			// Le patient a un programme actif : comme la copie reste inactive, il n'est pas touché.
			otherActiveProgramId: 'old1',
			newId: () => `id${++n}`,
			newStages: stagesToCreate(d.stages, new Set(items.map((i) => i.key)), '2026-12-21')
		});
		expect(ops.map((o) => [o.kind, o.collection])).toEqual([
			['create', 'programs'],
			['create', 'program_items'],
			['create', 'program_items'],
			['create', 'item_stages']
		]);
		expect(ops.some((o) => o.kind !== 'create')).toBe(false);
		const firstItem = ops[1].kind === 'create' ? ops[1].data.id : null;
		expect(ops[3]).toMatchObject({
			kind: 'create',
			data: { item: firstItem, due_day: '2027-01-04', sets: 3, reps: 12 }
		});
	});

	it('sans paliers ni modèle : plan inchangé', () => {
		const ops = planProgramSave({
			program: null,
			newProgramId: 'prog1',
			patientId: 'pat1',
			kineId: 'kine1',
			fields: fields(),
			originalItems: [],
			items: [],
			otherActiveProgramId: null,
			newId: () => 'x'
		});
		expect(ops).toHaveLength(1);
	});
});

describe('recherche dans la bibliothèque', () => {
	const list = [
		{ title: 'Arthrose du genou', condition: 'Gonarthrose', category: 'membre_inferieur' as const },
		{ title: 'Lombalgie', condition: 'Lombalgie commune', category: 'rachis' as const }
	];
	it('sans accent ni majuscule, par mots et par catégorie', () => {
		expect(filterTemplates(list, 'GENOU', '')).toHaveLength(1);
		expect(filterTemplates(list, 'lombalgie commune', '')).toHaveLength(1);
		expect(filterTemplates(list, '', 'rachis').map((t) => t.title)).toEqual(['Lombalgie']);
		expect(filterTemplates(list, 'genou', 'rachis')).toEqual([]);
		expect(filterTemplates(list, '', '')).toHaveLength(2);
	});
});

describe('normalisation d’un exercice de modèle', () => {
	it('un palier ne change que ce qu’il dit : le reste vient de l’exercice', () => {
		const n = normalizeItem({
			exercise: 'x',
			sets: 2,
			reps: 10,
			hold_seconds: 5,
			rest_seconds: 30,
			load: 'élastique jaune',
			stages: [{ week: 3, sets: 3 }]
		});
		expect(n.stages[0]).toEqual({
			week: 3,
			sets: 3,
			reps: 10,
			hold_seconds: 5,
			rest_seconds: 30,
			load: 'élastique jaune',
			note: ''
		});
		expect(n.side).toBe('les_deux');
	});

	it('un palier peut changer la charge', () => {
		const n = normalizeItem({
			exercise: 'x',
			sets: 2,
			reps: 10,
			load: 'à vide',
			stages: [{ week: 5, sets: 3, load: 'poids léger' }]
		});
		expect(n.stages[0].load).toBe('poids léger');
		expect(n.stages[0].hold_seconds).toBe(0);
	});
});
