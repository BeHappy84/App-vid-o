/**
 * Exceptions du contrôle qualité pour un clip fabriqué par le code : celles écrites dans la
 * spécification (`spec.qc`, toujours avec une raison) + les glissements VOULUS déduits des
 * appuis bloqués qui se déplacent (`lock` avec un décalage : talon qui glisse vers les fesses…).
 */
import { EXERCISE_LIBRARY } from '../../../../../scripts/exercise-library.js';
import { buildClip, type ClipSpec, type Effector } from '../clip-builder.ts';
import type { QcInput, QcNotes } from './clip-qc.ts';

/** Os qui portent l'appui d'une extrémité bloquée. */
const CONTACT_BONES: Record<Effector, string[]> = {
	foot_l: ['foot_l', 'ball_l'],
	foot_r: ['foot_r', 'ball_r'],
	hand_l: ['hand_l'],
	hand_r: ['hand_r']
};

export function qcNotesOf(spec: ClipSpec): QcNotes {
	const moved = new Set<Effector>();
	for (let i = 0; i <= 60; i++) {
		const lock = spec.frame(i / 60).lock ?? {};
		for (const [name, offset] of Object.entries(lock) as [Effector, readonly number[]][]) {
			if (Math.hypot(...offset) > 0.01) moved.add(name);
		}
	}
	const slides = [...(spec.qc?.slides ?? [])];
	if (moved.size)
		slides.push({
			bones: [...moved].flatMap((e) => CONTACT_BONES[e]),
			reason: 'appui déplacé volontairement par le clip (décalage de `lock`)'
		});
	return { ...spec.qc, slides };
}

/** Entrée complète du contrôle pour un clip du code (étirement d'après le type de la fiche). */
export function qcInputOf(spec: ClipSpec): QcInput {
	const { clip, props, belt } = buildClip(spec);
	const sheet = EXERCISE_LIBRARY.find((e) => e.slug === spec.slug);
	return {
		slug: spec.slug,
		clip,
		props,
		notes: qcNotesOf(spec),
		stretch: sheet?.type === 'etirement',
		belt
	};
}
