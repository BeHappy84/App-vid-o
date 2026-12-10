import { describe, expect, it } from 'vitest';
import { normalizeCode, suggestUsername, USERNAME_PATTERN } from './activation-rules.ts';

describe('activation', () => {
	it('accepte le code tapé avec espaces, tirets ou minuscules', () => {
		expect(normalizeCode('abcd efgh')).toBe('ABCDEFGH');
		expect(normalizeCode(' ABCD-EFGH ')).toBe('ABCDEFGH');
	});

	it('propose un identifiant valable à partir du prénom', () => {
		for (const [first, expected] of [
			['Léo', 'leo'],
			['Marie-Ève', 'marie-eve'],
			['Jean Pierre', 'jean-pierre'],
			['Zoé', 'zoe']
		]) {
			expect(suggestUsername(first)).toBe(expected);
			expect(USERNAME_PATTERN.test(expected)).toBe(true);
		}
	});

	it('règle de l’identifiant : 3 à 30 caractères, sans accent ni espace', () => {
		expect(USERNAME_PATTERN.test('leo')).toBe(true);
		expect(USERNAME_PATTERN.test('jade.test_2')).toBe(true);
		expect(USERNAME_PATTERN.test('lé')).toBe(false);
		expect(USERNAME_PATTERN.test('ab')).toBe(false);
		expect(USERNAME_PATTERN.test('-abc')).toBe(false);
		expect(USERNAME_PATTERN.test('a b c')).toBe(false);
	});
});
