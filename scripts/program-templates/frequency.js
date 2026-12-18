// @ts-check
/**
 * Sources qui justifient le CHOIX des 30 situations (fréquence en kinésithérapie), à ne pas
 * confondre avec les sources cliniques de chaque modèle. Vérifiées en ligne le 18/12/2026
 * (recherche web : pages de la HAS, de la DREES, notice PubMed de Cieza 2021).
 */
export const FREQ = {
	cieza2021:
		'Cieza A et al. Global estimates of the need for rehabilitation based on the Global Burden of Disease study 2019. Lancet. 2021;396(10267):2006-17. https://pubmed.ncbi.nlm.nih.gov/33275908/ — 2,41 milliards de personnes concernées en 2019 ; troubles musculo-squelettiques en tête (1,71 milliard), la lombalgie d’abord.',
	drees2023:
		'DREES. Les dépenses de santé en 2022 — fiche 9 « Les soins des auxiliaires médicaux hors infirmiers ». 2023. https://www.drees.solidarites-sante.gouv.fr/sites/default/files/2023-11/Fiche%2009%20-%20Les%20soins%20des%20auxiliaires%20m%C3%A9dicaux%20hors%20infirmiers.pdf — la rééducation ostéo-articulaire représente 62,5 % des honoraires des kinés en 2022, davantage chez les personnes âgées.',
	hasRefsMs:
		'HAS. Avis sur les référentiels de l’Assurance maladie relatifs à des actes de masso-kinésithérapie réalisés en série (PTH, PTG, coiffe des rotateurs ; LCA, canal carpien, entorses de cheville ; méniscectomie, lombalgie…). 2010-2011. https://www.has-sante.fr/jcms/c_1054328/fr/avis-de-la-has-sur-les-referentiels-relatifs-a-des-actes-de-masso-kinesitherapie-realises-en-serie — ces situations ont été choisies par l’Assurance maladie pour leur volume d’actes.',
	hasRefsPthPtg:
		'HAS. Avis sur les référentiels : arthroplastie de hanche (PTH), arthroplastie du genou (PTG), réparation de la coiffe des rotateurs. 2010. https://www.has-sante.fr/jcms/c_820021/fr/avis-de-la-has-sur-les-referentiels-relatifs-a-des-soins-de-masso-kinesitherapie-arthroplastie-de-hanche-par-prothese-totale-de-hanche-arthroplastie-du-genou-par-prothese-totale-du-genou-chirurgie-reparatrice-de-reinsertion-ou-de-suture-simple-du-tendon-rompu-de-la-coiffe-des-rotateurs',
	hasRefsLca:
		'HAS. Avis sur les référentiels : reconstruction du LCA, libération du nerf médian au canal carpien, entorses de la cheville et du pied. 2010. https://www.has-sante.fr/jcms/c_808511/fr/avis-de-la-has-sur-les-referentiels-relatifs-a-des-soins-de-masso-kinesitherapie-reconstruction-du-ligament-croise-anterieur-du-genou-liberation-du-median-du-canal-carpien-et-des-entorses-cheville-pied',
	hasLombalgieMs:
		'HAS. Référentiel de masso-kinésithérapie dans la lombalgie commune — argumentaire. 2011. https://www.has-sante.fr/portail/upload/docs/application/pdf/2011-05/actes_kine_lombalgies_-_argumentaire_v2.pdf.pdf'
};
