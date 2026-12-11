// @ts-check
/**
 * Fiches « global » : équilibre et prévention des chutes, endurance, renforcement global,
 * respiration (rédigées le 11/12/2026, à valider par un kiné diplômé).
 */
import { AEROBIC_DOSAGE, NEUROMOTOR_DOSAGE, REF, STRENGTH_DOSAGE } from './refs.js';
import { p, sheet } from './sheet.js';

/** Repère commun : programmes d'équilibre et prévention des chutes. */
const FALLS =
	'Sherrington 2019 (Cochrane, 108 essais) : l’exercice réduit le nombre de chutes de 23 % chez les personnes âgées vivant à domicile ; les programmes d’équilibre et d’exercices fonctionnels sont les plus constamment efficaces. Exercice issu du programme Otago (Campbell 1997) ; son contenu détaillé est dans le manuel du programme, à vérifier.';

/** Repère commun : respiration (réhabilitation respiratoire). */
const BREATHING_CONTEXT =
	'La HAS (BPCO, 2014-2019) et la déclaration ATS/ERS (Spruit 2013) placent la réhabilitation respiratoire (réentraînement à l’effort, éducation, kinésithérapie respiratoire) au cœur de la prise en charge. Les preuves propres à chaque technique respiratoire sont plus limitées : indication et réglages à poser par le kiné.';

export const GLOBAL = [
	// --- Endurance (cardio) ---
	sheet({
		slug: 'marche-rapide',
		title: 'Marche active',
		body_areas: ['global'],
		type: 'cardio',
		level: 1,
		equipment: ['aucun'],
		start_position: 'Debout, avec des chaussures confortables, sur un parcours plat et sûr.',
		instructions: p(
			'Marche à un rythme où tu respires plus vite mais peux encore parler par phrases courtes.',
			'Commence et termine par quelques minutes de marche tranquille.'
		),
		common_errors:
			'Partir trop vite ; marcher sans t’être échauffé ; choisir un parcours glissant ou mal éclairé.',
		muscles: 'Muscles des membres inférieurs ; système cardio-respiratoire.',
		dosage_reference: `${AEROBIC_DOSAGE}\nLa fiche HAS 2024 sur la lombalgie chronique cite la marche parmi les activités adaptées.`,
		sources: [REF.bull2020, REF.hasLcc2024]
	}),
	sheet({
		slug: 'marche-sur-place-dynamique',
		title: 'Marche sur place dynamique',
		body_areas: ['global'],
		type: 'cardio',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Debout à côté d’une chaise ou d’un plan de travail, pour pouvoir t’y tenir.',
		instructions: p(
			'Marche sur place en montant les genoux et en balançant les bras, à un rythme soutenu mais confortable.',
			'Ralentis progressivement pour finir.'
		),
		common_errors:
			'Pencher le buste en arrière ; retomber lourdement sur les talons ; bloquer la respiration.',
		muscles: 'Fléchisseurs de hanche, quadriceps, mollets ; système cardio-respiratoire.',
		dosage_reference: AEROBIC_DOSAGE,
		sources: [REF.bull2020]
	}),
	sheet({
		slug: 'montees-escalier',
		title: 'Montées d’escalier',
		body_areas: ['global', 'genou'],
		type: 'cardio',
		level: 2,
		equipment: ['step'],
		start_position: 'Au pied d’un escalier, une main sur la rampe.',
		instructions: p(
			'Monte quelques marches à un rythme régulier en tenant la rampe, puis redescends doucement.',
			'Enchaîne plusieurs montées en faisant une pause dès que tu en as besoin.'
		),
		common_errors: 'Lâcher la rampe ; monter trop vite au début ; descendre en se laissant tomber.',
		muscles: 'Quadriceps, fessiers, mollets ; système cardio-respiratoire.',
		dosage_reference: `${AEROBIC_DOSAGE}\nLa marche dans les escaliers fait aussi partie du programme Otago (Campbell 1997).`,
		sources: [REF.bull2020, REF.campbell1997]
	}),
	sheet({
		slug: 'montees-genoux-assis',
		title: 'Montées de genoux assis (cardio sur chaise)',
		body_areas: ['global', 'hanche'],
		type: 'cardio',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis au bord d’une chaise stable, dos droit, pieds à plat.',
		instructions: p(
			'Monte un genou puis l’autre en rythme, comme une marche assise, en balançant les bras.',
			'Accélère un peu si c’est facile, ralentis pour finir.'
		),
		common_errors: 'S’affaisser contre le dossier ; aller trop vite d’emblée.',
		muscles:
			'Fléchisseurs de hanche, muscles des bras et des épaules ; système cardio-respiratoire.',
		dosage_reference: `${AEROBIC_DOSAGE}\nVersion assise, pour les personnes qui ne peuvent pas rester longtemps debout.`,
		sources: [REF.bull2020]
	}),
	sheet({
		slug: 'boxe-assise',
		title: 'Boxe assise',
		body_areas: ['global', 'epaule'],
		type: 'cardio',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis au bord d’une chaise, pieds à plat, poings devant le menton.',
		instructions: p(
			'Envoie des coups de poing vers l’avant en alternant droite et gauche, à un rythme soutenu, puis vers le haut.',
			'Garde le dos droit et ralentis progressivement pour finir.'
		),
		common_errors:
			'Verrouiller brusquement les coudes ; hausser les épaules ; bloquer la respiration.',
		muscles:
			'Deltoïdes, triceps, dentelé antérieur, muscles du tronc ; système cardio-respiratoire.',
		dosage_reference: AEROBIC_DOSAGE,
		sources: [REF.bull2020],
		precautions:
			'Évite les coups au-dessus de la tête si ton épaule est douloureuse. Arrête en cas de douleur dans la poitrine, de malaise ou d’essoufflement inhabituel.'
	}),

	// --- Équilibre et prévention des chutes ---
	sheet({
		slug: 'equilibre-pieds-joints',
		title: 'Équilibre pieds joints',
		body_areas: ['global', 'cheville'],
		type: 'proprioception',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Debout à côté d’un plan de travail, une main posée dessus.',
		instructions: p(
			'Rapproche les pieds jusqu’à ce qu’ils se touchent et garde l’équilibre.',
			'Si c’est facile, lâche l’appui, puis essaie en tournant doucement la tête de chaque côté.'
		),
		common_errors: 'Lâcher l’appui trop tôt ; se raidir ; regarder ses pieds.',
		muscles: 'Muscles de la cheville et de la hanche ; contrôle postural.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\n${FALLS}`,
		sources: [REF.sherrington2019, REF.campbell1997]
	}),
	sheet({
		slug: 'transfert-poids-debout',
		title: 'Transfert du poids d’un pied sur l’autre',
		body_areas: ['global', 'hanche'],
		type: 'proprioception',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Debout derrière une chaise, mains sur le dossier, pieds écartés de la largeur du bassin.',
		instructions: p(
			'Fais passer lentement ton poids sur le pied droit (le gauche s’allège), puis sur le pied gauche.',
			'Fais de même d’avant en arrière (orteils, puis talons), sans décoller les pieds.'
		),
		common_errors:
			'Plier le buste au lieu de déplacer le bassin ; aller trop loin et perdre l’équilibre.',
		muscles: 'Moyens fessiers, muscles de la cheville ; contrôle postural.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\n${FALLS}`,
		sources: [REF.sherrington2019]
	}),
	sheet({
		slug: 'marche-laterale-appui',
		title: 'Marche de côté',
		body_areas: ['global', 'hanche'],
		type: 'proprioception',
		level: 1,
		equipment: ['aucun'],
		start_position: 'Debout face à un plan de travail, les mains posées dessus.',
		instructions: p(
			'Marche de côté le long du plan de travail, en faisant des pas moyens, pieds vers l’avant.',
			'Fais une dizaine de pas, puis reviens dans l’autre sens.'
		),
		common_errors: 'Croiser les pieds ; tourner les pieds vers le côté ; pas trop grands.',
		muscles: 'Moyens fessiers, adducteurs ; équilibre latéral.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\n${FALLS}`,
		sources: [REF.campbell1997, REF.sherrington2019]
	}),
	sheet({
		slug: 'marche-arriere-appui',
		title: 'Marche en arrière',
		body_areas: ['global'],
		type: 'proprioception',
		level: 2,
		equipment: ['aucun'],
		start_position:
			'Debout le long d’un plan de travail, une main posée dessus, sur un sol dégagé.',
		instructions: p(
			'Marche en arrière une dizaine de pas, en posant d’abord la pointe puis le talon.',
			'Retourne-toi en sécurité et recommence.'
		),
		common_errors: 'Regarder derrière soi en tournant le buste ; pas trop grands ; sol encombré.',
		muscles: 'Ischio-jambiers, fessiers, mollets ; équilibre dynamique.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\n${FALLS}`,
		sources: [REF.campbell1997, REF.sherrington2019]
	}),
	sheet({
		slug: 'marche-en-huit',
		title: 'Marche en huit',
		body_areas: ['global'],
		type: 'proprioception',
		level: 2,
		equipment: ['aucun'],
		start_position:
			'Debout, deux repères posés au sol à environ 2 m l’un de l’autre (deux objets), dans une pièce dégagée.',
		instructions: p(
			'Marche en dessinant un « 8 » autour des deux repères, à vitesse normale.',
			'Fais quelques tours dans un sens, puis dans l’autre.'
		),
		common_errors:
			'Tourner sur place en pivotant ; accélérer dans les virages ; marcher loin de tout appui.',
		muscles: 'Muscles des membres inférieurs ; équilibre lors des changements de direction.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\n${FALLS}`,
		sources: [REF.campbell1997, REF.sherrington2019]
	}),
	sheet({
		slug: 'demi-tour-sur-place',
		title: 'Marcher et faire demi-tour',
		body_areas: ['global'],
		type: 'proprioception',
		level: 1,
		equipment: ['aucun'],
		start_position: 'Debout dans un couloir dégagé, à côté d’un mur.',
		instructions: p(
			'Marche quelques pas, puis fais demi-tour en faisant plusieurs petits pas (pas de pivot sur un pied).',
			'Reviens au point de départ et recommence en tournant de l’autre côté.'
		),
		common_errors: 'Pivoter sur un seul pied ; tourner trop vite ; se tenir loin du mur.',
		muscles: 'Muscles des membres inférieurs ; équilibre pendant les rotations.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\n${FALLS}`,
		sources: [REF.campbell1997, REF.sherrington2019]
	}),
	sheet({
		slug: 'portee-avant-debout',
		title: 'Attraper loin devant soi (debout)',
		body_areas: ['global'],
		type: 'proprioception',
		level: 2,
		equipment: ['chaise'],
		start_position:
			'Debout de profil près d’un plan de travail, une main dessus, pieds écartés de la largeur du bassin.',
		instructions: p(
			'Tends l’autre bras devant toi et va chercher le plus loin possible vers l’avant, sans décoller les talons ni faire de pas.',
			'Reviens lentement bien droit.'
		),
		common_errors: 'Décoller les talons ; plier fortement les hanches ; faire un pas.',
		muscles: 'Muscles de la cheville, du tronc et de la hanche ; limites de stabilité.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\n${FALLS}`,
		sources: [REF.sherrington2019]
	}),
	sheet({
		slug: 'se-relever-du-sol',
		title: 'Se relever du sol',
		body_areas: ['global'],
		type: 'renforcement',
		level: 3,
		equipment: ['tapis', 'chaise'],
		start_position:
			'Assis par terre sur un tapis, une chaise stable à côté de toi. À faire d’abord avec ton kiné.',
		instructions: p(
			'Tourne-toi sur le côté, mets-toi à quatre pattes puis à genoux face à la chaise, mains sur l’assise.',
			'Avance un pied à plat, pousse sur la jambe et sur les mains pour te relever, puis assieds-toi sur la chaise.'
		),
		common_errors: 'Vouloir se relever d’un coup sur le dos ; chaise qui glisse ; aller trop vite.',
		muscles: 'Quadriceps, fessiers, muscles des bras et du tronc.',
		dosage_reference: `${STRENGTH_DOSAGE}\nSavoir se relever après une chute est un exercice fonctionnel souvent enseigné en prévention des chutes (voir Sherrington 2019) ; apprentissage à faire avec le kiné.`,
		sources: [REF.sherrington2019],
		precautions:
			'À ne faire seul qu’après l’avoir appris avec ton kiné. Si tu as mal au genou au sol, mets un coussin sous les genoux.'
	}),

	// --- Renforcement global ---
	sheet({
		slug: 'pompes-sur-les-genoux',
		title: 'Pompes sur les genoux',
		body_areas: ['global', 'epaule', 'coude'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis'],
		start_position:
			'À quatre pattes sur un tapis, mains un peu plus écartées que les épaules, puis avance les mains pour aligner épaules, hanches et genoux.',
		instructions: p(
			'Plie les coudes pour approcher la poitrine du sol, corps bien droit.',
			'Pousse pour remonter bras tendus.'
		),
		common_errors: 'Dos qui se creuse ; fesses en l’air ; coudes très écartés ; tête qui tombe.',
		muscles: 'Grand pectoral, triceps, deltoïde antérieur, dentelé antérieur ; muscles du tronc.',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.acsm2009, REF.escamilla2009]
	}),
	sheet({
		slug: 'souleve-de-terre-jambes-tendues-poids',
		title: 'Ramasser un poids (charnière de hanche)',
		body_areas: ['global', 'hanche', 'rachis_lombaire'],
		type: 'renforcement',
		level: 2,
		equipment: ['poids'],
		start_position:
			'Debout, pieds écartés de la largeur du bassin, un poids léger dans chaque main devant les cuisses, genoux légèrement fléchis.',
		instructions: p(
			'Penche le buste en avant en poussant les fesses en arrière, dos droit, les poids glissant le long des cuisses jusqu’aux genoux ou un peu en dessous.',
			'Remonte en serrant les fessiers.'
		),
		common_errors: 'Dos rond ; plier fortement les genoux ; poids loin du corps.',
		muscles: 'Grand fessier, ischio-jambiers, érecteurs du rachis.',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.acsm2009]
	}),

	// --- Respiration ---
	sheet({
		slug: 'respiration-abdominale',
		title: 'Respiration avec le ventre',
		body_areas: ['global'],
		type: 'respiratoire',
		level: 1,
		equipment: ['aucun'],
		start_position:
			'Assis bien installé ou allongé, genoux pliés, une main sur le ventre, l’autre sur la poitrine.',
		instructions: p(
			'Inspire doucement par le nez en laissant le ventre se gonfler sous la main ; la main sur la poitrine bouge peu.',
			'Expire lentement par la bouche en laissant le ventre redescendre.'
		),
		breathing: 'Inspiration calme par le nez, expiration plus longue que l’inspiration.',
		common_errors: 'Gonfler la poitrine et hausser les épaules ; respirer trop fort ou trop vite.',
		muscles: 'Diaphragme.',
		dosage_reference: `Pas de dosage chiffré consensuel. ${BREATHING_CONTEXT}`,
		sources: [REF.spruit2013, REF.hasRehabResp2014]
	}),
	sheet({
		slug: 'respiration-levres-pincees',
		title: 'Expiration lèvres pincées',
		body_areas: ['global'],
		type: 'respiratoire',
		level: 1,
		equipment: ['aucun'],
		start_position: 'Assis, épaules détendues.',
		instructions: p(
			'Inspire par le nez pendant environ 2 secondes.',
			'Expire lentement par la bouche, lèvres pincées comme pour souffler doucement sur une bougie sans l’éteindre, environ deux fois plus longtemps que l’inspiration.'
		),
		breathing: 'Inspiration par le nez, expiration lente et longue lèvres pincées.',
		common_errors: 'Souffler fort ; forcer l’expiration jusqu’au bout ; hausser les épaules.',
		muscles: 'Diaphragme, muscles expiratoires (abdominaux) en douceur.',
		dosage_reference: `Technique souvent enseignée pour contrôler l’essoufflement à l’effort ; pas de dosage chiffré consensuel. ${BREATHING_CONTEXT}`,
		sources: [REF.spruit2013, REF.hasBpco2019]
	}),
	sheet({
		slug: 'marche-avec-respiration-controlee',
		title: 'Marcher en contrôlant sa respiration',
		body_areas: ['global'],
		type: 'respiratoire',
		level: 2,
		equipment: ['aucun'],
		start_position: 'Debout, prêt à marcher sur un parcours plat.',
		instructions: p(
			'Marche à ton rythme en calant la respiration sur tes pas : par exemple inspire sur 2 pas par le nez, expire sur 4 pas lèvres pincées.',
			'Adapte le nombre de pas pour rester à l’aise ; arrête-toi si tu es trop essoufflé.'
		),
		breathing: 'Expiration lèvres pincées, plus longue que l’inspiration.',
		common_errors:
			'Retenir sa respiration ; marcher trop vite ; vouloir tenir le rythme coûte que coûte.',
		muscles: 'Diaphragme ; muscles des membres inférieurs.',
		dosage_reference: `Le réentraînement à l’effort est le cœur de la réhabilitation respiratoire (Spruit 2013, HAS). ${AEROBIC_DOSAGE}`,
		sources: [REF.spruit2013, REF.hasRehabResp2014, REF.bull2020]
	}),
	sheet({
		slug: 'position-de-recuperation-essoufflement',
		title: 'Position pour récupérer d’un essoufflement',
		body_areas: ['global'],
		type: 'respiratoire',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis sur une chaise, pieds à plat.',
		instructions: p(
			'Penche-toi légèrement en avant et pose les avant-bras sur les cuisses (ou sur une table), épaules relâchées.',
			'Respire calmement, expiration lèvres pincées, jusqu’à ce que le souffle redevienne confortable.'
		),
		breathing: 'Expiration lente lèvres pincées.',
		common_errors: 'Se crisper ; hausser les épaules ; vouloir parler tout de suite.',
		muscles: 'Position qui facilite le travail du diaphragme et des muscles respiratoires.',
		dosage_reference: `À utiliser au besoin, notamment après un effort. ${BREATHING_CONTEXT}`,
		sources: [REF.spruit2013, REF.hasBpco2019]
	}),
	sheet({
		slug: 'ouverture-thoracique-bras',
		title: 'Ouverture de la cage thoracique avec les bras',
		body_areas: ['global', 'epaule'],
		type: 'respiratoire',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis bien droit au bord d’une chaise, bras le long du corps.',
		instructions: p(
			'Inspire lentement par le nez en ouvrant les bras sur les côtés (ou en les montant devant toi), sans dépasser la hauteur confortable.',
			'Expire lentement par la bouche en redescendant les bras.'
		),
		breathing: 'Inspiration en ouvrant, expiration en redescendant.',
		common_errors:
			'Cambrer le dos ; hausser les épaules ; respirer trop vite (risque de tête qui tourne).',
		muscles: 'Muscles inspiratoires accessoires, pectoraux (étirés), diaphragme.',
		dosage_reference: `Pas de dosage chiffré consensuel. ${BREATHING_CONTEXT}`,
		sources: [REF.spruit2013]
	}),
	sheet({
		slug: 'expiration-forcee-huff',
		title: 'Expiration forcée bouche ouverte (huff)',
		body_areas: ['global'],
		type: 'respiratoire',
		level: 2,
		equipment: ['chaise'],
		start_position: 'Assis bien droit, pieds à plat.',
		instructions: p(
			'Inspire moyennement, puis expire d’un coup, bouche grande ouverte, comme pour faire de la buée sur un miroir (« haaa »), sans tousser.',
			'Fais 1 ou 2 expirations de ce type, puis reprends quelques respirations calmes avant de recommencer.'
		),
		breathing: 'Respirations calmes entre chaque expiration forcée.',
		common_errors:
			'Fermer la gorge et tousser fort ; enchaîner sans pause ; expirer trop longtemps.',
		muscles: 'Muscles expiratoires (abdominaux).',
		dosage_reference: `Technique de désencombrement à enseigner par le kiné (indication, nombre de cycles). ${BREATHING_CONTEXT}`,
		sources: [REF.hasBpco2019, REF.spruit2013],
		precautions:
			'À faire seulement si ton kiné te l’a appris. Arrête si la tête tourne. Contacte ton médecin si tes crachats changent de couleur, contiennent du sang ou si tu as de la fièvre.'
	})
];
