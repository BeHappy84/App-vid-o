import { describe, expect, it } from 'vitest';
import { describeMovement } from './movement-description.ts';

const exercise = {
	title: 'Pont fessier',
	start_position: 'Allongé sur le dos, genoux pliés',
	instructions: '<p>Monte le bassin</p><p>Redescends doucement.</p>',
	breathing: 'Souffle en montant',
	equipment: ['tapis' as const]
};

describe('description textuelle du mouvement', () => {
	it('reprend la fiche dans l’ordre : titre, matériel, départ, mouvement, respiration', () => {
		expect(describeMovement({ exercise, animated: true })).toEqual([
			'Animation 3D d’un mannequin qui montre l’exercice « Pont fessier ».',
			'Matériel : tapis.',
			'Position de départ : Allongé sur le dos, genoux pliés.',
			'Mouvement : Monte le bassin. Redescends doucement.',
			'Respiration : Souffle en montant.'
		]);
	});

	it('indique le côté prescrit, et le miroir pour le côté droit', () => {
		expect(describeMovement({ exercise, side: 'droite', animated: true })[1]).toContain(
			'côté droit'
		);
		expect(describeMovement({ exercise, side: 'les_deux', animated: true })[1]).toContain(
			'des deux côtés'
		);
		expect(describeMovement({ exercise, side: 'sans_objet', animated: true })[1]).toBe(
			'Matériel : tapis.'
		);
	});

	it('animation pas encore prête : le dit', () => {
		expect(describeMovement({ exercise, animated: false })[0]).toContain('pas encore prête');
	});

	it('fiche vide : n’invente rien, renvoie vers le kiné', () => {
		const empty = {
			title: 'X',
			start_position: '',
			instructions: '',
			breathing: '',
			equipment: ['aucun' as const]
		};
		expect(describeMovement({ exercise: empty, animated: true })).toEqual([
			'Animation 3D d’un mannequin qui montre l’exercice « X ».',
			'La fiche ne décrit pas encore le mouvement : demande à ton kiné.'
		]);
	});

	it('entités HTML décodées, espaces nettoyés', () => {
		const html = { ...exercise, instructions: '<p>Plie  le genou&nbsp;à 90°</p>' };
		expect(describeMovement({ exercise: html, animated: true })[3]).toBe(
			'Mouvement : Plie le genou à 90°.'
		);
	});
});
