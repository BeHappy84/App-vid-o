import { describe, expect, it } from 'vitest';
import { htmlToParagraphs, htmlToText, textToHtml } from './rich-text.ts';

describe('consignes en texte riche', () => {
	it('transforme des paragraphes en HTML simple', () => {
		expect(textToHtml('Premier\nsuite\n\nSecond')).toBe('<p>Premier<br>suite</p><p>Second</p>');
	});

	it('échappe le HTML saisi', () => {
		expect(textToHtml('<script>alert(1)</script>')).toBe(
			'<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>'
		);
	});

	it('fait l’aller-retour texte → HTML → texte', () => {
		const text = 'Serre les fessiers & monte.\nTiens 2 s.\n\nRedescends « lentement ».';
		expect(htmlToText(textToHtml(text))).toBe(text);
	});

	it('réduit n’importe quel HTML à du texte (aucune balise ne passe)', () => {
		expect(
			htmlToParagraphs('<p>Un <b>mot</b></p><img src=x onerror=alert(1)><p>Deux&nbsp;mots</p>')
		).toEqual(['Un mot', 'Deux mots']);
	});

	it('lit le HTML du seed', () => {
		expect(htmlToParagraphs('<p>Fléchis le genou.</p><p>Tiens 2 secondes.</p>')).toEqual([
			'Fléchis le genou.',
			'Tiens 2 secondes.'
		]);
	});
});
