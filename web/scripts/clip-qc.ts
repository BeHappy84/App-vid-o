/**
 * Contrôle qualité de TOUS les clips de démo (code et Blender) (voir src/lib/viewer/qc/clip-qc.ts) :
 * écrit le tableau des défauts classés par gravité dans docs/QUALITE_CLIPS.md.
 *
 * Lancement : cd web && npm run qc:clips
 * Options : --only=slug1,slug2 (quelques clips, détail des défauts, sans rapport) ; --json <fichier> (résultats
 * bruts) ; --write-known (réécrit known-grave-defects.json : à justifier dans le journal).
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format } from 'prettier';
import { EXERCISE_CLIPS } from '#lib/viewer/exercise-clips.ts';
import { blenderQcSlugs, checkBlenderClip } from '#lib/viewer/qc/blender-qc.ts';
import type { QcReport } from '#lib/viewer/qc/clip-qc.ts';
import { checkSpec, graveKeys, KNOWN_GRAVE } from '#lib/viewer/qc/library-qc.ts';
import { renderQcReport } from '#lib/viewer/qc/qc-report.ts';

const here = dirname(fileURLToPath(import.meta.url));
const reports: QcReport[] = [];
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
function log(report: QcReport): void {
	reports.push(report);
	const g = report.defects.filter((d) => d.severity === 'grave').length;
	const m = report.defects.length - g;
	console.log(`${g ? '✘' : m ? '~' : '✔'} ${report.slug} : ${g} grave(s), ${m} modéré(s)`);
	if (only)
		for (const d of report.defects)
			console.log(`   ${d.severity.padEnd(6)} ${d.message} (t = ${d.time.toFixed(2)} s)`);
}
for (const spec of EXERCISE_CLIPS) {
	if (only && !only.split(',').includes(spec.slug)) continue;
	log(checkSpec(spec));
}
// Clips faits dans Blender (ceux que le lecteur joue quand ils existent) : rapport `<slug>@blender`.
for (const slug of blenderQcSlugs()) {
	if (only && !only.split(',').includes(slug)) continue;
	log(await checkBlenderClip(slug));
}
const jsonAt = process.argv.indexOf('--json');
if (jsonAt > 0) writeFileSync(process.argv[jsonAt + 1], JSON.stringify(reports, null, 1));
const graves = reports.flatMap(graveKeys);
const unexpected = graves.filter((k) => !KNOWN_GRAVE.has(k));
console.log(
	`${graves.length} défaut(s) grave(s), dont ${unexpected.length} hors de la liste connue.`
);
if (process.argv.includes('--write-known')) {
	const file = resolve(here, '../src/lib/viewer/qc/known-grave-defects.json');
	writeFileSync(file, JSON.stringify([...graves].sort(), null, '\t') + '\n');
	console.log(`Liste des défauts connus réécrite : ${file}`);
}
if (!only) {
	const out = resolve(here, '../../docs/QUALITE_CLIPS.md');
	writeFileSync(out, await format(renderQcReport(reports), { parser: 'markdown' }));
	console.log(`Rapport : ${out}`);
}
