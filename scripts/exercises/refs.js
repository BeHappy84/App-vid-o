// @ts-check
/**
 * Références vérifiées et repères de dosage partagés par toutes les fiches d'exercices.
 * Une référence = une ligne (auteurs, titre, revue, année, lien) ; le lien final est cliquable
 * dans l'app. Ajouter une référence ici seulement après l'avoir vérifiée (PubMed, DOI, site
 * officiel) ; noter « à vérifier » dans la fiche si un détail n'a pas été relu.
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
		'Blanpied PR et al. Neck Pain: Revision 2017 — Clinical Practice Guidelines. J Orthop Sports Phys Ther. 2017;47(7):A1-A83. https://doi.org/10.2519/jospt.2017.0302',

	// --- Ajoutées le 11/12/2026 (vérifiées par recherche : PubMed, DOI ou site de l'éditeur) ---
	willy2019:
		'Willy RW et al. Patellofemoral Pain: Clinical Practice Guidelines (APTA). J Orthop Sports Phys Ther. 2019;49(9):CPG1-CPG95. doi:10.2519/jospt.2019.0302. https://pubmed.ncbi.nlm.nih.gov/31475628/',
	kolasinski2020:
		'Kolasinski SL et al. 2019 American College of Rheumatology/Arthritis Foundation Guideline for the Management of Osteoarthritis of the Hand, Hip, and Knee. Arthritis Rheumatol. 2020;72(2):220-33. https://doi.org/10.1002/art.41142',
	vanMelick2016:
		'van Melick N et al. Evidence-based clinical practice update: practice guidelines for anterior cruciate ligament rehabilitation (KNGF). Br J Sports Med. 2016;50(24):1506-15. https://pubmed.ncbi.nlm.nih.gov/27539507/',
	ayotte2007:
		'Ayotte NW et al. Electromyographical analysis of selected lower extremity muscles during 5 unilateral weight-bearing exercises. J Orthop Sports Phys Ther. 2007;37(2):48-55. https://doi.org/10.2519/jospt.2007.2354',
	rio2015:
		'Rio E et al. Isometric exercise induces analgesia and reduces inhibition in patellar tendinopathy. Br J Sports Med. 2015;49(19):1277-83. https://pubmed.ncbi.nlm.nih.gov/25979840/',
	koc2025:
		'Koc TA et al. Hip Pain and Mobility Deficits — Hip Osteoarthritis: Revision 2025 (APTA). J Orthop Sports Phys Ther. 2025;55(11):CPG1-CPG31. https://doi.org/10.2519/jospt.2025.0301',
	cibulka2017:
		'Cibulka MT et al. Hip Pain and Mobility Deficits — Hip Osteoarthritis: Revision 2017 (APTA). J Orthop Sports Phys Ther. 2017;47(6):A1-A37. https://doi.org/10.2519/jospt.2017.0301',
	selkowitz2013:
		'Selkowitz DM, Beneck GJ, Powers CM. Which exercises target the gluteal muscles while minimizing activation of the tensor fascia lata? J Orthop Sports Phys Ther. 2013;43(2):54-64. https://pubmed.ncbi.nlm.nih.gov/23160432/',
	boren2011:
		'Boren K et al. Electromyographic analysis of gluteus medius and gluteus maximus during rehabilitation exercises. Int J Sports Phys Ther. 2011;6(3):206-23. https://pubmed.ncbi.nlm.nih.gov/22034614/',
	bandy1997:
		'Bandy WD, Irion JM, Briggler M. The effect of time and frequency of static stretching on flexibility of the hamstring muscles. Phys Ther. 1997;77(10):1090-6. https://pubmed.ncbi.nlm.nih.gov/9327823/',
	martin2021:
		'Martin RL et al. Ankle Stability and Movement Coordination Impairments: Lateral Ankle Ligament Sprains Revision 2021 (APTA). J Orthop Sports Phys Ther. 2021;51(4):CPG1-CPG80. https://pubmed.ncbi.nlm.nih.gov/33789434/',
	chimenti2024:
		'Chimenti RL et al. Achilles Pain, Stiffness, and Muscle Power Deficits: Midportion Achilles Tendinopathy Revision 2024 (APTA). J Orthop Sports Phys Ther. 2024;54(12):CPG1-CPG32. https://doi.org/10.2519/jospt.2024.0302',
	alfredson1998:
		'Alfredson H et al. Heavy-load eccentric calf muscle training for the treatment of chronic Achilles tendinosis. Am J Sports Med. 1998;26(3):360-6. https://pubmed.ncbi.nlm.nih.gov/9617396/',
	koc2023:
		'Koc TA Jr et al. Heel Pain — Plantar Fasciitis: Revision 2023 (APTA). J Orthop Sports Phys Ther. 2023;53(12):CPG1-CPG39. https://pubmed.ncbi.nlm.nih.gov/38037331/',
	george2021:
		'George SZ et al. Interventions for the Management of Acute and Chronic Low Back Pain: Revision 2021 (APTA). J Orthop Sports Phys Ther. 2021;51(11):CPG1-CPG60. https://pubmed.ncbi.nlm.nih.gov/34719942/',
	jull2002:
		'Jull G et al. A randomized controlled trial of exercise and manipulative therapy for cervicogenic headache. Spine. 2002;27(17):1835-43. https://doi.org/10.1097/00007632-200209010-00004',
	cools2007:
		'Cools AM et al. Rehabilitation of scapular muscle balance: which exercises to prescribe? Am J Sports Med. 2007;35(10):1744-51. https://doi.org/10.1177/0363546507303560',
	ekstrom2003:
		'Ekstrom RA, Donatelli RA, Soderberg GL. Surface electromyographic analysis of exercises for the trapezius and serratus anterior muscles. J Orthop Sports Phys Ther. 2003;33(5):247-58. https://pubmed.ncbi.nlm.nih.gov/12774999/',
	escamilla2009:
		'Escamilla RF et al. Shoulder muscle activity and function in common shoulder rehabilitation exercises. Sports Med. 2009;39(8):663-85. https://doi.org/10.2165/00007256-200939080-00004',
	kelley2013:
		'Kelley MJ et al. Shoulder Pain and Mobility Deficits: Adhesive Capsulitis (APTA). J Orthop Sports Phys Ther. 2013;43(5):A1-A31. https://doi.org/10.2519/jospt.2013.0302',
	lucado2022:
		'Lucado AM et al. Lateral Elbow Pain and Muscle Function Impairments (APTA). J Orthop Sports Phys Ther. 2022;52(12):CPG1-CPG111. https://pubmed.ncbi.nlm.nih.gov/36453071/',
	tyler2010:
		'Tyler TF et al. Addition of isolated wrist extensor eccentric exercise to standard treatment for chronic lateral epicondylosis: a prospective randomized trial. J Shoulder Elbow Surg. 2010;19(6):917-22. https://pubmed.ncbi.nlm.nih.gov/?term=Addition+of+isolated+wrist+extensor+eccentric+exercise+to+standard+treatment+for+chronic+lateral+epicondylosis',
	erickson2019:
		'Erickson M et al. Hand Pain and Sensory Deficits: Carpal Tunnel Syndrome (APTA). J Orthop Sports Phys Ther. 2019;49(5):CPG1-CPG85. https://pubmed.ncbi.nlm.nih.gov/31039690/',
	kloppenburg2019:
		'Kloppenburg M et al. 2018 update of the EULAR recommendations for the management of hand osteoarthritis. Ann Rheum Dis. 2019;78(1):16-24. https://pubmed.ncbi.nlm.nih.gov/30154087/',
	sherrington2019:
		'Sherrington C et al. Exercise for preventing falls in older people living in the community. Cochrane Database Syst Rev. 2019;1:CD012424. https://pubmed.ncbi.nlm.nih.gov/30703272/',
	campbell1997:
		'Campbell AJ et al. Randomised controlled trial of a general practice programme of home based exercise to prevent falls in elderly women (programme Otago). BMJ. 1997;315:1065-9. https://pubmed.ncbi.nlm.nih.gov/9366737/',
	bull2020:
		'Bull FC et al. World Health Organization 2020 guidelines on physical activity and sedentary behaviour. Br J Sports Med. 2020;54(24):1451-62. https://pmc.ncbi.nlm.nih.gov/articles/PMC7719906/',
	spruit2013:
		'Spruit MA et al. An official ATS/ERS statement: key concepts and advances in pulmonary rehabilitation. Am J Respir Crit Care Med. 2013;188(8):e13-64. https://pubmed.ncbi.nlm.nih.gov/24127811/',
	hasBpco2019:
		'HAS. Guide du parcours de soins — bronchopneumopathie chronique obstructive (BPCO). 2014, actualisé 2019. https://www.has-sante.fr/jcms/c_1242507/fr/guide-du-parcours-de-soins-bronchopneumopathie-chronique-obstructive-bpco',
	hasRehabResp2014:
		'HAS. Fiche « Comment mettre en œuvre la réhabilitation respiratoire pour les patients ayant une BPCO ? ». 2014. https://has-sante.fr/upload/docs/application/pdf/2014-06/fps_bpco_rehabilitation_respiratoire_web_2014-06-02_17-33-40_489.pdf',

	// --- Ajoutées le 18/12/2026 pour les programmes modèles (vérifiées par recherche web :
	//     notice PubMed, page de l'éditeur, de la HAS ou du NICE) ---
	diercks2014:
		'Diercks R et al. Guideline for diagnosis and treatment of subacromial pain syndrome: a multidisciplinary review by the Dutch Orthopaedic Association. Acta Orthop. 2014;85(3):314-22. https://pubmed.ncbi.nlm.nih.gov/24847788/',
	nice2020:
		'NICE. Joint replacement (primary): hip, knee and shoulder. Guideline NG157. 2020 (rééducation : section 1.10). https://www.nice.org.uk/guidance/ng157',
	hasCoiffe2008:
		'HAS. Critères de suivi en rééducation et d’orientation en ambulatoire ou en SSR après chirurgie des ruptures de coiffe et arthroplasties de l’épaule. 2008. https://www.has-sante.fr/jcms/c_613749/fr/criteres-de-suivi-en-reeducation-et-d-orientation-en-ambulatoire-ou-en-soins-de-suite-ou-de-readaptation-apres-chirurgie-des-ruptures-de-coiffe-et-arthroplasties-de-l-epaule',
	hasLca2008:
		'HAS. Critères de suivi en rééducation et d’orientation en ambulatoire ou en SSR après ligamentoplastie du croisé antérieur du genou. 2008. https://www.has-sante.fr/jcms/c_640664/fr/criteres-de-suivi-en-reeducation-et-d-orientation-en-ambulatoire-ou-en-ssr-apres-ligamentoplastie-du-croise-anterieur-du-genou-recommandations',
	logerstedt2018:
		'Logerstedt DS et al. Knee Pain and Mobility Impairments: Meniscal and Articular Cartilage Lesions Revision 2018 (APTA). J Orthop Sports Phys Ther. 2018;48(2):A1-A50. https://pubmed.ncbi.nlm.nih.gov/29385940/',
	mehta2024:
		'Mehta SP et al. Distal Radius Fracture Rehabilitation: Clinical Practice Guidelines (APTA, Academy of Orthopaedic PT et Academy of Hand and Upper Extremity PT). J Orthop Sports Phys Ther. 2024;54(9):CPG1-CPG78. https://doi.org/10.2519/jospt.2024.0301',
	page2012:
		'Page MJ, O’Connor D, Pitt V, Massy-Westropp N. Exercise and mobilisation interventions for carpal tunnel syndrome. Cochrane Database Syst Rev. 2012;(6):CD009899 (preuves limitées, de très faible qualité). https://pubmed.ncbi.nlm.nih.gov/22696387/',
	ambrosetti2021:
		'Ambrosetti M et al. Secondary prevention through comprehensive cardiovascular rehabilitation: from knowledge to implementation. 2020 update. A position paper from the Secondary Prevention and Rehabilitation Section of the European Association of Preventive Cardiology. Eur J Prev Cardiol. 2021;28(5):460-95. https://doi.org/10.1177/2047487320913379',
	osborne2022:
		'Osborne JA et al. Physical Therapist Management of Parkinson Disease: A Clinical Practice Guideline From the American Physical Therapy Association. Phys Ther. 2022;102(4):pzab302. https://pubmed.ncbi.nlm.nih.gov/34963139/',
	hasAvc2022:
		'HAS. Rééducation à la phase chronique d’un AVC de l’adulte : pertinence, indications et modalités. Recommandation de bonne pratique, juin 2022. https://www.has-sante.fr/jcms/p_3150692/',
	mellor2018:
		'Mellor R et al. Education plus exercise versus corticosteroid injection use versus a wait and see approach on global outcome and pain from gluteal tendinopathy: prospective, single blinded, randomised clinical trial (LEAP). BMJ. 2018;361:k1662. https://pubmed.ncbi.nlm.nih.gov/29720374/',
	izquierdo2021:
		'Izquierdo M et al. International Exercise Recommendations in Older Adults (ICFSR): Expert Consensus Guidelines. J Nutr Health Aging. 2021;25(7):824-53. https://pubmed.ncbi.nlm.nih.gov/34409961/',
	// Extension du poignet en appui sur les paumes (85,4° ± 13,4°) : borne « en charge » du
	// contrôle des clips (web/src/lib/viewer/qc/joint-limits.ts, C9c).
	mullerpatan2019:
		'Mullerpatan RP et al. Kinematics of Suryanamaskar Using Three-Dimensional Motion Capture. Int J Yoga. 2019;12(2):124-31. https://pubmed.ncbi.nlm.nih.gov/31143020/',

	// --- Ajoutées le 20/12/2026 (tâche D3 : exercices qui manquaient aux modèles ; résumé
	//     relu sur PubMed ou PMC) ---
	// Essai DUALITY : 121 patients, 6 semaines à domicile, double tâche intégrée ou séparée ;
	// vitesse de marche en double tâche améliorée, sans hausse des chutes.
	strouwen2017:
		'Strouwen C et al. Training dual tasks together or apart in Parkinson’s disease: Results from the DUALITY trial. Mov Disord. 2017;32(8):1201-10. doi:10.1002/mds.27014. https://pubmed.ncbi.nlm.nih.gov/28440888/',
	// Essai randomisé, 39 hommes, 12 semaines : squat déclive excentrique et renforcement lourd
	// et lent efficaces et durables, infiltration bonne à court terme seulement.
	kongsgaard2009:
		'Kongsgaard M et al. Corticosteroid injections, eccentric decline squat training and heavy slow resistance training in patellar tendinopathy. Scand J Med Sci Sports. 2009;19(6):790-802. https://pubmed.ncbi.nlm.nih.gov/19793213/',
	// Revue systématique (16 études) : le renforcement des muscles intrinsèques du pied (dont
	// le « pied court ») améliore l'arche et l'équilibre dynamique ; niveau de preuve modeste.
	wei2022:
		'Wei Z, Zeng Z, Liu M, Wang L. Effect of intrinsic foot muscles training on foot function and dynamic postural balance: A systematic review and meta-analysis. PLoS One. 2022;17(4):e0266525. doi:10.1371/journal.pone.0266525. https://pubmed.ncbi.nlm.nih.gov/35442981/',

	// --- Ajoutées le 28/12/2026 (D17 étirements, D19 modèles ; citation et résumé relus par
	//     recherche web : notice PubMed, PMC ou dépôt de l'université ; PubMed lui-même n'est
	//     pas joignable depuis le cloud, le texte intégral n'a pas été relu) ---
	// Revue clinique : l'étirement statique augmente l'amplitude ; juste avant un effort de
	// course ou de saut, il peut diminuer la force et la performance.
	pageStretch2012:
		'Page P. Current concepts in muscle stretching for exercise and rehabilitation. Int J Sports Phys Ther. 2012;7(1):109-19. PMID 22319684, PMC3273886. https://pubmed.ncbi.nlm.nih.gov/22319684/',
	// Essai randomisé, 62 personnes de 65 à 97 ans, ischio-jambiers raides, 5 fois/semaine
	// pendant 6 semaines : 60 s de maintien ont donné des gains plus rapides et plus durables
	// que 30 s ou 15 s.
	feland2001:
		'Feland JB, Myrer JW, Schulthies SS, Fellingham GW, Measom GW. The effect of duration of stretching of the hamstring muscle group for increasing range of motion in people aged 65 years or older. Phys Ther. 2001;81(5):1110-7. https://pubmed.ncbi.nlm.nih.gov/11319936/',
	// Recommandations ASAS-EULAR 2022 (axSpA) : éducation, exercice et AINS en première ligne.
	ramiro2023:
		'Ramiro S et al. ASAS-EULAR recommendations for the management of axial spondyloarthritis: 2022 update. Ann Rheum Dis. 2023;82(1):19 et suivantes. https://pubmed.ncbi.nlm.nih.gov/36261247/',
	// EULAR 2016 (fibromyalgie) : l'exercice est la seule recommandation « forte pour ».
	macfarlane2017:
		'Macfarlane GJ et al. EULAR revised recommendations for the management of fibromyalgia. Ann Rheum Dis. 2017;76(2):318-28. doi:10.1136/annrheumdis-2016-209724. https://pubmed.ncbi.nlm.nih.gov/27377815/',
	// Consensus « Too Fit To Fracture » : programme multicomposante avec renforcement et
	// équilibre ; pas l'aérobie seule ; recommandations conditionnelles.
	giangregorio2014:
		'Giangregorio LM et al. Too Fit To Fracture: exercise recommendations for individuals with osteoporosis or osteoporotic vertebral fracture. Osteoporos Int. 2014;25(3):821-35. https://pubmed.ncbi.nlm.nih.gov/24281053/',
	// Consensus ACSM 2022 (diabète de type 2) : activité régulière, moins de temps assis,
	// aérobie + renforcement ; prévention des hypoglycémies sous insuline ou sécrétagogues.
	kanaley2022:
		'Kanaley JA et al. Exercise/Physical Activity in Individuals with Type 2 Diabetes: A Consensus Statement from the American College of Sports Medicine. Med Sci Sports Exerc. 2022;54(2):353-68. https://pubmed.ncbi.nlm.nih.gov/35029593/',
	// Déclaration de l'AHA 2019 (artériopathie) : marche en cycles effort / repos jusqu'à une
	// claudication modérée ; programmes supervisés ou structurés à domicile.
	treatJacobson2019:
		'Treat-Jacobson D et al. Optimal Exercise Programs for Patients With Peripheral Artery Disease: A Scientific Statement From the American Heart Association. Circulation. 2019;139(4):e10-e33. doi:10.1161/CIR.0000000000000623. https://pubmed.ncbi.nlm.nih.gov/30586765/',
	// Table ronde internationale 2019 (cancer) : aérobie et/ou renforcement d'intensité
	// modérée, au moins 3 fois/semaine, 30 min, pendant au moins 8 à 12 semaines.
	campbell2019:
		'Campbell KL et al. Exercise Guidelines for Cancer Survivors: Consensus Statement from International Multidisciplinary Roundtable. Med Sci Sports Exerc. 2019;51(11):2375-90. doi:10.1249/MSS.0000000000002116. https://pubmed.ncbi.nlm.nih.gov/31626055/',
	// Recommandations 2020 (National MS Society, sclérose en plaques) : au moins 150 min/semaine
	// d'exercice et/ou d'activité au quotidien, progression lente, selon le handicap (EDSS).
	kalb2020:
		'Kalb R et al. Exercise and lifestyle physical activity recommendations for people with multiple sclerosis throughout the disease course. Mult Scler. 2020;26(12):1459-69. doi:10.1177/1352458520915629. https://pmc.ncbi.nlm.nih.gov/articles/PMC7575303/',
	// Testing musculaire analytique (D18b, 28/12/2026) : texte intégral lu sur PMC (méthodes :
	// positions, stabilisation, point d'appui). Mêmes textes dans web/src/lib/clinical-tests.ts.
	// Standards ISNCSCI 2011 (texte intégral lu sur PMC) : muscles clés, positions de test.
	kirshblum2011:
		'Kirshblum SC, Burns SP, Biering-Sorensen F, et al. International standards for neurological classification of spinal cord injury (revised 2011). J Spinal Cord Med. 2011;34(6):535-46. https://pmc.ncbi.nlm.nih.gov/articles/PMC3232636/',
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
		'Juan-Recio C, Prat-Luri A, Barbado D, Vera-Garcia FJ, Moreno-Pérez V. Reliability of a trunk flexion and extensor muscle strength test with hand-held and isokinetic dynamometers in female athletes. J Hum Kinet. 2023;92:43-52. https://pmc.ncbi.nlm.nih.gov/articles/PMC11079922/'
};

/** Repère générique pour le renforcement (réutilisé, toujours avec sa source). */
export const STRENGTH_DOSAGE =
	'Repère général ACSM 2009 (adulte débutant) : charge permettant 8 à 12 répétitions, 1 à 3 séries, 2 à 3 jours/semaine ; endurance musculaire : charge légère, plus de 15 répétitions, repos < 90 s. ' +
	'Mise à jour ACSM 2026 : la régularité compte davantage que le réglage fin des paramètres ; poids du corps et élastiques sont efficaces.';

export const STRETCH_DOSAGE =
	'Repère ACSM (Garber 2011) : étirement statique tenu 10 à 30 s (30 à 60 s chez la personne âgée), 2 à 4 répétitions, environ 60 s cumulées par groupe musculaire, au moins 2 à 3 jours/semaine.';

export const NEUROMOTOR_DOSAGE =
	'Repère ACSM (Garber 2011) pour l’entraînement neuromoteur (équilibre, proprioception) : 2 à 3 jours/semaine, 20 à 30 min/jour au total.';

/** Repère d'endurance aérobie (OMS 2020) pour les exercices de type « cardio ». */
export const AEROBIC_DOSAGE =
	'Repère OMS 2020 (Bull 2020, adulte et personne âgée) : 150 à 300 min/semaine d’activité d’intensité modérée (ou 75 à 150 min d’intensité soutenue), plus du renforcement musculaire au moins 2 jours/semaine ; toute activité vaut mieux qu’aucune.';

/** Repère pour les exercices de mobilité articulaire (pas de dosage chiffré consensuel). */
export const MOBILITY_DOSAGE =
	'Pas de dosage chiffré consensuel pour les exercices de mobilité active : séries de mouvements lents dans l’amplitude non douloureuse, à fixer par le kiné selon la tolérance (voir la source de la fiche).';
