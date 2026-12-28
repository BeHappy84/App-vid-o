/**
 * Testing musculaire analytique (D18b, demande de Nathan du 28/12/2026 : « cherche avec internet
 * et sois exhaustif pour minimum chaque grand groupe musculaire »).
 *
 * Chaque fiche ne dit que ce que ses sources LUES décrivent (texte intégral sur PMC, lu le
 * 28/12/2026). Ce qu'aucune source lue ne précise est écrit « non décrit par les sources lues »
 * au lieu d'être inventé. Écrit avec nos mots ; « à valider » par Nathan.
 *
 * Deux familles de sources :
 * - testing manuel coté 0 à 5 (Ciesla 2011, Kirshblum 2011) : position contre pesanteur,
 *   position facilitée, prise, palpation ;
 * - mesure au dynamomètre (Mentiplay 2015, Krause 2019, Juan-Recio 2023, Beshara 2022,
 *   Mazzocato 2025, Magni 2023, El-gohary 2019) : position, stabilisation et point d'appui
 *   précis, mais une force en newtons ou en kilos, pas une cote 0 à 5 (dit tel quel).
 */
import type { ClinicalTest, TestSourceKey } from './clinical-tests.ts';

/** Phrase commune quand une source ne décrit pas un point demandé. */
export const NOT_DESCRIBED = 'Non décrit par les sources lues.';

const DYNAMO_GRAVITY = {
	against:
		'Les sources lues mesurent une force au dynamomètre dans cette position ; elles ne décrivent pas de test contre pesanteur coté 0 à 5.',
	facilitated: NOT_DESCRIBED
};

interface MmtInput {
	id: string;
	group: string;
	title: string;
	movement: string;
	keywords: string[];
	region: ClinicalTest['region'];
	roots?: ClinicalTest['roots'];
	patientPosition: string;
	examiner: string;
	procedure: string;
	response: string;
	gravity: { against: string; facilitated: string };
	substitutions: string;
	grading: 'mrc' | 'dynamometre';
	notes?: string;
	related?: string[];
	sources: TestSourceKey[];
}

function mmt(i: MmtInput): ClinicalTest {
	return {
		...i,
		kind: 'analytique',
		roots: i.roots ?? [],
		related: i.related ?? [],
		status: 'a_valider'
	};
}

const MS = 'membre_superieur' as const;
const MI = 'membre_inferieur' as const;
const TC = 'tronc_cou' as const;

const CIESLA_GRADES =
	'Cotes 3 à 5 dans la position contre pesanteur ; 2 dans la position facilitée ; 0 et 1 en palpant le muscle pendant que le patient essaie le mouvement.';

export const MMT_TESTS: ClinicalTest[] = [
	// --- Épaule ------------------------------------------------------------------------------
	mmt({
		id: 'analytique-deltoide-moyen',
		group: 'Abducteurs de l’épaule',
		title: 'Deltoïde moyen (abduction de l’épaule)',
		movement: 'Abduction de l’épaule',
		keywords: ['deltoïde', 'abducteurs de l’épaule', 'épaule'],
		region: MS,
		patientPosition: 'Assis droit, bras écarté sur le côté à hauteur d’épaule.',
		examiner:
			'Une main moule le bras juste au-dessus du coude et résiste ; l’autre stabilise l’épaule au-dessus de l’articulation.',
		procedure:
			'Le patient lève le bras sur le côté jusqu’à hauteur d’épaule et tient : « ne me laisse pas le pousser vers le bas ».',
		response:
			'Résistance juste au-dessus du coude, vers le bas. Les mesures de recherche du deltoïde (Reinold 2007) appliquent aussi la résistance juste au-dessus du coude, bras à 90° d’abduction en rotation neutre.',
		gravity: {
			against: 'Assis, abduction jusqu’à l’horizontale (cotes 3 à 5).',
			facilitated:
				'Couché sur le dos, bras le long du corps ; le kiné soutient le bras au-dessus du coude et au poignet pour empêcher la rotation externe ; le patient écarte le bras sur le côté (cote 2). Cotes 0 et 1 : palpation du deltoïde moyen.'
		},
		substitutions:
			'La prise au poignet en position facilitée sert à empêcher la rotation externe ; les autres compensations ne sont pas décrites par les sources lues.',
		grading: 'mrc',
		notes: CIESLA_GRADES,
		related: ['analytique-supra-epineux'],
		sources: ['ciesla2011', 'reinold2007']
	}),
	mmt({
		id: 'analytique-supra-epineux',
		group: 'Abducteurs de l’épaule',
		title: 'Supra-épineux (« full can »)',
		movement: 'Élévation dans le plan de l’omoplate, pouce en haut',
		keywords: ['supra-épineux', 'sus-épineux', 'coiffe des rotateurs', 'épaule'],
		region: MS,
		patientPosition: 'Debout.',
		examiner: NOT_DESCRIBED,
		procedure:
			'Élévation du bras dans le plan de l’omoplate (environ 30° en avant du plan frontal), de 0 à 90°, en rotation externe complète (« canette pleine », pouce vers le haut).',
		response:
			'Pour le test manuel, les sources lues ne précisent pas le point d’appui de la résistance ; l’étude a mesuré la contraction maximale à 90° dans le plan de l’omoplate, coude tendu.',
		gravity: {
			against: 'Debout, élévation contre pesanteur jusqu’à 90° (position de l’étude).',
			facilitated: NOT_DESCRIBED
		},
		substitutions:
			'Le deltoïde : la position « full can » donne autant d’activité du supra-épineux que « empty can » (rotation interne) ou que la position à plat ventre, avec le moins d’activité des deltoïdes moyen et postérieur. Les auteurs la proposent pour tester le supra-épineux et voient plutôt « empty can » comme un test de provocation.',
		grading: 'mrc',
		notes:
			'Étude chez 22 sujets jeunes sans douleur (EMG) : c’est une déduction sur l’activité des muscles, pas une mesure de la substitution.',
		related: ['analytique-deltoide-moyen', 'analytique-rotateurs-externes-epaule'],
		sources: ['reinold2007']
	}),
	mmt({
		id: 'analytique-rotateurs-externes-epaule',
		group: 'Rotateurs de l’épaule',
		title: 'Rotateurs externes de l’épaule',
		movement: 'Rotation externe de l’épaule',
		keywords: ['infra-épineux', 'sous-épineux', 'petit rond', 'coiffe des rotateurs', 'épaule'],
		region: MS,
		patientPosition:
			'Assis sur une chaise sans accoudoirs, tronc soutenu, pieds à plat. Épaule à 30° d’abduction dans le plan de l’omoplate (un coussin sous l’aisselle), rotation 0°, coude à 90°, poignet neutre.',
		examiner:
			'Dans l’étude, le dynamomètre est fixé (support contre un mur) et des sangles tiennent le bras et le tronc ; le kiné peut ajouter une stabilisation au bas du bras.',
		procedure:
			'Le patient pousse en rotation externe contre l’appui, sans bouger le reste du corps.',
		response: 'Appui sur la partie basse de l’avant-bras (repère exact non précisé).',
		gravity: DYNAMO_GRAVITY,
		substitutions:
			'L’abduction active du bras (empêchée par les sangles) ; les auteurs insistent sur l’absence de mouvement de compensation.',
		grading: 'dynamometre',
		notes: 'Les mêmes auteurs décrivent aussi la position à 45° d’abduction.',
		related: ['analytique-supra-epineux'],
		sources: ['beshara2022']
	}),
	// --- Coude et avant-bras -------------------------------------------------------------------
	mmt({
		id: 'analytique-flechisseurs-coude',
		group: 'Fléchisseurs du coude',
		title: 'Fléchisseurs du coude (biceps brachial, brachial)',
		movement: 'Flexion du coude',
		keywords: ['biceps brachial', 'brachial', 'coude'],
		region: MS,
		roots: ['C5'],
		patientPosition: 'Assis, avant-bras en supination, coude fléchi un peu plus qu’à 90°.',
		examiner:
			'Une main moule la face antérieure de l’avant-bras près du poignet et résiste ; l’autre, paume en coupe sur l’avant de l’épaule, fait contre-appui.',
		procedure:
			'Le patient plie le coude un peu au-delà de 90° et tient : « ne me laisse pas le pousser vers le bas ».',
		response: 'Résistance près du poignet, vers l’extension du coude.',
		gravity: {
			against: 'Assis, coude un peu au-delà de 90° (cotes 3 à 5).',
			facilitated:
				'Épaule en abduction à 90°, coude tendu, avant-bras pouce en haut ; le kiné soutient sous le coude (et le poignet au besoin) ; le patient plie le coude (cote 2). Cotes 0 et 1 : avant-bras en supination le long du corps, coude à environ 45°, palpation du tendon du biceps.'
		},
		substitutions: NOT_DESCRIBED,
		grading: 'mrc',
		notes: CIESLA_GRADES,
		related: ['moteur-c5-flechisseurs-coude', 'reflexe-bicipital', 'reflexe-brachioradial'],
		sources: ['ciesla2011', 'kirshblum2011']
	}),
	mmt({
		id: 'analytique-extenseurs-coude',
		group: 'Extenseurs du coude',
		title: 'Extenseurs du coude (triceps brachial)',
		movement: 'Extension du coude',
		keywords: ['triceps brachial', 'coude'],
		region: MS,
		roots: ['C7'],
		patientPosition: 'Couché sur le dos (examen ISNCSCI).',
		examiner:
			'Stabilisation du bras pour éviter les compensations ; la prise main par main n’est pas décrite.',
		procedure:
			'Position de test des cotes 4 et 5 : épaule en rotation neutre, en adduction et fléchie à 90°, coude fléchi à 45° ; le patient tient la position.',
		response: 'Force du kiné vers la flexion du coude ; point d’appui exact non précisé.',
		gravity: {
			against: 'Cotes 4 et 5 dans la position ci-dessus.',
			facilitated: NOT_DESCRIBED
		},
		substitutions:
			'La source signale qu’une mauvaise position ou stabilisation laisse d’autres muscles compenser, sans les nommer.',
		grading: 'mrc',
		related: ['moteur-c7-extenseurs-coude', 'reflexe-tricipital'],
		sources: ['kirshblum2011']
	}),
	mmt({
		id: 'analytique-pronateurs-supinateurs',
		group: 'Pronateurs et supinateurs',
		title: 'Pronateurs et supinateurs de l’avant-bras',
		movement: 'Pronation et supination',
		keywords: ['rond pronateur', 'carré pronateur', 'supinateur', 'biceps brachial', 'avant-bras'],
		region: MS,
		patientPosition:
			'Assis, épaule à 30° d’abduction, coude à 90°, avant-bras tenu en position neutre (protocole proposé par la revue).',
		examiner: 'Avant-bras stabilisé par des cales et des coussins ; dynamomètre fixé à la table.',
		procedure:
			'Le patient tourne l’avant-bras paume vers le bas (pronation) ou vers le haut (supination) contre l’appui.',
		response:
			'Appui sur le radius, environ 5 cm au-dessus du poignet ; la revue se contredit sur la face (antérieure ou postérieure) : vérifier dans l’étude d’origine avant usage.',
		gravity: DYNAMO_GRAVITY,
		substitutions: NOT_DESCRIBED,
		grading: 'dynamometre',
		notes:
			'La revue rappelle qu’il n’existe pas de protocole unique pour le poignet et l’avant-bras.',
		sources: ['mazzocato2025']
	}),
	// --- Poignet et main ----------------------------------------------------------------------
	mmt({
		id: 'analytique-extenseurs-poignet',
		group: 'Extenseurs du poignet',
		title: 'Extenseurs du poignet (radiaux et ulnaire)',
		movement: 'Extension du poignet',
		keywords: [
			'long extenseur radial du carpe',
			'court extenseur radial du carpe',
			'extenseur ulnaire du carpe',
			'poignet'
		],
		region: MS,
		roots: ['C6'],
		patientPosition:
			'Bras le long du corps, coude à 90°, avant-bras en pronation, poignet en extension complète.',
		examiner:
			'Une main résiste sur le dos de la main juste après le poignet ; l’autre soutient l’avant-bras.',
		procedure:
			'Le patient relève le poignet au maximum et tient : « ne me laisse pas le pousser vers le bas ».',
		response:
			'Résistance sur le dos de la main, juste après le poignet, vers la flexion. Au dynamomètre (Mazzocato 2025) : appui sur la partie distale des métacarpiens, perpendiculaire au segment.',
		gravity: {
			against: 'Avant-bras en pronation, extension du poignet (cotes 3 à 5).',
			facilitated:
				'Coude à 90°, avant-bras pouce en haut, avant-bras et poignet soutenus ; le patient étend le poignet vers le kiné (cote 2). Cotes 0 et 1 : palpation des deux tendons extenseurs, de chaque côté du poignet (pas au milieu).'
		},
		substitutions: NOT_DESCRIBED,
		grading: 'mrc',
		notes: CIESLA_GRADES,
		related: ['moteur-c6-extenseurs-poignet', 'analytique-flechisseurs-poignet'],
		sources: ['ciesla2011', 'mazzocato2025']
	}),
	mmt({
		id: 'analytique-flechisseurs-poignet',
		group: 'Fléchisseurs du poignet',
		title: 'Fléchisseurs du poignet',
		movement: 'Flexion du poignet',
		keywords: [
			'fléchisseur radial du carpe',
			'fléchisseur ulnaire du carpe',
			'long palmaire',
			'poignet'
		],
		region: MS,
		patientPosition:
			'Assis, épaule à 30° d’abduction, coude à 90°, avant-bras neutre et stabilisé, poignet et doigts neutres (protocole proposé par la revue).',
		examiner: 'Avant-bras tenu par des cales ; dynamomètre fixé à la table.',
		procedure:
			'Le patient pousse en flexion du poignet contre l’appui, sans bouger l’avant-bras (contraction tenue, « make test »).',
		response: 'Appui sur la partie distale des métacarpiens, perpendiculaire au segment.',
		gravity: DYNAMO_GRAVITY,
		substitutions: NOT_DESCRIBED,
		grading: 'dynamometre',
		notes:
			'Même installation pour les inclinaisons : avant-bras en pronation, appui sur le bord radial du 2e métacarpien (inclinaison radiale) ou le bord ulnaire du 5e (inclinaison ulnaire) ; une seule étude les a testées.',
		related: ['analytique-extenseurs-poignet'],
		sources: ['mazzocato2025']
	}),
	mmt({
		id: 'analytique-force-poigne',
		group: 'Préhension',
		title: 'Force de poigne (dynamomètre de type Jamar)',
		movement: 'Serrer la poignée',
		keywords: ['préhension', 'poigne', 'fléchisseurs des doigts', 'main', 'Jamar'],
		region: MS,
		patientPosition:
			'Assis, pieds posés ; bras libre, épaule en adduction, coude à 90°, avant-bras et poignet neutres (poignet entre 0 et 30° d’extension, 0 à 10° d’inclinaison ulnaire).',
		examiner: 'Poignée du dynamomètre réglée en 2e position.',
		procedure: 'Le patient serre le plus fort possible.',
		response:
			'Trois essais par main, 15 secondes de repos entre deux (position attribuée à l’American Society of Hand Therapists par la source).',
		gravity: DYNAMO_GRAVITY,
		substitutions:
			'La source rappelle que changer la position du corps change la force mesurée : garder toujours la même.',
		grading: 'dynamometre',
		related: ['moteur-c8-flechisseur-profond', 'analytique-pince-laterale'],
		sources: ['magni2023']
	}),
	mmt({
		id: 'analytique-pince-laterale',
		group: 'Préhension',
		title: 'Pince latérale (« pince clé »)',
		movement: 'Pincer entre le pouce et le côté de l’index',
		keywords: ['pince', 'pouce', 'adducteur du pouce', 'main'],
		region: MS,
		patientPosition:
			'Assis sur une chaise sans accoudoirs, pieds au sol, tronc droit, coude à 90°, avant-bras et poignet neutres, bras sans contact avec le tronc.',
		examiner: 'Le kiné tient l’extrémité libre du pincemètre.',
		procedure:
			'La pulpe du pouce appuie sur la face latérale de la phalange moyenne de l’index, le pincemètre entre les deux.',
		response: 'Force maximale en un essai.',
		gravity: DYNAMO_GRAVITY,
		substitutions: NOT_DESCRIBED,
		grading: 'dynamometre',
		notes:
			'La même étude a aussi mesuré bras à 90° de flexion d’épaule et bras pendant : la position change la mesure.',
		related: ['analytique-force-poigne', 'moteur-t1-abducteur-5e-doigt'],
		sources: ['elgohary2019']
	}),
	// --- Hanche ------------------------------------------------------------------------------
	mmt({
		id: 'analytique-flechisseurs-hanche',
		group: 'Fléchisseurs de hanche',
		title: 'Fléchisseurs de hanche (iliopsoas)',
		movement: 'Flexion de hanche',
		keywords: ['iliopsoas', 'psoas', 'iliaque', 'hanche'],
		region: MI,
		roots: ['L2'],
		patientPosition:
			'Assis, hanche fléchie au maximum, genou plié ; les mains peuvent s’appuyer sur la table.',
		examiner:
			'Une main résiste sur la cuisse juste au-dessus du genou ; l’autre stabilise sur le côté de la hanche.',
		procedure: 'Le patient monte le genou le plus haut possible et tient.',
		response:
			'Résistance juste au-dessus du genou, vers le bas (même point au dynamomètre, Mentiplay 2015).',
		gravity: {
			against: 'Assis (cotes 3 à 5).',
			facilitated:
				'Couché sur le côté non testé ; le kiné, derrière, porte la jambe testée sous le genou et garde le tronc aligné à la hanche ; le patient amène le genou vers la poitrine (cote 2). Cotes 0 et 1 : sur le dos, palpation du tendon de l’iliopsoas au pli de l’aine, après avoir demandé l’accord.'
		},
		substitutions: NOT_DESCRIBED,
		grading: 'mrc',
		notes: `${CIESLA_GRADES} Patient au lit : tête du lit relevée, coussins sous le genou pour amener la hanche à 90° ; le pied doit quitter le lit.`,
		related: ['moteur-l2-flechisseurs-hanche'],
		sources: ['ciesla2011', 'mentiplay2015']
	}),
	mmt({
		id: 'analytique-extenseurs-hanche',
		group: 'Extenseurs de hanche',
		title: 'Extenseurs de hanche (grand fessier, ischio-jambiers)',
		movement: 'Extension de hanche',
		keywords: ['grand fessier', 'fessiers', 'ischio-jambiers', 'hanche'],
		region: MI,
		patientPosition: 'À plat ventre, hanches et genoux tendus.',
		examiner:
			'Stabilisation non décrite. Conseil général des auteurs : large base d’appui, bras près du corps, le kiné s’appuie avec son poids.',
		procedure: 'Le patient pousse la jambe vers le plafond contre l’appui.',
		response: 'Appui à la face postérieure de la jambe, juste au-dessus de la cheville.',
		gravity: DYNAMO_GRAVITY,
		substitutions: NOT_DESCRIBED,
		grading: 'dynamometre',
		notes:
			'Genou tendu : les ischio-jambiers participent ; aucune source lue ne décrit l’isolement du grand fessier (genou fléchi).',
		sources: ['mentiplay2015']
	}),
	mmt({
		id: 'analytique-abducteurs-hanche',
		group: 'Abducteurs de hanche',
		title: 'Abducteurs de hanche (moyen fessier)',
		movement: 'Abduction de hanche',
		keywords: ['moyen fessier', 'petit fessier', 'tenseur du fascia lata', 'hanche'],
		region: MI,
		patientPosition: 'Couché sur le dos, hanches et genoux tendus.',
		examiner: 'Stabilisation non décrite par la source.',
		procedure: 'Le patient écarte la jambe contre l’appui.',
		response: 'Appui à la face externe de la jambe, juste au-dessus de la cheville.',
		gravity: {
			against: 'Couché sur le côté : non décrit par les sources lues.',
			facilitated:
				'La position sur le dos de l’étude est un mouvement dans le plan du lit (mesure au dynamomètre).'
		},
		substitutions:
			'Le tenseur du fascia lata : une hanche fléchie à 90° diminue sa participation (Walker-Santiago 2019, à propos d’une rotation interne résistée).',
		grading: 'dynamometre',
		related: ['analytique-rotateurs-internes-hanche'],
		sources: ['mentiplay2015', 'walkerSantiago2019']
	}),
	mmt({
		id: 'analytique-adducteurs-hanche',
		group: 'Adducteurs de hanche',
		title: 'Adducteurs de hanche',
		movement: 'Adduction de hanche',
		keywords: [
			'long adducteur',
			'grand adducteur',
			'court adducteur',
			'gracile',
			'pectiné',
			'hanche'
		],
		region: MI,
		patientPosition: 'Couché sur le dos, hanches et genoux tendus.',
		examiner: 'Stabilisation non décrite par la source.',
		procedure: 'Le patient rapproche la jambe de l’autre contre l’appui.',
		response: 'Appui à la face interne de la jambe, juste au-dessus de la cheville.',
		gravity: DYNAMO_GRAVITY,
		substitutions: NOT_DESCRIBED,
		grading: 'dynamometre',
		sources: ['mentiplay2015']
	}),
	mmt({
		id: 'analytique-rotateurs-internes-hanche',
		group: 'Rotateurs de hanche',
		title: 'Rotation interne résistée de hanche',
		movement: 'Rotation interne de hanche',
		keywords: ['moyen fessier', 'petit fessier', 'rotateurs internes', 'hanche'],
		region: MI,
		patientPosition:
			'Couché sur le dos, hanche et genou testés fléchis à 90°, l’autre jambe tendue ; départ en rotation externe de 15 à 20°.',
		examiner:
			'Une main sur la face interne du genou, l’autre sur la face externe de la cheville ; la source insiste sur une bonne stabilisation du genou et de la cheville.',
		procedure:
			'Le patient tourne la hanche en dedans en rapprochant le genou (rotation interne et adduction ensemble).',
		response:
			'Le kiné empêche le genou d’aller vers la ligne médiane et le pied de s’en éloigner. On teste toujours aussi l’autre côté.',
		gravity: { against: NOT_DESCRIBED, facilitated: NOT_DESCRIBED },
		substitutions:
			'Hanche à 90° : moins de participation du tenseur du fascia lata. Sans adduction associée, une abduction involontaire fausse le test.',
		grading: 'dynamometre',
		notes:
			'Manœuvre décrite par la source comme un test de la douleur et de la force des tendons fessiers ; on décrit le geste, sans conclusion. Pas de cotation 0 à 5 dans la source.',
		related: ['analytique-abducteurs-hanche'],
		sources: ['walkerSantiago2019']
	}),
	// --- Genou -------------------------------------------------------------------------------
	mmt({
		id: 'analytique-quadriceps',
		group: 'Quadriceps',
		title: 'Quadriceps (extension du genou)',
		movement: 'Extension du genou',
		keywords: ['quadriceps', 'droit fémoral', 'vaste', 'genou'],
		region: MI,
		roots: ['L3'],
		patientPosition: 'Assis droit, genou tendu à 0° (sans hyperextension).',
		examiner:
			'Une main résiste sur la jambe juste au-dessus de la cheville ; l’autre soutient sous la cuisse au-dessus du genou.',
		procedure: 'Le patient tend le genou et tient : « ne me laisse pas le plier ».',
		response:
			'Résistance juste au-dessus de la cheville, vers la flexion (même point au dynamomètre, Mentiplay 2015).',
		gravity: {
			against: 'Assis (cotes 3 à 5).',
			facilitated:
				'Couché sur le côté non testé (l’autre jambe peut être pliée) ; le kiné, derrière, porte la cuisse sous le genou et tient la jambe au-dessus de la cheville ; le patient tend le genou (cote 2). Cotes 0 et 1 : sur le dos, le patient écrase le creux du genou ou « serre la rotule », palpation du tendon quadricipital.'
		},
		substitutions: NOT_DESCRIBED,
		grading: 'mrc',
		notes: CIESLA_GRADES,
		related: ['moteur-l3-extenseurs-genou', 'reflexe-rotulien'],
		sources: ['ciesla2011', 'mentiplay2015']
	}),
	mmt({
		id: 'analytique-ischio-jambiers',
		group: 'Ischio-jambiers',
		title: 'Ischio-jambiers (flexion du genou)',
		movement: 'Flexion du genou',
		keywords: ['ischio-jambiers', 'biceps fémoral', 'semi-tendineux', 'semi-membraneux', 'genou'],
		region: MI,
		patientPosition: 'Assis, hanches et genoux fléchis à 90°.',
		examiner: 'Stabilisation non décrite par la source.',
		procedure: 'Le patient tire le talon vers l’arrière (fléchit le genou) contre l’appui.',
		response: 'Appui à la face postérieure de la jambe, juste au-dessus de la cheville.',
		gravity: DYNAMO_GRAVITY,
		substitutions: NOT_DESCRIBED,
		grading: 'dynamometre',
		related: ['reflexe-ischio-jambiers-internes'],
		sources: ['mentiplay2015']
	}),
	// --- Cheville ----------------------------------------------------------------------------
	mmt({
		id: 'analytique-tibial-anterieur',
		group: 'Releveurs de la cheville',
		title: 'Tibial antérieur (flexion dorsale)',
		movement: 'Flexion dorsale de cheville',
		keywords: ['tibial antérieur', 'releveurs', 'cheville'],
		region: MI,
		roots: ['L4'],
		patientPosition:
			'Assis, talon au sol, pied en flexion dorsale complète, sans chaussure ni chaussette.',
		examiner:
			'Une main en coupe sur le dessus du pied près des orteils résiste ; l’autre entoure l’avant de la jambe juste au-dessus de la cheville.',
		procedure: 'Le patient remonte le pied au maximum, orteils détendus, et tient.',
		response:
			'Résistance sur le dessus du pied, vers le bas (au dynamomètre : dos du pied, sur les têtes des métatarsiens, Mentiplay 2015).',
		gravity: {
			against: 'Assis (cotes 3 à 5).',
			facilitated:
				'Pas de position facilitée décrite : cote 2 si l’amplitude contre pesanteur est incomplète. Cotes 0 et 1 : palpation du tendon du tibial antérieur. Au lit : sur le dos, jambe tendue, coussin sous le genou.'
		},
		substitutions:
			'Orteils détendus : la consigne évite de relever le pied avec les extenseurs des orteils (seul point précisé).',
		grading: 'mrc',
		notes: CIESLA_GRADES,
		related: ['moteur-l4-releveurs-cheville', 'moteur-l5-extenseur-hallux'],
		sources: ['ciesla2011', 'mentiplay2015']
	}),
	mmt({
		id: 'analytique-triceps-sural',
		group: 'Triceps sural',
		title: 'Triceps sural (flexion plantaire)',
		movement: 'Flexion plantaire de cheville',
		keywords: ['triceps sural', 'gastrocnémien', 'soléaire', 'mollet', 'cheville'],
		region: MI,
		roots: ['S1'],
		patientPosition: 'Couché sur le dos, hanches et genoux tendus, cheville à angle droit.',
		examiner: 'Dans l’étude, le kiné se cale contre un mur pour résister.',
		procedure: 'Le patient pousse la plante du pied vers le bas contre l’appui.',
		response: 'Appui sous la plante du pied, sur les têtes des métatarsiens.',
		gravity: DYNAMO_GRAVITY,
		substitutions: NOT_DESCRIBED,
		grading: 'dynamometre',
		notes:
			'Genou tendu : gastrocnémiens et soléaire travaillent ensemble. La validité de la mesure à la main est plus faible à la cheville qu’à la hanche et au genou dans cette étude. Position ISNCSCI (S1) : voir la fiche liée.',
		related: ['moteur-s1-flechisseurs-plantaires', 'reflexe-achilleen'],
		sources: ['mentiplay2015', 'kirshblum2011']
	}),
	// --- Cou et tronc ------------------------------------------------------------------------
	mmt({
		id: 'analytique-flechisseurs-cou',
		group: 'Fléchisseurs du cou',
		title: 'Fléchisseurs du cou',
		movement: 'Flexion du cou',
		keywords: ['sterno-cléido-mastoïdien', 'long du cou', 'fléchisseurs profonds', 'cou'],
		region: TC,
		patientPosition:
			'Couché sur une table, ou assis sur une chaise sans accoudoirs placée contre la table.',
		examiner:
			'Le kiné tient l’appui (le dynamomètre) ; le patient ne doit pas pouvoir le déplacer.',
		procedure:
			'Contraction tenue 3 secondes en flexion, d’abord à moitié pour s’habituer, puis deux fois au maximum (30 s de repos).',
		response: 'Appui au milieu du front, juste au-dessus des sourcils.',
		gravity: DYNAMO_GRAVITY,
		substitutions: NOT_DESCRIBED,
		grading: 'dynamometre',
		notes: 'Échauffement de 10 mouvements de chaque direction avant le test.',
		related: ['analytique-extenseurs-cou', 'analytique-inclinateurs-cou'],
		sources: ['krause2019']
	}),
	mmt({
		id: 'analytique-extenseurs-cou',
		group: 'Extenseurs du cou',
		title: 'Extenseurs du cou',
		movement: 'Extension du cou',
		keywords: ['trapèze supérieur', 'splénius', 'semi-épineux', 'cou'],
		region: TC,
		patientPosition:
			'Couché sur une table, ou assis sur une chaise sans accoudoirs placée contre la table.',
		examiner:
			'Le kiné tient l’appui (le dynamomètre) ; le patient ne doit pas pouvoir le déplacer.',
		procedure: 'Contraction tenue 3 secondes en extension (une à moitié, puis deux au maximum).',
		response: 'Appui juste au-dessus de la protubérance occipitale externe.',
		gravity: DYNAMO_GRAVITY,
		substitutions: NOT_DESCRIBED,
		grading: 'dynamometre',
		related: ['analytique-flechisseurs-cou', 'analytique-inclinateurs-cou'],
		sources: ['krause2019']
	}),
	mmt({
		id: 'analytique-inclinateurs-cou',
		group: 'Inclinateurs du cou',
		title: 'Inclinateurs du cou (droite et gauche)',
		movement: 'Inclinaison latérale du cou',
		keywords: ['scalènes', 'sterno-cléido-mastoïdien', 'trapèze supérieur', 'cou'],
		region: TC,
		patientPosition:
			'Couché sur une table, ou assis sur une chaise sans accoudoirs placée contre la table.',
		examiner:
			'Le kiné tient l’appui (le dynamomètre) ; le patient ne doit pas pouvoir le déplacer.',
		procedure: 'Contraction tenue 3 secondes en inclinaison de chaque côté.',
		response: 'Appui sur le côté de la tête, juste au-dessus de l’oreille.',
		gravity: DYNAMO_GRAVITY,
		substitutions: NOT_DESCRIBED,
		grading: 'dynamometre',
		related: ['analytique-flechisseurs-cou', 'analytique-extenseurs-cou'],
		sources: ['krause2019']
	}),
	mmt({
		id: 'analytique-flechisseurs-tronc',
		group: 'Fléchisseurs du tronc',
		title: 'Fléchisseurs du tronc (abdominaux)',
		movement: 'Flexion du tronc',
		keywords: ['grand droit de l’abdomen', 'obliques', 'abdominaux', 'tronc'],
		region: TC,
		patientPosition:
			'Assis sur une table genoux tendus, dos contre un dossier incliné à 120° par rapport à l’horizontale.',
		examiner:
			'Sangles au bassin, aux cuisses et aux chevilles pour limiter l’aide des jambes ; dynamomètre tenu par une sangle non élastique.',
		procedure: 'Le patient pousse vers l’avant (flexion) contre la sangle, 5 secondes.',
		response: 'Appui au milieu du sternum.',
		gravity: DYNAMO_GRAVITY,
		substitutions: 'L’aide des membres inférieurs, limitée par les sangles.',
		grading: 'dynamometre',
		notes:
			'Étude chez des sportives ; les auteurs citent des fiabilités variables pour les autres tests assis de flexion du tronc.',
		related: ['analytique-extenseurs-tronc'],
		sources: ['juanRecio2023']
	}),
	mmt({
		id: 'analytique-extenseurs-tronc',
		group: 'Extenseurs du tronc',
		title: 'Extenseurs du tronc (spinaux)',
		movement: 'Extension du tronc',
		keywords: ['érecteurs du rachis', 'spinaux', 'multifides', 'tronc'],
		region: TC,
		patientPosition: 'Assis sur une table genoux tendus, dossier vertical.',
		examiner:
			'Mêmes sangles au bassin, aux cuisses et aux chevilles ; dynamomètre tenu par une sangle non élastique.',
		procedure: 'Le patient pousse vers l’arrière (extension) contre la sangle, 5 secondes.',
		response: 'Appui au milieu, entre les omoplates.',
		gravity: DYNAMO_GRAVITY,
		substitutions: 'L’aide des membres inférieurs, limitée par les sangles.',
		grading: 'dynamometre',
		related: ['analytique-flechisseurs-tronc'],
		sources: ['juanRecio2023']
	})
];
