/**
 * Corps commun des tests de contrôle qualité de la bibliothèque (voir library-qc.ts).
 */
import { describe, expect, it } from 'vitest';
import type { ClipSpec } from '../clip-builder.ts';
import { checkSpec, graveKeys, KNOWN_GRAVE } from './library-qc.ts';

export function describeLibraryQc(group: string, specs: readonly ClipSpec[]): void {
	describe(`contrôle qualité des clips — ${group}`, () => {
		it.each(specs.map((s) => [s.slug, s] as const))('%s', (slug, spec) => {
			const report = checkSpec(spec);
			const graves = graveKeys(report);
			const unexpected = graves.filter((k) => !KNOWN_GRAVE.has(k));
			const fixed = [...KNOWN_GRAVE].filter(
				(k) => k.startsWith(`${slug} |`) && !graves.includes(k)
			);
			expect(unexpected, 'défauts graves nouveaux (régression)').toEqual([]);
			expect(fixed, 'défauts corrigés : retirer ces lignes de known-grave-defects.json').toEqual(
				[]
			);
		});
	});
}
