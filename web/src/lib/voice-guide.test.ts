import { describe, expect, it } from 'vitest';
import {
	announceExercise,
	announceHoldStart,
	announceRestEnd,
	announceSetDone,
	spokenDuration
} from './voice-guide.ts';

const base = { sets: 3, reps: 10, hold_seconds: 0, rest_seconds: 45 };

describe('guide vocal de séance (B3)', () => {
	it('annonce l’exercice : rang, nom, dosage du kiné en mots simples, côté', () => {
		const text = announceExercise({
			...base,
			index: 0,
			count: 3,
			title: 'Élévation jambe tendue',
			side: 'droite'
		});
		expect(text).toBe(
			'Exercice 1 sur 3. Élévation jambe tendue. Fais 3 fois : 10 mouvements. ' +
				'Repose-toi 45 secondes entre deux fois. Côté droit.'
		);
	});

	it('sans symbole difficile à lire pour une voix (×, « s », « rép. »)', () => {
		const text = announceExercise({
			sets: 2,
			reps: 8,
			hold_seconds: 5,
			rest_seconds: 90,
			index: 1,
			count: 2,
			title: 'Pont fessier',
			side: 'sans_objet'
		});
		expect(text).not.toMatch(/×|\brép\.|\d\s?s\b/);
		expect(text).toContain('1 minute et 30 secondes');
		expect(text).not.toContain('Côté');
	});

	it('les deux côtés : le dit', () => {
		expect(announceExercise({ ...base, index: 0, count: 1, title: 'X', side: 'les_deux' })).toMatch(
			/Fais les deux côtés\.$/
		);
	});

	it('série faite : avec ou sans repos, dernière série', () => {
		expect(announceSetDone(1, 3, 45)).toBe('Série 1 sur 3 faite. Repose-toi 45 secondes.');
		expect(announceSetDone(1, 3, 0)).toBe('Série 1 sur 3 faite.');
		expect(announceSetDone(3, 3, 0)).toMatch(/^Bravo, les 3 séries sont faites/);
		expect(announceSetDone(1, 1, 0)).toMatch(/^Bravo, c’est fait/);
	});

	it('fin du repos et chrono de maintien', () => {
		expect(announceRestEnd(2, 3)).toBe('Repos terminé. C’est reparti : série 2 sur 3.');
		expect(announceHoldStart(1)).toBe('Tiens la position 1 seconde.');
		expect(announceHoldStart(120)).toBe('Tiens la position 2 minutes.');
	});

	it('durées : singulier, pluriel, minutes', () => {
		expect(spokenDuration(1)).toBe('1 seconde');
		expect(spokenDuration(30)).toBe('30 secondes');
		expect(spokenDuration(60)).toBe('1 minute');
		expect(spokenDuration(75)).toBe('1 minute et 15 secondes');
	});
});
