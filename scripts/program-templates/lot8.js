// @ts-check
/**
 * Programmes modèles, lot 8 (D19, 28/12/2026) : activité physique adaptée de maladies
 * chroniques fréquentes en kinésithérapie — diabète de type 2, artériopathie des membres
 * inférieurs (claudication), après un cancer, sclérose en plaques. Contenu clinique « à valider »
 * par Nathan ; sources = scripts/exercises/refs.js. Aucun seuil (glycémie, FC, effort) : ils
 * restent fixés par le kiné et le médecin dans le programme.
 */
import { REF } from '../exercises/refs.js';
import { FREQ } from './frequency.js';
import { item } from './helpers.js';

/** @type {import('./helpers.js').TemplateInput[]} */
export const LOT8 = [
	{
		slug: 'diabete-type-2',
		title: 'Diabète de type 2 : endurance et renforcement',
		condition: 'Diabète de type 2 suivi par un médecin',
		category: 'chronique',
		summary:
			'Marche (ou vélo) la plupart des jours de la semaine et renforcement des grands groupes musculaires 2 à 3 fois par semaine, avec moins de temps assis. C’est ce que conseillent le consensus de l’ACSM (Kanaley 2022) et les recommandations de l’OMS pour les adultes vivant avec une maladie chronique (Bull 2020 : 150 à 300 min d’activité modérée par semaine, et du renforcement au moins 2 jours).',
		goal: 'Être actif presque tous les jours et garder la force pour le quotidien.',
		sessions_per_week: 5,
		duration_weeks: 12,
		items: [
			item('marche-rapide', {
				sets: 2,
				hold_seconds: 600,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, hold_seconds: 600, rest_seconds: 60 }]
			}),
			item('velo-appartement', {
				sets: 2,
				hold_seconds: 600,
				rest_seconds: 120,
				side: 'sans_objet',
				note: 'Autre choix que la marche : le kiné garde l’un ou l’autre, ou alterne.'
			}),
			item('assis-debout-chaise', {
				sets: 2,
				reps: 12,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 5, sets: 3, reps: 12, rest_seconds: 60 }]
			}),
			item('pompes-mur-plus', { sets: 2, reps: 10, rest_seconds: 60, side: 'sans_objet' }),
			item('tirage-elastique-rowing', {
				sets: 2,
				reps: 12,
				rest_seconds: 60,
				side: 'sans_objet'
			}),
			item('pont-fessier', { sets: 2, reps: 12, rest_seconds: 60, side: 'sans_objet' }),
			item('elevation-talons-debout', {
				sets: 2,
				reps: 15,
				rest_seconds: 45,
				side: 'sans_objet'
			})
		],
		red_flags:
			'Signes d’hypoglycémie (sueurs, tremblements, faim brutale, confusion) : arrêter et suivre le plan du médecin, surtout sous insuline ou sulfamides ; plaie, ampoule ou rougeur du pied (examiner les pieds, chaussures adaptées) ; douleur thoracique, essoufflement inhabituel, malaise : URGENCE ; baisse brutale de la vision.',
		kine_notes:
			'Kanaley 2022 : couper le temps assis (se lever régulièrement), éviter plus de 2 jours de suite sans activité ; le risque d’hypoglycémie dépend du traitement (insuline, sulfamides) : les consignes de resucrage et de contrôle sont celles du médecin. Neuropathie ou rétinopathie : intensité et type d’exercice à valider avec le médecin.',
		missing: 'Pas de fiche « se lever toutes les 30 minutes » ni d’examen des pieds.',
		sources: [REF.kanaley2022, REF.bull2020],
		frequency: `${FREQ.cieza2021}`,
		for_whom: {
			profile: 'Adulte avec un diabète de type 2 suivi par un médecin, qui marche seul.',
			phase: 'Mise en route d’une activité régulière sur 12 semaines, à poursuivre.',
			entry: [
				'Traitement connu du kiné (risque d’hypoglycémie sous insuline ou sulfamides, Kanaley 2022).',
				'Pieds examinés, sans plaie ; avis médical pris en cas de complication (cœur, yeux, nerfs).'
			],
			not_covered: [
				'Diabète de type 1.',
				'Pied diabétique avec plaie : appui et chaussage à gérer d’abord.'
			],
			refs: [1, 2]
		}
	},
	{
		slug: 'arteriopathie-claudication',
		title: 'Artériopathie des jambes : marche avec claudication',
		condition: 'Artériopathie oblitérante des membres inférieurs avec claudication intermittente',
		category: 'cardio_respiratoire',
		summary:
			'Marche en cycles : marcher jusqu’à une douleur de jambe modérée, s’arrêter jusqu’à ce qu’elle passe, repartir, sur 30 à 45 minutes, au moins 3 fois par semaine pendant au moins 12 semaines ; renforcement des mollets et des jambes en plus. C’est le programme décrit par la déclaration de l’AHA (Treat-Jacobson 2019) ; le renforcement suit les repères de l’ACSM (2009).',
		goal: 'Marcher plus longtemps avant d’avoir mal aux jambes.',
		sessions_per_week: 3,
		duration_weeks: 12,
		items: [
			item('marche-rapide', {
				sets: 5,
				hold_seconds: 300,
				rest_seconds: 120,
				side: 'sans_objet',
				note: 'Marche jusqu’à une douleur de jambe modérée, arrête-toi jusqu’à ce qu’elle passe, puis repars. Le kiné te dit jusqu’où aller.',
				stages: [{ week: 5, sets: 6, hold_seconds: 300, rest_seconds: 120 }]
			}),
			item('elevation-talons-debout', {
				sets: 3,
				reps: 15,
				rest_seconds: 60,
				side: 'sans_objet'
			}),
			item('assis-debout-chaise', {
				sets: 2,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet'
			}),
			item('montees-escalier', {
				sets: 2,
				hold_seconds: 60,
				rest_seconds: 120,
				side: 'sans_objet',
				note: 'Avec la rampe.'
			})
		],
		red_flags:
			'Pied ou jambe brutalement froid, pâle, douloureux ou engourdi : URGENCE ; douleur au repos ou la nuit, plaie du pied qui ne guérit pas (avis médical rapide) ; douleur thoracique, essoufflement inhabituel, malaise à l’effort : URGENCE.',
		kine_notes:
			'Treat-Jacobson 2019 : la douleur de claudication modérée fait partie du programme (cycles effort / repos) ; le kiné explique jusqu’où aller et vérifie la tolérance cardiaque (souvent associée). Le programme supervisé donne les meilleurs résultats ; à domicile, il doit être structuré et suivi. Arrêt du tabac et traitement médical gérés par le médecin.',
		missing: 'Pas de fiche de marche sur tapis ni de vélo des bras.',
		sources: [REF.treatJacobson2019, REF.acsm2009],
		frequency: `${FREQ.cieza2021}`,
		for_whom: {
			profile:
				'Adulte avec une artériopathie des jambes et une claudication intermittente stable, suivi par un médecin.',
			phase: 'Programme de marche structuré sur au moins 12 semaines (Treat-Jacobson 2019).',
			entry: [
				'Diagnostic posé par le médecin, sans douleur de repos ni plaie.',
				'Tolérance cardiaque vérifiée par le médecin avant de commencer.'
			],
			not_covered: [
				'Ischémie critique (douleur de repos, plaie) ou après une revascularisation récente.',
				'Programme supervisé en centre, à préférer quand il est possible.'
			],
			refs: [1]
		}
	},
	{
		slug: 'apres-cancer',
		title: 'Après un cancer : endurance et renforcement modérés',
		condition:
			'Personne pendant ou après un traitement de cancer, avec l’accord de l’équipe soignante',
		category: 'chronique',
		summary:
			'Endurance d’intensité modérée et renforcement des grands groupes musculaires, au moins 3 fois par semaine, 30 minutes, pendant au moins 8 à 12 semaines : c’est le repère de la table ronde internationale de Campbell 2019 (moins de fatigue et d’anxiété, meilleure qualité de vie) ; l’OMS (Bull 2020) retient les mêmes repères que pour les autres adultes.',
		goal: 'Avoir moins de fatigue et retrouver de la force.',
		sessions_per_week: 3,
		duration_weeks: 12,
		items: [
			item('marche-rapide', {
				sets: 2,
				hold_seconds: 600,
				rest_seconds: 60,
				side: 'sans_objet',
				note: 'Les jours de grande fatigue, fais moins plutôt que rien.',
				stages: [{ week: 5, sets: 3, hold_seconds: 600, rest_seconds: 60 }]
			}),
			item('assis-debout-chaise', {
				sets: 2,
				reps: 10,
				rest_seconds: 90,
				side: 'sans_objet'
			}),
			item('pompes-mur-plus', { sets: 2, reps: 10, rest_seconds: 60, side: 'sans_objet' }),
			item('tirage-elastique-rowing', {
				sets: 2,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet',
				load: 'élastique léger au départ'
			}),
			item('pont-fessier', { sets: 2, reps: 10, rest_seconds: 60, side: 'sans_objet' }),
			item('equilibre-pieds-joints', {
				sets: 2,
				hold_seconds: 30,
				rest_seconds: 30,
				side: 'sans_objet',
				note: 'Près d’un appui (utile si les pieds sont engourdis après la chimiothérapie).'
			})
		],
		red_flags:
			'Fièvre (surtout pendant une chimiothérapie) ; douleur osseuse nouvelle ou qui augmente ; gonflement nouveau d’un bras ou d’une jambe ; essoufflement, douleur thoracique, malaise ; saignement inhabituel ; grande fatigue soudaine : arrêter et prévenir l’équipe soignante.',
		kine_notes:
			'Campbell 2019 : intensité modérée, progression selon la tolérance ; le renforcement progressif supervisé est possible en cas de lymphœdème du bras (surveiller le volume). Les consignes de l’équipe d’oncologie passent avant ce modèle (cathéter, stomie, métastases osseuses, valeurs sanguines).',
		missing:
			'Pas de fiche spécifique au lymphœdème ni à la mobilité de l’épaule après chirurgie du sein.',
		sources: [REF.campbell2019, REF.bull2020],
		frequency: `${FREQ.cieza2021}`,
		for_whom: {
			profile:
				'Adulte pendant ou après un traitement de cancer, autonome pour la marche, avec l’accord de l’équipe soignante.',
			phase: 'Au moins 8 à 12 semaines (Campbell 2019), à poursuivre ensuite.',
			entry: [
				'Accord de l’équipe soignante et consignes connues (os fragiles, cathéter, valeurs sanguines).',
				'Pas de fièvre ni d’infection en cours.'
			],
			not_covered: [
				'Rééducation spécifique après chirurgie (épaule, lymphœdème, stomie).',
				'Soins palliatifs ou grande fatigue au repos.'
			],
			refs: [1, 2]
		}
	},
	{
		slug: 'sclerose-en-plaques',
		title: 'Sclérose en plaques : endurance, force et équilibre',
		condition: 'Sclérose en plaques, marche possible avec ou sans aide',
		category: 'neurologie',
		summary:
			'Endurance (vélo ou marche), renforcement des jambes et du tronc, et équilibre, avec une progression lente adaptée à la fatigue. Les recommandations de Kalb 2020 conseillent l’exercice à tous les stades de la maladie, en avançant doucement ; l’OMS (Bull 2020) retient pour les personnes en situation de handicap les mêmes repères que pour les autres adultes.',
		goal: 'Garder ta marche, ta force et ton équilibre, en gérant ta fatigue.',
		sessions_per_week: 3,
		duration_weeks: 12,
		items: [
			item('velo-appartement', {
				sets: 2,
				hold_seconds: 300,
				rest_seconds: 120,
				side: 'sans_objet',
				stages: [{ week: 5, sets: 2, hold_seconds: 600, rest_seconds: 120 }]
			}),
			item('assis-debout-chaise', {
				sets: 2,
				reps: 8,
				rest_seconds: 90,
				side: 'sans_objet',
				stages: [{ week: 5, sets: 2, reps: 12, rest_seconds: 90 }]
			}),
			item('pont-fessier', { sets: 2, reps: 10, rest_seconds: 60, side: 'sans_objet' }),
			item('extension-genou-assis-elastique', { sets: 2, reps: 10, rest_seconds: 60 }),
			item('equilibre-pieds-en-tandem', {
				sets: 3,
				hold_seconds: 20,
				rest_seconds: 30,
				side: 'sans_objet',
				note: 'Près d’un appui.'
			}),
			item('marche-laterale-appui', {
				sets: 2,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet'
			})
		],
		red_flags:
			'Nouveaux symptômes ou aggravation qui durent plus de 24 heures (poussée possible : prévenir le neurologue) ; chute ; fièvre ou infection urinaire (les symptômes peuvent s’aggraver) ; douleur thoracique ou essoufflement inhabituel.',
		kine_notes:
			'Kalb 2020 : commencer bas et progresser lentement, selon le niveau de handicap. La chaleur peut aggraver les symptômes de façon passagère : pièce fraîche, boisson, séances fractionnées. Fatigue : préférer les séances le moment de la journée où elle est la plus faible.',
		missing: 'Pas de fiche de marche avec aide technique ni d’exercice dans l’eau.',
		sources: [REF.kalb2020, REF.bull2020],
		frequency: `${FREQ.cieza2021}`,
		for_whom: {
			profile:
				'Adulte avec une sclérose en plaques, qui marche avec ou sans aide technique, suivi par un neurologue.',
			phase: 'Hors poussée : programme de fond sur 12 semaines, à poursuivre.',
			entry: [
				'Pas de poussée en cours.',
				'Risque de chute évalué par le kiné ; équilibre près d’un appui.'
			],
			not_covered: [
				'Personne qui ne marche plus : programme assis ou au lit à construire en séance.',
				'Troubles de la déglutition, vésico-sphinctériens ou cognitifs : autres prises en charge.'
			],
			refs: [1, 2]
		}
	}
];
