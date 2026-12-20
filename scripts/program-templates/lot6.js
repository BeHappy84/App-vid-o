// @ts-check
/**
 * Programmes modèles, lot 6 (18/12/2026) : les 5 derniers de la liste des 30.
 * Contenu clinique « à valider » par Nathan ; sources = scripts/exercises/refs.js (vérifiées).
 */
import { REF } from '../exercises/refs.js';
import { FREQ } from './frequency.js';
import { item } from './helpers.js';

/** @type {import('./helpers.js').TemplateInput[]} */
export const LOT6 = [
	{
		slug: 'cephalee-cervicogene',
		title: 'Céphalée cervicogène : muscles profonds du cou et omoplates',
		condition: 'Céphalée d’origine cervicale (cervicogène), diagnostic médical posé',
		category: 'rachis',
		summary:
			'Entraînement des fléchisseurs profonds du cou à faible charge et des muscles des omoplates, 6 semaines au moins. L’essai de Jull 2002 a montré une baisse durable des céphalées avec ce programme ; le guide APTA 2017 le recommande pour la céphalée cervicogène.',
		goal: 'Avoir moins de maux de tête, moins forts et moins longs.',
		sessions_per_week: 7,
		duration_weeks: 6,
		items: [
			item('flechisseurs-profonds-cou-couche', {
				sets: 1,
				reps: 10,
				hold_seconds: 10,
				rest_seconds: 10,
				side: 'sans_objet',
				stages: [{ week: 3, sets: 2, reps: 10, hold_seconds: 10, rest_seconds: 30 }]
			}),
			item('rentree-menton', {
				sets: 2,
				reps: 10,
				hold_seconds: 5,
				rest_seconds: 30,
				side: 'sans_objet'
			}),
			item('isometrique-cou-flexion', {
				sets: 1,
				reps: 5,
				hold_seconds: 5,
				rest_seconds: 20,
				side: 'sans_objet'
			}),
			item('isometrique-cou-extension', {
				sets: 1,
				reps: 5,
				hold_seconds: 5,
				rest_seconds: 20,
				side: 'sans_objet'
			}),
			item('serrage-omoplates-assis', {
				sets: 2,
				reps: 10,
				hold_seconds: 10,
				rest_seconds: 30,
				side: 'sans_objet'
			}),
			item('elevation-bras-ventre-en-y', {
				sets: 2,
				reps: 10,
				rest_seconds: 45,
				side: 'sans_objet'
			}),
			item('etirement-elevateur-scapula', { sets: 2, hold_seconds: 30, rest_seconds: 15 })
		],
		red_flags:
			'Céphalée brutale « en coup de tonnerre », la pire de sa vie ; céphalée nouvelle après 50 ans ; fièvre, raideur de nuque ; troubles neurologiques (vision, parole, faiblesse, confusion) ; céphalée qui change de caractère ou s’aggrave progressivement, réveille la nuit ou augmente à l’effort ou à la toux ; traumatisme récent ; signes d’atteinte artérielle cervicale : URGENCE pour ces signes.',
		kine_notes:
			'Jull 2002 : un ou deux exercices par jour, 6 semaines, à faible charge (le hochement de tête ne doit pas faire travailler les muscles superficiels). Le kiné vérifie le bon geste en séance (idéalement avec un capteur de pression). Garder un carnet des céphalées : nombre par semaine et intensité, à regarder en séance.',
		missing: 'Pas de fiche de capteur de pression (biofeedback) ni de journal des céphalées.',
		sources: [REF.jull2002, REF.blanpied2017],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'tendinopathie-patellaire',
		title: 'Tendinopathie patellaire : charge progressive du quadriceps',
		condition: 'Tendinopathie du tendon rotulien (« genou du sauteur »)',
		category: 'membre_inferieur',
		summary:
			'Exercices isométriques pour calmer la douleur, puis renforcement progressif lent et lourd du quadriceps, et reprise progressive de la course et des sauts en séance. L’essai de Rio 2015 a montré l’effet antalgique immédiat d’un isométrique du quadriceps (5 × 45 s) ; la mise en charge progressive est la base du traitement.',
		goal: 'Monter les escaliers, s’accroupir puis sauter sans douleur au tendon.',
		sessions_per_week: 4,
		duration_weeks: 12,
		items: [
			item('squat-dos-au-mur', {
				sets: 5,
				hold_seconds: 45,
				rest_seconds: 120,
				side: 'sans_objet',
				note: 'Isométrique : douleur légère acceptée, elle doit diminuer pendant la série.'
			}),
			item('extension-genou-assis-elastique', {
				sets: 3,
				reps: 10,
				rest_seconds: 90,
				stages: [{ week: 4, sets: 4, reps: 8, load: 'élastique plus fort' }]
			}),
			item('squat-poids-du-corps', {
				sets: 3,
				reps: 10,
				rest_seconds: 90,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 4, reps: 8, load: 'charge fixée par le kiné' }]
			}),
			item('fente-avant', {
				sets: 3,
				reps: 8,
				rest_seconds: 90,
				stages: [{ week: 6, sets: 3, reps: 10 }]
			}),
			item('montee-marche-avant', {
				sets: 3,
				reps: 10,
				rest_seconds: 60,
				side: 'a_choisir'
			}),
			item('pont-fessier', { sets: 3, reps: 12, rest_seconds: 45, side: 'sans_objet' }),
			item('squat-declive-excentrique', {
				sets: 3,
				reps: 15,
				rest_seconds: 60,
				side: 'a_choisir',
				note: 'Douleur modérée acceptée si le kiné l’a dit ; elle doit redescendre en 24 h.'
			})
		],
		red_flags:
			'Douleur brutale avec impossibilité d’étendre le genou (rupture du tendon : urgence) ; genou gonflé, chaud ou fièvre ; douleur de plusieurs tendons ou articulations ; chez l’adolescent en croissance, douleur de la pointe de la rotule ou de la tubérosité tibiale (Sinding-Larsen, Osgood-Schlatter : prise en charge différente).',
		kine_notes:
			'Règle de douleur à expliquer : la douleur au tendon pendant l’exercice reste tolérable et revient à son niveau habituel le lendemain matin (test du squat sur une jambe). La charge est fixée et augmentée par le kiné. La course et les sauts sont repris en séance puis ajoutés par le kiné.',
		missing: 'Pas de fiche de sauts ni de presse à cuisses.',
		sources: [REF.rio2015, REF.kongsgaard2009, REF.acsm2009],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'douleur-laterale-hanche',
		title: 'Douleur latérale de hanche (tendinopathie des fessiers)',
		condition: 'Douleur de la face externe de la hanche (tendinopathie glutéale, ex-« bursite »)',
		category: 'membre_inferieur',
		summary:
			'Conseils pour éviter la compression du tendon (jambes croisées, appui sur une hanche, couché sur le côté douloureux) et renforcement progressif des fessiers. Dans l’essai LEAP (Mellor 2018), éducation et exercice ont donné de meilleurs résultats que l’infiltration et que l’attente à 8 semaines.',
		goal: 'Dormir, monter les escaliers et marcher sans douleur sur le côté de la hanche.',
		sessions_per_week: 5,
		duration_weeks: 8,
		items: [
			item('pont-fessier', {
				sets: 3,
				reps: 10,
				rest_seconds: 45,
				side: 'sans_objet',
				stages: [{ week: 3, sets: 3, reps: 15 }]
			}),
			item('squat-poids-du-corps', {
				sets: 3,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet'
			}),
			item('marche-laterale-elastique', {
				sets: 2,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 10 }]
			}),
			item('montee-marche-laterale', {
				sets: 2,
				reps: 10,
				rest_seconds: 60,
				side: 'a_choisir',
				stages: [{ week: 4, sets: 3, reps: 10 }]
			}),
			item('pont-fessier-unipodal', {
				sets: 2,
				reps: 8,
				rest_seconds: 60,
				side: 'a_choisir',
				stages: [{ week: 5, sets: 3, reps: 10 }]
			}),
			item('abduction-hanche-isometrique-couche', {
				sets: 5,
				hold_seconds: 30,
				rest_seconds: 60,
				side: 'sans_objet'
			})
		],
		red_flags:
			'Douleur de l’aine plutôt que du côté (articulation de la hanche) ; douleur nocturne ou permanente, fièvre ; douleur qui descend sous le genou avec fourmillements (origine lombaire) ; chute récente chez une personne âgée (fracture) ; antécédent de cancer.',
		kine_notes:
			'Éviter dans le programme les exercices qui compriment le tendon (étirement de la bandelette en adduction, abduction couché sur le côté au début). Mellor 2018 : isométriques d’abduction en début de programme (montrés en séance), puis charge progressive sur 8 semaines. L’éducation sur les positions est la base : à donner en séance.',
		sources: [REF.mellor2018, REF.selkowitz2013, REF.boren2011],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'rhizarthrose',
		title: 'Arthrose de la base du pouce (rhizarthrose) et de la main',
		condition: 'Arthrose de la main, en particulier de la base du pouce',
		category: 'membre_superieur',
		summary:
			'Exercices de mobilité et de force de la main et du pouce, en complément de l’orthèse de pouce et de l’économie articulaire. La recommandation EULAR 2018 conseille les exercices pour améliorer la fonction et la force de la main, et l’orthèse pour la base du pouce.',
		goal: 'Ouvrir un pot, tourner une clé et écrire avec moins de douleur.',
		sessions_per_week: 5,
		duration_weeks: 8,
		items: [
			item('poing-ouvert-ferme', { sets: 2, reps: 10, rest_seconds: 20, side: 'a_choisir' }),
			item('glissements-tendineux-doigts', {
				sets: 2,
				reps: 5,
				rest_seconds: 20,
				side: 'a_choisir'
			}),
			item('opposition-pouce', { sets: 2, reps: 10, rest_seconds: 20, side: 'a_choisir' }),
			item('ouverture-doigts-elastique', {
				sets: 2,
				reps: 10,
				rest_seconds: 30,
				side: 'a_choisir',
				stages: [{ week: 4, sets: 3, reps: 10 }]
			}),
			item('pince-pouce-index', {
				sets: 2,
				reps: 10,
				hold_seconds: 3,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('serrage-balle-mousse', {
				sets: 2,
				reps: 10,
				hold_seconds: 3,
				rest_seconds: 30,
				side: 'a_choisir',
				stages: [{ week: 4, sets: 3, reps: 10, hold_seconds: 5 }]
			}),
			item('abduction-pouce-elastique', { sets: 2, reps: 10, rest_seconds: 30, side: 'a_choisir' })
		],
		red_flags:
			'Articulations des doigts gonflées, chaudes, raides le matin plus d’une heure, surtout aux deux mains (polyarthrite : avis médical) ; fièvre ; fourmillements des doigts (canal carpien associé) ; traumatisme récent du pouce.',
		kine_notes:
			'Le côté « à choisir » est la main la plus gênée ; prescrire les deux mains si besoin (deux exercices ou côté « les deux »). L’orthèse de pouce et les aides techniques sont conseillées en séance. Exercices dans une amplitude peu douloureuse.',
		missing: 'Pas de fiche de conseils d’économie articulaire.',
		sources: [REF.kloppenburg2019, REF.acsm2009],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'sarcopenie-fragilite',
		title: 'Fragilité et perte musculaire : programme multicomposante',
		condition: 'Personne âgée fragile ou pré-fragile, sarcopénie, qui marche seule',
		category: 'geriatrie',
		summary:
			'Renforcement progressif des jambes et des bras, équilibre et marche : le programme « multicomposante » des recommandations internationales (ICFSR, Izquierdo 2021), qui améliore la force, la fonction et réduit le risque de chute (Cochrane 2019).',
		goal: 'Garder la force pour se lever, marcher et rester autonome chez soi.',
		sessions_per_week: 3,
		duration_weeks: 12,
		items: [
			item('assis-debout-chaise', {
				sets: 2,
				reps: 8,
				rest_seconds: 90,
				side: 'sans_objet',
				stages: [
					{ week: 3, sets: 3, reps: 8 },
					{ week: 6, sets: 3, reps: 12 }
				]
			}),
			item('extension-genou-assis-elastique', {
				sets: 2,
				reps: 10,
				rest_seconds: 60,
				stages: [{ week: 4, sets: 3, reps: 10, load: 'élastique plus fort' }]
			}),
			item('abduction-hanche-debout', { sets: 2, reps: 10, rest_seconds: 60 }),
			item('elevation-talons-debout', {
				sets: 2,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 12 }]
			}),
			item('tirage-elastique-rowing', { sets: 2, reps: 10, rest_seconds: 60, side: 'sans_objet' }),
			item('pompes-mur-plus', { sets: 2, reps: 8, rest_seconds: 60, side: 'sans_objet' }),
			item('equilibre-pieds-en-tandem', {
				sets: 3,
				hold_seconds: 15,
				rest_seconds: 30,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, hold_seconds: 30 }]
			}),
			item('marche-rapide', {
				sets: 1,
				hold_seconds: 600,
				side: 'sans_objet',
				stages: [{ week: 6, sets: 2, hold_seconds: 600, rest_seconds: 120 }]
			}),
			item('lever-rapide-chaise', { sets: 2, reps: 8, rest_seconds: 90, side: 'sans_objet' })
		],
		red_flags:
			'Perte de poids involontaire, fatigue qui s’aggrave, chutes à répétition (bilan médical) ; douleur dans la poitrine, malaise, essoufflement anormal à l’effort (arrêter, URGENCE si cela persiste) ; vertiges en se levant ; confusion nouvelle ; douleur après une chute.',
		kine_notes:
			'Izquierdo 2021 : renforcement 2 à 3 fois par semaine, 1 à 3 séries de 8 à 12 répétitions, en augmentant la charge progressivement ; l’équilibre et la marche complètent. Exercices debout près d’un appui stable. Les apports en protéines et le suivi de la dénutrition relèvent du médecin. Suivi possible : lever de chaise 30 s, vitesse de marche, SPPB.',
		missing:
			'Pas de fiche de double tâche adaptée à la personne âgée fragile (la fiche « marche en double tâche » s’appuie sur une étude dans la maladie de Parkinson).',
		sources: [REF.izquierdo2021, REF.sherrington2019, REF.acsm2009],
		frequency: `${FREQ.cieza2021} ${FREQ.drees2023}`
	}
];
