// Contrôle qualité image par image des clips faits dans Blender (voir blender-qc.ts) : même
// liste de défauts graves connus que les clips du code (clés `<slug>@blender`).
import { describe, expect, it } from 'vitest';
import { blenderQcSlugs, checkBlenderClip } from './blender-qc.ts';
import { graveKeys, KNOWN_GRAVE } from './library-qc.ts';

const slugs = blenderQcSlugs();

describe('contrôle qualité des clips — Blender', () => {
	it('au moins un clip Blender est contrôlé', () => {
		expect(slugs.length).toBeGreaterThan(0);
	});
	it.each(slugs)('%s', async (slug) => {
		const report = await checkBlenderClip(slug);
		const graves = graveKeys(report);
		const unexpected = graves.filter((k) => !KNOWN_GRAVE.has(k));
		const fixed = [...KNOWN_GRAVE].filter(
			(k) => k.startsWith(`${report.slug} |`) && !graves.includes(k)
		);
		expect(unexpected, 'défauts graves nouveaux (régression)').toEqual([]);
		expect(fixed, 'défauts corrigés : retirer ces lignes de known-grave-defects.json').toEqual([]);
	});
});
