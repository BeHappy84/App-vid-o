/**
 * Références bibliographiques d'un exercice : stockées en texte, UNE référence par ligne
 * (« Auteurs. Titre. Revue. Année. https://… »). On sépare le texte et le dernier lien web
 * pour afficher la référence avec un lien cliquable (ouvert hors de l'app).
 */

export interface SourceRef {
	/** Référence sans son lien (ou complète s'il n'y a pas de lien). */
	text: string;
	/** Lien http(s) trouvé en fin de ligne, sinon null. */
	url: string | null;
}

/** Lien http(s) en fin de ligne (on ignore une ponctuation finale éventuelle). */
const TRAILING_URL = /\s*(https?:\/\/\S+?)[.,;)]?\s*$/;

export function parseSources(raw: string | null | undefined): SourceRef[] {
	if (!raw) return [];
	return raw
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter((line) => line.length > 0)
		.map((line) => {
			const match = TRAILING_URL.exec(line);
			if (!match || match.index === 0) return { text: line, url: null };
			const text =
				line
					.slice(0, match.index)
					.trim()
					.replace(/[\s.]+$/, '') + '.';
			return { text, url: match[1] };
		});
}
