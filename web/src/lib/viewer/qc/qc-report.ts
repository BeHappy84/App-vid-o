/**
 * Rapport Markdown du contrôle qualité des clips (docs/QUALITE_CLIPS.md).
 */
import type { CheckId, QcReport } from './clip-qc.ts';
import { QC_THRESHOLDS } from './clip-qc.ts';
import { JOINT_LIMITS, ROM_MARGIN, SOURCE } from './joint-limits.ts';

const CHECK_LABEL: Record<CheckId, string> = {
	sol: 'Pénétration du sol',
	materiel: 'Pénétration du matériel',
	glissement: "Glissement d'un appui",
	amplitude: 'Amplitude hors normes',
	interpenetration: 'Interpénétration du corps',
	'a-coup': 'Saut / à-coup',
	boucle: 'Boucle qui saute',
	cote: 'Mauvais côté animé',
	flotte: 'Corps qui flotte',
	parasite: 'Geste parasite'
};

const fmt = (n: number) => String(n).replace('.', ',');

export function renderQcReport(reports: readonly QcReport[]): string {
	const T = QC_THRESHOLDS;
	const all = reports.flatMap((r) => r.defects.map((d) => ({ slug: r.slug, ...d })));
	const graves = all.filter((d) => d.severity === 'grave');
	const moderes = all.filter((d) => d.severity === 'modéré');
	const clean = reports.filter((r) => r.defects.length === 0).length;
	const lines: string[] = [
		'# Contrôle qualité des clips 3D',
		'',
		'> Fichier généré par `cd web && npm run qc:clips` (module `web/src/lib/viewer/qc/`). Ne pas',
		'> modifier à la main. Mesures image par image (30 images/s) sur le mannequin de référence.',
		'',
		`**${reports.length} clips** — ${clean} sans défaut — **${graves.length} défaut(s) grave(s)**, ` +
			`${moderes.length} modéré(s).`,
		'',
		'## Seuils',
		'',
		'| Contrôle | Modéré | Grave | Justification |',
		'| --- | --- | --- | --- |',
		`| Pénétration sol / matériel | > ${fmt(T.penetration.moderate * 100)} cm | > ${fmt(T.penetration.severe * 100)} cm | ≈ 5 px à l'écran ; écrasement des tissus mous en appui |`,
		`| Glissement d'un appui | > ${fmt(T.slide.moderate * 100)} cm | > ${fmt(T.slide.severe * 100)} cm | un appui fixe ne bouge pas (Kovar 2002) ; bande de contact ${fmt(T.contactBand * 100)} cm |`,
		`| Interpénétration du corps | > ${fmt(T.selfPenetration.moderate * 100)} cm | > ${fmt(T.selfPenetration.severe * 100)} cm | au-delà du recouvrement au repos |`,
		`| Amplitude articulaire | > borne normale | > borne + ${ROM_MARGIN}° | AAOS (Norkin & White) ; marge goniométrique (Gajdosik 1987) |`,
		`| Vitesse angulaire d'un os | > ${T.angularVelocity.moderate} °/s | > ${T.angularVelocity.severe} °/s | geste de rééducation lent et contrôlé |`,
		`| Accélération angulaire | > ${T.angularAcceleration.moderate} °/s² | > ${T.angularAcceleration.severe} °/s² | à-coup visible d'une image à l'autre |`,
		`| Vitesse du bassin | > ${fmt(T.pelvisSpeed.moderate)} m/s | > ${T.pelvisSpeed.severe} m/s | se lever d'une chaise : < 1 m/s |`,
		`| Boucle | — | > ${fmt(T.loop.angle)}° ou ${T.loop.distance * 1000} mm | première image = dernière |`,
		`| Côté | — | droite > ${T.side.ratio} × gauche | exercice d'un seul côté animé à gauche (sauf exception déclarée) |`,
		'',
		'Bornes articulaires (degrés) : ' +
			Object.values(JOINT_LIMITS)
				.map((l) => `${l.label} ${l.max}`)
				.join(' · ') +
			'.',
		'',
		'Sources : ' + Object.values(SOURCE).join(' — '),
		'',
		'## Défauts par gravité',
		''
	];
	if (all.length === 0) lines.push('Aucun défaut.', '');
	for (const [title, list] of [
		['Graves', graves],
		['Modérés', moderes]
	] as const) {
		if (!list.length) continue;
		lines.push(`### ${title} (${list.length})`, '');
		lines.push(
			'| Clip | Contrôle | Détail | Valeur | Seuil | Instant |',
			'| --- | --- | --- | --- | --- | --- |'
		);
		for (const d of list)
			lines.push(
				`| ${d.slug} | ${CHECK_LABEL[d.check]} | ${d.message} | ${fmt(d.value)} ${d.unit} | ${fmt(d.limit)} ${d.unit} | ${fmt(Math.round(d.time * 100) / 100)} s |`
			);
		lines.push('');
	}
	const withExceptions = reports.filter((r) => r.exceptions.length);
	if (withExceptions.length) {
		lines.push(
			'## Exceptions déclarées',
			'',
			'Écrites dans le clip (`qc`) ou déduites d’un appui que le clip déplace exprès ; chacune',
			'a sa raison. À relire : une exception injustifiée cache un défaut.',
			'',
			'| Clip | Exception |',
			'| --- | --- |'
		);
		for (const r of withExceptions)
			for (const e of r.exceptions) lines.push(`| ${r.slug} | ${e.replace(/\|/g, '\\|')} |`);
		lines.push('');
	}
	lines.push(
		'## Mesures par clip',
		'',
		'| Clip | Graves | Modérés | Sol (cm) | Matériel (cm) | Glissement (cm) | Corps (cm) | Vitesse max (°/s) | Accél. max (°/s²) | Activité G / D (°) |',
		'| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |'
	);
	for (const r of reports) {
		const g = r.defects.filter((d) => d.severity === 'grave').length;
		const m = r.metrics;
		lines.push(
			`| ${r.slug} | ${g} | ${r.defects.length - g} | ${fmt(m.maxPenetration)} | ${fmt(m.maxPropPenetration)} | ${fmt(m.maxSlide)} | ${fmt(m.maxSelfPenetration)} | ${m.maxAngularVelocity} | ${m.maxAngularAcceleration} | ${m.leftActivity} / ${m.rightActivity} |`
		);
	}
	lines.push('');
	return lines.join('\n');
}
