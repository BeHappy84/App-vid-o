import { describe, expect, it } from 'vitest';
import { draftFromProgram, type CopySource } from './program-copy.ts';
import { planProgramSave, validateDraft, type ProgramFields } from './program-draft.ts';
import { stagesToCreate } from './program-templates.ts';
import type { ProgramItem } from './types.ts';

function item(over: Partial<ProgramItem> & { title?: string }): ProgramItem {
	const { title = 'Pont fessier', ...rest } = over;
	return {
		id: 'i1',
		program: 'src',
		exercise: 'e1',
		order: 1,
		sets: 3,
		reps: 10,
		hold_seconds: 0,
		rest_seconds: 45,
		side: 'les_deux',
		load: '',
		custom_instructions: '',
		status: 'actif',
		pause_reason: '',
		expand: { exercise: { id: 'e1', title, status: 'valide' } },
		...rest
	} as unknown as ProgramItem;
}

const stage = (itemId: string, due: string, applied = '') => ({
	item: itemId,
	due_day: due,
	applied_at: applied,
	sets: 4,
	reps: 10,
	hold_seconds: 0,
	rest_seconds: 60,
	load: '2 kg',
	note: 'si pas de douleur'
});

function source(over: Partial<CopySource> = {}): CopySource {
	return {
		program: {
			id: 'src',
			title: 'Genou — phase 2',
			goal: 'Monter les escaliers',
			sessions_per_week: 3,
			start_date: '2026-12-01 00:00:00.000Z'
		},
		patientName: 'Léo Fictif',
		items: [],
		stages: [],
		...over
	};
}

let n = 0;
const newKey = () => `k${++n}`;

describe('draftFromProgram', () => {
	it('copie titre, objectif, fréquence et exercices dans l’ordre, en brouillon « copie »', () => {
		n = 0;
		const d = draftFromProgram(
			source({
				items: [
					item({
						id: 'b',
						order: 2,
						title: 'Squat',
						sets: 2,
						load: '5 kg',
						custom_instructions: 'lent'
					}),
					item({ id: 'a', order: 1, title: 'Pont fessier' })
				]
			}),
			newKey
		);
		expect(d).toMatchObject({
			kind: 'copie',
			templateId: 'src',
			templateTitle: 'Genou — phase 2',
			sourcePatientName: 'Léo Fictif',
			title: 'Genou — phase 2',
			goal: 'Monter les escaliers',
			sessionsPerWeek: 3
		});
		expect(
			d.items.map((i) => [i.exercise.title, i.id, i.sets, i.load, i.custom_instructions])
		).toEqual([
			['Pont fessier', null, 3, '', ''],
			['Squat', null, 2, '5 kg', 'lent']
		]);
	});

	it('côté gauche ou droit à rechoisir ; « les deux » et « sans objet » gardés', () => {
		const d = draftFromProgram(
			source({
				items: [
					item({ id: 'g', order: 1, side: 'gauche' }),
					item({ id: 'd', order: 2, side: 'droite' }),
					item({ id: 'b', order: 3, side: 'les_deux' }),
					item({ id: 's', order: 4, side: 'sans_objet' })
				]
			}),
			newKey
		);
		expect(d.items.map((i) => i.needsSide)).toEqual([true, true, false, false]);
		expect(d.items[3].side).toBe('sans_objet');
		// Le brouillon refuse l'enregistrement tant que le côté n'est pas choisi.
		expect(validateDraft(fields(), d.items).items[d.items[0].key]?.side).toBeTruthy();
	});

	it('exercice en pause : repart actif sans le motif ; arrêté ou supprimé : non copié, signalé', () => {
		const d = draftFromProgram(
			source({
				items: [
					item({ id: 'p', order: 1, status: 'en_pause', pause_reason: 'douleur de Léo' }),
					item({ id: 'x', order: 2, status: 'arrete', title: 'Fente' }),
					{ ...item({ id: 'z', order: 3 }), expand: {} } as ProgramItem
				]
			}),
			newKey
		);
		expect(d.items).toHaveLength(1);
		expect(d.items[0]).toMatchObject({ status: 'actif', pause_reason: '' });
		expect(d.stopped).toEqual(['Fente']);
		expect(d.unknown).toEqual(['exercice supprimé de la bibliothèque']);
	});

	it('paliers non appliqués repris au même écart depuis le début ; appliqués laissés', () => {
		n = 0;
		const d = draftFromProgram(
			source({
				items: [item({ id: 'a', order: 1 })],
				stages: [
					stage('a', '2026-12-15'),
					stage('a', '2026-12-08', '2026-12-08 09:00:00.000Z'),
					stage('autre', '2026-12-20')
				]
			}),
			newKey
		);
		expect(d.stages).toHaveLength(1);
		expect(d.stages[0]).toMatchObject({ itemKey: 'k1', dayOffset: 14, week: 3, load: '2 kg' });
		// Nouveau programme commencé le 22/12 : palier le 05/01, 14 jours après.
		expect(stagesToCreate(d.stages, new Set(['k1']), '2026-12-22')).toEqual([
			{
				itemKey: 'k1',
				due_day: '2027-01-05',
				sets: 4,
				reps: 10,
				hold_seconds: 0,
				rest_seconds: 60,
				load: '2 kg',
				note: 'si pas de douleur',
				// Durées de fractionné du palier (D15) : 0 pour un exercice ordinaire.
				work_seconds: 0,
				warmup_minutes: 0,
				cooldown_minutes: 0
			}
		]);
	});

	it('palier d’un fractionné : ses durées sont copiées (D15)', () => {
		n = 0;
		const d = draftFromProgram(
			source({
				items: [item({ id: 'a', order: 1, work_seconds: 120, sets: 6 })],
				stages: [{ ...stage('a', '2026-12-15'), reps: 0, work_seconds: 150, warmup_minutes: 5 }]
			}),
			newKey
		);
		expect(d.stages[0]).toMatchObject({
			work_seconds: 150,
			warmup_minutes: 5,
			cooldown_minutes: 0
		});
	});

	it('ne copie aucun réglage propre au patient d’origine (seuils, pause, consigne)', () => {
		const d = draftFromProgram(source({ items: [item({})] }), newKey);
		const keys = Object.keys(d);
		for (const k of ['hr_alert', 'spo2_alert', 'effort_threshold', 'pause_start', 'safety_note'])
			expect(keys).not.toContain(k);
	});

	it('l’enregistrement crée un NOUVEAU programme, sans toucher à celui d’origine', () => {
		const d = draftFromProgram(source({ items: [item({ id: 'a' })] }), newKey);
		const ops = planProgramSave({
			program: null,
			newProgramId: 'nouveau',
			patientId: 'rose',
			kineId: 'kine',
			fields: fields(),
			originalItems: [],
			items: d.items,
			otherActiveProgramId: null,
			newId: () => 'id',
			newStages: []
		});
		expect(ops.every((op) => op.kind === 'create')).toBe(true);
		expect(JSON.stringify(ops)).not.toContain('"src"');
	});
});

function fields(): ProgramFields {
	return {
		title: 'Copie',
		goal: '',
		start_date: '2026-12-22 00:00:00.000Z',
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
