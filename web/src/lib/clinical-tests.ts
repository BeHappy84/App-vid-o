/**
 * Rubrique « Tests » côté kiné (D18, demande de Nathan du 28/12/2026 : « selon chaque muscle, le
 * test le plus sourcé et précis à effectuer, pour compléter les révisions de mes examens »).
 *
 * Fiches de RÉFÉRENCE : elles décrivent un test et sa cotation, rien de plus. Aucune
 * interprétation, aucune conclusion, aucun lien avec un patient (règle 3 : le kiné décide).
 * Écrites avec nos mots d'après des sources lues (jamais de texte ni de figure de manuel
 * recopiés) ; toutes « à valider » jusqu'à la relecture de Nathan.
 *
 * Lot 1 : les 10 muscles clés (myotomes), les 10 points sensitifs clés (dermatomes) de l'examen
 * neurologique standardisé ISNCSCI, et 6 réflexes ostéotendineux. Les mesures de suivi déjà
 * saisies dans l'app (assessments.ts) sont rangées avec eux.
 */
import { ASSESSMENT_ORDER, ASSESSMENT_TESTS } from './assessments.ts';
import { MMT_TESTS } from './clinical-tests-mmt.ts';
import { normalizeSearch } from './patient-search.ts';

export const TEST_KINDS = ['analytique', 'moteur', 'sensibilite', 'reflexe', 'suivi'] as const;
export type TestKind = (typeof TEST_KINDS)[number];

export const KIND_LABELS: Record<TestKind, string> = {
	analytique: 'Testing musculaire analytique',
	moteur: 'Testing musculaire (myotome)',
	sensibilite: 'Sensibilité (dermatome)',
	reflexe: 'Réflexe ostéotendineux',
	suivi: 'Mesure de suivi (fonction, effort)'
};

export const TEST_REGIONS = [
	'membre_superieur',
	'membre_inferieur',
	'tronc_cou',
	'global'
] as const;
export type TestRegion = (typeof TEST_REGIONS)[number];

export const REGION_LABELS: Record<TestRegion, string> = {
	membre_superieur: 'Membre supérieur',
	membre_inferieur: 'Membre inférieur',
	tronc_cou: 'Tronc et cou',
	global: 'Corps entier (fonction, effort)'
};

/** Racines nerveuses, dans l'ordre du corps (de haut en bas). */
export const ROOTS = ['C5', 'C6', 'C7', 'C8', 'T1', 'L2', 'L3', 'L4', 'L5', 'S1', 'S2'] as const;
export type Root = (typeof ROOTS)[number];

export type Grading = 'mrc' | 'dynamometre' | 'sensibilite' | 'ninds' | 'valeur';

/** Références : toutes lues (texte intégral sur PMC, ou notice vérifiée), voir le journal. */
export const TEST_SOURCES = {
	kirshblum2011:
		'Kirshblum SC, Burns SP, Biering-Sorensen F, et al. International standards for neurological classification of spinal cord injury (revised 2011). J Spinal Cord Med. 2011;34(6):535-46. https://pmc.ncbi.nlm.nih.gov/articles/PMC3232636/',
	kirshblum2011b:
		'Kirshblum SC, Waring W, Biering-Sorensen F, et al. Reference for the 2011 revision of the International Standards for Neurological Classification of Spinal Cord Injury. J Spinal Cord Med. 2011;34(6):547-54. https://pmc.ncbi.nlm.nih.gov/articles/PMC3232637/',
	mrc1976:
		'Medical Research Council. Aids to the examination of the peripheral nervous system (Memorandum No. 45). London: HMSO; 1976 (échelle de force 0 à 5, publiée en 1943).',
	ooi2021:
		'Ooi LW, Leong Sang Xian L, Tee Wei Shen V, et al. Deep tendon reflex: the tools and techniques. What surgical neurology residents should know. Malays J Med Sci. 2021;28(2):48-62. https://pmc.ncbi.nlm.nih.gov/articles/PMC8075597/',
	hallett1993:
		'Hallett M. NINDS myotatic reflex scale. Neurology. 1993;43(12):2723 (cité et reproduit par Ooi 2021).',
	// Testing analytique (D18b) : textes intégraux lus sur PMC le 28/12/2026, mêmes textes dans
	// scripts/exercises/refs.js (test de concordance).
	ciesla2011:
		'Ciesla N, Dinglas V, Fan E, Kho M, Kuramoto J, Needham D. Manual muscle testing: a method of measuring extremity muscle strength applied to critically ill patients. J Vis Exp. 2011;(50):2632. https://pmc.ncbi.nlm.nih.gov/articles/PMC3169254/',
	reinold2007:
		'Reinold MM, Macrina LC, Wilk KE, et al. Electromyographic analysis of the supraspinatus and deltoid muscles during 3 common rehabilitation exercises. J Athl Train. 2007;42(4):464-9. https://pmc.ncbi.nlm.nih.gov/articles/PMC2140071/',
	mentiplay2015:
		'Mentiplay BF, Perraton LG, Bower KJ, et al. Assessment of lower limb muscle strength and power using hand-held and fixed dynamometry: a reliability and validity study. PLoS One. 2015;10(10):e0140822. https://pmc.ncbi.nlm.nih.gov/articles/PMC4624940/',
	beshara2022:
		'Beshara P, Davidson I, Pelletier M, Walsh WR. The intra- and inter-rater reliability of a variety of testing methods to measure shoulder range of motion, hand-behind-back and external rotation strength in healthy participants. Int J Environ Res Public Health. 2022;19(21):14442. https://pmc.ncbi.nlm.nih.gov/articles/PMC9653808/',
	mazzocato2025:
		'Mazzocato D, Biasol V, Arcuri P, et al. Improving wrist strength assessment reliability: a review of handheld dynamometry protocols and their clinical implications. J Clin Med. 2025;14(14):5059. https://pmc.ncbi.nlm.nih.gov/articles/PMC12294855/',
	magni2023:
		'Magni N, Olds M, McLaine S. Reliability and validity of the K-force grip dynamometer in healthy subjects: do we need to assess it three times? Hand Ther. 2023;28(1):33-9. https://pmc.ncbi.nlm.nih.gov/articles/PMC10584072/',
	elgohary2019:
		'El-gohary TM, Abd Elkader SM, Al-shenqiti AM, Ibrahim MI. Assessment of hand-grip and key-pinch strength at three arm positions among healthy college students: dominant versus non-dominant hand. J Taibah Univ Med Sci. 2019;14(6):566-71. https://pmc.ncbi.nlm.nih.gov/articles/PMC6940642/',
	walkerSantiago2019:
		'Walker-Santiago R, Ortiz-Declet V, Maldonado DR, Wojnowski NM, Domb BG. The modified resisted internal rotation test for detection of gluteal tendon tears. Arthrosc Tech. 2019;8(3):e331-4. https://pmc.ncbi.nlm.nih.gov/articles/PMC6471346/',
	krause2019:
		'Krause DA, Hansen KA, Hastreiter MJ, Kuhn TN, Peichel ML, Hollman JH. A comparison of various cervical muscle strength testing methods using a handheld dynamometer. Sports Health. 2019;11(1):59-63. https://pmc.ncbi.nlm.nih.gov/articles/PMC6299355/',
	juanRecio2023:
		'Juan-Recio C, Prat-Luri A, Barbado D, Vera-Garcia FJ, Moreno-Pérez V. Reliability of a trunk flexion and extensor muscle strength test with hand-held and isokinetic dynamometers in female athletes. J Hum Kinet. 2023;92:43-52. https://pmc.ncbi.nlm.nih.gov/articles/PMC11079922/',
	jones1999: ASSESSMENT_TESTS.lever_chaise_30s.source,
	podsiadlo1991: ASSESSMENT_TESTS.tug.source,
	ats2002: ASSESSMENT_TESTS.marche_6min.source
} as const;
export type TestSourceKey = keyof typeof TEST_SOURCES;

export interface ClinicalTest {
	id: string;
	kind: TestKind;
	title: string;
	/** Muscles, nerfs ou repères (pour la recherche : « biceps », « fémoral »…). */
	keywords: string[];
	region: TestRegion;
	roots: Root[];
	/** Position du patient. */
	patientPosition: string;
	/** Position, prise et stabilisation du kiné ; ce que la source ne précise pas est dit. */
	examiner: string;
	/** Mouvement demandé (moteur), stimulation (sensibilité), percussion (réflexe). */
	procedure: string;
	/** Résistance (moteur) ou ce qu'on observe (réflexe, sensibilité). */
	response: string;
	grading: Grading;
	/** Précautions ou remarques de la source. */
	notes?: string;
	/** Testing analytique : groupe musculaire (filtre), mouvement (mode révision). */
	group?: string;
	movement?: string;
	/** Testing analytique : test contre pesanteur et position facilitée. */
	gravity?: { against: string; facilitated: string };
	/** Testing analytique : compensations à surveiller. */
	substitutions?: string;
	/** Identifiants des fiches liées (myotome, réflexe, autre muscle du groupe). */
	related?: string[];
	sources: TestSourceKey[];
	status: 'a_valider';
}

/** Cotation de la force, telle que décrite par ISNCSCI 2011 (échelle du MRC). */
export const MRC_SCALE: { grade: string; text: string }[] = [
	{ grade: '0', text: 'Aucune contraction.' },
	{ grade: '1', text: 'Contraction visible ou palpable, sans mouvement.' },
	{ grade: '2', text: 'Mouvement dans toute l’amplitude, pesanteur éliminée.' },
	{ grade: '3', text: 'Mouvement dans toute l’amplitude contre la pesanteur.' },
	{
		grade: '4',
		text: 'Toute l’amplitude contre la pesanteur, avec une résistance modérée dans la position propre au muscle.'
	},
	{
		grade: '5',
		text: 'Force normale : toute l’amplitude contre la pesanteur, résistance complète dans la position propre au muscle.'
	},
	{
		grade: '5*',
		text: 'Considéré comme normal par l’examinateur, alors qu’un facteur gênait l’effort (douleur, non-utilisation).'
	},
	{
		grade: 'NT',
		text: 'Non testable (immobilisation, douleur intense, amputation, rétraction limitant plus de la moitié de l’amplitude).'
	}
];

/** Cotation du toucher léger et de la piqûre (ISNCSCI 2011), comparée à la joue. */
export const SENSORY_SCALE: { grade: string; text: string }[] = [
	{ grade: '0', text: 'Absente.' },
	{ grade: '1', text: 'Altérée : diminuée, perçue en partie, ou plus forte qu’à la joue.' },
	{ grade: '2', text: 'Normale : perçue comme à la joue.' },
	{ grade: 'NT', text: 'Non testable.' }
];

/** Échelle des réflexes du NINDS (Hallett 1993, reproduite par Ooi 2021). */
export const NINDS_SCALE: { grade: string; text: string }[] = [
	{ grade: '0', text: 'Réflexe absent.' },
	{
		grade: '1',
		text: 'Faible, moins que la normale : simple trace, ou réponse obtenue seulement avec un renforcement (manœuvre de Jendrassik).'
	},
	{ grade: '2', text: 'Dans la moitié basse de la normale.' },
	{ grade: '3', text: 'Dans la moitié haute de la normale.' },
	{ grade: '4', text: 'Plus vif que la normale ; comprend le clonus s’il est présent.' }
];

export const GRADING_LABELS: Record<Grading, string> = {
	mrc: 'Cotation de la force 0 à 5 (MRC, ISNCSCI)',
	dynamometre:
		'Force mesurée au dynamomètre (newtons ou kilos) : pas de cotation 0 à 5 dans la source',
	sensibilite: 'Cotation 0, 1, 2 (ISNCSCI)',
	ninds: 'Échelle des réflexes 0 à 4 (NINDS)',
	valeur: 'Valeur mesurée (aucune norme affichée)'
};

// --- Contenu ---------------------------------------------------------------------------------

const SUPINE = 'Couché sur le dos (position standard de l’examen ISNCSCI).';
const MOTOR_EXAMINER =
	'Le kiné stabilise le segment au-dessus de l’articulation testée pour éviter les compensations par d’autres muscles. La source ne décrit pas la prise main par main.';
const MOTOR_RESISTANCE =
	'Cotations 4 et 5 : le patient tient la position de test, le kiné applique une force dans le sens contraire de l’action du muscle (modérée pour 4, complète pour 5). En dessous, on regarde le mouvement : dans toute l’amplitude sans pesanteur (2) ou contre la pesanteur (3).';

function motor(
	id: string,
	root: Root,
	title: string,
	keywords: string[],
	region: TestRegion,
	position: string,
	against: string,
	notes?: string
): ClinicalTest {
	return {
		id,
		kind: 'moteur',
		title,
		keywords,
		region,
		roots: [root],
		patientPosition: SUPINE,
		examiner: MOTOR_EXAMINER,
		procedure: `Muscle clé de ${root}. Position de test (cotations 4 et 5) : ${position}`,
		response: `${MOTOR_RESISTANCE} Ici, la force du kiné va ${against}.`,
		grading: 'mrc',
		notes,
		sources: ['kirshblum2011', 'kirshblum2011b', 'mrc1976'],
		status: 'a_valider'
	};
}

const SENSORY_PROCEDURE =
	'Toucher léger avec un brin de coton, puis piqûre avec une épingle de sûreté : le patient distingue le piquant du mousse. Chaque côté est testé et comparé à la sensation sur la joue.';

/** Nom court du point (titre de la fiche) : la racine n'y figure pas, pour le mode révision. */
const SENSORY_NAMES: Partial<Record<Root, string>> = {
	C5: 'pli du coude, côté du pouce',
	C6: 'pouce',
	C7: 'majeur',
	C8: 'petit doigt',
	T1: 'pli du coude, côté du petit doigt',
	L2: 'milieu de la face interne de la cuisse',
	L3: 'au-dessus du genou, côté interne',
	L4: 'malléole médiale',
	L5: 'dos du pied',
	S1: 'bord externe du talon'
};

function sensory(
	id: string,
	root: Root,
	region: TestRegion,
	point: string,
	keywords: string[]
): ClinicalTest {
	return {
		id,
		kind: 'sensibilite',
		title: `Point sensitif clé : ${SENSORY_NAMES[root] ?? root}`,
		keywords,
		region,
		roots: [root],
		patientPosition: SUPINE,
		examiner: `Point à stimuler : ${point}`,
		procedure: SENSORY_PROCEDURE,
		response:
			'Le patient dit ce qu’il sent, comparé à la joue. Piqûre : en cas de doute, la source propose de retenir 8 bonnes réponses sur 10.',
		grading: 'sensibilite',
		sources: ['kirshblum2011'],
		status: 'a_valider'
	};
}

const REFLEX_EXAMINER =
	'Marteau à réflexes (Taylor dans la source). Le patient est détendu ; on compare toujours les deux côtés.';

function reflex(
	id: string,
	title: string,
	roots: Root[],
	nerve: string,
	region: TestRegion,
	position: string,
	technique: string,
	observe: string
): ClinicalTest {
	return {
		id,
		kind: 'reflexe',
		title,
		keywords: [nerve],
		region,
		roots,
		patientPosition: position,
		examiner: REFLEX_EXAMINER,
		procedure: technique,
		response: `On regarde : ${observe} Nerf : ${nerve}.`,
		grading: 'ninds',
		notes:
			'Une réponse faible peut être recherchée avec un renforcement (manœuvre de Jendrassik, citée par la source).',
		sources: ['ooi2021', 'hallett1993'],
		status: 'a_valider'
	};
}

const MS: TestRegion = 'membre_superieur';
const MI: TestRegion = 'membre_inferieur';

export const CLINICAL_TESTS: ClinicalTest[] = [
	...MMT_TESTS,
	// Muscles clés (ISNCSCI 2011, tableau des positions de test)
	motor(
		'moteur-c5-flechisseurs-coude',
		'C5',
		'Fléchisseurs du coude',
		['biceps brachial', 'brachial'],
		MS,
		'coude fléchi à 90°, bras le long du corps, avant-bras en supination.',
		'vers l’extension du coude'
	),
	motor(
		'moteur-c6-extenseurs-poignet',
		'C6',
		'Extenseurs du poignet',
		['long extenseur radial du carpe', 'court extenseur radial du carpe'],
		MS,
		'poignet en extension complète.',
		'vers la flexion du poignet'
	),
	motor(
		'moteur-c7-extenseurs-coude',
		'C7',
		'Extenseurs du coude',
		['triceps brachial'],
		MS,
		'épaule en rotation neutre, en adduction et fléchie à 90°, coude fléchi à 45°.',
		'vers la flexion du coude'
	),
	motor(
		'moteur-c8-flechisseur-profond',
		'C8',
		'Fléchisseur profond du majeur',
		['fléchisseur profond des doigts', 'majeur'],
		MS,
		'dernière phalange du majeur en flexion complète ; le kiné tient les articulations plus proches de la main en extension.',
		'vers l’extension de la dernière phalange'
	),
	motor(
		'moteur-t1-abducteur-5e-doigt',
		'T1',
		'Abducteur du 5e doigt',
		['abducteur du petit doigt', 'auriculaire'],
		MS,
		'petit doigt en abduction complète (écarté).',
		'vers l’adduction du petit doigt'
	),
	motor(
		'moteur-l2-flechisseurs-hanche',
		'L2',
		'Fléchisseurs de la hanche',
		['iliopsoas', 'psoas', 'iliaque'],
		MI,
		'hanche fléchie à 90°.',
		'vers l’extension de la hanche',
		'Lésion aiguë suspectée sous T8 : test isométrique d’un seul côté, l’autre hanche en extension pour stabiliser le bassin, sans dépasser 90° de flexion de hanche.'
	),
	motor(
		'moteur-l3-extenseurs-genou',
		'L3',
		'Extenseurs du genou',
		['quadriceps'],
		MI,
		'genou fléchi à 15°.',
		'vers la flexion du genou'
	),
	motor(
		'moteur-l4-releveurs-cheville',
		'L4',
		'Releveurs de la cheville',
		['tibial antérieur', 'flexion dorsale'],
		MI,
		'cheville en flexion dorsale complète.',
		'vers la flexion plantaire'
	),
	motor(
		'moteur-l5-extenseur-hallux',
		'L5',
		'Long extenseur de l’hallux',
		['long extenseur de l’hallux', 'gros orteil'],
		MI,
		'gros orteil en extension complète.',
		'vers la flexion du gros orteil'
	),
	motor(
		'moteur-s1-flechisseurs-plantaires',
		'S1',
		'Fléchisseurs plantaires de la cheville',
		['triceps sural', 'gastrocnémien', 'soléaire', 'mollet'],
		MI,
		'hanche en rotation neutre, genou en extension complète, cheville en flexion plantaire complète.',
		'vers la flexion dorsale'
	),
	// Points sensitifs clés (ISNCSCI 2011)
	sensory(
		'sensibilite-c5',
		'C5',
		MS,
		'face antérieure du coude, côté du pouce (radial), juste au-dessus du pli du coude.',
		['pli du coude', 'radial']
	),
	sensory('sensibilite-c6', 'C6', MS, 'dos de la première phalange du pouce.', ['pouce']),
	sensory('sensibilite-c7', 'C7', MS, 'dos de la première phalange du majeur.', ['majeur']),
	sensory('sensibilite-c8', 'C8', MS, 'dos de la première phalange du petit doigt.', [
		'auriculaire',
		'petit doigt'
	]),
	sensory(
		'sensibilite-t1',
		'T1',
		MS,
		'face antérieure du coude, côté du petit doigt (ulnaire), juste au-dessus de l’épicondyle médial.',
		['pli du coude', 'ulnaire', 'épicondyle médial']
	),
	sensory(
		'sensibilite-l2',
		'L2',
		MI,
		'face antéro-interne de la cuisse, à mi-chemin entre le milieu du ligament inguinal et le condyle fémoral médial.',
		['cuisse', 'ligament inguinal']
	),
	sensory('sensibilite-l3', 'L3', MI, 'condyle fémoral médial, au-dessus du genou.', [
		'genou',
		'condyle fémoral médial'
	]),
	sensory('sensibilite-l4', 'L4', MI, 'malléole médiale.', ['cheville', 'malléole médiale']),
	sensory(
		'sensibilite-l5',
		'L5',
		MI,
		'dos du pied, au niveau de la 3e articulation métatarso-phalangienne.',
		['dos du pied', 'métatarse']
	),
	sensory('sensibilite-s1', 'S1', MI, 'bord externe du talon (calcanéus).', ['talon', 'calcanéus']),
	// Réflexes ostéotendineux (Ooi 2021)
	reflex(
		'reflexe-bicipital',
		'Réflexe bicipital',
		['C5', 'C6'],
		'musculo-cutané',
		MS,
		'Avant-bras à mi-chemin entre pronation et supination.',
		'Le kiné pose un doigt sur le tendon du biceps au pli du coude et frappe son propre doigt.',
		'la flexion du coude.'
	),
	reflex(
		'reflexe-brachioradial',
		'Réflexe brachioradial (stylo-radial)',
		['C6'],
		'radial',
		MS,
		'Avant-bras à demi fléchi et à demi en pronation.',
		'Le kiné frappe son doigt placé environ 10 cm au-dessus du poignet.',
		'la flexion du coude avec supination.'
	),
	reflex(
		'reflexe-tricipital',
		'Réflexe tricipital',
		['C7', 'C8'],
		'radial',
		MS,
		'Bras soutenu, coude fléchi d’environ 40°.',
		'Le kiné frappe le tendon du triceps juste au-dessus de l’olécrane.',
		'l’extension du coude.'
	),
	reflex(
		'reflexe-rotulien',
		'Réflexe rotulien (patellaire)',
		['L3', 'L4'],
		'fémoral',
		MI,
		'Couché sur le dos genou en partie fléchi, ou assis jambes pendantes ou croisées.',
		'Le kiné frappe le tendon rotulien avec le côté large du marteau.',
		'l’extension du genou.'
	),
	reflex(
		'reflexe-ischio-jambiers-internes',
		'Réflexe des ischio-jambiers internes',
		['L5'],
		'sciatique (contingent tibial)',
		MI,
		'Couché sur le dos, hanche un peu fléchie, genou fléchi et tourné vers l’extérieur.',
		'Le kiné frappe son doigt posé sur les tendons des ischio-jambiers internes, derrière le genou.',
		'la flexion du genou (et l’extension de hanche).'
	),
	reflex(
		'reflexe-achilleen',
		'Réflexe achilléen',
		['S1', 'S2'],
		'tibial',
		MI,
		'Cuisse en abduction et rotation externe (position « en grenouille » ou « en 4 »).',
		'Le kiné amène la cheville vers 90° de flexion dorsale et frappe le tendon d’Achille.',
		'la flexion plantaire de la cheville.'
	),
	// Mesures de suivi déjà saisies dans l'app (assessments.ts)
	...ASSESSMENT_ORDER.map((test): ClinicalTest => ({
		id: `suivi-${test}`,
		kind: 'suivi',
		title: ASSESSMENT_TESTS[test].label,
		keywords: [ASSESSMENT_TESTS[test].unitLong],
		region: 'global',
		roots: [],
		patientPosition: 'Voir le protocole.',
		examiner: 'Toujours le même protocole d’une fois sur l’autre, pour pouvoir comparer.',
		procedure: ASSESSMENT_TESTS[test].protocol,
		response: `On note la valeur, en ${ASSESSMENT_TESTS[test].unitLong}, dans « Mesures de suivi » de la fiche patient.`,
		grading: 'valeur',
		sources: [
			test === 'lever_chaise_30s' ? 'jones1999' : test === 'tug' ? 'podsiadlo1991' : 'ats2002'
		],
		status: 'a_valider'
	}))
];

// --- Recherche et filtres (purs) -------------------------------------------------------------

export interface TestFilters {
	query: string;
	kind: TestKind | '';
	region: TestRegion | '';
	root: Root | '';
	group?: string;
}

function haystack(t: ClinicalTest): string {
	return normalizeSearch(
		[
			t.title,
			t.group ?? '',
			t.movement ?? '',
			...t.keywords,
			...t.roots,
			KIND_LABELS[t.kind],
			REGION_LABELS[t.region]
		].join(' ')
	);
}

/** Tous les mots de la recherche doivent se trouver dans la fiche (accents et casse ignorés). */
export function filterTests(tests: ClinicalTest[], f: TestFilters): ClinicalTest[] {
	const words = normalizeSearch(f.query).split(' ').filter(Boolean);
	return tests.filter((t) => {
		if (f.kind && t.kind !== f.kind) return false;
		if (f.region && t.region !== f.region) return false;
		if (f.root && !t.roots.includes(f.root)) return false;
		if (f.group && t.group !== f.group) return false;
		const text = haystack(t);
		return words.every((w) => text.includes(w));
	});
}

/**
 * Rangement pour réviser : par région (membre supérieur, inférieur, tronc et cou, puis mesures
 * de suivi), puis par type de test, puis de haut en bas (racine, sinon ordre du contenu).
 */
export function sortTests(tests: ClinicalTest[]): ClinicalTest[] {
	const order = new Map(CLINICAL_TESTS.map((t, i) => [t.id, i]));
	const rootRank = (t: ClinicalTest) => (t.roots.length ? ROOTS.indexOf(t.roots[0]) : -1);
	return [...tests].sort(
		(a, b) =>
			TEST_REGIONS.indexOf(a.region) - TEST_REGIONS.indexOf(b.region) ||
			TEST_KINDS.indexOf(a.kind) - TEST_KINDS.indexOf(b.kind) ||
			(a.kind === 'analytique' ? 0 : rootRank(a) - rootRank(b)) ||
			(order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)
	);
}

/** Groupes musculaires du testing analytique, dans l'ordre du corps (filtre). */
export function muscleGroups(tests: ClinicalTest[]): string[] {
	const groups: string[] = [];
	for (const t of tests) if (t.group && !groups.includes(t.group)) groups.push(t.group);
	return groups;
}

/** Fiche par identifiant (liens « Voir aussi »). */
export function testById(id: string): ClinicalTest | undefined {
	return CLINICAL_TESTS.find((t) => t.id === id);
}

export function resultStatus(count: number, total: number): string {
	if (count === total) return `${total} tests.`;
	if (count === 0) return 'Aucun test ne correspond.';
	return `${count} test${count > 1 ? 's' : ''} sur ${total}.`;
}

export function rootsLabel(t: ClinicalTest): string {
	return t.roots.length ? t.roots.join(', ') : '—';
}
