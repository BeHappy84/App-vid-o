// @ts-check
/**
 * Fiches ajoutées le 20/12/2026 (tâche D3 : exercices qui manquaient aux programmes modèles),
 * à valider par un kiné diplômé. Sans animation 3D pour l'instant (voir le backlog). Placées
 * dans un fichier à part, chargé EN DERNIER : l'ordre de la bibliothèque fixe les identifiants
 * du seed (scripts/exercises/index.js).
 */
import { HAND_OA } from './membre-superieur-distal.js';
import { AEROBIC_DOSAGE, NEUROMOTOR_DOSAGE, REF, STRENGTH_DOSAGE } from './refs.js';
import { p, sheet } from './sheet.js';

export const COMPLEMENTS_D3 = [
	sheet({
		slug: 'velo-appartement',
		title: 'Vélo d’appartement',
		body_areas: ['global', 'genou', 'hanche'],
		type: 'cardio',
		level: 1,
		equipment: ['velo'],
		start_position:
			'Assis sur le vélo, selle réglée pour que ta jambe soit presque tendue quand la pédale est en bas. Pieds bien posés sur les pédales.',
		instructions: p(
			'Pédale doucement 3 à 5 minutes pour t’échauffer, sans résistance.',
			'Augmente un peu la résistance ou la vitesse : tu respires plus vite mais tu peux encore parler par phrases courtes. Garde ce rythme le temps fixé par ton kiné.',
			'Termine par 3 à 5 minutes de pédalage tranquille.'
		),
		common_errors:
			'Selle trop basse (le genou se plie beaucoup et peut faire mal) ; résistance trop forte dès le début ; oublier l’échauffement et le retour au calme.',
		muscles: 'Quadriceps, fessiers, ischio-jambiers, mollets ; système cardio-respiratoire.',
		dosage_reference: `${AEROBIC_DOSAGE}\nEntraînement en endurance (marche ou vélo) : pilier de la réhabilitation respiratoire (Spruit 2013, ATS/ERS) et de la réadaptation cardiaque (Ambrosetti 2021, EAPC), intensité et durée fixées par l’équipe soignante. Dans l’arthrose de genou et de hanche, l’exercice est fortement recommandé (Kolasinski 2020, ACR) ; le vélo ménage l’appui. Intensité de départ, fréquence cardiaque cible éventuelle et progression : décision du kiné.`,
		sources: [REF.bull2020, REF.spruit2013, REF.ambrosetti2021, REF.kolasinski2020],
		precautions:
			'Arrête et préviens ton kiné ou un médecin en cas de douleur dans la poitrine, de malaise, de palpitations ou d’essoufflement inhabituel. Après une opération du genou ou de la hanche, ne commence le vélo que lorsque ton kiné te l’a autorisé.'
	}),
	sheet({
		slug: 'marche-double-tache',
		title: 'Marche en double tâche',
		body_areas: ['global'],
		type: 'proprioception',
		level: 2,
		equipment: ['aucun'],
		start_position:
			'Debout, chaussures fermées, dans un couloir dégagé ou un endroit plat que tu connais bien, de préférence avec quelqu’un à côté de toi au début.',
		instructions: p(
			'Marche à ton pas habituel, en faisant de grands pas.',
			'En même temps, fais la tâche choisie avec ton kiné : compter à rebours de 3 en 3, citer des mots qui commencent par une lettre, ou porter un plateau.',
			'Si tu ralentis beaucoup, si tu perds l’équilibre ou si tu t’arrêtes, arrête la tâche et reprends seulement la marche.'
		),
		common_errors:
			'Choisir une tâche trop difficile au début ; regarder ses pieds ; marcher sur un sol encombré ou glissant ; le faire quand on est fatigué.',
		muscles: 'Équilibre et contrôle de la marche ; attention partagée entre deux tâches.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\nEssai DUALITY (Strouwen 2017, maladie de Parkinson, 121 patients) : 6 semaines d’entraînement à domicile, double tâche travaillée ensemble ou séparément ; vitesse de marche en double tâche améliorée sans hausse du risque de chute. Le guide APTA 2022 (Osborne) recommande l’entraînement à l’équilibre et à la marche. Choix et difficulté de la tâche : kiné.`,
		sources: [REF.strouwen2017, REF.osborne2022],
		precautions:
			'À faire d’abord avec ton kiné, puis seul seulement s’il te le propose. Pas de double tâche si tu as chuté récemment ou si tu te sens fatigué : marche simplement. Arrête si tu as des vertiges.'
	}),
	sheet({
		slug: 'lever-rapide-chaise',
		title: 'Lever rapide de chaise (puissance)',
		body_areas: ['global', 'genou', 'hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['chaise'],
		start_position:
			'Assis au bord d’une chaise stable calée contre un mur, pieds à plat écartés de la largeur des hanches, bras croisés sur la poitrine (ou mains sur les cuisses).',
		instructions: p(
			'Penche-toi un peu en avant et lève-toi le plus VITE possible, jusqu’à être bien droit.',
			'Rassieds-toi LENTEMENT, en contrôlant, en 2 à 3 secondes.',
			'Fais une petite pause assis avant de recommencer.'
		),
		common_errors:
			'Se laisser tomber sur la chaise ; genoux qui rentrent vers l’intérieur ; vouloir faire vite aussi à la descente ; chaise qui glisse.',
		muscles: 'Quadriceps, fessiers, mollets (puissance : force produite vite).',
		dosage_reference: `${STRENGTH_DOSAGE}\nRecommandations ICFSR (Izquierdo 2021, personne âgée) : inclure un travail de puissance, phase de lever (concentrique) aussi rapide que possible et phase de retour contrôlée, à charge faible à modérée ; à associer à l’équilibre (séries et répétitions : à relire dans la recommandation). Dosage final : kiné.`,
		sources: [REF.izquierdo2021, REF.jones1999],
		precautions:
			'Garde un appui stable à portée de main. Arrête si tu as la tête qui tourne en te levant, ou en cas de douleur vive au genou ou à la hanche.'
	}),
	sheet({
		slug: 'pied-court',
		title: 'Pied court (voûte plantaire)',
		body_areas: ['cheville'],
		type: 'renforcement',
		level: 2,
		equipment: ['chaise'],
		start_position:
			'Assis sur une chaise, pieds nus à plat sur le sol, genoux pliés à angle droit. Plus tard, ton kiné pourra te le faire faire debout.',
		instructions: p(
			'Sans plier les orteils, rapproche la base du gros orteil du talon : la voûte sous le pied se creuse et le pied « raccourcit ».',
			'Les orteils restent longs et posés au sol. Tiens la position quelques secondes, puis relâche.'
		),
		common_errors:
			'Recroqueviller les orteils (ce sont alors d’autres muscles qui travaillent) ; soulever le gros orteil ; décoller le talon ; tourner le pied vers l’extérieur.',
		muscles:
			'Muscles intrinsèques du pied (abducteur de l’hallux, court fléchisseur des orteils) ; voûte plantaire.',
		dosage_reference: `${STRENGTH_DOSAGE}\nRevue de Wei 2022 (16 études) : le renforcement des muscles intrinsèques du pied, dont le « pied court », améliore l’arche plantaire et l’équilibre dynamique ; niveau de preuve modeste, protocoles variés d’une étude à l’autre. Place dans la talalgie plantaire : décision du kiné.`,
		sources: [REF.wei2022],
		precautions:
			'Une crampe sous le pied au début est fréquente : relâche et masse doucement. Arrête si la douleur du talon augmente nettement après l’exercice et parles-en à ton kiné.'
	}),
	sheet({
		slug: 'abduction-hanche-isometrique-couche',
		title: 'Abduction de hanche statique, allongé',
		body_areas: ['hanche'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos sur un tapis ou ton lit, jambes tendues et légèrement écartées. Une ceinture serrée autour des cuisses, juste au-dessus des genoux.',
		instructions: p(
			'Pousse les cuisses vers l’extérieur contre la ceinture, sans bouger les jambes : le muscle travaille sur place.',
			'Monte doucement l’effort jusqu’à une force moyenne, tiens le temps indiqué, puis relâche doucement.'
		),
		common_errors:
			'Pousser d’un coup ; croiser les jambes ou serrer les genoux (position qui appuie sur les tendons du côté de la hanche) ; bloquer la respiration ; soulever le bassin.',
		muscles: 'Moyen et petit fessiers (abducteurs de hanche).',
		dosage_reference: `${STRENGTH_DOSAGE}\nTendinopathie glutéale (essai LEAP, Mellor 2018) : éducation (éviter de serrer ou croiser les jambes, de se coucher sur le côté douloureux) plus renforcement progressif et ciblé des abducteurs a donné de meilleurs résultats que l’attente ou l’infiltration. Le statique peut servir de premier palier quand le mouvement fait mal ; l’effet antalgique d’une contraction statique a été montré sur le tendon rotulien (Rio 2015) et reste à confirmer ici. Durée, force et progression : kiné.`,
		sources: [REF.mellor2018, REF.rio2015],
		precautions:
			'La douleur sur le côté de la hanche doit rester faible pendant et après l’exercice. Si elle augmente le soir ou le lendemain, diminue la force et parles-en à ton kiné.'
	}),
	sheet({
		slug: 'squat-declive-excentrique',
		title: 'Squat sur plan incliné, descente lente',
		body_areas: ['genou'],
		type: 'renforcement',
		level: 3,
		equipment: ['plan_incline'],
		start_position:
			'Debout sur une planche inclinée, talons en haut et orteils en bas de la pente (pente d’environ 25°), à côté d’un appui. Ton kiné te montre la planche et la position.',
		instructions: p(
			'Passe le poids sur la jambe à travailler et descends LENTEMENT en pliant le genou, jusqu’à la profondeur fixée par ton kiné, dos droit.',
			'Pour remonter, aide-toi des deux jambes (ou de l’appui) : c’est la descente qui travaille.'
		),
		common_errors:
			'Descendre trop vite ou trop bas ; genou qui part vers l’intérieur ; remonter sur la seule jambe travaillée ; planche qui glisse.',
		muscles: 'Quadriceps et tendon rotulien (travail excentrique).',
		dosage_reference: `Kongsgaard 2009 (tendinopathie rotulienne, essai randomisé, 39 hommes, 12 semaines) : squat déclive excentrique efficace et durable, comme le renforcement lourd et lent (meilleure satisfaction pour ce dernier) ; l’infiltration n’est efficace qu’à court terme. Protocole décrit par les revues : planche à 25°, 3 séries de 15 répétitions, 2 fois par jour (méthode de l’article non relue en entier : à vérifier). Rio 2015 : le statique peut précéder quand la douleur est forte. Dosage, douleur acceptée et charge : kiné.`,
		sources: [REF.kongsgaard2009, REF.rio2015],
		precautions:
			'Une douleur modérée sur le tendon pendant l’exercice peut être acceptée si ton kiné te l’a dit ; elle doit redescendre dans les 24 h. Si elle augmente d’un jour à l’autre, arrête et parles-en à ton kiné.'
	}),
	sheet({
		slug: 'abduction-pouce-elastique',
		title: 'Écarter le pouce contre un élastique',
		body_areas: ['poignet_main'],
		type: 'renforcement',
		level: 1,
		equipment: ['elastique'],
		start_position:
			'Assis, l’avant-bras posé sur une table, main sur le tranchant (pouce vers le haut). Un petit élastique autour du pouce et de l’index, au niveau de la première phalange.',
		instructions: p(
			'Écarte le pouce de l’index vers le haut, en gardant le pouce arrondi (pas cassé en arrière).',
			'Tiens une seconde, puis reviens lentement.'
		),
		common_errors:
			'Pouce qui se casse en arrière à la dernière articulation ; élastique trop dur ; aller vite ; serrer le poignet.',
		muscles: 'Long et court abducteurs du pouce ; stabilisateurs de la base du pouce.',
		dosage_reference: `${STRENGTH_DOSAGE}\n${HAND_OA} Le renforcement des muscles qui écartent le pouce fait partie des exercices habituels de la rhizarthrose ; force de l’élastique et nombre de répétitions : kiné.`,
		sources: [REF.kloppenburg2019],
		precautions:
			'L’exercice ne doit pas réveiller la douleur de la base du pouce. En période de poussée (pouce gonflé, chaud), arrête et parles-en à ton kiné.'
	})
];
