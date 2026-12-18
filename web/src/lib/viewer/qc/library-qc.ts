/**
 * Contrôle qualité des clips de la bibliothèque, partagé par les tests (un fichier de test par
 * groupe de clips, lancés en parallèle) et le script `npm run qc:clips`.
 *
 * Défauts graves CONNUS : `known-grave-defects.json`, liste explicite (clip | contrôle | sujet)
 * de ce qui reste à corriger. Les tests échouent si un défaut grave n'y figure pas (régression)
 * ET si une entrée de la liste a disparu (défaut corrigé : la liste doit être raccourcie, pour
 * qu'elle ne cache jamais rien). On ne l'allonge que par `npm run qc:clips -- --write-known`,
 * avec la raison dans docs/JOURNAL.md.
 */
import type { ClipSpec } from '../clip-builder.ts';
import { checkClip, type Defect, type QcReport } from './clip-qc.ts';
import known from './known-grave-defects.json' with { type: 'json' };
import { qcInputOf } from './qc-notes.ts';

export const KNOWN_GRAVE: ReadonlySet<string> = new Set(known as string[]);

export const defectKey = (slug: string, d: Pick<Defect, 'check' | 'subject'>): string =>
	`${slug} | ${d.check} | ${d.subject}`;

export function checkSpec(spec: ClipSpec): QcReport {
	return checkClip(qcInputOf(spec));
}

/** Clés des défauts graves d'un rapport. */
export function graveKeys(report: QcReport): string[] {
	return report.defects.filter((d) => d.severity === 'grave').map((d) => defectKey(report.slug, d));
}
