// @ts-check
/** Fiches « hanche » (rédigées le 11/12/2026, à valider par un kiné diplômé). */
import { MOBILITY_DOSAGE, REF, STRENGTH_DOSAGE, STRETCH_DOSAGE } from './refs.js';
import { p, sheet } from './sheet.js';

export const HANCHE = [
	sheet({
		slug: 'clam-coquillage',
		title: 'Coquillage (clam) couché sur le côté',
		body_areas: ['hanche'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le côté opposé à la hanche à travailler, hanches et genoux pliés (environ 45° et 90°), pieds l’un sur l’autre, tête posée sur le bras.',
		instructions: p(
			'Garde les pieds collés et ouvre le genou du dessus vers le plafond, comme un coquillage qui s’ouvre, sans faire basculer le bassin en arrière.',
			'Tiens 1 à 2 secondes puis referme lentement.'
		),
		common_errors:
			'Bassin qui roule vers l’arrière ; pieds qui se séparent ; mouvement trop ample ou trop rapide.',
		muscles: 'Moyen fessier, grand fessier (partie haute), rotateurs latéraux de hanche.',
		dosage_reference: `${STRENGTH_DOSAGE}\nSelkowitz 2013 et DiStefano 2009 (EMG) ont étudié le clam parmi les exercices des fessiers ; les résultats chiffrés (activation des fessiers par rapport au tenseur du fascia lata) sont à relire dans les articles.`,
		sources: [REF.selkowitz2013, REF.distefano2009, REF.acsm2009]
	}),
	sheet({
		slug: 'clam-elastique',
		title: 'Coquillage avec élastique',
		body_areas: ['hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis', 'elastique'],
		start_position:
			'Même position que le coquillage, avec un élastique en boucle autour des cuisses, juste au-dessus des genoux.',
		instructions: p(
			'Ouvre le genou du dessus contre la résistance de l’élastique, pieds collés, bassin immobile.',
			'Referme lentement en freinant l’élastique.'
		),
		common_errors:
			'Bassin qui bascule ; élastique trop dur (amplitude qui diminue) ; retour brutal.',
		muscles: 'Moyen fessier, grand fessier (partie haute), rotateurs latéraux.',
		dosage_reference: `${STRENGTH_DOSAGE}\nProgression du coquillage sans élastique (voir Selkowitz 2013).`,
		sources: [REF.selkowitz2013, REF.distefano2009, REF.acsm2009]
	}),
	sheet({
		slug: 'pont-fessier-unipodal',
		title: 'Pont fessier sur une jambe',
		body_areas: ['hanche', 'rachis_lombaire'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos, genoux pliés, pieds à plat ; tends une jambe dans le prolongement de l’autre cuisse.',
		instructions: p(
			'Pousse dans le talon au sol et monte le bassin jusqu’à l’alignement épaule–hanche–genou, sans que le bassin penche du côté de la jambe tendue.',
			'Tiens 2 secondes puis redescends lentement.'
		),
		common_errors:
			'Bassin qui penche ou tourne ; cambrure lombaire ; crampe derrière la cuisse (rapproche le pied).',
		muscles: 'Grand fessier, ischio-jambiers, moyen fessier ; muscles du tronc en stabilisation.',
		dosage_reference: `${STRENGTH_DOSAGE}\nEkstrom 2007 : le pont unipodal fait partie des 9 exercices étudiés et sollicite fortement les fessiers ; Boren 2011 le classe aussi parmi les exercices efficaces pour les fessiers.`,
		sources: [REF.ekstrom2007, REF.boren2011, REF.acsm2009]
	}),
	sheet({
		slug: 'marche-laterale-elastique',
		title: 'Marche latérale avec élastique',
		body_areas: ['hanche', 'genou'],
		type: 'renforcement',
		level: 2,
		equipment: ['elastique'],
		start_position:
			'Debout, un élastique en boucle autour des chevilles (ou au-dessus des genoux), pieds écartés de la largeur du bassin, genoux légèrement fléchis.',
		instructions: p(
			'Fais un pas de côté en gardant l’élastique tendu, puis ramène l’autre pied sans que les pieds se touchent.',
			'Fais quelques pas dans un sens puis reviens dans l’autre, buste droit.'
		),
		common_errors:
			'Pieds qui se rejoignent (élastique détendu) ; buste qui penche à chaque pas ; pointes de pied tournées vers l’extérieur.',
		muscles: 'Moyen fessier, petit fessier, tenseur du fascia lata.',
		dosage_reference: `${STRENGTH_DOSAGE}\nDiStefano 2009 a étudié la marche latérale avec élastique ; Boren 2011 compare les exercices de fessiers les plus efficaces (classements dans les articles).`,
		sources: [REF.distefano2009, REF.boren2011, REF.acsm2009]
	}),
	sheet({
		slug: 'abduction-hanche-debout',
		title: 'Écarté de la jambe debout',
		body_areas: ['hanche'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Debout derrière une chaise, mains sur le dossier, en appui sur la jambe qui ne travaille pas.',
		instructions: p(
			'Écarte la jambe tendue sur le côté, pointe du pied vers l’avant, sans pencher le buste.',
			'Ramène-la lentement.'
		),
		common_errors:
			'Pencher le buste du côté opposé ; tourner le pied vers l’extérieur ; balancer la jambe.',
		muscles: 'Moyen et petit fessiers ; moyen fessier de la jambe d’appui en stabilisation.',
		dosage_reference: `${STRENGTH_DOSAGE}\nLe guide APTA arthrose de hanche (Koc 2025) place l’exercice thérapeutique au cœur de la prise en charge.`,
		sources: [REF.koc2025, REF.kolasinski2020, REF.acsm2009]
	}),
	sheet({
		slug: 'abduction-hanche-debout-elastique',
		title: 'Écarté de la jambe debout avec élastique',
		body_areas: ['hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['chaise', 'elastique'],
		start_position:
			'Debout derrière une chaise, mains sur le dossier, un élastique en boucle autour des chevilles.',
		instructions: p(
			'Écarte la jambe à travailler sur le côté contre l’élastique, genou tendu, buste droit.',
			'Reviens lentement en freinant.'
		),
		common_errors: 'Buste qui penche ; retour brutal ; élastique trop résistant.',
		muscles: 'Moyen et petit fessiers des deux côtés (jambe qui bouge et jambe d’appui).',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.koc2025, REF.acsm2009]
	}),
	sheet({
		slug: 'extension-hanche-debout',
		title: 'Jambe en arrière debout',
		body_areas: ['hanche'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Debout face au dossier d’une chaise, mains posées dessus, buste droit.',
		instructions: p(
			'Emmène la jambe tendue en arrière en serrant le fessier, sans cambrer le bas du dos.',
			'Ramène-la lentement.'
		),
		common_errors:
			'Cambrer le dos pour aller plus loin ; pencher le buste en avant ; plier le genou.',
		muscles: 'Grand fessier, ischio-jambiers.',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.koc2025, REF.acsm2009]
	}),
	sheet({
		slug: 'extension-hanche-sur-le-ventre',
		title: 'Élévation de jambe sur le ventre',
		body_areas: ['hanche', 'rachis_lombaire'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le ventre, front sur les mains croisées, un petit coussin sous le ventre si le bas du dos est sensible.',
		instructions: p(
			'Serre le fessier et décolle la jambe tendue de quelques centimètres, le bassin restant collé au tapis.',
			'Tiens 2 secondes puis repose-la.'
		),
		common_errors: 'Monter trop haut en cambrant ; tourner le bassin ; plier le genou.',
		muscles: 'Grand fessier, ischio-jambiers ; érecteurs du rachis en stabilisation.',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.koc2025, REF.acsm2009]
	}),
	sheet({
		slug: 'souleve-de-terre-unipodal',
		title: 'Bascule sur une jambe',
		body_areas: ['hanche', 'genou'],
		type: 'renforcement',
		level: 3,
		equipment: ['chaise'],
		start_position:
			'Debout sur la jambe à travailler, genou légèrement fléchi, une main sur une chaise si besoin.',
		instructions: p(
			'Penche le buste vers l’avant en gardant le dos droit, pendant que l’autre jambe part en arrière dans le prolongement du buste.',
			'Remonte en serrant le fessier de la jambe d’appui, bassin bien horizontal.'
		),
		common_errors:
			'Dos rond ; bassin qui s’ouvre vers le côté ; genou d’appui qui se verrouille ou rentre.',
		muscles: 'Grand fessier, ischio-jambiers, moyen fessier de la jambe d’appui.',
		dosage_reference: `${STRENGTH_DOSAGE}\nDiStefano 2009 : le soulevé de terre unipodal active fortement le grand fessier (et le moyen fessier) parmi les exercices étudiés.`,
		sources: [REF.distefano2009, REF.boren2011, REF.acsm2009]
	}),
	sheet({
		slug: 'fente-laterale',
		title: 'Fente latérale',
		body_areas: ['hanche', 'genou'],
		type: 'renforcement',
		level: 2,
		equipment: ['aucun'],
		start_position: 'Debout, pieds joints, mains sur les hanches.',
		instructions: p(
			'Fais un grand pas de côté et plie le genou de cette jambe en poussant les fesses en arrière ; l’autre jambe reste tendue.',
			'Pousse sur le pied pour revenir pieds joints.'
		),
		common_errors: 'Genou qui dépasse vers l’intérieur ; buste qui s’enroule ; talon qui décolle.',
		muscles: 'Quadriceps, grand fessier, adducteurs (jambe tendue en étirement).',
		dosage_reference: `${STRENGTH_DOSAGE}\nLa fente latérale fait partie des exercices étudiés par DiStefano 2009 (activation des fessiers).`,
		sources: [REF.distefano2009, REF.acsm2009]
	}),
	sheet({
		slug: 'adduction-hanche-couche-cote',
		title: 'Rapprochement de jambe couché sur le côté',
		body_areas: ['hanche'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le côté de la hanche à travailler ; la jambe du dessus pliée, pied posé au sol devant le genou du dessous ; la jambe du dessous tendue.',
		instructions: p(
			'Décolle la jambe du dessous, tendue, de quelques centimètres vers le plafond.',
			'Tiens 2 secondes puis repose-la lentement.'
		),
		common_errors: 'Rouler en arrière ; plier le genou ; monter trop vite.',
		muscles: 'Adducteurs de hanche (grand, long et court adducteurs, gracile).',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.kolasinski2020, REF.acsm2009]
	}),
	sheet({
		slug: 'marche-sur-place-genoux-hauts',
		title: 'Montées de genou debout',
		body_areas: ['hanche'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Debout à côté d’une chaise, une main sur le dossier, buste droit.',
		instructions: p(
			'Monte un genou vers la poitrine jusqu’à ce que la cuisse soit à l’horizontale (ou moins si c’est douloureux).',
			'Repose le pied lentement et change de jambe, comme une marche au ralenti.'
		),
		common_errors: 'Pencher le buste en arrière ; se laisser tomber sur le pied d’appui.',
		muscles:
			'Fléchisseurs de hanche (ilio-psoas, droit fémoral) ; moyen fessier de la jambe d’appui.',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.koc2025, REF.acsm2009]
	}),
	sheet({
		slug: 'etirement-flechisseurs-hanche-genou-au-sol',
		title: 'Étirement de l’avant de la hanche (un genou au sol)',
		body_areas: ['hanche', 'rachis_lombaire'],
		type: 'etirement',
		level: 2,
		equipment: ['tapis'],
		start_position:
			'Un genou au sol sur un tapis plié (côté à étirer), l’autre pied à plat devant, genou à 90°, mains sur la cuisse avant ou sur une chaise.',
		instructions: p(
			'Rentre légèrement le ventre et bascule le bassin vers l’arrière, puis avance doucement le bassin jusqu’à sentir l’étirement à l’avant de la hanche du genou posé.',
			'Garde le buste droit, tiens, puis recule.'
		),
		common_errors: 'Cambrer le bas du dos ; pencher le buste en avant ; genou avant qui rentre.',
		muscles: 'Ilio-psoas, droit fémoral (fléchisseurs de hanche).',
		dosage_reference: STRETCH_DOSAGE,
		sources: [REF.garber2011, REF.cibulka2017]
	}),
	sheet({
		slug: 'etirement-fessier-figure-4',
		title: 'Étirement du fessier couché (jambe en 4)',
		body_areas: ['hanche'],
		type: 'etirement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos, genoux pliés ; pose la cheville de la jambe à étirer sur le genou opposé.',
		instructions: p(
			'Attrape l’arrière de la cuisse de la jambe du dessous et ramène-la doucement vers toi, jusqu’à sentir l’étirement dans la fesse du côté de la cheville croisée.',
			'Tiens, épaules détendues, puis relâche.'
		),
		common_errors:
			'Décoller la tête et les épaules ; tirer brusquement ; forcer sur un genou douloureux.',
		muscles: 'Piriforme et rotateurs latéraux de hanche, grand fessier.',
		dosage_reference: STRETCH_DOSAGE,
		sources: [REF.garber2011]
	}),
	sheet({
		slug: 'etirement-adducteurs-papillon',
		title: 'Étirement des adducteurs (papillon)',
		body_areas: ['hanche'],
		type: 'etirement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Assis sur un tapis, dos droit (contre un mur si besoin), plantes des pieds l’une contre l’autre, genoux ouverts.',
		instructions: p(
			'Laisse descendre les genoux vers le sol ; tu peux appuyer très doucement avec les coudes sur l’intérieur des genoux.',
			'Tiens en grandissant le dos, puis relâche.'
		),
		common_errors: 'Arrondir le dos ; faire rebondir les genoux ; appuyer fort.',
		muscles: 'Adducteurs de hanche, gracile.',
		dosage_reference: STRETCH_DOSAGE,
		sources: [REF.garber2011]
	}),
	sheet({
		slug: 'rotations-hanche-couche-essuie-glace',
		title: 'Rotations de hanche couché (essuie-glace)',
		body_areas: ['hanche'],
		type: 'mobilite',
		level: 1,
		equipment: ['tapis'],
		start_position: 'Allongé sur le dos, jambes tendues, pieds écartés de la largeur des épaules.',
		instructions: p(
			'Fais tourner les deux jambes en même temps vers l’intérieur (pointes de pied qui se rapprochent), puis vers l’extérieur (pointes qui s’écartent), comme des essuie-glaces.',
			'Mouvement lent et régulier, dans l’amplitude confortable.'
		),
		common_errors:
			'Bouger seulement les chevilles au lieu de faire tourner toute la jambe ; forcer en fin de mouvement.',
		muscles: 'Rotateurs médiaux et latéraux de hanche ; mobilité de l’articulation de la hanche.',
		dosage_reference: `${MOBILITY_DOSAGE}\nDans l’arthrose de hanche, le guide APTA (Koc 2025, et Cibulka 2017) recommande exercice et travail de mobilité ; les modalités restent au kiné.`,
		sources: [REF.koc2025, REF.cibulka2017]
	})
];
