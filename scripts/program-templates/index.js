// @ts-check
/**
 * Bibliothèque des programmes modèles (demande de Nathan du 18/12/2026).
 *
 * L'ordre fixe les identifiants du seed : ajouter toujours à la FIN (nouveau lot en dernier).
 * Cohérence testée par web/src/lib/program-templates.test.ts (exercices existants, dosages
 * dans les bornes, sources citées, statut « à valider »).
 */
import { FOR_WHOM } from './for-whom.js';
import { normalizeItem } from './helpers.js';
import { LOT1 } from './lot1.js';
import { LOT2 } from './lot2.js';
import { LOT3 } from './lot3.js';
import { LOT4 } from './lot4.js';
import { LOT5 } from './lot5.js';
import { LOT6 } from './lot6.js';
import { LOT7 } from './lot7.js';
import { LOT8 } from './lot8.js';
import { ROUTINES_ETIREMENT } from './routines-etirement.js';

// Routines d'étirement (D17, catégorie « souplesse ») après les 30 modèles : l'ordre fixe les
// identifiants du seed, on ajoute toujours à la fin.
// Ajouts À LA FIN seulement : les identifiants du seed suivent l'ordre (routines D17 = 31 à 38).
const ALL = [
	...LOT1,
	...LOT2,
	...LOT3,
	...LOT4,
	...LOT5,
	...LOT6,
	...ROUTINES_ETIREMENT,
	...LOT7,
	...LOT8
];

/** Modèles prêts pour le seed (exercices normalisés, sources en une chaîne, « à valider »). */
export const PROGRAM_TEMPLATES = ALL.map(
	({ frequency: _frequency, missing, sources, items, for_whom, ...t }) => ({
		...t,
		items: items.map(normalizeItem),
		missing: missing ?? '',
		// « Pour qui » (20/12/2026) : profil, phase, critères d'entrée, ce qui n'est pas couvert.
		// Lots écrits après le 20/12 : « Pour qui » dans le modèle lui-même.
		for_whom: for_whom ?? FOR_WHOM[t.slug],
		sources: sources.join('\n'),
		status: /** @type {'a_valider'} */ ('a_valider')
	})
);

/** Pourquoi chaque situation est dans la liste (fréquence), pour le journal et la relecture. */
export const TEMPLATE_FREQUENCY = ALL.map((t) => ({ slug: t.slug, frequency: t.frequency }));
