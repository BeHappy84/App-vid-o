// @ts-check
/** Fiches « cheville et pied » (rédigées le 11/12/2026, à valider par un kiné diplômé). */
import {
	MOBILITY_DOSAGE,
	NEUROMOTOR_DOSAGE,
	REF,
	STRENGTH_DOSAGE,
	STRETCH_DOSAGE
} from './refs.js';
import { p, sheet } from './sheet.js';

/** Rappel commun aux 4 exercices de cheville à l'élastique. */
const BAND_ANKLE_DOSAGE = `${STRENGTH_DOSAGE}\nAprès entorse latérale, le guide APTA (Martin 2021) et la recommandation de Vuurberg 2018 placent l’exercice thérapeutique (renforcement, équilibre) au centre de la rééducation.`;

export const CHEVILLE = [
	sheet({
		slug: 'flexion-dorsale-cheville-elastique',
		title: 'Cheville : pointe vers soi avec élastique',
		body_areas: ['cheville'],
		type: 'renforcement',
		level: 1,
		equipment: ['elastique'],
		start_position:
			'Assis jambes allongées ; l’élastique est attaché à un point fixe bas devant toi (pied de table) et passé sur le dessus du pied à travailler.',
		instructions: p(
			'Tire la pointe du pied vers toi contre l’élastique, le talon restant posé.',
			'Reviens lentement en freinant.'
		),
		common_errors:
			'Plier le genou ; bouger tout le pied vers l’intérieur ou l’extérieur ; retour trop rapide.',
		muscles: 'Tibial antérieur, long extenseur des orteils, long extenseur de l’hallux.',
		dosage_reference: BAND_ANKLE_DOSAGE,
		sources: [REF.martin2021, REF.vuurberg2018, REF.acsm2009]
	}),
	sheet({
		slug: 'flexion-plantaire-cheville-elastique',
		title: 'Cheville : pointe vers l’avant avec élastique',
		body_areas: ['cheville'],
		type: 'renforcement',
		level: 1,
		equipment: ['elastique'],
		start_position:
			'Assis jambes allongées, l’élastique passé sous la plante du pied à travailler, une extrémité dans chaque main.',
		instructions: p(
			'Pousse la pointe du pied vers l’avant contre l’élastique, comme pour appuyer sur une pédale.',
			'Reviens lentement.'
		),
		common_errors:
			'Tirer l’élastique avec les bras ; recroqueviller les orteils ; aller trop vite.',
		muscles: 'Triceps sural (gastrocnémiens, soléaire), long fléchisseur des orteils.',
		dosage_reference: BAND_ANKLE_DOSAGE,
		sources: [REF.martin2021, REF.vuurberg2018, REF.acsm2009]
	}),
	sheet({
		slug: 'eversion-cheville-elastique',
		title: 'Cheville : pied vers l’extérieur avec élastique',
		body_areas: ['cheville'],
		type: 'renforcement',
		level: 1,
		equipment: ['elastique'],
		start_position:
			'Assis jambes allongées ; l’élastique fait le tour des deux pieds (ou est attaché à un point fixe côté intérieur du pied à travailler).',
		instructions: p(
			'Tourne la plante du pied vers l’extérieur contre l’élastique, sans tourner la jambe.',
			'Reviens lentement.'
		),
		common_errors:
			'Faire tourner toute la jambe depuis la hanche ; mouvement trop ample et rapide.',
		muscles: 'Long et court fibulaires (péroniers).',
		dosage_reference: BAND_ANKLE_DOSAGE,
		sources: [REF.martin2021, REF.vuurberg2018, REF.acsm2009]
	}),
	sheet({
		slug: 'inversion-cheville-elastique',
		title: 'Cheville : pied vers l’intérieur avec élastique',
		body_areas: ['cheville'],
		type: 'renforcement',
		level: 1,
		equipment: ['elastique'],
		start_position:
			'Assis jambes allongées ; l’élastique est attaché à un point fixe côté extérieur du pied à travailler.',
		instructions: p(
			'Tourne la plante du pied vers l’intérieur contre l’élastique, la jambe immobile.',
			'Reviens lentement.'
		),
		common_errors: 'Tourner la jambe ; mouvement en à-coups.',
		muscles: 'Tibial postérieur, tibial antérieur.',
		dosage_reference: BAND_ANKLE_DOSAGE,
		sources: [REF.martin2021, REF.vuurberg2018, REF.acsm2009],
		precautions:
			'Après une entorse récente, ce mouvement peut tirer sur le ligament blessé : ne le fais que si ton kiné te l’a indiqué, et sans douleur.'
	}),
	sheet({
		slug: 'mobilisation-cheville-cercles',
		title: 'Cercles de cheville',
		body_areas: ['cheville'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis sur une chaise, la jambe à travailler tendue devant toi, talon posé ou pied décollé.',
		instructions: p(
			'Dessine lentement de grands cercles avec la pointe du pied, dans un sens puis dans l’autre.',
			'Le mouvement vient de la cheville, la jambe reste immobile.'
		),
		common_errors:
			'Bouger la jambe au lieu de la cheville ; aller vite ; forcer dans une zone douloureuse.',
		muscles: 'Muscles de la jambe et du pied ; mobilité de la cheville et du pied.',
		dosage_reference: `${MOBILITY_DOSAGE}\nLe guide APTA (Martin 2021) aborde la récupération des amplitudes après entorse ; modalités à fixer par le kiné.`,
		sources: [REF.martin2021]
	}),
	sheet({
		slug: 'genou-au-mur-flexion-dorsale',
		title: 'Genou au mur (souplesse de cheville)',
		body_areas: ['cheville'],
		type: 'mobilite',
		level: 1,
		equipment: ['aucun'],
		start_position:
			'Debout face à un mur, le pied à travailler à quelques centimètres du mur, l’autre pied en arrière ; mains sur le mur.',
		instructions: p(
			'Avance le genou vers le mur, dans l’axe du 2e orteil, en gardant le talon au sol.',
			'Reviens, puis recommence. Recule le pied quand le genou touche facilement le mur.'
		),
		common_errors: 'Talon qui décolle ; genou qui part vers l’intérieur ; pied qui tourne.',
		muscles: 'Soléaire et gastrocnémiens (étirés) ; amplitude de flexion dorsale de la cheville.',
		dosage_reference: `${MOBILITY_DOSAGE}\nLa flexion dorsale est souvent limitée après entorse (Martin 2021).`,
		sources: [REF.martin2021, REF.vuurberg2018]
	}),
	sheet({
		slug: 'equilibre-unipodal-yeux-fermes',
		title: 'Équilibre sur une jambe, yeux fermés',
		body_areas: ['cheville', 'global'],
		type: 'proprioception',
		level: 2,
		equipment: ['chaise'],
		start_position:
			'Debout à côté d’un appui stable (plan de travail, dossier de chaise), sur la jambe à travailler, l’autre pied décollé.',
		instructions: p(
			'Une fois stable, ferme les yeux et garde l’équilibre le plus longtemps possible.',
			'Rouvre les yeux ou pose la main dès que tu perds l’équilibre.'
		),
		common_errors: 'S’éloigner de l’appui ; verrouiller le genou ; bloquer la respiration.',
		muscles:
			'Muscles de la cheville (fibulaires, tibiaux), du pied et de la hanche ; contrôle postural.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\nL’entraînement de l’équilibre est recommandé après entorse et pour prévenir la récidive (Vuurberg 2018, Martin 2021). Progression de l’équilibre unipodal yeux ouverts.`,
		sources: [REF.vuurberg2018, REF.martin2021, REF.garber2011]
	}),
	sheet({
		slug: 'equilibre-pieds-en-tandem',
		title: 'Équilibre pieds l’un devant l’autre',
		body_areas: ['cheville', 'global'],
		type: 'proprioception',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Debout à côté d’un plan de travail ou d’une chaise, une main posée dessus.',
		instructions: p(
			'Place un pied juste devant l’autre, le talon contre les orteils, comme sur une ligne.',
			'Garde la position, puis essaie de lâcher l’appui si c’est sûr. Change de pied devant.'
		),
		common_errors: 'Pieds décalés sur le côté ; regarder ses pieds ; lâcher l’appui trop tôt.',
		muscles: 'Muscles de la cheville et de la hanche ; contrôle postural.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\nLe maintien en tandem fait partie des exercices d’équilibre du programme Otago (Campbell 1997) ; les programmes d’équilibre et fonctionnels réduisent les chutes (Sherrington 2019).`,
		sources: [REF.campbell1997, REF.sherrington2019]
	}),
	sheet({
		slug: 'marche-talon-pointe',
		title: 'Marche talon-pointe sur une ligne',
		body_areas: ['cheville', 'global'],
		type: 'proprioception',
		level: 2,
		equipment: ['aucun'],
		start_position: 'Debout le long d’un mur ou d’un plan de travail, pour pouvoir t’y rattraper.',
		instructions: p(
			'Marche en posant à chaque pas le talon juste devant les orteils de l’autre pied, comme sur une ligne.',
			'Fais une dizaine de pas, fais demi-tour en sécurité et reviens.'
		),
		common_errors: 'Écarter les pieds ; marcher vite ; regarder ses pieds en permanence.',
		muscles: 'Muscles de la cheville et de la hanche ; équilibre dynamique.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\nExercice d’équilibre dynamique du programme Otago (Campbell 1997).`,
		sources: [REF.campbell1997, REF.sherrington2019]
	}),
	sheet({
		slug: 'marche-sur-les-talons',
		title: 'Marche sur les talons',
		body_areas: ['cheville', 'global'],
		type: 'proprioception',
		level: 2,
		equipment: ['aucun'],
		start_position: 'Debout le long d’un plan de travail ou d’un mur.',
		instructions: p(
			'Relève les pointes de pied et marche sur les talons une dizaine de pas.',
			'Reviens en marche normale.'
		),
		common_errors: 'Plier les hanches et pencher le buste en arrière ; lâcher l’appui trop tôt.',
		muscles: 'Tibial antérieur et releveurs des orteils ; équilibre.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\nExercice d’équilibre du programme Otago (Campbell 1997).`,
		sources: [REF.campbell1997, REF.sherrington2019]
	}),
	sheet({
		slug: 'marche-sur-la-pointe-des-pieds',
		title: 'Marche sur la pointe des pieds',
		body_areas: ['cheville', 'global'],
		type: 'proprioception',
		level: 2,
		equipment: ['aucun'],
		start_position: 'Debout le long d’un plan de travail ou d’un mur.',
		instructions: p(
			'Monte sur la pointe des pieds et marche ainsi une dizaine de pas, talons bien hauts.',
			'Reviens en marche normale.'
		),
		common_errors: 'Talons qui redescendent ; pas trop grands ; buste penché.',
		muscles: 'Triceps sural (mollets) ; muscles du pied ; équilibre.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\nExercice d’équilibre du programme Otago (Campbell 1997).`,
		sources: [REF.campbell1997, REF.sherrington2019]
	}),
	sheet({
		slug: 'elevation-talons-unipodale',
		title: 'Montée sur la pointe d’un seul pied',
		body_areas: ['cheville'],
		type: 'renforcement',
		level: 2,
		equipment: ['chaise'],
		start_position:
			'Debout sur la jambe à travailler, l’autre pied décollé, bout des doigts posés sur un appui pour l’équilibre.',
		instructions: p(
			'Monte le plus haut possible sur la pointe du pied, genou tendu.',
			'Redescends lentement, en 2 à 3 secondes.'
		),
		common_errors:
			'Pousser avec les bras ; pied qui part vers l’extérieur ; descente rapide ; petite amplitude.',
		muscles: 'Gastrocnémiens, soléaire.',
		dosage_reference: `${STRENGTH_DOSAGE}\nHébert-Losier 2017 donne la fiabilité et des valeurs normatives du test de montée sur pointe unipodale ; le guide APTA tendinopathie d’Achille (Chimenti 2024) recommande le renforcement progressif du mollet.`,
		sources: [REF.heberLosier2017, REF.chimenti2024, REF.acsm2009]
	}),
	sheet({
		slug: 'excentrique-mollet-marche-genou-tendu',
		title: 'Descente lente du talon sur une marche (genou tendu)',
		body_areas: ['cheville'],
		type: 'renforcement',
		level: 3,
		equipment: ['step'],
		start_position:
			'Debout sur le bord d’une marche, l’avant des pieds en appui, talons dans le vide, une main sur la rampe.',
		instructions: p(
			'Monte sur la pointe avec les deux pieds, puis passe tout le poids sur la jambe à travailler.',
			'Descends lentement le talon sous le niveau de la marche, genou tendu (environ 3 secondes). Remonte en t’aidant de l’autre pied.'
		),
		common_errors: 'Remonter avec la jambe travaillée ; descendre trop vite ; plier le genou.',
		muscles: 'Gastrocnémiens (travail en freinage, dit excentrique), tendon d’Achille.',
		dosage_reference: `${STRENGTH_DOSAGE}\nAlfredson 1998 : programme de 12 semaines d’exercices excentriques lourds du mollet dans la tendinopathie d’Achille chronique (15 patients, tous revenus à la course). Le protocole souvent cité (3 × 15, deux fois par jour, genou tendu et genou plié) est à relire dans l’article. Le guide APTA 2024 (Chimenti) recommande le renforcement du mollet.`,
		sources: [REF.alfredson1998, REF.chimenti2024],
		precautions:
			'Une douleur modérée du tendon pendant l’exercice peut être tolérée selon la consigne de ton kiné ; une douleur qui augmente d’un jour à l’autre ne l’est pas : parles-en.'
	}),
	sheet({
		slug: 'excentrique-mollet-marche-genou-plie',
		title: 'Descente lente du talon sur une marche (genou plié)',
		body_areas: ['cheville'],
		type: 'renforcement',
		level: 3,
		equipment: ['step'],
		start_position:
			'Même position que la version genou tendu, mais le genou de la jambe à travailler est légèrement plié.',
		instructions: p(
			'Monte sur la pointe avec les deux pieds, puis passe le poids sur la jambe à travailler en gardant le genou plié.',
			'Descends lentement le talon sous la marche, genou toujours plié. Remonte avec l’autre pied.'
		),
		common_errors: 'Tendre le genou en cours de route ; descendre trop vite.',
		muscles: 'Soléaire surtout (travail en freinage), tendon d’Achille.',
		dosage_reference: `${STRENGTH_DOSAGE}\nVariante genou plié du protocole d’Alfredson 1998 (cible le soléaire) ; à relire dans l’article et dans Chimenti 2024.`,
		sources: [REF.alfredson1998, REF.chimenti2024],
		precautions:
			'Une douleur modérée du tendon peut être tolérée selon la consigne de ton kiné ; une douleur qui augmente d’un jour à l’autre ne l’est pas : parles-en.'
	}),
	sheet({
		slug: 'etirement-soleaire-mur',
		title: 'Étirement du mollet genou plié (soléaire)',
		body_areas: ['cheville'],
		type: 'etirement',
		level: 1,
		equipment: ['aucun'],
		start_position:
			'Debout face à un mur, mains dessus ; la jambe à étirer est en arrière, pied bien droit, talon au sol.',
		instructions: p(
			'Plie les deux genoux et descends doucement, talon arrière toujours au sol, jusqu’à sentir l’étirement bas dans le mollet.',
			'Tiens, puis remonte.'
		),
		common_errors: 'Talon qui décolle ; pied arrière tourné vers l’extérieur ; rebonds.',
		muscles: 'Soléaire.',
		dosage_reference: `${STRETCH_DOSAGE}\nDans la talalgie plantaire, le guide APTA (Koc 2023) recommande les étirements du fascia plantaire et des gastrocnémiens/soléaire pour soulager la douleur à court terme.`,
		sources: [REF.koc2023, REF.garber2011]
	}),
	sheet({
		slug: 'etirement-fascia-plantaire-assis',
		title: 'Étirement de la voûte plantaire',
		body_areas: ['cheville'],
		type: 'etirement',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis, la cheville du pied à étirer posée sur le genou opposé.',
		instructions: p(
			'D’une main, tire doucement les orteils vers le haut (vers le tibia) jusqu’à sentir la voûte plantaire se tendre ; tu peux la toucher de l’autre main pour sentir la tension.',
			'Tiens, puis relâche.'
		),
		common_errors:
			'Tirer trop fort ; tirer seulement le gros orteil ; laisser la cheville en pointe.',
		muscles: 'Fascia (aponévrose) plantaire, fléchisseurs des orteils.',
		dosage_reference: `${STRETCH_DOSAGE}\nKoc 2023 (guide APTA talalgie plantaire) : étirement spécifique du fascia plantaire recommandé pour la douleur à court terme ; souvent conseillé avant les premiers pas du matin (modalités à relire).`,
		sources: [REF.koc2023, REF.garber2011]
	})
];
