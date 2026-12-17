import { describe, expect, it } from 'vitest';
import { dosageSaveOp } from './exercise-dosage.ts';

describe('dosageSaveOp', () => {
	it('crée le repère seulement si le kiné a écrit quelque chose', () => {
		expect(dosageSaveOp('ex1', null, '  3 × 10  ')).toEqual({
			kind: 'create',
			collection: 'exercise_dosages',
			data: { exercise: 'ex1', dosage_reference: '3 × 10' }
		});
		expect(dosageSaveOp('ex1', null, '   ')).toBeNull();
		expect(dosageSaveOp('ex1', null, '')).toBeNull();
	});

	it('met à jour un repère existant seulement s’il a changé', () => {
		const existing = { id: 'd1', dosage_reference: '3 × 10' };
		expect(dosageSaveOp('ex1', existing, '3 × 10 ')).toBeNull();
		expect(dosageSaveOp('ex1', existing, '2 × 15')).toEqual({
			kind: 'update',
			collection: 'exercise_dosages',
			id: 'd1',
			data: { dosage_reference: '2 × 15' }
		});
	});

	it('un repère vidé est enregistré vide (jamais supprimé en silence)', () => {
		expect(dosageSaveOp('ex1', { id: 'd1', dosage_reference: '3 × 10' }, '')).toEqual({
			kind: 'update',
			collection: 'exercise_dosages',
			id: 'd1',
			data: { dosage_reference: '' }
		});
	});
});
