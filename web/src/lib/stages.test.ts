import { describe, expect, it } from 'vitest';
import {
	applyStageWrites,
	dosageBefore,
	dosageChanges,
	dosageSummary,
	dueStages,
	programWeek,
	sameDosage,
	stageStatus,
	validateStage,
	type StageDraft
} from './stages.ts';
import type { Dosage } from './types.ts';

const current: Dosage = { sets: 3, reps: 10, hold_seconds: 0, rest_seconds: 45, load: '' };
const draft = (over: Partial<StageDraft> = {}): StageDraft => ({
	item: 'item1',
	due_day: '2027-01-05',
	note: '',
	...current,
	reps: 12,
	...over
});

describe('paliers de progression (B7)', () => {
	it('statut : prévu, prêt le jour même et après, appliqué', () => {
		expect(stageStatus({ due_day: '2027-01-05', applied_at: '' }, '2027-01-04')).toBe('planned');
		expect(stageStatus({ due_day: '2027-01-05', applied_at: '' }, '2027-01-05')).toBe('due');
		expect(stageStatus({ due_day: '2027-01-05', applied_at: '' }, '2027-02-01')).toBe('due');
		expect(
			stageStatus({ due_day: '2027-01-05', applied_at: '2027-01-06 08:00:00.000Z' }, '2027-02-01')
		).toBe('applied');
	});

	it('rappel : seulement les paliers prêts et non appliqués, du plus ancien au plus récent', () => {
		const stages = [
			{ id: 'c', due_day: '2027-01-10', applied_at: '' },
			{ id: 'a', due_day: '2027-01-02', applied_at: '' },
			{ id: 'b', due_day: '2027-01-03', applied_at: '2027-01-03 09:00:00.000Z' },
			{ id: 'd', due_day: '2027-01-20', applied_at: '' }
		];
		const copy = structuredClone(stages);
		expect(dueStages(stages, '2027-01-10').map((s) => s.id)).toEqual(['a', 'c']);
		// Ne modifie rien (ni les paliers, ni leur ordre) : c'est un simple rappel.
		expect(stages).toEqual(copy);
	});

	it('compare les dosages (charge sans espaces superflus, 0 = non utilisé)', () => {
		expect(sameDosage(current, { ...current, load: '  ' })).toBe(true);
		expect(sameDosage(current, { ...current, reps: 12 })).toBe(false);
	});

	it('liste ce qui change, champ par champ', () => {
		expect(
			dosageChanges(current, { ...current, sets: 4, reps: 12, rest_seconds: 60, load: '1 kg' })
		).toEqual([
			{ label: 'Séries', from: '3', to: '4' },
			{ label: 'Répétitions', from: '10', to: '12' },
			{ label: 'Repos', from: 'repos 45 s', to: 'repos 1 min' },
			{ label: 'Charge', from: '—', to: '1 kg' }
		]);
		expect(dosageChanges(current, { ...current, reps: 0, hold_seconds: 30 })).toEqual([
			{ label: 'Répétitions', from: '10', to: '—' },
			{ label: 'Maintien', from: '—', to: '30 s' }
		]);
	});

	it('résume un dosage sur une ligne', () => {
		expect(dosageSummary({ ...current, load: '2 kg' })).toBe(
			'3 séries × 10 répétitions · repos 45 s · 2 kg'
		);
	});

	it('semaine du programme : 1 la première semaine, changement d’heure compris', () => {
		expect(programWeek('2027-03-22', '2027-03-22')).toBe(1);
		expect(programWeek('2027-03-22', '2027-03-28')).toBe(1);
		expect(programWeek('2027-03-22', '2027-03-29')).toBe(2); // passage à l'heure d'été le 28
		expect(programWeek('2027-03-22', '2027-04-12')).toBe(4);
		expect(programWeek('2027-03-22', '2027-03-21')).toBe(0);
		expect(programWeek('', '2027-03-21')).toBe(0);
	});

	it('validation : exercice, date, bornes, au moins une répétition ou un maintien', () => {
		expect(validateStage(draft(), current)).toBeNull();
		expect(validateStage(draft({ item: '' }), null)?.field).toBe('item');
		expect(validateStage(draft({ due_day: '' }), current)?.field).toBe('due_day');
		expect(validateStage(draft({ sets: 0 }), current)?.field).toBe('sets');
		expect(validateStage(draft({ sets: 2.5 }), current)?.field).toBe('sets');
		expect(validateStage(draft({ reps: 201 }), current)?.field).toBe('reps');
		expect(validateStage(draft({ hold_seconds: 601 }), current)?.field).toBe('hold_seconds');
		expect(validateStage(draft({ rest_seconds: -1 }), current)?.field).toBe('rest_seconds');
		expect(validateStage(draft({ reps: 0, hold_seconds: 0 }), current)?.message).toMatch(
			/répétitions ou un temps de maintien/
		);
	});

	it('refuse un palier qui ne change rien', () => {
		expect(validateStage(draft({ reps: 10 }), current)?.message).toBe(
			'Ce palier ne change rien au dosage d’avant.'
		);
	});

	it('application par le kiné : nouveau dosage + palier marqué, ancien dosage gardé', () => {
		const writes = applyStageWrites(
			{ ...current, load: 'élastique jaune' },
			{ id: 'st1', item: 'item1', sets: 3, reps: 12, hold_seconds: 0, rest_seconds: 60, load: '' },
			new Date('2027-01-05T08:30:00Z')
		);
		expect(writes.item).toEqual({
			id: 'item1',
			data: { sets: 3, reps: 12, hold_seconds: 0, rest_seconds: 60, load: '' }
		});
		expect(writes.stage).toEqual({
			id: 'st1',
			data: {
				applied_at: '2027-01-05 08:30:00.000Z',
				previous: { sets: 3, reps: 10, hold_seconds: 0, rest_seconds: 45, load: 'élastique jaune' }
			}
		});
	});

	it('dosage avant un palier : celui du palier précédent prévu, sinon le dosage en cours', () => {
		const stages = [
			{ id: 's1', item: 'i', due_day: '2027-01-05', applied_at: '', ...current, reps: 12 },
			{ id: 's2', item: 'i', due_day: '2027-01-19', applied_at: '', ...current, reps: 15 },
			{
				id: 's0',
				item: 'i',
				due_day: '2027-01-01',
				applied_at: '2027-01-01 09:00:00.000Z',
				...current,
				reps: 99
			},
			{ id: 'x', item: 'autre', due_day: '2027-01-10', applied_at: '', ...current, reps: 50 }
		];
		expect(dosageBefore(current, stages, 'i', '2027-01-04').reps).toBe(10);
		expect(dosageBefore(current, stages, 'i', '2027-01-12').reps).toBe(12);
		expect(dosageBefore(current, stages, 'i', '2027-02-01').reps).toBe(15);
		// En modifiant s2, on le compare au palier d'avant, pas à lui-même.
		expect(dosageBefore(current, stages, 'i', '2027-02-01', 's2').reps).toBe(12);
	});
});
