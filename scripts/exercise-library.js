// @ts-check
/**
 * Bibliothèque d'exercices de démonstration, SOURCÉE (nuit autonome du 10/12/2026).
 *
 * Chaque fiche s'appuie sur des références publiques vérifiées (recommandations HAS, guides de
 * pratique clinique, positions de l'ACSM, études EMG). Les références sont dans `sources`
 * (une par ligne). Points importants :
 *
 * - Toutes les fiches restent au statut « à valider » : un kiné diplômé doit les relire.
 * - `dosage_reference` = repères tirés de la littérature, affichés AU KINÉ SEULEMENT, à titre
 *   d'information. L'app ne pré-remplit jamais séries/répétitions : le kiné décide.
 * - Les textes destinés au patient tutoient (position, déroulé, respiration, erreurs,
 *   précautions) ; `dosage_reference` et `sources` s'adressent au kiné.
 * - L'ordre du tableau fixe les identifiants du seed (seedexer…1 à 15) : ne pas réordonner,
 *   ajouter à la fin.
 */

/** Références réutilisées (une ligne chacune). */
export const REF = {
	acsm2009:
		'American College of Sports Medicine. Progression models in resistance training for healthy adults. Med Sci Sports Exerc. 2009;41(3):687-708. https://pubmed.ncbi.nlm.nih.gov/19204579/',
	acsm2026:
		'American College of Sports Medicine. Mise à jour 2026 des recommandations sur le renforcement musculaire (résumé officiel). https://acsm.org/resistance-training-guidelines-update-2026/',
	garber2011:
		'Garber CE et al. Quantity and quality of exercise for developing and maintaining cardiorespiratory, musculoskeletal, and neuromotor fitness in apparently healthy adults. Med Sci Sports Exerc. 2011;43(7):1334-59. doi:10.1249/MSS.0b013e318213fefb. https://pubmed.ncbi.nlm.nih.gov/21694556/',
	ekstrom2007:
		'Ekstrom RA, Donatelli RA, Carp KC. Electromyographic analysis of core trunk, hip, and thigh muscles during 9 rehabilitation exercises. J Orthop Sports Phys Ther. 2007;37(12):754-62. https://pubmed.ncbi.nlm.nih.gov/?term=Electromyographic+analysis+of+core+trunk+hip+and+thigh+muscles+during+9+rehabilitation+exercises',
	distefano2009:
		'DiStefano LJ, Blackburn JT, Marshall SW, Padua DA. Gluteal muscle activation during common therapeutic exercises. J Orthop Sports Phys Ther. 2009;39(7):532-40. doi:10.2519/jospt.2009.2796. https://pubmed.ncbi.nlm.nih.gov/19574661/',
	reinold2004:
		'Reinold MM et al. Electromyographic analysis of the rotator cuff and deltoid musculature during common shoulder external rotation exercises. J Orthop Sports Phys Ther. 2004;34(7):385-94. https://pubmed.ncbi.nlm.nih.gov/15296366/',
	long2010:
		'Long JL et al. Activation of the shoulder musculature during pendulum exercises and light activities. J Orthop Sports Phys Ther. 2010. https://pubmed.ncbi.nlm.nih.gov/?term=Activation+of+the+shoulder+musculature+during+pendulum+exercises+and+light+activities',
	jones1999:
		'Jones CJ, Rikli RE, Beam WC. A 30-s chair-stand test as a measure of lower body strength in community-residing older adults. Res Q Exerc Sport. 1999;70(2):113-9. https://pubmed.ncbi.nlm.nih.gov/10380242/',
	jette2020:
		'Jette DU et al. Physical Therapist Management of Total Knee Arthroplasty (guide de pratique clinique APTA). Phys Ther. 2020;100(9):1603-31. doi:10.1093/ptj/pzaa099. https://pmc.ncbi.nlm.nih.gov/articles/PMC7462050/',
	hasPtg2008:
		'HAS. Critères de suivi en rééducation et d’orientation après arthroplastie totale du genou — argumentaire. 2008. https://www.has-sante.fr/upload/docs/application/pdf/reeducation_genou_ptg_-_argumentaire.pdf',
	hasLombalgie2019:
		'HAS. Prise en charge du patient présentant une lombalgie commune — recommandation de bonne pratique. 2019. https://www.has-sante.fr/jcms/c_2961499/fr/lombalgie-commune',
	hasLcc2024:
		'HAS. Fiche « Activité physique et sportive — lombalgie commune chronique ». 2024. https://www.has-sante.fr/upload/docs/application/pdf/2024-04/fiche_aps_lombalgie_commune_chronique.pdf',
	mcgill2016:
		'McGill S. Low Back Disorders: Evidence-Based Prevention and Rehabilitation. 3e éd. Human Kinetics; 2016.',
	vuurberg2018:
		'Vuurberg G et al. Diagnosis, treatment and prevention of ankle sprains: update of an evidence-based clinical guideline. Br J Sports Med. 2018;52(15):956. https://pubmed.ncbi.nlm.nih.gov/29514819/',
	heberLosier2017:
		'Hébert-Losier K et al. Updated reliability and normative values for the standing heel-rise test in healthy adults. Physiotherapy. 2017. https://pubmed.ncbi.nlm.nih.gov/28886865/',
	blanpied2017:
		'Blanpied PR et al. Neck Pain: Revision 2017 — Clinical Practice Guidelines. J Orthop Sports Phys Ther. 2017;47(7):A1-A83. doi:10.2519/jospt.2017.0302'
};

/** Repère générique pour le renforcement (réutilisé, toujours avec sa source). */
const STRENGTH_DOSAGE =
	'Repère général ACSM 2009 (adulte débutant) : charge permettant 8 à 12 répétitions, 1 à 3 séries, 2 à 3 jours/semaine ; endurance musculaire : charge légère, plus de 15 répétitions, repos < 90 s. ' +
	'Mise à jour ACSM 2026 : la régularité compte davantage que le réglage fin des paramètres ; poids du corps et élastiques sont efficaces.';

const STRETCH_DOSAGE =
	'Repère ACSM (Garber 2011) : étirement statique tenu 10 à 30 s (30 à 60 s chez la personne âgée), 2 à 4 répétitions, environ 60 s cumulées par groupe musculaire, au moins 2 à 3 jours/semaine.';

const NEUROMOTOR_DOSAGE =
	'Repère ACSM (Garber 2011) pour l’entraînement neuromoteur (équilibre, proprioception) : 2 à 3 jours/semaine, 20 à 30 min/jour au total.';

/**
 * @typedef {{
 *   slug: string, title: string, body_areas: string[], type: string, level: number,
 *   equipment: string[], start_position: string, instructions: string, breathing: string,
 *   common_errors: string, precautions: string, muscles: string, dosage_reference: string,
 *   sources: string[]
 * }} ExerciseSheet
 */

/** @type {ExerciseSheet[]} */
export const EXERCISE_LIBRARY = [
	// 1
	{
		slug: 'pont-fessier',
		title: 'Pont fessier',
		body_areas: ['hanche', 'rachis_lombaire'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos sur un tapis, genoux fléchis à environ 90°, pieds à plat écartés de la largeur du bassin, bras le long du corps, paumes au sol.',
		instructions:
			'<p>Serre les fessiers puis décolle doucement le bassin du sol jusqu’à former une ligne droite épaules–hanches–genoux.</p><p>Tiens la position 2 secondes, puis redescends lentement en déroulant le dos.</p>',
		breathing: 'Souffle en montant, inspire en redescendant. Ne bloque pas ta respiration.',
		common_errors:
			'Cambrer le bas du dos en haut du mouvement au lieu de serrer les fessiers ; genoux qui s’écartent ou se rapprochent ; pousser avec la nuque ou les épaules ; crampe à l’arrière de la cuisse (rapproche un peu les pieds des fesses).',
		precautions:
			'Ne force pas en cas de douleur lombaire vive. Arrête si une douleur apparaît et parles-en à ton kiné.',
		muscles:
			'Grand fessier, ischio-jambiers ; moyen fessier et muscles du tronc (érecteurs du rachis, abdominaux) en stabilisation.',
		dosage_reference:
			`${STRENGTH_DOSAGE}\nEkstrom 2007 (EMG, 30 sujets sains) : le pont et le pont unipodal activent fessiers et ischio-jambiers ; le pont unipodal est une progression. ` +
			'Une consigne verbale « serre les fessiers » augmente l’activité du grand fessier (revue de littérature, à confirmer par le kiné).',
		sources: [REF.ekstrom2007, REF.acsm2009, REF.hasLombalgie2019]
	},
	// 2
	{
		slug: 'assis-debout-chaise',
		title: 'Assis-debout depuis une chaise',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis au milieu d’une chaise stable sans accoudoirs (dossier contre un mur), pieds à plat écartés de la largeur des hanches, légèrement en arrière des genoux, bras croisés sur la poitrine.',
		instructions:
			'<p>Penche le buste en avant (« le nez au-dessus des orteils ») puis lève-toi en poussant dans les pieds jusqu’à être bien droit.</p><p>Rassieds-toi lentement, en contrôlant la descente, sans te laisser tomber.</p>',
		breathing: 'Souffle en te levant, inspire en te rasseyant.',
		common_errors:
			'Genoux qui rentrent vers l’intérieur ; se laisser tomber sur la chaise ; prendre de l’élan avec les bras ; ne pas se redresser complètement.',
		precautions:
			'Utilise une chaise qui ne glisse pas. En cas de vertige ou de déséquilibre, garde une main sur un appui stable et préviens ton kiné.',
		muscles:
			'Quadriceps, grand fessier ; ischio-jambiers, adducteurs et triceps sural en stabilisation.',
		dosage_reference: `${STRENGTH_DOSAGE}\nLe même geste sert de test (test de lever de chaise en 30 s, Jones 1999) : chaise d’environ 43 cm sans accoudoirs, bras croisés sur la poitrine, nombre de levers complets en 30 s. Le test peut servir de mesure de suivi choisie par le kiné.`,
		sources: [REF.jones1999, REF.acsm2009, REF.jette2020]
	},
	// 3
	{
		slug: 'elevation-jambe-tendue',
		title: 'Élévation jambe tendue allongé',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos, la jambe à travailler tendue, l’autre genou plié pied à plat (pour protéger le bas du dos).',
		instructions:
			'<p>Contracte la cuisse de la jambe tendue (genou bien verrouillé), pointe du pied vers toi.</p><p>Lève la jambe jusqu’à la hauteur du genou opposé, tiens 2 secondes, puis redescends lentement.</p>',
		breathing: 'Souffle en levant la jambe, inspire en la reposant.',
		common_errors:
			'Plier le genou pendant la montée (le quadriceps « lâche ») ; monter trop vite ; creuser le dos ; laisser tomber la jambe.',
		precautions:
			'Après une chirurgie du genou, respecte les consignes de ton kiné sur l’amplitude. Si le genou ne reste pas tendu, reviens à la contraction statique du quadriceps. Arrête en cas de douleur.',
		muscles:
			'Quadriceps (verrouillage du genou), fléchisseurs de hanche (droit fémoral, ilio-psoas) ; abdominaux en stabilisation.',
		dosage_reference: `${STRENGTH_DOSAGE}\nAprès prothèse totale de genou, le guide APTA (Jette 2020) recommande un renforcement progressif du quadriceps ; l’argumentaire HAS 2008 décrit le suivi de la rééducation.`,
		sources: [REF.jette2020, REF.hasPtg2008, REF.acsm2009]
	},
	// 4
	{
		slug: 'flexion-extension-genou-assis',
		title: 'Flexion-extension de genou assis',
		body_areas: ['genou'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis au fond d’une chaise, dos droit contre le dossier, pieds à plat au sol, mains sur les cuisses.',
		instructions:
			'<p>Tends lentement une jambe devant toi jusqu’à ce que le genou soit droit, tiens 2 secondes.</p><p>Replie ensuite le genou le plus loin possible sous la chaise, sans douleur, puis reviens.</p>',
		breathing: 'Respire calmement, sans bloquer ta respiration.',
		common_errors:
			'Mouvement trop rapide ou en lançant la jambe ; se pencher en arrière pour tendre la jambe ; soulever la cuisse de la chaise.',
		precautions:
			'Reste dans une amplitude confortable. Une légère tension est normale, une douleur vive ne l’est pas.',
		muscles: 'Quadriceps (extension) et ischio-jambiers (flexion), en travail actif sans charge.',
		dosage_reference:
			'Exercice de mobilité active : pas de dosage chiffré retrouvé dans les recommandations consultées. L’objectif d’amplitude (extension complète, flexion fonctionnelle) relève du bilan du kiné (Jette 2020, HAS 2008).',
		sources: [REF.jette2020, REF.hasPtg2008]
	},
	// 5
	{
		slug: 'rotation-externe-epaule-elastique',
		title: 'Rotation externe d’épaule à l’élastique',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 2,
		equipment: ['elastique'],
		start_position:
			'Debout, coude plié à 90° collé contre le corps (une petite serviette roulée entre le coude et le corps aide), avant-bras devant le ventre, l’élastique fixé à hauteur du coude du côté opposé.',
		instructions:
			'<p>Garde le coude collé au corps et fais pivoter l’avant-bras vers l’extérieur en étirant l’élastique, sans tourner le buste.</p><p>Reviens lentement en contrôlant le retour de l’élastique.</p>',
		breathing: 'Souffle en tirant sur l’élastique, inspire au retour.',
		common_errors:
			'Décoller le coude du corps ; hausser l’épaule ; tourner le tronc au lieu de l’épaule ; lâcher l’élastique au retour.',
		precautions:
			'Vérifie que l’élastique est bien fixé et en bon état. Arrête en cas de douleur dans l’épaule.',
		muscles:
			'Infra-épineux et petit rond (rotateurs externes, coiffe des rotateurs) ; deltoïde postérieur ; stabilisateurs de la scapula.',
		dosage_reference: `${STRENGTH_DOSAGE}\nReinold 2004 (EMG, 10 sujets sains, 7 exercices de rotation externe) : la rotation externe couché sur le côté activait le plus l’infra-épineux (62 % de la contraction maximale) et le petit rond (67 %). La serviette roulée sous le bras fait partie des variantes étudiées.`,
		sources: [REF.reinold2004, REF.acsm2009]
	},
	// 6
	{
		slug: 'contraction-statique-quadriceps',
		title: 'Contraction statique du quadriceps',
		body_areas: ['genou'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos (ou assis jambes allongées), jambes tendues, une petite serviette roulée sous le genou à travailler.',
		instructions:
			'<p>Écrase la serviette avec l’arrière du genou en contractant fort le dessus de la cuisse : la rotule remonte, la pointe du pied vient vers toi.</p><p>Tiens la contraction 5 secondes, puis relâche complètement.</p>',
		breathing: 'Continue de respirer normalement pendant la contraction : ne bloque pas.',
		common_errors:
			'Contracter les fessiers ou soulever la jambe au lieu de contracter la cuisse ; bloquer la respiration ; relâcher trop tôt.',
		precautions:
			'Exercice doux, utilisable tôt après une chirurgie du genou si ton kiné te l’a prescrit. Arrête en cas de douleur inhabituelle.',
		muscles: 'Quadriceps (en particulier vaste médial), sans mouvement du genou.',
		dosage_reference:
			'Exercice isométrique de début de rééducation, couramment utilisé après prothèse totale de genou ; le guide APTA (Jette 2020) recommande de progresser ensuite vers un renforcement plus intense. Pas de dosage chiffré dans les recommandations consultées : nombre et durée des maintiens fixés par le kiné.',
		sources: [REF.jette2020, REF.hasPtg2008]
	},
	// 7
	{
		slug: 'glissement-talon',
		title: 'Glissement du talon allongé',
		body_areas: ['genou', 'hanche'],
		type: 'mobilite',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos, jambes tendues. Tu peux mettre une chaussette ou un sac plastique sous le talon pour qu’il glisse mieux.',
		instructions:
			'<p>Fais glisser le talon vers les fesses en pliant le genou, le plus loin possible sans douleur.</p><p>Tiens 2 secondes, puis fais glisser le talon pour retendre complètement la jambe.</p>',
		breathing: 'Souffle en pliant, inspire en tendant.',
		common_errors:
			'Décoller le talon du sol ; laisser le genou tomber sur le côté ; forcer brutalement en fin d’amplitude.',
		precautions:
			'Après une prothèse de genou, respecte l’amplitude indiquée par ton kiné. Un tiraillement est normal, une douleur vive ne l’est pas.',
		muscles:
			'Ischio-jambiers (flexion active du genou) ; quadriceps au retour ; fléchisseurs de hanche.',
		dosage_reference:
			'Exercice de mobilité active de la flexion du genou. Après PTG, la récupération de l’amplitude est un objectif de suivi décrit par la HAS (2008) et le guide APTA (Jette 2020). Répétitions fixées par le kiné ; pas de dosage chiffré dans ces documents.',
		sources: [REF.jette2020, REF.hasPtg2008]
	},
	// 8
	{
		slug: 'elevation-talons-debout',
		title: 'Montée sur la pointe des pieds',
		body_areas: ['cheville'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Debout, pieds écartés de la largeur du bassin, face au dossier d’une chaise stable, le bout des doigts posé dessus pour l’équilibre.',
		instructions:
			'<p>Monte le plus haut possible sur la pointe des pieds, en gardant les genoux tendus et le corps bien droit.</p><p>Tiens 1 seconde en haut, puis redescends lentement (environ 2 secondes).</p>',
		breathing: 'Souffle en montant, inspire en redescendant.',
		common_errors:
			'Se pencher en avant ou plier les genoux ; s’appuyer de tout son poids sur la chaise ; chevilles qui partent vers l’extérieur ; redescendre d’un coup.',
		precautions:
			'Garde toujours un appui à portée de main. En cas de douleur au tendon d’Achille ou au mollet, arrête et parles-en à ton kiné.',
		muscles: 'Triceps sural (gastrocnémiens et soléaire) ; muscles du pied en stabilisation.',
		dosage_reference: `${STRENGTH_DOSAGE}\nLe test de montée sur pointe unipodal (Hébert-Losier 2017 : valeurs normatives, bonne fiabilité) se fait souvent au rythme d’un métronome (environ 30 montées/min) ; il peut servir de mesure de suivi choisie par le kiné.`,
		sources: [REF.heberLosier2017, REF.acsm2009, REF.vuurberg2018]
	},
	// 9
	{
		slug: 'equilibre-unipodal',
		title: 'Équilibre sur une jambe',
		body_areas: ['cheville', 'genou'],
		type: 'proprioception',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Debout pieds nus à côté d’une chaise stable ou d’un plan de travail, une main posée à côté (sans s’appuyer), regard droit devant.',
		instructions:
			'<p>Lève doucement un pied du sol (genou plié) et tiens l’équilibre sur l’autre jambe, genou légèrement déverrouillé.</p><p>Tiens le temps indiqué par ton kiné, puis repose le pied. Si c’est facile, lâche l’appui.</p>',
		breathing: 'Respire calmement et régulièrement.',
		common_errors:
			'Bloquer le genou en hyperextension ; pencher le bassin ou le buste sur le côté ; regarder ses pieds ; retenir sa respiration.',
		precautions:
			'Fais-le toujours près d’un appui stable, sur un sol non glissant. Ne ferme pas les yeux sans l’accord de ton kiné.',
		muscles:
			'Muscles de la cheville (fibulaires, tibial antérieur et postérieur, triceps sural), moyen fessier, muscles du tronc : contrôle postural.',
		dosage_reference: `${NEUROMOTOR_DOSAGE}\nAprès entorse de cheville, le guide de Vuurberg 2018 préfère les programmes d’exercices supervisés (dont l’entraînement de l’équilibre) aux traitements passifs, pour récupérer la stabilité fonctionnelle et prévenir les récidives.`,
		sources: [REF.vuurberg2018, REF.garber2011]
	},
	// 10
	{
		slug: 'abduction-hanche-couche-cote',
		title: 'Abduction de hanche couché sur le côté',
		body_areas: ['hanche'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Couché sur le côté, la jambe qui travaille au-dessus. Jambe du dessous pliée pour la stabilité, jambe du dessus tendue dans l’alignement du corps, tête posée sur le bras.',
		instructions:
			'<p>Lève la jambe du dessus vers le plafond, genou tendu, pointe du pied vers l’avant (le talon mène légèrement le mouvement).</p><p>Monte d’environ 30 à 40 cm, tiens 2 secondes, puis redescends lentement sans poser la jambe.</p>',
		breathing: 'Souffle en montant, inspire en redescendant.',
		common_errors:
			'Basculer le bassin vers l’arrière ; tourner la pointe du pied vers le plafond (c’est alors l’avant de la cuisse qui travaille) ; amener la jambe vers l’avant ; monter trop haut en cambrant.',
		precautions:
			'Après une prothèse de hanche, demande l’accord de ton kiné avant de faire cet exercice. Arrête en cas de douleur.',
		muscles:
			'Moyen fessier (abducteur principal), petit fessier, tenseur du fascia lata ; muscles du tronc en stabilisation.',
		dosage_reference: `${STRENGTH_DOSAGE}\nDiStefano 2009 (EMG, 21 sujets sains, 12 exercices) : l’abduction de hanche couché sur le côté était l’exercice le plus efficace pour le moyen fessier.`,
		sources: [REF.distefano2009, REF.ekstrom2007, REF.acsm2009]
	},
	// 11
	{
		slug: 'quadrupedie-bras-jambe-opposes',
		title: 'Quadrupédie bras et jambe opposés',
		body_areas: ['rachis_lombaire', 'hanche'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis'],
		start_position:
			'À quatre pattes sur un tapis : mains sous les épaules, genoux sous les hanches, dos plat (ni creusé, ni arrondi), regard vers le sol.',
		instructions:
			'<p>Tends lentement un bras devant toi et la jambe opposée derrière toi, jusqu’à l’horizontale, sans bouger le dos.</p><p>Tiens quelques secondes, reviens à quatre pattes, puis change de côté.</p>',
		breathing: 'Souffle en tendant bras et jambe, inspire en revenant.',
		common_errors:
			'Creuser le bas du dos ou lever la jambe trop haut ; tourner le bassin ; lever la tête ; aller trop vite.',
		precautions:
			'Si tes genoux sont sensibles, plie le tapis en deux. Commence par la jambe seule si l’équilibre est difficile. Arrête en cas de douleur.',
		muscles:
			'Grand fessier, ischio-jambiers, érecteurs du rachis et multifides ; deltoïde et stabilisateurs de l’épaule ; abdominaux en gainage.',
		dosage_reference:
			'Ekstrom 2007 : le mouvement en quadrupédie fait partie des 9 exercices étudiés (activation du grand fessier et des érecteurs du rachis). McGill (2016) l’intègre aux exercices de stabilisation du rachis, avec des maintiens courts répétés plutôt que de longs maintiens. HAS 2019 et 2024 : en lombalgie chronique ou à risque de chronicité, la rééducation doit être active, avec des exercices à domicile.',
		sources: [REF.ekstrom2007, REF.mcgill2016, REF.hasLombalgie2019, REF.hasLcc2024]
	},
	// 12
	{
		slug: 'dos-rond-dos-creux',
		title: 'Dos rond, dos creux à quatre pattes',
		body_areas: ['rachis_lombaire'],
		type: 'mobilite',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'À quatre pattes sur un tapis : mains sous les épaules, genoux sous les hanches, dos plat.',
		instructions:
			'<p>Arrondis lentement le dos vers le plafond en rentrant le menton et le ventre.</p><p>Puis creuse doucement le dos en relevant la tête, sans forcer. Enchaîne les deux mouvements lentement, sans à-coups.</p>',
		breathing: 'Souffle en arrondissant le dos, inspire en le creusant.',
		common_errors:
			'Aller chercher la fin d’amplitude en forçant ; bouger les bras au lieu du dos ; aller trop vite.',
		precautions:
			'Le mouvement doit rester confortable. Reste dans une petite amplitude si une position déclenche une douleur et préviens ton kiné.',
		muscles:
			'Mobilisation de toute la colonne ; abdominaux (dos rond) et érecteurs du rachis (dos creux) en contraction légère.',
		dosage_reference:
			'Exercice de mobilité sans charge. McGill (2016) le décrit comme mobilisation douce de la colonne, en quelques cycles lents, sans rechercher la fin d’amplitude. HAS 2019 : exercices actifs à domicile recommandés dans la lombalgie à risque de chronicité.',
		sources: [REF.mcgill2016, REF.hasLombalgie2019]
	},
	// 13
	{
		slug: 'pendulaire-epaule',
		title: 'Pendulaire de l’épaule',
		body_areas: ['epaule'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Debout, penché en avant, la main du bon côté posée sur le dossier d’une chaise stable ou une table. Le bras à travailler pend librement vers le sol, détendu.',
		instructions:
			'<p>Balance doucement le corps pour que le bras se mette à osciller, comme un pendule : d’avant en arrière, puis en petits cercles.</p><p>Le bras reste mou : c’est le mouvement du corps qui le fait bouger, pas les muscles de l’épaule.</p>',
		breathing: 'Respire calmement, laisse l’épaule se relâcher à chaque expiration.',
		common_errors:
			'Faire de grands mouvements avec les muscles de l’épaule ; hausser l’épaule ; se pencher sans appui.',
		precautions:
			'Fais de petits mouvements, surtout après une opération de l’épaule : de grands balancements demandent plus de travail aux muscles. Arrête en cas de douleur.',
		muscles:
			'Mobilisation passive de l’épaule : activité musculaire de la coiffe des rotateurs et du deltoïde volontairement faible.',
		dosage_reference:
			'Long 2010 (EMG) : les pendulaires sollicitent peu la coiffe, mais de grands pendulaires peuvent demander plus de force que souhaitable au début de la rééducation après réparation de la coiffe ; d’où de petites amplitudes. Durée et fréquence fixées par le kiné.',
		sources: [REF.long2010]
	},
	// 14
	{
		slug: 'rentree-menton',
		title: 'Rentrée du menton assis',
		body_areas: ['rachis_cervical'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis droit sur une chaise, pieds à plat, épaules relâchées, regard à l’horizontale.',
		instructions:
			'<p>Recule doucement la tête en rentrant le menton, comme pour faire un « double menton », sans pencher la tête vers le bas.</p><p>Tiens quelques secondes, puis relâche doucement.</p>',
		breathing: 'Respire normalement pendant le maintien.',
		common_errors:
			'Baisser la tête vers la poitrine au lieu de la reculer ; serrer les dents ou hausser les épaules ; forcer jusqu’à la douleur.',
		precautions:
			'Le mouvement est petit et doit rester indolore. En cas de vertiges, de fourmillements dans les bras ou de douleur qui descend dans le bras, arrête et préviens ton kiné.',
		muscles:
			'Fléchisseurs profonds du cou (long du cou, long de la tête) ; muscles superficiels du cou relâchés.',
		dosage_reference:
			'Le guide JOSPT sur la cervicalgie (Blanpied 2017) recommande des exercices (coordination, posture, endurance) ; la flexion cranio-cervicale sert de test dans le sous-groupe « troubles de coordination du mouvement ». Des maintiens d’environ 10 s répétés jusqu’à 10 fois sont rapportés dans des protocoles d’étude (source primaire non vérifiée cette nuit) : à fixer par le kiné.',
		sources: [REF.blanpied2017]
	},
	// 15
	{
		slug: 'etirement-mollet-mur',
		title: 'Étirement du mollet contre un mur',
		body_areas: ['cheville'],
		type: 'etirement',
		level: 1,
		equipment: ['aucun'],
		start_position:
			'Debout face à un mur, mains posées dessus à hauteur des épaules. La jambe à étirer est en arrière, genou tendu, talon au sol ; l’autre jambe est devant, genou plié.',
		instructions:
			'<p>Avance doucement le bassin vers le mur en gardant le talon arrière au sol et le pied arrière bien droit, jusqu’à sentir un étirement dans le mollet.</p><p>Tiens la position sans à-coups, puis relâche.</p>',
		breathing: 'Respire lentement et profondément pendant le maintien.',
		common_errors:
			'Décoller le talon arrière ; tourner le pied arrière vers l’extérieur ; plier le genou arrière ; faire des rebonds.',
		precautions:
			'L’étirement doit tirer sans faire mal. Arrête en cas de douleur au tendon d’Achille.',
		muscles: 'Gastrocnémiens (genou tendu) ; soléaire si le genou arrière est légèrement plié.',
		dosage_reference: STRETCH_DOSAGE,
		sources: [REF.garber2011]
	}
];

/** Variantes plus facile / plus difficile (par slug), proposées au kiné, jamais automatiques. */
export const EXERCISE_LINKS = [
	{ slug: 'flexion-extension-genou-assis', harder: 'elevation-jambe-tendue' },
	{ slug: 'elevation-jambe-tendue', easier: 'contraction-statique-quadriceps' },
	{ slug: 'contraction-statique-quadriceps', harder: 'elevation-jambe-tendue' },
	{ slug: 'dos-rond-dos-creux', harder: 'quadrupedie-bras-jambe-opposes' },
	{ slug: 'quadrupedie-bras-jambe-opposes', easier: 'dos-rond-dos-creux' }
];
