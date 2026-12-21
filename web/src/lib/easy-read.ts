/**
 * Mode « lecture facile » côté patient (tâche B8) — logique pure, testée.
 *
 * Pour les patients qui lisent mal le français, fatigués ou qui voient mal : texte plus grand,
 * consignes découpées en étapes courtes (une phrase par ligne, numérotées), un pictogramme par
 * rubrique (toujours accompagné de son titre écrit), dosage écrit en mots simples et bouton
 * « Écouter ».
 *
 * Choix important : on ne RÉÉCRIT pas les consignes (ce serait du contenu clinique à faire
 * valider). On réorganise seulement le texte déjà écrit et sourcé de la fiche : découpage en
 * phrases, ordre de lecture fixe. Rien n'est retiré : le reste de la fiche (muscles, erreurs
 * fréquentes) reste accessible dans « Plus d'infos ».
 *
 * Inspiration : règles européennes FALC (Inclusion Europe, « L'information pour tous », 2009 :
 * une idée par phrase, phrases courtes, images à côté du texte, mêmes mots pour les mêmes
 * choses) ; NHS digital service manual, « Content for people with low literacy » ; DSFR.
 */
import { easyIntervals, isIntervalItem } from './intervals.ts';
import { htmlToParagraphs } from './rich-text.ts';
import type { Exercise } from './types.ts';

/** Rubriques de la consigne, dans l'ordre où le patient les vit. */
export type EasyKind = 'start' | 'move' | 'breath' | 'careful';

export interface EasySection {
	kind: EasyKind;
	/** Titre court, à l'impératif et en tutoiement. */
	title: string;
	/** Une phrase par ligne. */
	lines: string[];
}

export const EASY_TITLES: Record<EasyKind, string> = {
	start: 'Mets-toi en place',
	move: 'Fais le mouvement',
	breath: 'Respire',
	careful: 'Attention'
};

/**
 * Découpe un texte en phrases courtes. Coupe après « . », « ! », « ? », « … » et sur les
 * points-virgules (souvent utilisés pour énumérer). Une coupure suivie d'une minuscule ou d'un
 * chiffre n'était pas une fin de phrase (« env. 20 cm », « 5 s. puis ») : on recolle.
 */
export function splitSentences(text: string): string[] {
	const clean = text.replace(/\s+/g, ' ').trim();
	if (!clean) return [];
	const merged: string[] = [];
	for (const piece of clean.split(/(?<=[.!?…;])\s+/)) {
		const prev = merged.at(-1);
		if (prev && !prev.endsWith(';') && /^[a-zà-ÿ0-9]/.test(piece)) {
			merged[merged.length - 1] = `${prev} ${piece}`;
		} else merged.push(piece);
	}
	return merged.map(tidy).filter(Boolean);
}

/** Au-delà, une phrase de position de départ est découpée en morceaux (voir `splitPosition`). */
const LONG_POSITION = 80;

/**
 * La position de départ est souvent une longue énumération séparée par des virgules (« Assis…,
 * pieds à plat…, bras croisés… ») : en lecture facile, on en fait une liste à cocher, un
 * morceau par ligne. Les virgules entre parenthèses ne coupent pas.
 */
export function splitPosition(text: string): string[] {
	return splitSentences(text).flatMap((sentence) => {
		if (sentence.length <= LONG_POSITION) return [sentence];
		const parts: string[] = [];
		let depth = 0;
		let current = '';
		for (const char of sentence) {
			if (char === '(') depth++;
			if (char === ')') depth = Math.max(0, depth - 1);
			if (char === ',' && depth === 0) {
				parts.push(current);
				current = '';
			} else current += char;
		}
		parts.push(current);
		return parts.map(tidy).filter(Boolean);
	});
}

/** Majuscule au début, point à la fin (le point-virgule d'énumération devient un point). */
function tidy(sentence: string): string {
	let s = sentence.trim().replace(/\s*;$/, '');
	if (!s) return '';
	s = s[0].toUpperCase() + s.slice(1);
	return /[.!?…:]$/.test(s) ? s : `${s}.`;
}

/** Rubriques de la consigne en lecture facile, construites depuis la fiche (rien d'inventé). */
export function easySections(
	exercise: Pick<Exercise, 'start_position' | 'instructions' | 'breathing' | 'precautions'>
): EasySection[] {
	const sections: EasySection[] = [];
	const add = (kind: EasyKind, lines: string[]) => {
		if (lines.length > 0) sections.push({ kind, title: EASY_TITLES[kind], lines });
	};
	add('start', splitPosition(exercise.start_position));
	add('move', htmlToParagraphs(exercise.instructions).flatMap(splitSentences));
	add('breath', splitSentences(exercise.breathing));
	add('careful', splitSentences(exercise.precautions));
	return sections;
}

export interface EasyDosageInput {
	sets: number;
	reps: number;
	hold_seconds: number;
	rest_seconds: number;
	/** Fractionné (idée 8) : voir intervals.ts. */
	work_seconds?: number;
	warmup_minutes?: number;
	cooldown_minutes?: number;
}

const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n > 1 ? many : word}`;

function duration(seconds: number): string {
	if (seconds < 60) return plural(seconds, 'seconde');
	const min = Math.floor(seconds / 60);
	const s = seconds % 60;
	return s ? `${plural(min, 'minute')} et ${plural(s, 'seconde')}` : plural(min, 'minute');
}

/**
 * Le dosage prescrit par le kiné, en phrases simples sans symbole (pas de « × » ni « rép. »).
 * Ex. : « Fais 3 fois : 10 mouvements. », « Tiens 5 secondes à chaque mouvement. »,
 * « Repose-toi 30 secondes entre deux fois. »
 */
export function easyDosage(item: EasyDosageInput): string[] {
	if (isIntervalItem(item)) return easyIntervals(item);
	const lines: string[] = [];
	if (item.reps > 0) {
		lines.push(
			item.sets > 1
				? `Fais ${item.sets} fois : ${plural(item.reps, 'mouvement')}.`
				: `Fais ${plural(item.reps, 'mouvement')}.`
		);
		if (item.hold_seconds > 0) {
			lines.push(`Tiens la position ${duration(item.hold_seconds)} à chaque mouvement.`);
		}
	} else if (item.hold_seconds > 0) {
		lines.push(
			item.sets > 1
				? `Fais ${item.sets} fois : tiens la position ${duration(item.hold_seconds)}.`
				: `Tiens la position ${duration(item.hold_seconds)}.`
		);
	} else {
		lines.push(item.sets > 1 ? `Fais l’exercice ${item.sets} fois.` : 'Fais l’exercice 1 fois.');
	}
	if (item.sets > 1 && item.rest_seconds > 0) {
		lines.push(`Repose-toi ${duration(item.rest_seconds)} entre deux fois.`);
	}
	return lines;
}

/** Texte lu à voix haute par le bouton « Écouter » : dosage puis rubriques, dans l'ordre. */
export function easySpeech(title: string, dosage: string[], sections: EasySection[]): string {
	const parts = [`${title}.`, ...dosage];
	for (const section of sections) parts.push(`${section.title}.`, ...section.lines);
	return parts.join(' ');
}
