// @ts-check
/** Fiches « coude, poignet et main » (rédigées le 11/12/2026, à valider par un kiné diplômé). */
import { MOBILITY_DOSAGE, REF, STRENGTH_DOSAGE, STRETCH_DOSAGE } from './refs.js';
import { p, sheet } from './sheet.js';

/** Repère commun : arthrose de la main (EULAR 2018). */
export const HAND_OA =
	'EULAR 2018 (Kloppenburg) : des exercices pour améliorer la fonction et la force, et diminuer la douleur, devraient être envisagés pour chaque patient atteint d’arthrose de la main.';

/** Repère commun : épicondylalgie latérale (guide APTA 2022). */
const LATERAL_ELBOW =
	'Le guide APTA sur la douleur latérale du coude (Lucado 2022) traite des exercices de renforcement et d’étirement des épicondyliens (recommandations et niveaux de preuve dans le guide).';

export const MEMBRE_SUPERIEUR_DISTAL = [
	sheet({
		slug: 'flexion-coude-poids',
		title: 'Flexion du coude avec poids',
		body_areas: ['coude'],
		type: 'renforcement',
		level: 1,
		equipment: ['poids'],
		start_position:
			'Debout ou assis, bras le long du corps, petit poids dans la main, paume vers l’avant.',
		instructions: p(
			'Plie le coude pour monter le poids vers l’épaule, le coude restant collé au corps.',
			'Redescends lentement jusqu’à tendre le bras.'
		),
		common_errors: 'Balancer le buste ; avancer le coude ; redescendre d’un coup.',
		muscles: 'Biceps brachial, brachial, brachio-radial.',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.acsm2009]
	}),
	sheet({
		slug: 'extension-coude-poids-au-dessus-tete',
		title: 'Extension du coude au-dessus de la tête',
		body_areas: ['coude', 'epaule'],
		type: 'renforcement',
		level: 2,
		equipment: ['poids'],
		start_position:
			'Assis bien droit, le bras levé à la verticale, coude plié, le poids derrière la tête ; l’autre main soutient le coude.',
		instructions: p(
			'Tends le coude pour monter le poids vers le plafond, le bras restant vertical.',
			'Replie lentement le coude.'
		),
		common_errors: 'Cambrer le dos ; laisser le coude s’écarter ; poids trop lourd.',
		muscles: 'Triceps brachial.',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.acsm2009],
		precautions:
			'Si lever le bras au-dessus de la tête fait mal à l’épaule, fais plutôt une extension du coude penché en avant, et parles-en à ton kiné.'
	}),
	sheet({
		slug: 'extension-poignet-excentrique',
		title: 'Descente lente du poignet (extenseurs)',
		body_areas: ['coude', 'poignet_main'],
		type: 'renforcement',
		level: 2,
		equipment: ['poids', 'chaise'],
		start_position:
			'Assis, l’avant-bras posé sur une table ou sur la cuisse, la main dépassant, paume vers le bas, petit poids dans la main.',
		instructions: p(
			'Avec l’autre main, aide le poignet à remonter (main vers le haut).',
			'Lâche l’aide et laisse descendre lentement le poignet, en freinant, en 3 à 4 secondes.'
		),
		common_errors:
			'Remonter seul avec le bras douloureux ; descendre trop vite ; lever l’avant-bras.',
		muscles:
			'Court et long extenseurs radiaux du carpe, extenseur commun des doigts (travail en freinage).',
		dosage_reference: `${STRENGTH_DOSAGE}\nTyler 2010 (essai randomisé, 21 patients) : l’ajout d’un exercice excentrique des extenseurs du poignet (avec une barre souple, « Tyler twist ») au traitement habituel a amélioré les résultats dans l’épicondylalgie chronique ; un autre essai n’a pas montré d’avantage. ${LATERAL_ELBOW}`,
		sources: [REF.tyler2010, REF.lucado2022],
		precautions:
			'Une douleur légère au coude pendant l’exercice peut être acceptée si ton kiné te l’a dit ; elle doit disparaître rapidement après. Sinon, allège.'
	}),
	sheet({
		slug: 'prono-supination-marteau',
		title: 'Rotation de l’avant-bras avec un marteau',
		body_areas: ['coude', 'poignet_main'],
		type: 'renforcement',
		level: 1,
		equipment: ['poids'],
		start_position:
			'Assis, l’avant-bras posé sur une table, poignet dans le vide, tenant un marteau (ou une bouteille) par le manche, tête en haut.',
		instructions: p(
			'Tourne lentement l’avant-bras pour amener la paume vers le bas, puis vers le haut, en contrôlant le poids.',
			'Tiens le manche plus loin de la tête pour rendre l’exercice plus facile.'
		),
		common_errors: 'Bouger le coude ou l’épaule ; laisser tomber le poids d’un côté.',
		muscles: 'Pronateurs (rond et carré pronateurs) et supinateurs (supinateur, biceps).',
		dosage_reference: `${STRENGTH_DOSAGE}\n${LATERAL_ELBOW}`,
		sources: [REF.lucado2022, REF.acsm2009]
	}),
	sheet({
		slug: 'etirement-extenseurs-poignet',
		title: 'Étirement des muscles du dessus de l’avant-bras',
		body_areas: ['coude', 'poignet_main'],
		type: 'etirement',
		level: 1,
		equipment: ['aucun'],
		start_position: 'Debout ou assis, le bras à étirer tendu devant toi, paume vers le bas.',
		instructions: p(
			'Plie le poignet vers le bas et, avec l’autre main, accentue doucement en tirant le dos de la main vers toi.',
			'Tiens, puis relâche.'
		),
		common_errors: 'Plier le coude ; tirer fort sur les doigts ; aller dans la douleur.',
		muscles: 'Extenseurs du poignet et des doigts (épicondyliens latéraux).',
		dosage_reference: `${STRETCH_DOSAGE}\n${LATERAL_ELBOW}`,
		sources: [REF.lucado2022, REF.garber2011]
	}),
	sheet({
		slug: 'etirement-flechisseurs-poignet',
		title: 'Étirement des muscles du dessous de l’avant-bras',
		body_areas: ['coude', 'poignet_main'],
		type: 'etirement',
		level: 1,
		equipment: ['aucun'],
		start_position: 'Debout ou assis, le bras à étirer tendu devant toi, paume vers le haut.',
		instructions: p(
			'Plie le poignet vers le bas (doigts vers le sol) et, avec l’autre main, tire doucement les doigts vers toi.',
			'Tiens, puis relâche.'
		),
		common_errors:
			'Plier le coude ; tirer brusquement ; provoquer des fourmillements (arrête alors).',
		muscles: 'Fléchisseurs du poignet et des doigts (épicondyliens médiaux).',
		dosage_reference: STRETCH_DOSAGE,
		sources: [REF.garber2011]
	}),
	sheet({
		slug: 'flexion-poignet-poids',
		title: 'Flexion du poignet avec poids',
		body_areas: ['poignet_main'],
		type: 'renforcement',
		level: 1,
		equipment: ['poids', 'chaise'],
		start_position:
			'Assis, l’avant-bras posé sur la cuisse ou sur une table, main dans le vide, paume vers le haut, petit poids dans la main.',
		instructions: p('Monte la main en pliant le poignet vers toi.', 'Redescends lentement.'),
		common_errors: 'Lever l’avant-bras ; aller trop vite.',
		muscles: 'Fléchisseurs radial et ulnaire du carpe, long palmaire, fléchisseurs des doigts.',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.acsm2009]
	}),
	sheet({
		slug: 'extension-poignet-poids',
		title: 'Extension du poignet avec poids',
		body_areas: ['poignet_main', 'coude'],
		type: 'renforcement',
		level: 1,
		equipment: ['poids', 'chaise'],
		start_position:
			'Assis, l’avant-bras posé sur la cuisse ou sur une table, main dans le vide, paume vers le bas, petit poids dans la main.',
		instructions: p(
			'Monte le dos de la main vers le plafond en pliant le poignet.',
			'Redescends lentement.'
		),
		common_errors: 'Lever l’avant-bras ; poids trop lourd ; à-coups.',
		muscles: 'Extenseurs radiaux et ulnaire du carpe.',
		dosage_reference: `${STRENGTH_DOSAGE}\n${LATERAL_ELBOW}`,
		sources: [REF.acsm2009, REF.lucado2022]
	}),
	sheet({
		slug: 'flexion-extension-poignet-active',
		title: 'Mouvements du poignet (haut et bas)',
		body_areas: ['poignet_main'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis, l’avant-bras posé sur une table, la main dépassant du bord, paume vers le bas.',
		instructions: p(
			'Monte la main vers le plafond, puis descends-la vers le sol, lentement, dans toute l’amplitude confortable.',
			'Recommence paume vers le haut.'
		),
		common_errors: 'Bouger l’avant-bras ; forcer en fin de mouvement.',
		muscles: 'Fléchisseurs et extenseurs du poignet ; mobilité du poignet.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${HAND_OA}`,
		sources: [REF.kloppenburg2019]
	}),
	sheet({
		slug: 'inclinaisons-poignet-active',
		title: 'Mouvements du poignet (côté pouce, côté auriculaire)',
		body_areas: ['poignet_main'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis, l’avant-bras posé sur une table, paume vers le bas, la main à plat.',
		instructions: p(
			'Fais glisser la main vers le côté du pouce, puis vers le côté du petit doigt, sans bouger l’avant-bras.',
			'Mouvement lent, sans forcer.'
		),
		common_errors: 'Bouger le coude ; plier les doigts.',
		muscles: 'Inclinateurs radiaux et ulnaires du poignet ; mobilité du poignet.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${HAND_OA}`,
		sources: [REF.kloppenburg2019]
	}),
	sheet({
		slug: 'glissements-tendineux-doigts',
		title: 'Glissements des tendons des doigts',
		body_areas: ['poignet_main'],
		type: 'mobilite',
		level: 1,
		equipment: ['aucun'],
		start_position:
			'Assis, coude posé sur la table, avant-bras vertical, doigts tendus vers le plafond.',
		instructions: p(
			'Enchaîne lentement 5 positions en revenant à chaque fois doigts tendus : 1) crochet (seules les deux dernières phalanges plient) ; 2) poing complet ; 3) table (doigts tendus, pliés à la base) ; 4) poing droit (bout des doigts sur la paume) ; 5) doigts tendus.',
			'Tiens chaque position 2 à 3 secondes.'
		),
		common_errors: 'Aller trop vite ; forcer ; mélanger les positions.',
		muscles: 'Fléchisseurs superficiel et profond des doigts (glissement des tendons).',
		dosage_reference: `${MOBILITY_DOSAGE}\nExercices de glissement tendineux et nerveux : le guide APTA sur le syndrome du canal carpien (Erickson 2019) les examine ; leur niveau de preuve et la recommandation exacte sont à relire dans le guide.`,
		sources: [REF.erickson2019]
	}),
	sheet({
		slug: 'glissement-nerf-median',
		title: 'Glissement du nerf médian',
		body_areas: ['poignet_main', 'coude'],
		type: 'mobilite',
		level: 2,
		equipment: ['aucun'],
		start_position: 'Debout, le bras à travailler le long du corps.',
		instructions: p(
			'Enchaîne lentement, sans forcer : poing fermé poignet droit ; doigts tendus ; poignet en extension (dos de la main vers l’arrière) ; pouce écarté ; paume tournée vers le haut ; puis, si ton kiné l’a indiqué, tire doucement le pouce avec l’autre main.',
			'Reviens au début entre chaque série. Tu ne dois ressentir qu’une légère tension.'
		),
		common_errors:
			'Chercher la tension ou les fourmillements ; tenir longtemps la dernière position ; aller vite.',
		muscles: 'Mobilisation du nerf médian (pas de travail musculaire ciblé).',
		dosage_reference: `${MOBILITY_DOSAGE}\nErickson 2019 (guide APTA canal carpien) examine les mobilisations neurales ; niveau de preuve et modalités à relire. Exercice à réserver à une indication posée par le kiné.`,
		sources: [REF.erickson2019],
		precautions:
			'Ne provoque pas de fourmillements : s’ils apparaissent ou persistent après l’exercice, arrête et parles-en à ton kiné.'
	}),
	sheet({
		slug: 'serrage-balle-mousse',
		title: 'Serrer une balle en mousse',
		body_areas: ['poignet_main'],
		type: 'renforcement',
		level: 1,
		equipment: ['ballon'],
		start_position:
			'Assis, l’avant-bras posé sur une table, une balle souple (mousse) dans la main.',
		instructions: p(
			'Serre la balle progressivement, tiens 3 à 5 secondes.',
			'Relâche complètement et ouvre la main.'
		),
		common_errors: 'Serrer trop fort ; crisper l’épaule ; bloquer la respiration.',
		muscles: 'Fléchisseurs des doigts, muscles intrinsèques de la main.',
		dosage_reference: `${STRENGTH_DOSAGE}\n${HAND_OA}`,
		sources: [REF.kloppenburg2019, REF.acsm2009]
	}),
	sheet({
		slug: 'pince-pouce-index',
		title: 'Pince pouce–doigts',
		body_areas: ['poignet_main'],
		type: 'renforcement',
		level: 1,
		equipment: ['ballon'],
		start_position:
			'Assis, l’avant-bras posé sur la table, une petite balle en mousse (ou de la pâte) entre le pouce et l’index.',
		instructions: p(
			'Pince la balle entre la pulpe du pouce et celle de l’index, en gardant un « O » bien rond.',
			'Relâche, puis recommence avec le majeur, l’annulaire et l’auriculaire.'
		),
		common_errors: 'Pouce qui s’écrase à plat ; serrer trop fort ; poignet plié.',
		muscles:
			'Muscles thénariens (opposant, court fléchisseur du pouce), fléchisseurs des doigts, interosseux.',
		dosage_reference: `${STRENGTH_DOSAGE}\n${HAND_OA}`,
		sources: [REF.kloppenburg2019]
	}),
	sheet({
		slug: 'opposition-pouce',
		title: 'Toucher chaque doigt avec le pouce',
		body_areas: ['poignet_main'],
		type: 'mobilite',
		level: 1,
		equipment: ['aucun'],
		start_position: 'Assis, la main ouverte, doigts tendus.',
		instructions: p(
			'Touche le bout de chaque doigt avec le bout du pouce, en formant un « O », de l’index à l’auriculaire.',
			'Ouvre bien la main entre chaque doigt, puis fais le chemin inverse.'
		),
		common_errors: 'Toucher avec le côté du pouce ; aller trop vite.',
		muscles: 'Muscles thénariens (opposant du pouce) ; mobilité du pouce et des doigts.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${HAND_OA}`,
		sources: [REF.kloppenburg2019]
	}),
	sheet({
		slug: 'ouverture-doigts-elastique',
		title: 'Écarter les doigts contre un élastique',
		body_areas: ['poignet_main'],
		type: 'renforcement',
		level: 1,
		equipment: ['elastique'],
		start_position:
			'Assis, un petit élastique (type élastique de bureau) passé autour des cinq doigts réunis.',
		instructions: p(
			'Écarte les doigts au maximum contre l’élastique.',
			'Tiens 2 secondes, puis referme lentement.'
		),
		common_errors: 'Élastique trop serré (doigts blancs) ; plier le poignet.',
		muscles: 'Extenseur des doigts, interosseux dorsaux, long abducteur du pouce.',
		dosage_reference: `${STRENGTH_DOSAGE}\n${HAND_OA}`,
		sources: [REF.kloppenburg2019]
	}),
	sheet({
		slug: 'poing-ouvert-ferme',
		title: 'Ouvrir et fermer la main',
		body_areas: ['poignet_main'],
		type: 'mobilite',
		level: 1,
		equipment: ['aucun'],
		start_position: 'Assis ou debout, bras détendu, main ouverte.',
		instructions: p(
			'Ferme doucement la main en poing complet, pouce par-dessus les doigts.',
			'Ouvre la main en écartant et tendant bien les doigts.'
		),
		common_errors: 'Serrer fort ; ne pas aller au bout de l’ouverture.',
		muscles: 'Fléchisseurs et extenseurs des doigts ; mobilité des doigts.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${HAND_OA}`,
		sources: [REF.kloppenburg2019]
	})
];
