import { describe, expect, it } from 'vitest';
import {
	easyDosage,
	easySections,
	easySpeech,
	splitPosition,
	splitSentences
} from './easy-read.ts';

describe('lecture facile : découpage en phrases courtes', () => {
	it('une phrase par ligne', () => {
		expect(splitSentences('Monte le bassin. Tiens 2 secondes ! Redescends ?')).toEqual([
			'Monte le bassin.',
			'Tiens 2 secondes !',
			'Redescends ?'
		]);
	});

	it('coupe les énumérations au point-virgule et met une majuscule', () => {
		expect(splitSentences('genoux qui rentrent ; se laisser tomber ; prendre de l’élan')).toEqual([
			'Genoux qui rentrent.',
			'Se laisser tomber.',
			'Prendre de l’élan.'
		]);
	});

	it('ne coupe pas après une abréviation, dans un nombre ou avant une minuscule', () => {
		expect(splitSentences('Pieds écartés d’env. 20 cm. Monte à 1.5 fois. Puis repose.')).toEqual([
			'Pieds écartés d’env. 20 cm.',
			'Monte à 1.5 fois.',
			'Puis repose.'
		]);
		expect(splitSentences('Tiens 5 s. puis relâche.')).toEqual(['Tiens 5 s. puis relâche.']);
	});

	it('texte vide : aucune ligne', () => {
		expect(splitSentences('  ')).toEqual([]);
	});
});

describe('lecture facile : position de départ en liste', () => {
	it('longue énumération : un morceau par ligne, parenthèses intactes', () => {
		expect(
			splitPosition(
				'Assis au milieu d’une chaise stable (dossier contre un mur, sans accoudoirs), pieds à plat écartés de la largeur des hanches, bras croisés sur la poitrine.'
			)
		).toEqual([
			'Assis au milieu d’une chaise stable (dossier contre un mur, sans accoudoirs).',
			'Pieds à plat écartés de la largeur des hanches.',
			'Bras croisés sur la poitrine.'
		]);
	});

	it('phrase courte : gardée entière', () => {
		expect(splitPosition('Debout, pieds écartés.')).toEqual(['Debout, pieds écartés.']);
	});
});

describe('lecture facile : rubriques de la fiche', () => {
	const exercise = {
		start_position: 'Allongé sur le dos, genoux fléchis.',
		instructions: '<p>Serre les fessiers puis monte le bassin.</p><p>Tiens. Redescends.</p>',
		breathing: 'Souffle en montant.',
		precautions: ''
	};

	it('garde l’ordre départ → mouvement → respiration et saute les rubriques vides', () => {
		const sections = easySections(exercise);
		expect(sections.map((s) => s.kind)).toEqual(['start', 'move', 'breath']);
		expect(sections[1].lines).toEqual([
			'Serre les fessiers puis monte le bassin.',
			'Tiens.',
			'Redescends.'
		]);
		expect(sections[0].title).toBe('Mets-toi en place');
	});

	it('n’invente rien : tout le texte vient de la fiche', () => {
		const all = easySections(exercise)
			.flatMap((s) => s.lines)
			.join(' ');
		expect(all.replace(/\s+/g, ' ')).toBe(
			'Allongé sur le dos, genoux fléchis. Serre les fessiers puis monte le bassin. Tiens. Redescends. Souffle en montant.'
		);
	});
});

describe('lecture facile : dosage en mots simples', () => {
	it('séries de répétitions, maintien et repos', () => {
		expect(easyDosage({ sets: 3, reps: 10, hold_seconds: 5, rest_seconds: 30 })).toEqual([
			'Fais 3 fois : 10 mouvements.',
			'Tiens la position 5 secondes à chaque mouvement.',
			'Repose-toi 30 secondes entre deux fois.'
		]);
	});

	it('une seule série : pas de repos annoncé', () => {
		expect(easyDosage({ sets: 1, reps: 1, hold_seconds: 0, rest_seconds: 60 })).toEqual([
			'Fais 1 mouvement.'
		]);
	});

	it('maintien seul et durées en minutes', () => {
		expect(easyDosage({ sets: 2, reps: 0, hold_seconds: 90, rest_seconds: 60 })).toEqual([
			'Fais 2 fois : tiens la position 1 minute et 30 secondes.',
			'Repose-toi 1 minute entre deux fois.'
		]);
		expect(easyDosage({ sets: 1, reps: 0, hold_seconds: 0, rest_seconds: 0 })).toEqual([
			'Fais l’exercice 1 fois.'
		]);
	});

	it('texte à écouter : titre, dosage puis rubriques', () => {
		const text = easySpeech(
			'Pont',
			['Fais 1 mouvement.'],
			[{ kind: 'breath', title: 'Respire', lines: ['Souffle.'] }]
		);
		expect(text).toBe('Pont. Fais 1 mouvement. Respire. Souffle.');
	});
});
