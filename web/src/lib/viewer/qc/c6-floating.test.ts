/**
 * C6 : corps qui flotte et geste parasite. Les défauts trouvés À L'IMAGE par la revue de C2
 * (C2 bis), que le contrôle C1 ne voyait pas, doivent maintenant être détectés sur les ANCIENNES
 * versions des clips (fichiers gardés dans fixtures-c6/, tirés de l'historique Git), et
 * absents des versions corrigées.
 *
 * - livre ouvert couché sur le côté : corps soulevé de 21 cm (bras du dessous en béquille) ;
 * - bascule du bassin couché : avant-bras dressés au lieu des mains sur le ventre ;
 * - transfert de poids debout : mains 6 cm au-dessus du dossier ;
 * - talon-fesse debout (2 clips) : genou qui part en avant de 20 à 30 cm.
 */
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EXERCISE_CLIPS } from '../exercise-clips.ts';
import { glbQcInput } from './blender-qc.ts';
import { checkClip, type CheckId } from './clip-qc.ts';
import { qcInputOf } from './qc-notes.ts';

const FIXTURES = join(import.meta.dirname, 'fixtures-c6');

const CASES: { slug: string; check: CheckId; subject: string }[] = [
	{ slug: 'livre-ouvert-couche-cote', check: 'flotte', subject: 'thigh_r' },
	{ slug: 'bascule-bassin-couche', check: 'flotte', subject: 'hand_' },
	{ slug: 'transfert-poids-debout', check: 'flotte', subject: 'hand_' },
	{ slug: 'etirement-quadriceps-debout', check: 'parasite', subject: 'calf_l' },
	{ slug: 'flexion-genou-debout-elastique', check: 'parasite', subject: 'calf_l' }
];

describe('C6 : défauts vus à l’image en C2 bis, détectés par le contrôle', () => {
	for (const c of CASES) {
		it(`${c.slug} : ancienne version → défaut grave « ${c.check} »`, async () => {
			const report = checkClip(await glbQcInput(join(FIXTURES, `${c.slug}.glb`), c.slug));
			const found = report.defects.filter(
				(d) => d.check === c.check && d.severity === 'grave' && d.subject.startsWith(c.subject)
			);
			expect(found, JSON.stringify(report.defects.map((d) => d.message))).not.toEqual([]);
		});

		it(`${c.slug} : version corrigée → aucun « ${c.check} » grave`, () => {
			const spec = EXERCISE_CLIPS.find((s) => s.slug === c.slug)!;
			const report = checkClip(qcInputOf(spec));
			const grave = report.defects.filter((d) => d.check === c.check && d.severity === 'grave');
			expect(grave.map((d) => d.message)).toEqual([]);
			expect(report.exceptions.join('\n')).toMatch(/au contact|immobile/);
		});
	}
});
