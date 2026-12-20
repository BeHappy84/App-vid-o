import { describe, expect, it } from 'vitest';
import { normalizeSearch, searchPatients, searchStatus } from './patient-search.ts';

const P = (id: string, first: string, last: string, reason = '', username = '') => ({
	id,
	first_name: first,
	last_name: last,
	reason,
	expand: username ? { user: { username } } : undefined
});

const list = [
	P('1', 'Léo', 'Fictif', 'Rééducation genou après PTG', 'leo'),
	P('2', 'Rose', 'Imaginaire', 'Épaule, capsulite', 'rose'),
	P('3', 'Hugo', 'Exemple', 'Lombalgie chronique'),
	P('4', 'Émilie', 'Léonard', 'Cheville')
];

describe('recherche de patient', () => {
	it('normalise accents, casse, apostrophes et espaces', () => {
		expect(normalizeSearch('  ÉLÉONORE  d’Arc ')).toBe('eleonore d arc');
	});

	it('insensible aux accents et à la casse', () => {
		expect(searchPatients(list, 'LEO').map((p) => p.id)).toEqual(['1', '4']);
		expect(searchPatients(list, 'emilie').map((p) => p.id)).toEqual(['4']);
	});

	it('cherche aussi dans l’identifiant de connexion et le motif', () => {
		expect(searchPatients(list, 'rose').map((p) => p.id)).toEqual(['2']);
		expect(searchPatients(list, 'capsulite').map((p) => p.id)).toEqual(['2']);
	});

	it('tous les mots doivent se trouver (prénom + motif)', () => {
		expect(searchPatients(list, 'léo genou').map((p) => p.id)).toEqual(['1']);
		expect(searchPatients(list, 'léo épaule')).toEqual([]);
	});

	it('d’abord les noms qui commencent par le mot tapé', () => {
		// « ex » : Hugo Exemple commence par « ex » ; aucun autre.
		expect(searchPatients(list, 'ex').map((p) => p.id)).toEqual(['3']);
		const more = [P('5', 'Alex', 'Martin'), P('6', 'Xavier', 'Exelmans')];
		expect(searchPatients(more, 'ex').map((p) => p.id)).toEqual(['6', '5']);
	});

	it('recherche vide : toute la liste, dans l’ordre reçu', () => {
		expect(searchPatients(list, '   ').map((p) => p.id)).toEqual(['1', '2', '3', '4']);
	});

	it('message annoncé aux lecteurs d’écran', () => {
		expect(searchStatus(4, 4, '')).toBe('4 patients.');
		expect(searchStatus(0, 4, 'zz')).toBe('Aucun patient trouvé.');
		expect(searchStatus(1, 4, 'rose')).toBe('1 patient trouvé sur 4.');
		expect(searchStatus(2, 4, 'leo')).toBe('2 patients trouvés sur 4.');
	});
});
