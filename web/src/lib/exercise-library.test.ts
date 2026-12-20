/**
 * Cohérence de la bibliothèque d'exercices de démo (scripts/exercise-library.js) : chaque fiche
 * doit pouvoir être enregistrée telle quelle dans PocketBase (valeurs et longueurs du schéma)
 * et citer des sources avec un lien vérifiable.
 */
import { describe, expect, it } from 'vitest';
import { EXERCISE_LIBRARY, EXERCISE_LINKS } from '../../../scripts/exercise-library.js';
import { parseSources } from './sources.ts';

// Valeurs autorisées par la migration 1796920000_create_schema.js.
const AREAS = [
	'cheville',
	'genou',
	'hanche',
	'rachis_lombaire',
	'rachis_cervical',
	'epaule',
	'coude',
	'poignet_main',
	'global'
];
const TYPES = ['mobilite', 'renforcement', 'etirement', 'proprioception', 'cardio', 'respiratoire'];
// Valeurs du matériel : 1796920000_create_schema.js puis 1797080000_equipment_more.js.
const EQUIPMENT = [
	'aucun',
	'chaise',
	'elastique',
	'ballon',
	'step',
	'tapis',
	'poids',
	'velo',
	'plan_incline'
];
/** Mention ajoutée par le seed à la fin des précautions (voir scripts/seed.js). */
const REVIEW_NOTE_ROOM = 120;

const slugs = EXERCISE_LIBRARY.map((e) => e.slug);

describe('bibliothèque d’exercices de démo', () => {
	it('au moins 150 fiches, slugs uniques et valides', () => {
		expect(EXERCISE_LIBRARY.length).toBeGreaterThanOrEqual(150);
		expect(new Set(slugs).size).toBe(slugs.length);
		for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
		expect(new Set(EXERCISE_LIBRARY.map((e) => e.title.toLowerCase())).size).toBe(slugs.length);
	});

	describe.each(EXERCISE_LIBRARY)('$slug', (ex) => {
		it('valeurs autorisées par le schéma', () => {
			expect(ex.body_areas.length).toBeGreaterThan(0);
			for (const a of ex.body_areas) expect(AREAS).toContain(a);
			expect(TYPES).toContain(ex.type);
			expect([1, 2, 3]).toContain(ex.level);
			expect(ex.equipment.length).toBeGreaterThan(0);
			for (const eq of ex.equipment) expect(EQUIPMENT).toContain(eq);
			// « aucun » n'a pas de sens avec un autre matériel.
			if (ex.equipment.includes('aucun')) expect(ex.equipment).toEqual(['aucun']);
		});

		it('tous les textes sont remplis et tiennent dans les champs', () => {
			const limits: Record<string, number> = {
				title: 150,
				start_position: 2000,
				breathing: 1000,
				common_errors: 2000,
				precautions: 2000 - REVIEW_NOTE_ROOM,
				muscles: 1000,
				// Rangé par le seed dans `exercise_dosages` (kinés seulement, migration 1796960000).
				dosage_reference: 3000
			};
			for (const [field, max] of Object.entries(limits)) {
				const value = (ex as unknown as Record<string, string>)[field];
				expect(value?.trim(), field).toBeTruthy();
				expect(value.length, field).toBeLessThanOrEqual(max);
			}
			expect(ex.instructions).toMatch(/^<p>.+<\/p>$/s);
		});

		it('sources : au moins une avec un lien (un ouvrage peut ne pas en avoir)', () => {
			expect(ex.sources.length).toBeGreaterThan(0);
			expect(new Set(ex.sources).size).toBe(ex.sources.length);
			const joined = ex.sources.join('\n');
			expect(joined.length).toBeLessThanOrEqual(5000);
			const parsed = parseSources(joined);
			expect(parsed.some((s) => s.url?.startsWith('https://'))).toBe(true);
			for (const s of parsed) if (s.url) expect(s.url, s.text).toMatch(/^https:\/\//);
		});

		it('textes patient au tutoiement (pas de vouvoiement)', () => {
			const patientText = [
				ex.start_position,
				ex.instructions,
				ex.breathing,
				ex.common_errors,
				ex.precautions
			].join(' ');
			expect(patientText).not.toMatch(/\b(vous|votre|vos)\b/i);
		});
	});

	it('progressions : slugs existants, une entrée par slug, pas de boucle sur soi-même', () => {
		const linked = EXERCISE_LINKS.map((l) => l.slug);
		expect(new Set(linked).size).toBe(linked.length);
		for (const link of EXERCISE_LINKS) {
			expect(slugs).toContain(link.slug);
			for (const target of [link.easier, link.harder].filter(Boolean))
				expect(slugs, `${link.slug} → ${target}`).toContain(target);
			expect(link.easier).not.toBe(link.slug);
			expect(link.harder).not.toBe(link.slug);
		}
	});
});
