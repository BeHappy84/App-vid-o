import { describe, expect, it } from 'vitest';
import { csvCell, safeFileName, toCsv } from './csv.ts';

describe('CSV pour tableur français', () => {
	it('écrit les valeurs simples', () => {
		expect(csvCell('Pont fessier')).toBe('Pont fessier');
		expect(csvCell(3)).toBe('3');
		expect(csvCell(2.5)).toBe('2,5'); // virgule décimale
		expect(csvCell(true)).toBe('oui');
		expect(csvCell(false)).toBe('non');
		expect(csvCell(null)).toBe('');
		expect(csvCell(undefined)).toBe('');
		expect(csvCell(Number.NaN)).toBe('');
	});

	it('met entre guillemets ce qui casserait une ligne', () => {
		expect(csvCell('a;b')).toBe('"a;b"');
		expect(csvCell('il a dit "aïe"')).toBe('"il a dit ""aïe"""');
		expect(csvCell('ligne 1\nligne 2')).toBe('"ligne 1\nligne 2"');
	});

	it('neutralise les formules (injection CSV) dans le texte, pas dans les nombres', () => {
		expect(csvCell('=HYPERLINK("http://x")')).toBe('"\'=HYPERLINK(""http://x"")"');
		expect(csvCell('+33 6')).toBe("'+33 6");
		expect(csvCell('-2 ce matin')).toBe("'-2 ce matin");
		expect(csvCell('@moi')).toBe("'@moi");
		expect(csvCell(-2)).toBe('-2');
	});

	it('fichier complet : BOM, séparateur « ; », fins de ligne CRLF', () => {
		const csv = toCsv(
			['A', 'B'],
			[
				[1, 'x'],
				[2, null]
			]
		);
		expect(csv).toBe('﻿A;B\r\n1;x\r\n2;\r\n');
	});

	it('nom de fichier sans accents ni caractères interdits', () => {
		expect(safeFileName('Rose Imaginaire — Dos / renfo')).toBe('rose-imaginaire-dos-renfo');
		expect(safeFileName('???')).toBe('export');
	});
});
