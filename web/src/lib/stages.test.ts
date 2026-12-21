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
			// Durées de fractionné toujours écrites (0 = exercice ordinaire, D15).
			data: {
				sets: 3,
				reps: 12,
				hold_seconds: 0,
				rest_seconds: 60,
				load: '',
				work_seconds: 0,
				warmup_minutes: 0,
				cooldown_minutes: 0
			}
		});
		expect(writes.stage).toEqual({
			id: 'st1',
			data: {
				applied_at: '2027-01-05 08:30:00.000Z',
				previous: {
					sets: 3,
					reps: 10,
					hold_seconds: 0,
					rest_seconds: 45,
					load: 'élastique jaune',
					work_seconds: 0,
					warmup_minutes: 0,
					cooldown_minutes: 0
				}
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

describe('paliers d’un fractionné (D15)', () => {
	const interval: Dosage = {
		sets: 6,
		reps: 0,
		hold_seconds: 0,
		rest_seconds: 60,
		load: 'résistance 3',
		work_seconds: 120,
		warmup_minutes: 5,
		cooldown_minutes: 3
	};
	const iDraft = (over: Partial<StageDraft> = {}): StageDraft => ({
		item: 'velo',
		due_day: '2027-01-05',
		note: '',
		...interval,
		work_seconds: 150,
		...over
	});

	it('liste les changements avec les mots du fractionné', () => {
		expect(
			dosageChanges(interval, { ...interval, sets: 8, work_seconds: 180, rest_seconds: 90 })
		).toEqual([
			{ label: 'Intervalles', from: '6', to: '8' },
			{ label: 'Actif', from: '2 min', to: '3 min' },
			{ label: 'Récupération', from: '1 min', to: '1 min 30 s' }
		]);
		expect(
			dosageChanges(interval, { ...interval, warmup_minutes: 10, cooldown_minutes: 0 })
		).toEqual([
			{ label: 'Échauffement', from: '5 min', to: '10 min' },
			{ label: 'Retour au calme', from: '3 min', to: '—' }
		]);
	});

	it('résumé : durées du fractionné, récupération non répétée', () => {
		expect(dosageSummary(interval)).toBe(
			'6 × (2 min actif / 1 min récup) · échauffement 5 min · retour au calme 3 min · résistance 3'
		);
	});

	it('validation : bornes du fractionné, pas de répétitions exigées, palier inutile refusé', () => {
		expect(validateStage(iDraft(), interval)).toBeNull();
		expect(validateStage(iDraft({ work_seconds: 5 }), interval)?.field).toBe('work_seconds');
		expect(validateStage(iDraft({ work_seconds: 0 }), interval)?.field).toBe('work_seconds');
		expect(validateStage(iDraft({ sets: 21 }), interval)?.field).toBe('sets');
		expect(validateStage(iDraft({ warmup_minutes: 61 }), interval)?.field).toBe('warmup_minutes');
		expect(validateStage(iDraft({ cooldown_minutes: -1 }), interval)?.field).toBe(
			'cooldown_minutes'
		);
		expect(validateStage(iDraft({ work_seconds: 120 }), interval)?.message).toMatch(
			/ne change rien/
		);
		// Un exercice ordinaire ne devient pas fractionné par un palier.
		expect(validateStage(draft({ work_seconds: 60 }), current)?.message).toMatch(
			/pas un fractionné/
		);
	});

	it('application : durées écrites ; un ancien palier sans durées ne casse jamais le fractionné', () => {
		const now = new Date('2027-01-05T08:30:00Z');
		const writes = applyStageWrites(interval, { id: 's', ...iDraft() }, now);
		expect(writes.item.data).toMatchObject({ sets: 6, work_seconds: 150, warmup_minutes: 5 });
		const old = applyStageWrites(
			interval,
			{ id: 's', item: 'velo', sets: 8, reps: 10, hold_seconds: 0, rest_seconds: 60, load: '' },
			now
		);
		expect(old.item.data).toMatchObject({
			sets: 8,
			reps: 0,
			work_seconds: 120,
			warmup_minutes: 5,
			cooldown_minutes: 3
		});
	});
});
