// @ts-check
/**
 * Fiches d'exercices par région, ajoutées le 11/12/2026 (141 fiches ; animations 3D dans
 * web/src/lib/viewer/clips/, sauf exercices des doigts, marche en huit et se relever du sol). L'ordre des régions puis des fiches fixe les identifiants du seed : ajouter
 * toujours à la FIN (nouveau fichier en dernier, ou fin du tableau de la dernière région).
 */
import { CHEVILLE } from './cheville.js';
import { COMPLEMENTS_D3 } from './complements-d3.js';
import { COMPLEMENTS_D3B } from './complements-d3b.js';
import { EPAULE } from './epaule.js';
import { ETIREMENTS_D17 } from './etirements-d17.js';
import { GENOU } from './genou.js';
import { GLOBAL } from './global.js';
import { HANCHE } from './hanche.js';
import { MEMBRE_SUPERIEUR_DISTAL } from './membre-superieur-distal.js';
import { RACHIS_CERVICAL } from './rachis-cervical.js';
import { RACHIS_LOMBAIRE } from './rachis-lombaire.js';

export const EXTRA_EXERCISES = [
	...GENOU,
	...HANCHE,
	...CHEVILLE,
	...RACHIS_LOMBAIRE,
	...RACHIS_CERVICAL,
	...EPAULE,
	...MEMBRE_SUPERIEUR_DISTAL,
	...GLOBAL,
	...COMPLEMENTS_D3,
	...COMPLEMENTS_D3B,
	...ETIREMENTS_D17
];

/**
 * Progressions « plus facile / plus difficile » proposées au kiné (jamais appliquées
 * automatiquement). Une seule entrée par slug : le seed remplace les deux champs à la fois.
 * Les slugs des 15 fiches de base (pont-fessier, equilibre-unipodal…) peuvent y figurer.
 * @type {{ slug: string, easier?: string, harder?: string }[]}
 */
export const EXTRA_LINKS = [
	// Genou
	{ slug: 'extension-terminale-genou-serviette', harder: 'extension-genou-assis-elastique' },
	{ slug: 'extension-genou-assis-elastique', easier: 'extension-terminale-genou-serviette' },
	{ slug: 'mini-squat-appui-chaise', harder: 'squat-poids-du-corps' },
	{
		slug: 'squat-poids-du-corps',
		easier: 'mini-squat-appui-chaise',
		harder: 'squat-unipodal-assiste'
	},
	{ slug: 'squat-unipodal-assiste', easier: 'squat-poids-du-corps' },
	{ slug: 'montee-marche-avant', harder: 'descente-marche-controlee' },
	{ slug: 'descente-marche-controlee', easier: 'montee-marche-avant' },
	// Hanche et fessiers
	{ slug: 'clam-coquillage', harder: 'clam-elastique' },
	{ slug: 'clam-elastique', easier: 'clam-coquillage' },
	{ slug: 'pont-fessier', harder: 'pont-fessier-unipodal' },
	{ slug: 'pont-fessier-unipodal', easier: 'pont-fessier', harder: 'pont-fessier-marche' },
	{ slug: 'pont-fessier-marche', easier: 'pont-fessier-unipodal' },
	{ slug: 'abduction-hanche-debout', harder: 'abduction-hanche-debout-elastique' },
	{ slug: 'abduction-hanche-debout-elastique', easier: 'abduction-hanche-debout' },
	// Tronc
	{ slug: 'gainage-ventral-genoux', harder: 'gainage-ventral' },
	{ slug: 'gainage-ventral', easier: 'gainage-ventral-genoux' },
	{ slug: 'gainage-lateral-genoux', harder: 'gainage-lateral' },
	{ slug: 'gainage-lateral', easier: 'gainage-lateral-genoux' },
	{ slug: 'extension-lombaire-sur-coudes', harder: 'extension-lombaire-bras-tendus' },
	{ slug: 'extension-lombaire-bras-tendus', easier: 'extension-lombaire-sur-coudes' },
	// Cheville et équilibre
	{ slug: 'equilibre-pieds-joints', harder: 'equilibre-pieds-en-tandem' },
	{
		slug: 'equilibre-pieds-en-tandem',
		easier: 'equilibre-pieds-joints',
		harder: 'equilibre-unipodal'
	},
	{
		slug: 'equilibre-unipodal',
		easier: 'equilibre-pieds-en-tandem',
		harder: 'equilibre-unipodal-yeux-fermes'
	},
	{ slug: 'equilibre-unipodal-yeux-fermes', easier: 'equilibre-unipodal' },
	{ slug: 'elevation-talons-debout', harder: 'elevation-talons-unipodale' },
	{
		slug: 'elevation-talons-unipodale',
		easier: 'elevation-talons-debout',
		harder: 'excentrique-mollet-marche-genou-tendu'
	},
	{ slug: 'excentrique-mollet-marche-genou-tendu', easier: 'elevation-talons-unipodale' },
	// Épaule
	{ slug: 'rotation-externe-couche-cote', harder: 'rotation-externe-epaule-elastique' },
	{
		slug: 'rotation-externe-epaule-elastique',
		easier: 'rotation-externe-couche-cote',
		harder: 'rotation-externe-90-elastique'
	},
	{ slug: 'rotation-externe-90-elastique', easier: 'rotation-externe-epaule-elastique' },
	{ slug: 'glissement-table-epaule', harder: 'marche-des-doigts-mur' },
	{ slug: 'marche-des-doigts-mur', easier: 'glissement-table-epaule' },
	{ slug: 'pompes-mur-plus', harder: 'pompes-sur-les-genoux' },
	{ slug: 'pompes-sur-les-genoux', easier: 'pompes-mur-plus' },
	// Respiration
	{ slug: 'respiration-levres-pincees', harder: 'marche-avec-respiration-controlee' },
	{ slug: 'marche-avec-respiration-controlee', easier: 'respiration-levres-pincees' }
];
