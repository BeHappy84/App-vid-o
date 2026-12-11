// @ts-check
/** Fiches « genou » (rédigées le 11/12/2026, à valider par un kiné diplômé). */
import { MOBILITY_DOSAGE, REF, STRENGTH_DOSAGE, STRETCH_DOSAGE } from './refs.js';
import { p, sheet } from './sheet.js';

export const GENOU = [
	sheet({
		slug: 'extension-terminale-genou-serviette',
		title: 'Extension du genou sur serviette roulée',
		body_areas: ['genou'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos ou assis jambes allongées, une serviette roulée (ou un petit coussin) sous le genou à travailler, l’autre jambe pliée, pied à plat.',
		instructions: p(
			'Pousse l’arrière du genou contre la serviette et décolle le talon jusqu’à tendre complètement le genou, pointe du pied tirée vers toi.',
			'Tiens 3 à 5 secondes en serrant le haut de la cuisse, puis repose doucement le talon.'
		),
		common_errors:
			'Soulever toute la jambe au lieu de garder le genou appuyé sur la serviette ; relâcher trop vite ; pied qui part en pointe.',
		muscles:
			'Quadriceps (vaste médial et vaste latéral surtout en fin d’extension), droit fémoral.',
		dosage_reference: `${STRENGTH_DOSAGE}\nExercice d’activation du quadriceps en début de rééducation (après PTG notamment) : le guide APTA recommande un renforcement progressif du quadriceps ; le choix et la dose restent au kiné.`,
		sources: [REF.jette2020, REF.hasPtg2008, REF.acsm2009]
	}),
	sheet({
		slug: 'squat-dos-au-mur',
		title: 'Chaise contre le mur (maintien)',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['aucun'],
		start_position:
			'Debout, dos contre un mur, pieds écartés de la largeur du bassin et avancés d’environ 40 cm devant le mur.',
		instructions: p(
			'Glisse le dos le long du mur en pliant les genoux, sans descendre plus bas que ce que ton kiné t’a indiqué (souvent un angle d’environ 45 à 60° au début).',
			'Garde la position sans bouger, genoux dans l’axe des pieds, puis remonte en poussant dans les talons.'
		),
		common_errors:
			'Genoux qui rentrent vers l’intérieur ; descendre trop bas d’emblée ; décoller le bas du dos du mur ; bloquer la respiration pendant le maintien.',
		muscles: 'Quadriceps ; fessiers et ischio-jambiers en co-contraction.',
		dosage_reference:
			`${STRENGTH_DOSAGE}\nRio 2015 (petit essai croisé, 6 sujets avec tendinopathie rotulienne) : des contractions isométriques du quadriceps ont réduit la douleur pendant au moins 45 min ; le protocole exact (durée, intensité) est à relire dans l’article. ` +
			'Le guide APTA sur la douleur fémoro-patellaire (Willy 2019) recommande le renforcement du genou et de la hanche.',
		sources: [REF.rio2015, REF.willy2019, REF.acsm2009]
	}),
	sheet({
		slug: 'mini-squat-appui-chaise',
		title: 'Mini-squat avec appui',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Debout derrière une chaise stable, mains posées sur le dossier, pieds écartés de la largeur du bassin.',
		instructions: p(
			'Plie les genoux et pousse les fesses en arrière comme pour t’asseoir, sur une petite amplitude (environ un quart de squat).',
			'Remonte en poussant dans les talons jusqu’à être bien droit.'
		),
		common_errors:
			'Genoux qui partent vers l’intérieur ; talons qui décollent ; tout le poids sur la jambe saine ; dos qui s’enroule.',
		muscles: 'Quadriceps, grand fessier ; ischio-jambiers et mollets en stabilisation.',
		dosage_reference: `${STRENGTH_DOSAGE}\nL’ACR 2019 recommande fortement l’exercice dans l’arthrose du genou ; Willy 2019 recommande le renforcement genou + hanche dans la douleur fémoro-patellaire.`,
		sources: [REF.kolasinski2020, REF.willy2019, REF.acsm2009]
	}),
	sheet({
		slug: 'squat-poids-du-corps',
		title: 'Squat au poids du corps',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['aucun'],
		start_position:
			'Debout, pieds un peu plus écartés que le bassin, pointes légèrement tournées vers l’extérieur, bras tendus devant toi.',
		instructions: p(
			'Descends en poussant les fesses en arrière et en pliant les genoux, dos droit, jusqu’à la hauteur indiquée par ton kiné (au maximum cuisses parallèles au sol).',
			'Remonte en poussant dans tout le pied, en serrant les fessiers en haut.'
		),
		common_errors:
			'Genoux qui rentrent ; talons qui décollent ; dos rond en bas du mouvement ; descendre plus bas que l’amplitude confortable.',
		muscles: 'Quadriceps, grand fessier, adducteurs ; érecteurs du rachis en stabilisation.',
		dosage_reference: `${STRENGTH_DOSAGE}\nProgression du mini-squat ; voir Willy 2019 (renforcement genou + hanche).`,
		sources: [REF.willy2019, REF.acsm2009]
	}),
	sheet({
		slug: 'fente-avant',
		title: 'Fente avant',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['aucun'],
		start_position:
			'Debout, pieds écartés de la largeur du bassin, mains sur les hanches (ou une main sur un appui stable).',
		instructions: p(
			'Fais un grand pas en avant puis descends le genou arrière vers le sol, le buste droit.',
			'Pousse sur le pied avant pour revenir à la position de départ. Alterne ou enchaîne du même côté selon la consigne.'
		),
		common_errors:
			'Genou avant qui rentre vers l’intérieur ; buste qui penche en avant ; pas trop court (talon avant qui décolle).',
		muscles: 'Quadriceps et grand fessier de la jambe avant ; moyen fessier en stabilisation.',
		dosage_reference: `${STRENGTH_DOSAGE}\nExercice en charge unipodale de niveau intermédiaire (renforcement genou + hanche, Willy 2019).`,
		sources: [REF.willy2019, REF.acsm2009]
	}),
	sheet({
		slug: 'fente-arriere',
		title: 'Fente arrière',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['aucun'],
		start_position:
			'Debout, pieds écartés de la largeur du bassin, une main sur un appui stable si besoin.',
		instructions: p(
			'Recule une jambe d’un grand pas et descends le genou arrière vers le sol, le poids surtout sur la jambe avant.',
			'Pousse sur le talon avant pour ramener la jambe et te redresser.'
		),
		common_errors:
			'Genou avant qui dépasse largement la pointe du pied ou rentre vers l’intérieur ; buste qui bascule ; perte d’équilibre (garde un appui).',
		muscles: 'Grand fessier et quadriceps de la jambe avant ; ischio-jambiers.',
		dosage_reference: `${STRENGTH_DOSAGE}\nVariante souvent mieux tolérée par le genou avant que la fente avant (moins de freinage) : à apprécier par le kiné.`,
		sources: [REF.willy2019, REF.acsm2009]
	}),
	sheet({
		slug: 'montee-marche-avant',
		title: 'Montée de marche de face',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['step'],
		start_position:
			'Debout face à une marche stable (ou la première marche d’un escalier, une main sur la rampe).',
		instructions: p(
			'Pose tout le pied de la jambe à travailler sur la marche, puis monte en poussant sur ce pied jusqu’à tendre le genou.',
			'Redescends lentement l’autre pied au sol, en contrôlant avec la jambe du haut.'
		),
		common_errors:
			'Pousser avec la jambe du bas ; genou qui rentre vers l’intérieur ; bassin qui penche ; marche trop haute pour commencer.',
		muscles: 'Quadriceps, grand et moyen fessiers.',
		dosage_reference: `${STRENGTH_DOSAGE}\nAyotte 2007 (EMG) a étudié 5 exercices unipodaux en charge, dont les montées de marche : fessiers et vaste médial y sont nettement sollicités (valeurs détaillées dans l’article).`,
		sources: [REF.ayotte2007, REF.willy2019, REF.acsm2009]
	}),
	sheet({
		slug: 'montee-marche-laterale',
		title: 'Montée de marche de côté',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['step'],
		start_position:
			'Debout de profil à côté d’une marche stable, la jambe à travailler du côté de la marche, une main sur un appui.',
		instructions: p(
			'Pose le pied sur la marche et monte de côté en tendant le genou, sans t’aider de la jambe du bas.',
			'Redescends lentement l’autre pied au sol en gardant le bassin horizontal.'
		),
		common_errors:
			'Bassin qui bascule du côté de la jambe libre ; genou qui rentre ; descente trop rapide.',
		muscles: 'Quadriceps, moyen fessier, grand fessier.',
		dosage_reference: `${STRENGTH_DOSAGE}\nLa montée latérale fait partie des 9 exercices étudiés par Ekstrom 2007 et des exercices unipodaux d’Ayotte 2007 (activation des fessiers et du quadriceps).`,
		sources: [REF.ekstrom2007, REF.ayotte2007, REF.acsm2009]
	}),
	sheet({
		slug: 'descente-marche-controlee',
		title: 'Descente de marche contrôlée',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 3,
		equipment: ['step'],
		start_position:
			'Debout sur une marche basse, la jambe à travailler en appui, l’autre jambe dans le vide devant ou sur le côté, une main sur un appui.',
		instructions: p(
			'Plie lentement le genou d’appui pour faire descendre le talon libre vers le sol, en 3 secondes environ.',
			'Effleure le sol avec le talon sans t’y appuyer, puis remonte en tendant le genou.'
		),
		common_errors:
			'Genou qui rentre vers l’intérieur ; bassin qui chute ; s’appuyer sur le pied libre ; aller trop vite.',
		muscles: 'Quadriceps (travail en freinage, dit excentrique), moyen et grand fessiers.',
		dosage_reference: `${STRENGTH_DOSAGE}\nExercice exigeant pour le contrôle du genou (renforcement genou + hanche, Willy 2019). À réserver aux patients qui réussissent la montée de marche sans douleur.`,
		sources: [REF.willy2019, REF.acsm2009]
	}),
	sheet({
		slug: 'squat-unipodal-assiste',
		title: 'Squat sur une jambe avec appui',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 3,
		equipment: ['chaise'],
		start_position:
			'Debout sur la jambe à travailler, une main sur le dossier d’une chaise, l’autre pied légèrement décollé du sol.',
		instructions: p(
			'Plie le genou d’appui en poussant les fesses en arrière, sur une petite amplitude, genou bien dans l’axe du pied.',
			'Remonte en serrant le fessier, sans te tirer avec la main.'
		),
		common_errors:
			'Genou qui part vers l’intérieur ; bassin qui chute du côté libre ; tronc qui penche ; trop d’appui sur la main.',
		muscles: 'Moyen et grand fessiers, quadriceps.',
		dosage_reference: `${STRENGTH_DOSAGE}\nDiStefano 2009 (EMG) : le squat unipodal fait partie des exercices qui activent le plus le moyen fessier.`,
		sources: [REF.distefano2009, REF.boren2011, REF.acsm2009]
	}),
	sheet({
		slug: 'extension-genou-assis-elastique',
		title: 'Extension du genou assis avec élastique',
		body_areas: ['genou'],
		type: 'renforcement',
		level: 2,
		equipment: ['chaise', 'elastique'],
		start_position:
			'Assis au fond d’une chaise, un élastique en boucle attaché au pied de la chaise et passé autour de la cheville à travailler.',
		instructions: p(
			'Tends le genou contre la résistance de l’élastique jusqu’à l’horizontale, pointe de pied tirée vers toi.',
			'Tiens 1 à 2 secondes puis plie lentement le genou pour revenir.'
		),
		common_errors:
			'Se pencher en arrière ; lancer la jambe ; laisser l’élastique ramener la jambe d’un coup.',
		muscles: 'Quadriceps.',
		dosage_reference: `${STRENGTH_DOSAGE}\nVersion avec résistance de la flexion-extension assis ; le renforcement du quadriceps est recommandé après PTG (Jette 2020) et dans la douleur fémoro-patellaire (Willy 2019).`,
		sources: [REF.jette2020, REF.willy2019, REF.acsm2009]
	}),
	sheet({
		slug: 'flexion-genou-debout-elastique',
		title: 'Flexion du genou debout avec élastique',
		body_areas: ['genou'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise', 'elastique'],
		start_position:
			'Debout face au dossier d’une chaise, mains posées dessus ; un élastique en boucle autour des deux chevilles.',
		instructions: p(
			'Plie le genou à travailler pour amener le talon vers la fesse, la cuisse restant verticale.',
			'Redescends lentement le pied au sol.'
		),
		common_errors:
			'Avancer la cuisse ou cambrer le dos pour monter plus haut ; mouvement trop rapide.',
		muscles: 'Ischio-jambiers ; gastrocnémiens.',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.kolasinski2020, REF.acsm2009]
	}),
	sheet({
		slug: 'flexion-genou-sur-le-ventre',
		title: 'Flexion du genou sur le ventre',
		body_areas: ['genou'],
		type: 'mobilite',
		level: 1,
		equipment: ['tapis'],
		start_position: 'Allongé sur le ventre, front posé sur les mains croisées, jambes tendues.',
		instructions: p(
			'Plie lentement un genou pour amener le talon vers la fesse, aussi loin que possible sans douleur.',
			'Redescends doucement. Le bassin reste collé au tapis.'
		),
		common_errors: 'Décoller le bassin ; cambrer le bas du dos ; aller jusqu’à la douleur.',
		muscles: 'Ischio-jambiers (mouvement actif) ; travail d’amplitude du genou en flexion.',
		dosage_reference: `${MOBILITY_DOSAGE}\nLe guide APTA PTG (Jette 2020) recommande de travailler l’amplitude articulaire après l’opération ; la HAS (2008) décrit les objectifs d’amplitude.`,
		sources: [REF.jette2020, REF.hasPtg2008]
	}),
	sheet({
		slug: 'flexion-genou-assis-glisse',
		title: 'Flexion du genou assis (pied qui glisse)',
		body_areas: ['genou'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis sur une chaise, le pied de la jambe à travailler posé sur une serviette ou en chaussette sur un sol lisse.',
		instructions: p(
			'Fais glisser le pied vers l’arrière, sous la chaise, pour plier le genou le plus loin possible sans douleur. Tu peux t’avancer un peu sur la chaise pour gagner de l’amplitude.',
			'Tiens 5 secondes puis ramène le pied vers l’avant.'
		),
		common_errors: 'Décoller le talon trop tôt ; forcer en tirant avec les mains.',
		muscles: 'Ischio-jambiers ; amplitude de flexion du genou.',
		dosage_reference: `${MOBILITY_DOSAGE}\nExercice d’amplitude en flexion souvent utilisé après PTG (voir Jette 2020, HAS 2008).`,
		sources: [REF.jette2020, REF.hasPtg2008]
	}),
	sheet({
		slug: 'extension-passive-genou-talon-sureleve',
		title: 'Extension du genou talon surélevé',
		body_areas: ['genou'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis sur une chaise, le talon de la jambe à travailler posé sur une deuxième chaise ou un tabouret, rien sous le genou.',
		instructions: p(
			'Laisse le genou se détendre et descendre vers le sol sous l’effet de la pesanteur, cuisse relâchée.',
			'Reste ainsi le temps indiqué par ton kiné, puis plie doucement le genou pour finir.'
		),
		common_errors:
			'Mettre un coussin sous le genou ; contracter la cuisse en permanence ; appuyer fort avec les mains.',
		muscles: 'Étirement de la capsule postérieure et des ischio-jambiers ; gain d’extension.',
		dosage_reference: `${MOBILITY_DOSAGE}\nRécupérer l’extension complète est un objectif prioritaire après PTG (HAS 2008, Jette 2020) ; durée du maintien à fixer par le kiné.`,
		sources: [REF.jette2020, REF.hasPtg2008],
		precautions:
			'Une tension à l’arrière du genou est attendue ; une douleur vive ne l’est pas. Ne place jamais de coussin sous le genou pendant cet exercice.'
	}),
	sheet({
		slug: 'presse-jambe-elastique-couche',
		title: 'Poussée de jambe avec élastique (couché)',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis', 'elastique'],
		start_position:
			'Allongé sur le dos, genou de la jambe à travailler replié vers la poitrine, l’élastique passé sous la plante du pied, une extrémité dans chaque main.',
		instructions: p(
			'Pousse le pied vers l’avant contre l’élastique jusqu’à tendre le genou, comme sur une presse.',
			'Ramène lentement le genou vers toi en freinant.'
		),
		common_errors:
			'Cambrer le bas du dos ; laisser l’élastique ramener la jambe d’un coup ; verrouiller brutalement le genou.',
		muscles: 'Quadriceps, grand fessier.',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.jette2020, REF.acsm2009]
	}),
	sheet({
		slug: 'pont-ischio-pieds-sur-chaise',
		title: 'Pont fessier pieds sur une chaise',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis', 'chaise'],
		start_position:
			'Allongé sur le dos, les talons posés sur l’assise d’une chaise stable, genoux légèrement fléchis, bras le long du corps.',
		instructions: p(
			'Appuie fort dans les talons et décolle les fesses jusqu’à aligner épaules, hanches et genoux.',
			'Tiens 2 secondes puis redescends lentement.'
		),
		common_errors:
			'Cambrer le dos ; pousser avec la nuque ; chaise qui glisse (cale-la contre un mur).',
		muscles: 'Ischio-jambiers, grand fessier.',
		dosage_reference: `${STRENGTH_DOSAGE}\nVariante du pont (Ekstrom 2007) qui sollicite davantage les ischio-jambiers.`,
		sources: [REF.ekstrom2007, REF.acsm2009]
	}),
	sheet({
		slug: 'etirement-ischio-jambiers-assis',
		title: 'Étirement des ischio-jambiers assis',
		body_areas: ['genou', 'hanche'],
		type: 'etirement',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis au bord d’une chaise, la jambe à étirer tendue devant toi, talon au sol, pointe du pied vers le plafond ; l’autre pied à plat.',
		instructions: p(
			'Garde le dos droit et penche le buste vers l’avant à partir des hanches, jusqu’à sentir un étirement derrière la cuisse.',
			'Tiens sans rebondir, puis redresse-toi.'
		),
		common_errors: 'Arrondir le dos pour aller plus loin ; plier le genou ; faire des rebonds.',
		muscles: 'Ischio-jambiers (biceps fémoral, semi-tendineux, semi-membraneux).',
		dosage_reference: `${STRETCH_DOSAGE}\nBandy 1997 : chez des sujets sains, un étirement statique des ischio-jambiers de 30 s a été aussi efficace que 60 s, et une fois par jour aussi efficace que trois.`,
		sources: [REF.bandy1997, REF.garber2011]
	}),
	sheet({
		slug: 'etirement-ischio-jambiers-couche-serviette',
		title: 'Étirement des ischio-jambiers couché avec serviette',
		body_areas: ['genou', 'hanche'],
		type: 'etirement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos, une serviette (ou un élastique) passée sous la plante du pied de la jambe à étirer, l’autre jambe pliée ou tendue au sol.',
		instructions: p(
			'Monte la jambe tendue en t’aidant de la serviette jusqu’à sentir un étirement derrière la cuisse.',
			'Tiens la position, épaules et tête détendues au sol, puis repose la jambe.'
		),
		common_errors: 'Plier le genou ; décoller les fesses ; tirer avec les épaules et la nuque.',
		muscles: 'Ischio-jambiers ; mollet si tu tires la pointe du pied vers toi.',
		dosage_reference: `${STRETCH_DOSAGE}\nBandy 1997 : 30 s suffisent pour gagner en souplesse des ischio-jambiers (sujets sains).`,
		sources: [REF.bandy1997, REF.garber2011]
	}),
	sheet({
		slug: 'etirement-quadriceps-debout',
		title: 'Étirement du quadriceps debout',
		body_areas: ['genou', 'hanche'],
		type: 'etirement',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Debout, une main sur le dossier d’une chaise ou sur un mur ; de l’autre main, attrape la cheville de la jambe à étirer (ou une serviette passée autour).',
		instructions: p(
			'Ramène le talon vers la fesse, genoux l’un à côté de l’autre, jusqu’à sentir un étirement à l’avant de la cuisse.',
			'Serre un peu les fessiers pour ne pas cambrer, tiens, puis relâche doucement.'
		),
		common_errors: 'Cambrer le bas du dos ; écarter le genou vers l’extérieur ; tirer brusquement.',
		muscles: 'Quadriceps (dont le droit fémoral) ; fléchisseurs de hanche.',
		dosage_reference: STRETCH_DOSAGE,
		sources: [REF.garber2011]
	})
];
