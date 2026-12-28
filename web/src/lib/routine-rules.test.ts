/** Règles du serveur pour les routines de patient (pb/pb_hooks/lib/routine-rules.js, D17). */
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

interface Rules {
	MAX_ITEMS: number;
	checkRoutineItems: (items: unknown) => { error: string } | { exercises: string[] };
}
const rules = createRequire(import.meta.url)('../../../pb/pb_hooks/lib/routine-rules.js') as Rules;

const good = (exercise = 'abcdefghijklmno') => ({
	exercise,
	sets: 2,
	reps: 0,
	hold_seconds: 30,
	rest_seconds: 15,
	side: 'les_deux',
	note: ''
});

describe('vérification des exercices d’une routine de patient', () => {
	it('accepte une routine correcte et déduit les fiches (sans doublon, dans l’ordre)', () => {
		const result = rules.checkRoutineItems([
			good('aaaaaaaaaaaaaaa'),
			good('bbbbbbbbbbbbbbb'),
			{ ...good('aaaaaaaaaaaaaaa'), side: 'sans_objet' }
		]);
		expect(result).toEqual({ exercises: ['aaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbb'] });
	});

	it.each([
		['vide', []],
		['pas une liste', { a: 1 }],
		['null', null],
		['trop longue', Array.from({ length: 13 }, () => good())],
		['identifiant invalide', [good('../../etc')]],
		['séries hors bornes', [{ ...good(), sets: 0 }]],
		['maintien hors bornes', [{ ...good(), hold_seconds: 601 }]],
		['ni répétitions ni maintien', [{ ...good(), hold_seconds: 0 }]],
		['côté à choisir', [{ ...good(), side: 'a_choisir' }]],
		['côté gauche', [{ ...good(), side: 'gauche' }]],
		['consigne trop longue', [{ ...good(), note: 'x'.repeat(301) }]],
		['nombre à virgule', [{ ...good(), sets: 1.5 }]],
		['champ inattendu', [{ ...good(), load: '2 kg' }]]
	])('refuse : %s', (_label, items) => {
		expect(rules.checkRoutineItems(items)).toEqual({ error: expect.any(String) });
	});

	it('au plus 12 exercices', () => {
		expect(rules.MAX_ITEMS).toBe(12);
		expect('exercises' in rules.checkRoutineItems(Array.from({ length: 12 }, () => good()))).toBe(
			true
		);
	});
});
