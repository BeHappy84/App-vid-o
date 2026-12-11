// @ts-check
/** Fiches « rachis lombaire et tronc » (rédigées le 11/12/2026, à valider par un kiné diplômé). */
import { MOBILITY_DOSAGE, REF, STRENGTH_DOSAGE, STRETCH_DOSAGE } from './refs.js';
import { p, sheet } from './sheet.js';

/** Repère commun : place de l'exercice dans la lombalgie (HAS, APTA). */
const LBP_CONTEXT =
	'La HAS (2019) fait de l’exercice et de la reprise des activités le cœur du traitement de la lombalgie commune ; le guide APTA (George 2021) recommande l’exercice, sans type d’exercice supérieur aux autres dans la lombalgie chronique (détails dans la recommandation).';

/** Repère commun aux gainages (Ekstrom 2007, McGill). */
const PLANK_CONTEXT =
	'Ekstrom 2007 (EMG) a étudié le gainage ventral et latéral parmi 9 exercices de rééducation. McGill (2016) propose des maintiens courts répétés (environ 10 s) plutôt qu’un long maintien : repère tiré de l’ouvrage, à relire.';

export const RACHIS_LOMBAIRE = [
	sheet({
		slug: 'genou-poitrine',
		title: 'Genou vers la poitrine',
		body_areas: ['rachis_lombaire', 'hanche'],
		type: 'mobilite',
		level: 1,
		equipment: ['tapis'],
		start_position: 'Allongé sur le dos, genoux pliés, pieds à plat.',
		instructions: p(
			'Attrape un genou à deux mains (derrière la cuisse si le genou est sensible) et ramène-le doucement vers la poitrine.',
			'Tiens quelques secondes, repose le pied, puis fais l’autre côté.'
		),
		common_errors: 'Décoller la tête ; tirer brusquement ; bloquer la respiration.',
		muscles:
			'Étirement des muscles du bas du dos et du grand fessier ; mobilité lombaire en flexion.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${LBP_CONTEXT}`,
		sources: [REF.hasLombalgie2019, REF.george2021]
	}),
	sheet({
		slug: 'deux-genoux-poitrine',
		title: 'Les deux genoux vers la poitrine',
		body_areas: ['rachis_lombaire'],
		type: 'mobilite',
		level: 1,
		equipment: ['tapis'],
		start_position: 'Allongé sur le dos, genoux pliés, pieds à plat.',
		instructions: p(
			'Ramène un genou puis l’autre vers la poitrine, et tiens-les avec les mains.',
			'Berce-toi doucement ou tiens la position quelques secondes, puis repose un pied après l’autre.'
		),
		common_errors: 'Lever les deux jambes en même temps d’un coup ; décoller la tête.',
		muscles: 'Étirement des muscles lombaires ; mobilité lombaire en flexion.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${LBP_CONTEXT}`,
		sources: [REF.hasLombalgie2019, REF.george2021]
	}),
	sheet({
		slug: 'rotation-lombaire-couche',
		title: 'Bascule des genoux de côté (couché)',
		body_areas: ['rachis_lombaire'],
		type: 'mobilite',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos, genoux pliés et serrés, pieds à plat, bras écartés en croix.',
		instructions: p(
			'Laisse descendre doucement les deux genoux d’un côté, les épaules restant au sol.',
			'Reviens au centre puis va de l’autre côté.'
		),
		common_errors:
			'Décoller les épaules ; laisser tomber les genoux d’un coup ; forcer en fin de mouvement.',
		muscles: 'Muscles obliques et rotateurs du tronc ; mobilité lombaire en rotation.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${LBP_CONTEXT}`,
		sources: [REF.hasLombalgie2019, REF.george2021]
	}),
	sheet({
		slug: 'bascule-bassin-couche',
		title: 'Bascule du bassin couché',
		body_areas: ['rachis_lombaire'],
		type: 'mobilite',
		level: 1,
		equipment: ['tapis'],
		start_position: 'Allongé sur le dos, genoux pliés, pieds à plat, mains sur le ventre.',
		instructions: p(
			'Rentre doucement le ventre et plaque le bas du dos contre le tapis en basculant le bassin (pubis vers le nombril).',
			'Relâche, puis creuse légèrement le dos dans l’autre sens. Mouvement lent et régulier.'
		),
		common_errors: 'Décoller les fesses ; pousser avec les pieds ; bloquer la respiration.',
		muscles: 'Abdominaux (transverse, grands droits), érecteurs du rachis ; mobilité du bassin.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${LBP_CONTEXT}`,
		sources: [REF.hasLombalgie2019, REF.george2021]
	}),
	sheet({
		slug: 'extension-lombaire-sur-coudes',
		title: 'Sphinx (sur les coudes)',
		body_areas: ['rachis_lombaire'],
		type: 'mobilite',
		level: 1,
		equipment: ['tapis'],
		start_position: 'Allongé sur le ventre, coudes sous les épaules, avant-bras à plat.',
		instructions: p(
			'Redresse doucement le buste en restant appuyé sur les avant-bras, le bassin et le ventre restant au sol, fesses détendues.',
			'Tiens quelques secondes en respirant, puis redescends.'
		),
		common_errors: 'Serrer les fesses ; hausser les épaules ; décoller le bassin.',
		muscles: 'Mobilité lombaire en extension ; étirement des abdominaux.',
		dosage_reference: `${MOBILITY_DOSAGE}\nCertains patients lombalgiques sont soulagés par des mouvements répétés dans une direction (« préférence directionnelle ») : la pertinence et la direction sont à décider par le kiné après examen (voir George 2021).`,
		sources: [REF.george2021, REF.hasLombalgie2019],
		precautions:
			'Si la douleur descend dans la jambe ou augmente pendant l’exercice, arrête et parles-en à ton kiné.'
	}),
	sheet({
		slug: 'extension-lombaire-bras-tendus',
		title: 'Redressement sur les mains (couché sur le ventre)',
		body_areas: ['rachis_lombaire'],
		type: 'mobilite',
		level: 2,
		equipment: ['tapis'],
		start_position: 'Allongé sur le ventre, mains à plat sous les épaules, comme pour une pompe.',
		instructions: p(
			'Pousse sur les mains pour redresser le buste, le bassin restant au sol et le dos détendu (seuls les bras travaillent).',
			'Tiens 1 à 2 secondes en haut puis redescends lentement.'
		),
		common_errors:
			'Contracter les fesses et le dos ; décoller le bassin ; monter plus haut que la douleur ne le permet.',
		muscles: 'Mobilité lombaire en extension ; triceps (bras).',
		dosage_reference: `${MOBILITY_DOSAGE}\nProgression du sphinx ; à proposer seulement si le kiné a identifié une préférence directionnelle en extension (George 2021).`,
		sources: [REF.george2021, REF.hasLombalgie2019],
		precautions:
			'Si la douleur descend dans la jambe ou augmente pendant l’exercice, arrête et parles-en à ton kiné.'
	}),
	sheet({
		slug: 'gainage-ventral-genoux',
		title: 'Gainage sur les genoux',
		body_areas: ['rachis_lombaire', 'global'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'À plat ventre sur un tapis, appuyé sur les avant-bras (coudes sous les épaules) et sur les genoux.',
		instructions: p(
			'Décolle le bassin pour aligner épaules, hanches et genoux, ventre rentré.',
			'Tiens quelques secondes en respirant, puis repose-toi.'
		),
		common_errors:
			'Fesses trop hautes ; dos qui se creuse ; tête qui tombe ; bloquer la respiration.',
		muscles: 'Abdominaux (grand droit, transverse, obliques) ; muscles stabilisateurs de l’épaule.',
		dosage_reference: `${STRENGTH_DOSAGE}\n${PLANK_CONTEXT}`,
		sources: [REF.ekstrom2007, REF.mcgill2016, REF.george2021]
	}),
	sheet({
		slug: 'gainage-ventral',
		title: 'Gainage ventral (planche)',
		body_areas: ['rachis_lombaire', 'global'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis'],
		start_position:
			'Appuyé sur les avant-bras (coudes sous les épaules) et sur la pointe des pieds, corps tendu.',
		instructions: p(
			'Garde le corps bien droit de la tête aux talons, ventre rentré, fesses serrées.',
			'Tiens quelques secondes en respirant, puis pose les genoux pour te reposer.'
		),
		common_errors: 'Dos qui se creuse ; fesses en l’air ; épaules qui s’affaissent ; apnée.',
		muscles: 'Abdominaux, érecteurs du rachis, fessiers ; stabilisateurs de l’épaule.',
		dosage_reference: `${STRENGTH_DOSAGE}\n${PLANK_CONTEXT}`,
		sources: [REF.ekstrom2007, REF.mcgill2016]
	}),
	sheet({
		slug: 'gainage-lateral-genoux',
		title: 'Gainage latéral sur les genoux',
		body_areas: ['rachis_lombaire', 'hanche'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le côté, appuyé sur l’avant-bras (coude sous l’épaule), genoux pliés à 90°, corps aligné.',
		instructions: p(
			'Décolle la hanche du sol pour aligner tête, épaules, hanches et genoux.',
			'Tiens quelques secondes puis redescends. Fais les deux côtés.'
		),
		common_errors: 'Hanche qui recule ; épaule qui s’affaisse ; tête qui tombe.',
		muscles: 'Obliques, carré des lombes, moyen fessier.',
		dosage_reference: `${STRENGTH_DOSAGE}\n${PLANK_CONTEXT}`,
		sources: [REF.ekstrom2007, REF.mcgill2016]
	}),
	sheet({
		slug: 'gainage-lateral',
		title: 'Gainage latéral',
		body_areas: ['rachis_lombaire', 'hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le côté, appuyé sur l’avant-bras (coude sous l’épaule), jambes tendues, pieds l’un sur l’autre ou l’un devant l’autre.',
		instructions: p(
			'Décolle les hanches pour former une ligne droite de la tête aux pieds.',
			'Tiens quelques secondes puis redescends. Fais les deux côtés.'
		),
		common_errors: 'Hanches qui tombent ou reculent ; épaule qui monte vers l’oreille.',
		muscles: 'Obliques, carré des lombes, moyen fessier.',
		dosage_reference: `${STRENGTH_DOSAGE}\n${PLANK_CONTEXT}`,
		sources: [REF.ekstrom2007, REF.mcgill2016]
	}),
	sheet({
		slug: 'curl-up-modifie',
		title: 'Redressement partiel du buste (curl-up modifié)',
		body_areas: ['rachis_lombaire'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos, une jambe pliée (pied à plat), l’autre tendue ; mains glissées sous le creux du dos pour garder sa courbure naturelle.',
		instructions: p(
			'Décolle à peine la tête et les épaules du sol, d’un bloc, sans enrouler le cou ni plaquer le dos.',
			'Tiens quelques secondes en respirant, puis redescends. Change de jambe pliée à mi-série.'
		),
		common_errors: 'Tirer sur la nuque ; monter trop haut ; aplatir le bas du dos sur les mains.',
		muscles: 'Grand droit de l’abdomen, obliques.',
		dosage_reference: `${STRENGTH_DOSAGE}\nExercice décrit par McGill (2016) pour solliciter les abdominaux en limitant la flexion lombaire : description tirée de l’ouvrage, à relire.`,
		sources: [REF.mcgill2016, REF.george2021]
	}),
	sheet({
		slug: 'insecte-mort-dead-bug',
		title: 'Insecte mort (dead bug)',
		body_areas: ['rachis_lombaire', 'global'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos, bras tendus vers le plafond, hanches et genoux pliés à 90° (tibias à l’horizontale).',
		instructions: p(
			'Rentre le ventre pour garder le bas du dos posé, puis descends lentement le bras droit derrière la tête et tends la jambe gauche vers le sol, sans le toucher.',
			'Reviens et fais l’autre côté (bras gauche, jambe droite).'
		),
		common_errors:
			'Dos qui se creuse quand la jambe descend ; aller trop vite ; bloquer la respiration.',
		muscles: 'Transverse et obliques de l’abdomen, grand droit ; fléchisseurs de hanche.',
		dosage_reference: `${STRENGTH_DOSAGE}\nExercice d’activation des muscles du tronc ; George 2021 cite le renforcement du tronc et l’activation spécifique des muscles du tronc parmi les exercices utilisables (détails et niveaux de preuve dans la recommandation).`,
		sources: [REF.george2021, REF.acsm2009]
	}),
	sheet({
		slug: 'superman-alterne-ventre',
		title: 'Bras et jambe opposés sur le ventre',
		body_areas: ['rachis_lombaire'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le ventre, bras tendus devant toi, front posé sur une serviette pliée.',
		instructions: p(
			'Décolle en même temps le bras droit et la jambe gauche de quelques centimètres, en regardant le sol.',
			'Tiens 2 secondes, repose, puis fais l’autre diagonale.'
		),
		common_errors: 'Lever la tête et cambrer fort ; monter trop haut ; tourner le bassin.',
		muscles: 'Érecteurs du rachis, multifides, grand fessier, trapèze inférieur.',
		dosage_reference: `${STRENGTH_DOSAGE}\n${LBP_CONTEXT}`,
		sources: [REF.george2021, REF.acsm2009]
	}),
	sheet({
		slug: 'pont-fessier-marche',
		title: 'Pont fessier avec marche',
		body_areas: ['rachis_lombaire', 'hanche'],
		type: 'renforcement',
		level: 3,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos, genoux pliés, pieds à plat ; monte en pont (épaules–hanches–genoux alignés).',
		instructions: p(
			'En gardant le bassin haut et horizontal, décolle un pied de quelques centimètres, repose-le, puis l’autre, comme une marche lente.',
			'Redescends le bassin après quelques pas.'
		),
		common_errors: 'Bassin qui penche à chaque pas ; bassin qui redescend ; aller vite.',
		muscles: 'Grand et moyen fessiers, ischio-jambiers, stabilisateurs du tronc.',
		dosage_reference: `${STRENGTH_DOSAGE}\nProgression du pont et du pont unipodal (Ekstrom 2007).`,
		sources: [REF.ekstrom2007, REF.acsm2009]
	}),
	sheet({
		slug: 'posture-enfant',
		title: 'Posture de l’enfant (étirement du dos)',
		body_areas: ['rachis_lombaire'],
		type: 'etirement',
		level: 1,
		equipment: ['tapis'],
		start_position: 'À genoux sur un tapis, fesses vers les talons, genoux un peu écartés.',
		instructions: p(
			'Penche le buste vers l’avant et allonge les bras devant toi au sol, front posé sur le tapis ou sur un coussin.',
			'Respire lentement dans le dos et relâche ; tu peux décaler les mains d’un côté pour étirer le flanc opposé.'
		),
		common_errors:
			'Forcer sur des genoux douloureux (mets un coussin entre fesses et talons) ; tendre les épaules.',
		muscles: 'Érecteurs du rachis, grand dorsal, fessiers (étirés).',
		dosage_reference: `${STRETCH_DOSAGE}\nLa fiche HAS 2024 sur la lombalgie chronique encourage une activité physique adaptée et régulière, choisie selon les préférences du patient.`,
		sources: [REF.hasLcc2024, REF.garber2011]
	}),
	sheet({
		slug: 'inclinaison-laterale-tronc-debout',
		title: 'Inclinaison du buste sur le côté (debout)',
		body_areas: ['rachis_lombaire'],
		type: 'mobilite',
		level: 1,
		equipment: ['aucun'],
		start_position: 'Debout, pieds écartés de la largeur du bassin, bras le long du corps.',
		instructions: p(
			'Fais glisser une main le long de la cuisse vers le genou en penchant le buste sur le côté, sans le pencher en avant.',
			'Reviens au centre et fais l’autre côté.'
		),
		common_errors: 'Pencher le buste en avant ou en arrière ; tourner le bassin ; à-coups.',
		muscles: 'Obliques, carré des lombes (étirés du côté opposé) ; mobilité latérale du rachis.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${LBP_CONTEXT}`,
		sources: [REF.hasLcc2024, REF.hasLombalgie2019]
	}),
	sheet({
		slug: 'retroversion-bassin-debout-mur',
		title: 'Bascule du bassin dos au mur',
		body_areas: ['rachis_lombaire'],
		type: 'mobilite',
		level: 1,
		equipment: ['aucun'],
		start_position:
			'Debout, dos contre un mur, talons à environ 15 cm du mur, genoux légèrement fléchis.',
		instructions: p(
			'Rentre le ventre et plaque doucement le bas du dos contre le mur en basculant le bassin.',
			'Relâche, puis recommence lentement.'
		),
		common_errors: 'Plier fortement les genoux ; décoller les épaules ; bloquer la respiration.',
		muscles: 'Abdominaux, fessiers ; contrôle du bassin.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${LBP_CONTEXT}`,
		sources: [REF.george2021, REF.hasLombalgie2019]
	})
];
