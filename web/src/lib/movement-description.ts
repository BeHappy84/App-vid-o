/**
 * Description textuelle du mouvement montré par le lecteur 3D (tâche A9) — logique pure, testée.
 *
 * Le lecteur 3D est une image animée muette : pour un lecteur d'écran (ou une personne qui voit
 * mal le mannequin), on la décrit avec ce que le kiné a déjà écrit dans la fiche : position de
 * départ, mouvement, respiration, matériel, et le côté travaillé. Rien n'est inventé : sans
 * texte dans la fiche, la description le dit simplement.
 *
 * Références : WCAG 2.2, critère 1.1.1 (contenu non textuel) ; RGAA 4.1, thème 1 (images,
 * alternative et description détaillée liée par aria-describedby).
 */
import { EQUIPMENT_LABELS } from './labels.ts';
import { htmlToParagraphs } from './rich-text.ts';
import type { Equipment, Exercise, Side } from './types.ts';

export interface MovementInput {
	exercise: Pick<Exercise, 'title' | 'start_position' | 'instructions' | 'breathing' | 'equipment'>;
	/** Côté prescrit (absent dans la bibliothèque du kiné). */
	side?: Side;
	/** L'animation existe-t-elle ? (sinon : « animation à venir »). */
	animated: boolean;
}

/** Phrase terminée par un point (sans en doubler un). */
function sentence(text: string): string {
	const t = text.trim().replace(/\s+/g, ' ');
	if (!t) return '';
	return /[.!?…:]$/.test(t) ? t : `${t}.`;
}

function sideSentence(side: Side | undefined): string {
	switch (side) {
		case 'droite':
			return 'Le mannequin travaille du côté droit, comme prescrit (image inversée en miroir).';
		case 'gauche':
			return 'Le mannequin travaille du côté gauche, comme prescrit.';
		case 'les_deux':
			return 'L’animation montre un côté : fais l’exercice des deux côtés.';
		default:
			return '';
	}
}

function equipmentSentence(equipment: readonly Equipment[]): string {
	const used = equipment.filter((e) => e !== 'aucun');
	if (used.length === 0) return '';
	return `Matériel : ${used.map((e) => EQUIPMENT_LABELS[e].toLowerCase()).join(', ')}.`;
}

/** Paragraphes de la description, dans l'ordre de lecture. */
export function describeMovement(input: MovementInput): string[] {
	const { exercise } = input;
	const parts: string[] = [];
	parts.push(
		input.animated
			? `Animation 3D d’un mannequin qui montre l’exercice « ${exercise.title} ».`
			: `L’animation de l’exercice « ${exercise.title} » n’est pas encore prête : le mannequin est immobile.`
	);
	const side = sideSentence(input.side);
	if (side) parts.push(side);
	const equipment = equipmentSentence(exercise.equipment ?? []);
	if (equipment) parts.push(equipment);

	if (exercise.start_position.trim()) {
		parts.push(`Position de départ : ${sentence(exercise.start_position)}`);
	}
	const steps = htmlToParagraphs(exercise.instructions).map(sentence).filter(Boolean);
	if (steps.length > 0) parts.push(`Mouvement : ${steps.join(' ')}`);
	if (exercise.breathing.trim()) parts.push(`Respiration : ${sentence(exercise.breathing)}`);

	if (!exercise.start_position.trim() && steps.length === 0) {
		parts.push('La fiche ne décrit pas encore le mouvement : demande à ton kiné.');
	}
	return parts;
}
