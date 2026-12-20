/**
 * Recherche d'un patient dans la liste du kiné (demande de Nathan du 20/12/2026 : retrouver
 * vite un patient pour lui attribuer un programme modèle). Logique pure, testée
 * (patient-search.test.ts).
 *
 * - Insensible aux accents et à la casse : « leo » trouve « Léo », « LEO » aussi.
 * - Chaque mot tapé doit se trouver dans le prénom, le nom, l'identifiant de connexion ou le
 *   motif de prise en charge (« léo genou » trouve Léo, suivi pour le genou).
 * - Tri : d'abord les patients dont un nom COMMENCE par le premier mot tapé, puis les autres,
 *   chaque groupe dans l'ordre alphabétique reçu.
 * L'app ne trie jamais selon un diagnostic ni ne propose un patient pour un modèle : le kiné
 * cherche, l'app filtre.
 */

export interface SearchablePatient {
	id: string;
	first_name: string;
	last_name: string;
	reason?: string;
	expand?: { user?: { username?: string } };
}

/** « Léo  FICTIF » → « leo fictif » (sans accents, minuscules, espaces simples). */
export function normalizeSearch(text: string): string {
	return text
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[’']/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

function haystack(p: SearchablePatient): { names: string[]; all: string } {
	const names = [p.first_name, p.last_name, p.expand?.user?.username ?? '']
		.map(normalizeSearch)
		.filter(Boolean);
	return { names, all: [...names, normalizeSearch(p.reason ?? '')].join(' ') };
}

/** Patients qui correspondent à la recherche ; recherche vide = tous, dans l'ordre reçu. */
export function searchPatients<T extends SearchablePatient>(
	list: readonly T[],
	query: string
): T[] {
	const words = normalizeSearch(query).split(' ').filter(Boolean);
	if (words.length === 0) return [...list];
	const found = list.filter((p) => {
		const { all } = haystack(p);
		return words.every((w) => all.includes(w));
	});
	const first = words[0];
	const startsWith = (p: T) =>
		haystack(p).names.some(
			(n) => n.startsWith(first) || n.split(' ').some((part) => part.startsWith(first))
		);
	return [...found.filter(startsWith), ...found.filter((p) => !startsWith(p))];
}

/** Phrase lue par les lecteurs d'écran après chaque frappe (zone « status »). */
export function searchStatus(count: number, total: number, query: string): string {
	if (!normalizeSearch(query)) return `${total} patient${total > 1 ? 's' : ''}.`;
	if (count === 0) return 'Aucun patient trouvé.';
	return `${count} patient${count > 1 ? 's' : ''} trouvé${count > 1 ? 's' : ''} sur ${total}.`;
}
