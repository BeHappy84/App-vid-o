/**
 * Texte « riche » des consignes (champ `instructions`, type éditeur dans PocketBase).
 *
 * Choix de sécurité : on ne génère QUE des paragraphes (<p>) et des retours à la ligne (<br>),
 * à partir de texte échappé, et on n'affiche JAMAIS ce HTML tel quel (pas de {@html}). À
 * l'affichage, on le reconvertit en texte brut, que Svelte échappe automatiquement. Ainsi, même
 * un contenu malveillant saisi dans l'admin ne peut pas exécuter de script chez un patient.
 */

const ESCAPES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;'
};

const UNESCAPES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: ' '
};

function escapeHtml(text: string): string {
	return text.replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

function decodeEntities(text: string): string {
	return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
		if (entity[0] === '#') {
			const code =
				entity[1].toLowerCase() === 'x'
					? parseInt(entity.slice(2), 16)
					: parseInt(entity.slice(1), 10);
			return Number.isFinite(code) ? String.fromCodePoint(code) : match;
		}
		return UNESCAPES[entity.toLowerCase()] ?? match;
	});
}

/** Texte saisi (paragraphes séparés par une ligne vide) → HTML simple et sûr. */
export function textToHtml(text: string): string {
	return text
		.replace(/\r\n?/g, '\n')
		.split(/\n\s*\n/)
		.map((p) => p.trim())
		.filter(Boolean)
		.map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
		.join('');
}

/** HTML (le nôtre, ou n'importe quel HTML) → liste de paragraphes en texte brut. */
export function htmlToParagraphs(html: string): string[] {
	const text = html
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<\/(p|div|li|h[1-6])>/gi, '\n\n')
		.replace(/<[^>]*>/g, ''); // supprime toutes les autres balises
	return decodeEntities(text)
		.split(/\n\s*\n/)
		.map((p) => p.replace(/[ \t]+\n/g, '\n').trim())
		.filter(Boolean);
}

/** HTML → texte éditable dans un <textarea> (inverse de textToHtml). */
export function htmlToText(html: string): string {
	return htmlToParagraphs(html).join('\n\n');
}
