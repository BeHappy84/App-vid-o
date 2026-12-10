import { describe, expect, it } from 'vitest';
import { parseSources } from './sources.ts';

describe('parseSources', () => {
	it('sépare le texte et le lien de fin de ligne', () => {
		expect(
			parseSources(
				'Reinold MM et al. Titre. JOSPT. 2004. https://pubmed.ncbi.nlm.nih.gov/15296366/\nMcGill S. Low Back Disorders. 2016.'
			)
		).toEqual([
			{
				text: 'Reinold MM et al. Titre. JOSPT. 2004.',
				url: 'https://pubmed.ncbi.nlm.nih.gov/15296366/'
			},
			{ text: 'McGill S. Low Back Disorders. 2016.', url: null }
		]);
	});

	it('ignore les lignes vides et les valeurs absentes', () => {
		expect(parseSources('\n  \r\n')).toEqual([]);
		expect(parseSources(undefined)).toEqual([]);
		expect(parseSources(null)).toEqual([]);
	});

	it('ne prend pas un lien seul pour un texte vide', () => {
		expect(parseSources('https://exemple.org')).toEqual([
			{ text: 'https://exemple.org', url: null }
		]);
	});

	it('ignore une ponctuation finale après le lien', () => {
		expect(parseSources('HAS. Lombalgie. 2019. https://www.has-sante.fr/x.pdf.')[0].url).toBe(
			'https://www.has-sante.fr/x.pdf'
		);
	});

	it('refuse les liens non http(s)', () => {
		expect(parseSources('Titre. javascript:alert(1)')[0].url).toBeNull();
	});
});
