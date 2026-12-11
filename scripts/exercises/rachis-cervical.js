// @ts-check
/** Fiches « cou et haut du dos » (rédigées le 11/12/2026, à valider par un kiné diplômé). */
import { MOBILITY_DOSAGE, REF, STRENGTH_DOSAGE, STRETCH_DOSAGE } from './refs.js';
import { p, sheet } from './sheet.js';

/** Repère commun : place de l'exercice dans la cervicalgie (guide APTA 2017). */
const NECK_CONTEXT =
	'Le guide APTA cervicalgie (Blanpied 2017) recommande des exercices cervicaux, scapulothoraciques et de mobilité selon la catégorie de cervicalgie (détails et niveaux de preuve dans la recommandation).';

const NECK_PRECAUTIONS =
	'Mouvements lents, sans douleur. Arrête et préviens ton kiné en cas de vertiges, de troubles de la vue, de fourmillements dans les bras ou de maux de tête inhabituels.';

export const RACHIS_CERVICAL = [
	sheet({
		slug: 'flechisseurs-profonds-cou-couche',
		title: 'Hochement de tête couché (muscles profonds du cou)',
		body_areas: ['rachis_cervical'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos, genoux pliés, tête posée à plat (sur une serviette pliée si besoin), regard vers le plafond.',
		instructions: p(
			'Fais un tout petit « oui » de la tête : rentre doucement le menton comme pour allonger l’arrière de la nuque, sans décoller la tête.',
			'Tiens quelques secondes en respirant, puis relâche complètement.'
		),
		common_errors:
			'Décoller la tête ; serrer les muscles à l’avant du cou ; mâchoire crispée ; mouvement trop fort.',
		muscles: 'Fléchisseurs profonds du cou (long du cou, long de la tête).',
		dosage_reference: `${STRENGTH_DOSAGE}\nJull 2002 (essai randomisé, 200 patients) : un programme d’exercices spécifiques (dont les fléchisseurs profonds du cou) a réduit la fréquence et l’intensité des céphalées cervicogéniques, avec un effet maintenu à 12 mois. ${NECK_CONTEXT}`,
		sources: [REF.jull2002, REF.blanpied2017],
		precautions: NECK_PRECAUTIONS
	}),
	sheet({
		slug: 'rotation-cou-active',
		title: 'Rotation du cou',
		body_areas: ['rachis_cervical'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis bien droit sur une chaise, épaules détendues, regard à l’horizontale.',
		instructions: p(
			'Tourne lentement la tête d’un côté, comme pour regarder par-dessus ton épaule, jusqu’à ce que ça tire un peu.',
			'Reviens au centre, puis tourne de l’autre côté.'
		),
		common_errors: 'Tourner aussi les épaules ; pencher la tête ; aller vite.',
		muscles: 'Sterno-cléido-mastoïdien, splénius ; mobilité cervicale en rotation.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${NECK_CONTEXT}`,
		sources: [REF.blanpied2017],
		precautions: NECK_PRECAUTIONS
	}),
	sheet({
		slug: 'inclinaison-cou-active',
		title: 'Inclinaison du cou (oreille vers l’épaule)',
		body_areas: ['rachis_cervical'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis bien droit, épaules basses et détendues.',
		instructions: p(
			'Penche lentement la tête pour approcher l’oreille de l’épaule, sans monter l’épaule ni tourner le visage.',
			'Reviens au centre, puis penche de l’autre côté.'
		),
		common_errors: 'Monter l’épaule vers l’oreille ; tourner la tête ; forcer.',
		muscles: 'Trapèze supérieur, scalènes (étirés du côté opposé) ; mobilité latérale.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${NECK_CONTEXT}`,
		sources: [REF.blanpied2017],
		precautions: NECK_PRECAUTIONS
	}),
	sheet({
		slug: 'flexion-extension-cou-active',
		title: 'Flexion et extension du cou',
		body_areas: ['rachis_cervical'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis bien droit, épaules détendues.',
		instructions: p(
			'Baisse lentement le menton vers la poitrine.',
			'Remonte, puis lève doucement le regard vers le plafond, seulement aussi loin que c’est confortable.'
		),
		common_errors: 'Renverser la tête brusquement en arrière ; bouger le buste.',
		muscles: 'Fléchisseurs et extenseurs du cou ; mobilité cervicale.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${NECK_CONTEXT}`,
		sources: [REF.blanpied2017],
		precautions: NECK_PRECAUTIONS
	}),
	sheet({
		slug: 'isometrique-cou-flexion',
		title: 'Contraction du cou vers l’avant (main sur le front)',
		body_areas: ['rachis_cervical'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis bien droit, une main posée à plat sur le front.',
		instructions: p(
			'Pousse doucement le front contre la main, sans que la tête bouge (environ un tiers de ta force).',
			'Tiens quelques secondes puis relâche lentement.'
		),
		common_errors: 'Pousser trop fort ; laisser la tête bouger ; bloquer la respiration.',
		muscles: 'Fléchisseurs du cou (sterno-cléido-mastoïdien, fléchisseurs profonds).',
		dosage_reference: `${STRENGTH_DOSAGE}\n${NECK_CONTEXT}`,
		sources: [REF.blanpied2017],
		precautions: NECK_PRECAUTIONS
	}),
	sheet({
		slug: 'isometrique-cou-lateral',
		title: 'Contraction du cou sur le côté (main sur la tempe)',
		body_areas: ['rachis_cervical'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis bien droit, une main posée sur le côté de la tête, au-dessus de l’oreille.',
		instructions: p(
			'Pousse doucement la tête contre la main, sans qu’elle bouge.',
			'Tiens quelques secondes, relâche, puis fais l’autre côté.'
		),
		common_errors: 'Pousser trop fort ; hausser l’épaule ; incliner la tête.',
		muscles: 'Inclinateurs du cou (scalènes, trapèze supérieur, sterno-cléido-mastoïdien).',
		dosage_reference: `${STRENGTH_DOSAGE}\n${NECK_CONTEXT}`,
		sources: [REF.blanpied2017],
		precautions: NECK_PRECAUTIONS
	}),
	sheet({
		slug: 'isometrique-cou-extension',
		title: 'Contraction du cou vers l’arrière (mains derrière la tête)',
		body_areas: ['rachis_cervical'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis bien droit, mains croisées derrière la tête.',
		instructions: p(
			'Pousse doucement l’arrière de la tête contre les mains, menton légèrement rentré, sans bouger.',
			'Tiens quelques secondes puis relâche.'
		),
		common_errors: 'Renverser la tête ; pousser trop fort ; serrer les épaules.',
		muscles: 'Extenseurs du cou (splénius, semi-épineux, trapèze supérieur).',
		dosage_reference: `${STRENGTH_DOSAGE}\n${NECK_CONTEXT}`,
		sources: [REF.blanpied2017],
		precautions: NECK_PRECAUTIONS
	}),
	sheet({
		slug: 'etirement-trapeze-superieur',
		title: 'Étirement du haut de l’épaule (trapèze)',
		body_areas: ['rachis_cervical', 'epaule'],
		type: 'etirement',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis, la main du côté à étirer glissée sous la fesse ou tenant le bord de la chaise pour garder l’épaule basse.',
		instructions: p(
			'Penche la tête du côté opposé (oreille vers l’épaule) ; tu peux poser l’autre main sur la tête, sans tirer.',
			'Tiens en respirant, puis redresse doucement la tête.'
		),
		common_errors:
			'Tirer sur la tête avec la main ; tourner le visage ; laisser monter l’épaule étirée.',
		muscles: 'Trapèze supérieur, scalènes.',
		dosage_reference: `${STRETCH_DOSAGE}\n${NECK_CONTEXT}`,
		sources: [REF.blanpied2017, REF.garber2011],
		precautions: NECK_PRECAUTIONS
	}),
	sheet({
		slug: 'etirement-elevateur-scapula',
		title: 'Étirement de l’arrière du cou (regard vers l’aisselle)',
		body_areas: ['rachis_cervical', 'epaule'],
		type: 'etirement',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis, la main du côté à étirer tenant le bord de la chaise.',
		instructions: p(
			'Tourne la tête d’environ 45° du côté opposé, puis baisse le nez vers l’aisselle de ce côté.',
			'Tiens en respirant, puis remonte doucement.'
		),
		common_errors: 'Hausser l’épaule étirée ; tirer fort sur la tête ; arrondir le dos.',
		muscles: 'Élévateur de la scapula, trapèze supérieur.',
		dosage_reference: `${STRETCH_DOSAGE}\n${NECK_CONTEXT}`,
		sources: [REF.blanpied2017, REF.garber2011],
		precautions: NECK_PRECAUTIONS
	}),
	sheet({
		slug: 'enroulements-epaules',
		title: 'Enroulements d’épaules',
		body_areas: ['rachis_cervical', 'epaule'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis ou debout, bras relâchés le long du corps.',
		instructions: p(
			'Monte les épaules vers les oreilles, emmène-les en arrière, descends-les puis ramène-les vers l’avant : dessine de grands cercles lents.',
			'Fais quelques cercles vers l’arrière, puis vers l’avant.'
		),
		common_errors: 'Mouvement trop rapide ; bouger la tête en même temps.',
		muscles: 'Trapèze, rhomboïdes, élévateur de la scapula, dentelé antérieur.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${NECK_CONTEXT}`,
		sources: [REF.blanpied2017]
	}),
	sheet({
		slug: 'serrage-omoplates-assis',
		title: 'Serrer les omoplates',
		body_areas: ['rachis_cervical', 'epaule'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis bien droit, sans t’adosser, bras le long du corps ou coudes pliés à 90°.',
		instructions: p(
			'Rapproche les omoplates l’une de l’autre et vers le bas, comme pour les glisser dans les poches arrière, sans hausser les épaules.',
			'Tiens quelques secondes puis relâche.'
		),
		common_errors: 'Hausser les épaules ; cambrer le dos ; avancer le menton.',
		muscles: 'Rhomboïdes, trapèze moyen et inférieur.',
		dosage_reference: `${STRENGTH_DOSAGE}\n${NECK_CONTEXT}`,
		sources: [REF.blanpied2017, REF.cools2007]
	}),
	sheet({
		slug: 'rotation-thoracique-assis',
		title: 'Rotation du haut du dos assis',
		body_areas: ['rachis_cervical', 'global'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis au bord d’une chaise, pieds à plat, bras croisés sur la poitrine (mains sur les épaules opposées).',
		instructions: p(
			'Tourne lentement le buste d’un côté, la tête suivant le mouvement, le bassin restant face à l’avant.',
			'Reviens au centre et tourne de l’autre côté.'
		),
		common_errors: 'Tourner le bassin ; se pencher ; forcer avec élan.',
		muscles: 'Obliques, rotateurs du rachis ; mobilité du rachis thoracique.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${NECK_CONTEXT}`,
		sources: [REF.blanpied2017]
	}),
	sheet({
		slug: 'livre-ouvert-couche-cote',
		title: 'Livre ouvert (rotation du dos couché sur le côté)',
		body_areas: ['rachis_cervical', 'epaule', 'global'],
		type: 'mobilite',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le côté, hanches et genoux pliés à 90°, bras tendus devant toi l’un sur l’autre, tête posée sur un coussin.',
		instructions: p(
			'Ouvre le bras du dessus vers l’arrière comme la page d’un livre, en suivant la main du regard ; les genoux restent l’un sur l’autre.',
			'Reviens lentement fermer le livre. Fais les deux côtés.'
		),
		common_errors: 'Genoux qui se séparent ; forcer l’épaule en fin d’amplitude ; aller vite.',
		muscles: 'Mobilité du rachis thoracique en rotation ; étirement des pectoraux.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${NECK_CONTEXT}`,
		sources: [REF.blanpied2017, REF.garber2011]
	})
];
