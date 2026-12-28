// @ts-check
/**
 * Programmes modèles, lot 7 (D19, 28/12/2026, demande de Nathan : « renforcer notre
 * bibliothèque de modèles avec pathologies pour qu'elle soit plus complète »).
 * Rhumatologie et appareil locomoteur : spondyloarthrite axiale, fibromyalgie, ostéoporose,
 * instabilité chronique de cheville. Contenu clinique « à valider » par Nathan ; sources =
 * scripts/exercises/refs.js (vérifiées, voir le journal du 28/12/2026). Jamais de seuil.
 */
import { REF } from '../exercises/refs.js';
import { FREQ } from './frequency.js';
import { item } from './helpers.js';

/** @type {import('./helpers.js').TemplateInput[]} */
export const LOT7 = [
	{
		slug: 'spondyloarthrite-axiale',
		title: 'Spondyloarthrite axiale : mobilité du rachis et activité régulière',
		condition:
			'Spondyloarthrite axiale (dont spondylarthrite ankylosante), diagnostic posé par le rhumatologue',
		category: 'rachis',
		summary:
			'Mobilité quotidienne du rachis, du thorax et des hanches, ouverture de la cage thoracique, et marche régulière. Les recommandations ASAS-EULAR 2022 placent l’éducation et l’exercice régulier en première ligne, avec le traitement médical ; les repères de souplesse et d’endurance viennent de l’ACSM (Garber 2011).',
		goal: 'Garder la mobilité du dos et de la poitrine, et rester actif au quotidien.',
		sessions_per_week: 5,
		duration_weeks: 12,
		items: [
			item('dos-rond-dos-creux', { sets: 2, reps: 10, rest_seconds: 30, side: 'sans_objet' }),
			item('extension-lombaire-sur-coudes', {
				sets: 2,
				reps: 10,
				hold_seconds: 5,
				rest_seconds: 30,
				side: 'sans_objet'
			}),
			item('rotation-thoracique-assis', { sets: 2, reps: 10, rest_seconds: 30 }),
			item('livre-ouvert-couche-cote', { sets: 2, reps: 8, rest_seconds: 30 }),
			item('rentree-menton', {
				sets: 2,
				reps: 10,
				hold_seconds: 5,
				rest_seconds: 30,
				side: 'sans_objet'
			}),
			item('etirement-flechisseurs-hanche-genou-au-sol', {
				sets: 2,
				hold_seconds: 30,
				rest_seconds: 15
			}),
			item('ouverture-thoracique-bras', { sets: 2, reps: 8, rest_seconds: 30, side: 'sans_objet' }),
			item('marche-rapide', {
				sets: 2,
				hold_seconds: 600,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 5, sets: 3, hold_seconds: 600, rest_seconds: 60 }]
			})
		],
		red_flags:
			'Œil rouge et douloureux, baisse de vision (avis médical rapide) ; douleur du rachis nouvelle ou intense après une chute ou un choc, même léger (un rachis enraidi se fracture plus facilement : avis médical) ; fourmillements, faiblesse d’un membre, troubles urinaires ; fièvre ; douleur thoracique à l’effort.',
		kine_notes:
			'Mouvements lents dans toute l’amplitude possible, sans forcer en fin de course. En poussée, garder la mobilité douce et réduire l’intensité ; le traitement médical est géré par le rhumatologue. Mesures utiles en séance : ampliation thoracique, distance doigts-sol, distance occiput-mur (à suivre toujours de la même façon).',
		missing: 'Pas de fiche de natation ni d’ampliation thoracique dirigée.',
		sources: [REF.ramiro2023, REF.garber2011],
		frequency: `${FREQ.cieza2021}`,
		for_whom: {
			profile:
				'Adulte avec une spondyloarthrite axiale suivie par un rhumatologue, qui marche seul.',
			phase: 'Hors poussée ou en poussée légère : programme de fond sur 12 semaines.',
			entry: [
				'Diagnostic et traitement posés par le rhumatologue (ASAS-EULAR 2022 : exercice et éducation avec le traitement médical).',
				'Pas de fracture du rachis ni de signe neurologique.'
			],
			not_covered: [
				'Atteinte des articulations périphériques (genou, cheville) qui demande son propre programme.',
				'Rachis très enraidi avec risque de chute : équilibre à travailler en séance.'
			],
			refs: [1, 2]
		}
	},
	{
		slug: 'fibromyalgie',
		title: 'Fibromyalgie : reprise progressive de l’activité',
		condition: 'Fibromyalgie, diagnostic médical posé',
		category: 'chronique',
		summary:
			'Activité d’endurance douce (marche ou vélo) et renforcement léger, augmentés très progressivement. Les recommandations EULAR révisées (Macfarlane 2017) font de l’exercice la seule mesure recommandée « fortement » dans la fibromyalgie ; les repères de dosage viennent de l’ACSM (Garber 2011).',
		goal: 'Retrouver de l’endurance et faire ses activités avec moins de fatigue.',
		sessions_per_week: 3,
		duration_weeks: 12,
		items: [
			item('marche-rapide', {
				sets: 2,
				hold_seconds: 300,
				rest_seconds: 120,
				side: 'sans_objet',
				note: 'Allure où tu peux parler. On commence court : c’est voulu.',
				stages: [
					{ week: 4, sets: 2, hold_seconds: 600, rest_seconds: 120 },
					{ week: 8, sets: 3, hold_seconds: 600, rest_seconds: 120 }
				]
			}),
			item('velo-appartement', {
				sets: 2,
				hold_seconds: 300,
				rest_seconds: 120,
				side: 'sans_objet',
				note: 'Autre choix que la marche : le kiné garde l’un ou l’autre, ou alterne.',
				stages: [{ week: 4, sets: 2, hold_seconds: 600, rest_seconds: 120 }]
			}),
			item('assis-debout-chaise', {
				sets: 1,
				reps: 8,
				rest_seconds: 90,
				side: 'sans_objet',
				stages: [{ week: 5, sets: 2, reps: 10, rest_seconds: 90 }]
			}),
			item('pont-fessier', {
				sets: 1,
				reps: 8,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 5, sets: 2, reps: 10, rest_seconds: 60 }]
			}),
			item('tirage-elastique-rowing', {
				sets: 1,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet',
				load: 'élastique léger',
				stages: [{ week: 5, sets: 2, reps: 10, rest_seconds: 60 }]
			}),
			item('respiration-abdominale', {
				sets: 1,
				hold_seconds: 300,
				rest_seconds: 0,
				side: 'sans_objet',
				note: 'Pour finir la séance au calme.'
			})
		],
		red_flags:
			'Fièvre, amaigrissement inexpliqué ; articulation gonflée et chaude ; faiblesse musculaire réelle (et non une fatigue) ; nouveaux troubles neurologiques ; douleur thoracique ou essoufflement inhabituel à l’effort : avis médical.',
		kine_notes:
			'Commencer en dessous de ce que la personne pense pouvoir faire, et augmenter lentement : le kiné ajuste selon la fatigue et la douleur du lendemain, sans viser l’épuisement. Les poussées de douleur arrivent : on réduit, on n’arrête pas tout. L’éducation à la douleur et le sommeil se travaillent en séance.',
		missing: 'Pas de fiche de balnéothérapie, de tai-chi ni de yoga.',
		sources: [REF.macfarlane2017, REF.garber2011],
		frequency: `${FREQ.cieza2021}`,
		for_whom: {
			profile: 'Adulte avec une fibromyalgie diagnostiquée par un médecin, peu actif au départ.',
			phase: 'Reprise d’activité sur 12 semaines, augmentée très progressivement.',
			entry: [
				'Diagnostic posé et autre cause des douleurs écartée par le médecin.',
				'Patient informé que l’exercice est la mesure la mieux étayée (EULAR, Macfarlane 2017).'
			],
			not_covered: [
				'Prise en charge psychologique, sommeil et traitement médicamenteux.',
				'Personne déjà sportive : dosage à revoir à la hausse par le kiné.'
			],
			refs: [1, 2]
		}
	},
	{
		slug: 'osteoporose',
		title: 'Ostéoporose : renforcement, équilibre et posture',
		condition: 'Ostéoporose, avec ou sans fracture vertébrale ancienne',
		category: 'geriatrie',
		summary:
			'Renforcement des jambes, du dos et des omoplates, équilibre au moins 2 fois par semaine, et marche. Le consensus « Too Fit To Fracture » (Giangregorio 2014) conseille un programme à plusieurs composantes (renforcement et équilibre, pas l’aérobie seule) et d’éviter les flexions du tronc avec charge ; l’équilibre réduit les chutes (Sherrington 2019).',
		goal: 'Être plus fort et plus stable pour moins tomber, et se tenir plus droit.',
		sessions_per_week: 3,
		duration_weeks: 12,
		items: [
			item('assis-debout-chaise', {
				sets: 2,
				reps: 10,
				rest_seconds: 90,
				side: 'sans_objet',
				stages: [{ week: 5, sets: 3, reps: 10, rest_seconds: 90 }]
			}),
			item('elevation-talons-debout', {
				sets: 2,
				reps: 12,
				rest_seconds: 60,
				side: 'sans_objet'
			}),
			item('extension-hanche-debout', { sets: 2, reps: 10, rest_seconds: 60 }),
			item('tirage-elastique-rowing', {
				sets: 2,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet'
			}),
			item('serrage-omoplates-assis', {
				sets: 2,
				reps: 10,
				hold_seconds: 5,
				rest_seconds: 30,
				side: 'sans_objet',
				note: 'Dos droit, sans arrondir le haut du dos.'
			}),
			item('equilibre-pieds-en-tandem', {
				sets: 3,
				hold_seconds: 30,
				rest_seconds: 30,
				side: 'sans_objet',
				note: 'Près d’un plan de travail ou d’un mur, pour te rattraper.'
			}),
			item('marche-talon-pointe', {
				sets: 3,
				reps: 10,
				rest_seconds: 30,
				side: 'sans_objet',
				note: 'Le long d’un mur ou d’un plan de travail.'
			}),
			item('marche-rapide', {
				sets: 2,
				hold_seconds: 600,
				rest_seconds: 60,
				side: 'sans_objet'
			})
		],
		red_flags:
			'Douleur du dos brutale, après un effort ou sans raison (tassement vertébral possible : avis médical) ; chute avec douleur ou impossibilité de se relever ; perte de taille rapide ; fourmillements ou faiblesse des jambes.',
		kine_notes:
			'Giangregorio 2014 : éviter les flexions du tronc avec charge ou rapides, et les torsions en fin d’amplitude (ramasser un objet : plier les hanches et les genoux, dos droit). Les exercices d’équilibre se font près d’un appui. Les mouvements avec impact (sauts) ne sont pas dans ce modèle : à décider par le kiné selon le risque de fracture.',
		missing:
			'Pas de fiche d’extension du dos en charge ni de mise en situation « ramasser un objet ».',
		sources: [REF.giangregorio2014, REF.sherrington2019],
		frequency: `${FREQ.cieza2021}`,
		for_whom: {
			profile: 'Adulte ou personne âgée avec une ostéoporose, qui marche seule.',
			phase: 'Programme de fond sur 12 semaines, à poursuivre ensuite.',
			entry: [
				'Pas de fracture vertébrale récente et douloureuse.',
				'Risque de chute évalué par le kiné (équilibre près d’un appui).'
			],
			not_covered: [
				'Fracture vertébrale récente : prise en charge de la douleur d’abord.',
				'Exercices avec impacts ou sauts, à décider par le kiné selon le risque de fracture.'
			],
			refs: [1, 2]
		}
	},
	{
		slug: 'instabilite-chronique-cheville',
		title: 'Instabilité chronique de cheville : équilibre et renforcement',
		condition: 'Instabilité chronique de cheville après des entorses répétées',
		category: 'membre_inferieur',
		summary:
			'Équilibre sur une jambe de plus en plus difficile, renforcement des muscles de la cheville (éverseurs, mollet), puis déplacements et réceptions de sauts. Les recommandations APTA 2021 (Martin) et la mise à jour de Vuurberg 2018 retiennent l’exercice, en particulier l’entraînement de l’équilibre, pour l’instabilité et pour éviter les récidives.',
		goal: 'Ne plus avoir la cheville qui « tourne » et reprendre tes activités en confiance.',
		sessions_per_week: 5,
		duration_weeks: 8,
		items: [
			item('equilibre-unipodal', {
				sets: 3,
				hold_seconds: 30,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('equilibre-unipodal-yeux-fermes', {
				sets: 3,
				hold_seconds: 15,
				rest_seconds: 30,
				side: 'a_choisir',
				note: 'Près d’un appui. Seulement quand l’équilibre yeux ouverts est facile.',
				stages: [{ week: 4, sets: 3, hold_seconds: 30, rest_seconds: 30 }]
			}),
			item('eversion-cheville-elastique', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				side: 'a_choisir'
			}),
			item('elevation-talons-unipodale', {
				sets: 3,
				reps: 10,
				rest_seconds: 60,
				side: 'a_choisir',
				stages: [{ week: 4, sets: 3, reps: 15, rest_seconds: 60 }]
			}),
			item('marche-talon-pointe', { sets: 2, reps: 10, rest_seconds: 30, side: 'sans_objet' }),
			item('pas-chasses-changements-direction', {
				sets: 3,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet'
			}),
			item('sauts-reception-amortie', {
				sets: 2,
				reps: 8,
				rest_seconds: 60,
				side: 'sans_objet',
				note: 'À partir de la semaine où le kiné le dit (après les autres exercices sans douleur).',
				stages: [{ week: 5, sets: 3, reps: 8, rest_seconds: 60 }]
			})
		],
		red_flags:
			'Cheville très gonflée ou bleue après une nouvelle entorse, impossibilité de faire 4 pas (avis médical, radio possible) ; blocage de la cheville ; douleur profonde qui persiste (lésion du cartilage possible) ; fourmillements du pied.',
		kine_notes:
			'Progression de l’équilibre : sol dur puis mou, yeux ouverts puis fermés, immobile puis avec mouvements des bras ou une balle. Le côté est celui de la cheville instable ; travailler aussi l’autre côté est possible. Reprise du sport selon les critères du kiné (Martin 2021).',
		missing: 'Pas de fiche sur coussin instable ni de saut sur une jambe.',
		sources: [REF.martin2021, REF.vuurberg2018],
		frequency: `${FREQ.cieza2021}`,
		for_whom: {
			profile:
				'Adolescent ou adulte actif, avec des entorses de cheville répétées et une sensation d’instabilité.',
			phase: 'À distance de la dernière entorse (plus de douleur au repos) : 8 semaines.',
			entry: [
				'Marche normale sans douleur, cheville non gonflée.',
				'Pas de blocage ni de signe de lésion à explorer (radio ou avis médical fait si besoin).'
			],
			not_covered: [
				'Entorse récente : modèle « Entorse de cheville ».',
				'Retour au sport de pivot ou de contact : critères et tests faits en séance.'
			],
			refs: [1, 2]
		}
	}
];
