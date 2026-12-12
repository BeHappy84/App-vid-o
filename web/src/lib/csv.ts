/**
 * Fichiers CSV lisibles par un tableur français (Excel, LibreOffice) sans réglage :
 *
 * - séparateur « ; » (la virgule sert de séparateur décimal en français) ;
 * - BOM UTF-8 en tête, sinon Excel lit les accents de travers ;
 * - fins de ligne CRLF (norme RFC 4180) ;
 * - cellule entre guillemets dès qu'elle contient « ; », un guillemet ou un retour à la ligne.
 *
 * Sécurité : un texte saisi par un patient (commentaire) qui commence par `=`, `+`, `-`, `@`
 * serait pris pour une FORMULE par le tableur (« injection CSV »). On le préfixe d'une
 * apostrophe pour qu'il reste du texte. Les nombres, eux, sont écrits tels quels.
 */

export type CsvCell = string | number | boolean | null | undefined;

export const CSV_SEPARATOR = ';';
const BOM = '﻿';
const FORMULA_START = /^[=+\-@\t\r]/;

/** Une cellule, prête à être écrite. */
export function csvCell(value: CsvCell): string {
	if (value === null || value === undefined) return '';
	if (typeof value === 'boolean') return value ? 'oui' : 'non';
	if (typeof value === 'number') {
		// Virgule décimale, comme l'attend un tableur français.
		return Number.isFinite(value) ? String(value).replace('.', ',') : '';
	}
	let text = value;
	if (FORMULA_START.test(text)) text = `'${text}`;
	if (/[;"\r\n]/.test(text)) text = `"${text.replaceAll('"', '""')}"`;
	return text;
}

/** Le fichier entier : une ligne d'en-têtes puis les données. */
export function toCsv(headers: readonly string[], rows: readonly (readonly CsvCell[])[]): string {
	const lines = [headers, ...rows].map((row) => row.map(csvCell).join(CSV_SEPARATOR));
	return BOM + lines.join('\r\n') + '\r\n';
}

/** Nom de fichier sûr (sans accents ni caractères interdits sous Windows). */
export function safeFileName(text: string): string {
	return (
		text
			.normalize('NFD')
			.replace(/[̀-ͯ]/g, '')
			.replace(/[^A-Za-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '')
			.toLowerCase() || 'export'
	);
}
