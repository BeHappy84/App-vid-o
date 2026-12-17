import { describe, expect, it } from 'vitest';
import { nextRadioIndex, tabStopIndex } from './radio-group.ts';

describe('groupe radio au clavier', () => {
	it('flèches : voisin, en boucle aux extrémités', () => {
		expect(nextRadioIndex('ArrowRight', 0, 11)).toBe(1);
		expect(nextRadioIndex('ArrowDown', 3, 11)).toBe(4);
		expect(nextRadioIndex('ArrowRight', 10, 11)).toBe(0);
		expect(nextRadioIndex('ArrowLeft', 0, 11)).toBe(10);
		expect(nextRadioIndex('ArrowUp', 5, 11)).toBe(4);
	});

	it('Début et Fin', () => {
		expect(nextRadioIndex('Home', 7, 11)).toBe(0);
		expect(nextRadioIndex('End', 2, 3)).toBe(2);
	});

	it('autres touches (Tab, Entrée, Espace) : laissées au navigateur', () => {
		for (const key of ['Tab', 'Enter', ' ', 'a']) expect(nextRadioIndex(key, 2, 5)).toBeNull();
		expect(nextRadioIndex('ArrowRight', 0, 0)).toBeNull();
	});

	it('un seul arrêt de tabulation : le choix en cours, sinon le premier', () => {
		expect(tabStopIndex([false, false, true])).toBe(2);
		expect(tabStopIndex([false, false, false])).toBe(0);
		expect(tabStopIndex([])).toBe(0);
	});
});
