/**
 * Groupes de boutons « radio » faits main (échelles de douleur et d'effort, ressenti, jour et
 * type d'activité) : comportement clavier attendu d'un `role="radiogroup"` (tâche A4).
 *
 * Modèle ARIA APG « Radio Group » : UN seul arrêt de tabulation pour le groupe (le choix en
 * cours, sinon le premier) ; les flèches passent au choix voisin ET le sélectionnent ;
 * Début / Fin vont au premier / dernier. Sans ça, un utilisateur de lecteur d'écran ou de
 * clavier doit tabuler 11 fois pour traverser une échelle de douleur, et les flèches annoncées
 * par son lecteur (« bouton radio, 1 sur 11 ») ne font rien.
 * Source : W3C, ARIA Authoring Practices Guide, « Radio Group Pattern » ; WCAG 2.1.1 et 4.1.2.
 */

/** Index du choix suivant pour une touche, ou null si la touche ne concerne pas le groupe. */
export function nextRadioIndex(key: string, index: number, count: number): number | null {
	if (count <= 0) return null;
	switch (key) {
		case 'ArrowRight':
		case 'ArrowDown':
			return (index + 1) % count;
		case 'ArrowLeft':
		case 'ArrowUp':
			return (index - 1 + count) % count;
		case 'Home':
			return 0;
		case 'End':
			return count - 1;
		default:
			return null;
	}
}

/** Index qui porte l'arrêt de tabulation : le choix en cours, sinon le premier. */
export function tabStopIndex(checked: readonly boolean[]): number {
	const i = checked.indexOf(true);
	return i >= 0 ? i : 0;
}

/**
 * Action Svelte à poser sur l'élément `role="radiogroup"` : gère l'arrêt de tabulation unique
 * et les flèches. Le choix passe par un `click()` sur le bouton, donc par le même code que
 * le toucher ou la souris.
 */
export function radioGroup(node: HTMLElement) {
	const radios = () => [...node.querySelectorAll<HTMLElement>('[role="radio"]')];

	const sync = () => {
		const list = radios();
		const stop = tabStopIndex(list.map((r) => r.getAttribute('aria-checked') === 'true'));
		list.forEach((r, i) => (r.tabIndex = i === stop ? 0 : -1));
	};

	const onKeydown = (event: KeyboardEvent) => {
		const list = radios();
		const index = list.indexOf(event.target as HTMLElement);
		if (index < 0) return;
		const next = nextRadioIndex(event.key, index, list.length);
		if (next === null) return;
		event.preventDefault();
		list[next].focus();
		list[next].click();
	};

	node.addEventListener('keydown', onKeydown);
	// Le choix peut changer ailleurs (brouillon repris, réinitialisation) : on suit aria-checked.
	const observer = new MutationObserver(sync);
	observer.observe(node, {
		subtree: true,
		childList: true,
		attributes: true,
		attributeFilter: ['aria-checked']
	});
	sync();

	return {
		destroy() {
			node.removeEventListener('keydown', onKeydown);
			observer.disconnect();
		}
	};
}
