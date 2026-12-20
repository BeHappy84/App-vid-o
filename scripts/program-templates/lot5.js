// @ts-check
/**
 * Programmes modèles, lot 5 (18/12/2026) : réentraînement à l'effort et neurologie.
 * Contenu clinique « à valider » par Nathan ; sources = scripts/exercises/refs.js (vérifiées).
 * Les seuils (effort, FC, essoufflement, saturation) ne sont JAMAIS dans un modèle : le kiné
 * les fixe dans le programme pour chaque patient (règle 3).
 */
import { REF } from '../exercises/refs.js';
import { FREQ } from './frequency.js';
import { item } from './helpers.js';

const EFFORT_NOTE =
	'Après la copie, régler dans le programme le suivi de l’effort : effort perçu (Borg), fréquence cardiaque, essoufflement et saturation si le patient a un oxymètre, avec les seuils d’alerte fixés par le kiné ou l’équipe de réadaptation. Le modèle n’en propose aucun.';

/** @type {import('./helpers.js').TemplateInput[]} */
export const LOT5 = [
	{
		slug: 'bpco-domicile',
		title: 'BPCO : réhabilitation respiratoire à domicile',
		condition: 'BPCO stable, après bilan (épreuve d’effort) et en lien avec le pneumologue',
		category: 'cardio_respiratoire',
		summary:
			'Réentraînement à l’endurance (marche), renforcement des jambes et des bras, techniques de respiration et de désencombrement. La déclaration ATS/ERS 2013 et la HAS (2014, 2019) placent la réhabilitation respiratoire, réentraînement à l’effort compris, au cœur du parcours de la BPCO ; elle peut se poursuivre à domicile.',
		goal: 'Marcher plus longtemps et faire les gestes du quotidien avec moins d’essoufflement.',
		sessions_per_week: 5,
		duration_weeks: 8,
		items: [
			item('respiration-levres-pincees', {
				sets: 2,
				reps: 10,
				rest_seconds: 30,
				side: 'sans_objet'
			}),
			item('marche-avec-respiration-controlee', {
				sets: 2,
				hold_seconds: 600,
				rest_seconds: 120,
				side: 'sans_objet',
				stages: [
					{ week: 3, sets: 3, hold_seconds: 600, rest_seconds: 120 },
					{ week: 6, sets: 3, hold_seconds: 600, rest_seconds: 60 }
				]
			}),
			item('assis-debout-chaise', {
				sets: 2,
				reps: 8,
				rest_seconds: 90,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 10, rest_seconds: 90 }]
			}),
			item('extension-genou-assis-elastique', {
				sets: 2,
				reps: 10,
				rest_seconds: 60,
				stages: [{ week: 4, sets: 3, reps: 12, rest_seconds: 60 }]
			}),
			item('elevation-frontale-bras', { sets: 2, reps: 10, rest_seconds: 60, side: 'sans_objet' }),
			item('tirage-elastique-rowing', { sets: 2, reps: 10, rest_seconds: 60, side: 'sans_objet' }),
			item('expiration-forcee-huff', { sets: 2, reps: 3, rest_seconds: 60, side: 'sans_objet' }),
			item('position-de-recuperation-essoufflement', {
				sets: 1,
				hold_seconds: 60,
				side: 'sans_objet'
			}),
			item('velo-appartement', {
				sets: 2,
				hold_seconds: 600,
				rest_seconds: 120,
				side: 'sans_objet',
				note: 'Autre choix que la marche : le kiné garde l’un ou l’autre, ou alterne.'
			})
		],
		red_flags:
			'Exacerbation : essoufflement inhabituel au repos, crachats plus abondants ou qui changent de couleur, fièvre (arrêter l’exercice et prévenir le médecin) ; douleur dans la poitrine, malaise, palpitations (URGENCE) ; saturation sous le seuil fixé par l’équipe ; œdème des jambes qui apparaît ; confusion ou somnolence inhabituelle.',
		kine_notes: `${EFFORT_NOTE} L’oxygène, s’il est prescrit, est utilisé pendant l’effort selon la prescription médicale. Intensité : essoufflement « modéré à fort » acceptable, sans dépasser ce que le patient peut tenir en parlant par phrases courtes (à ajuster par le kiné). Le désencombrement est à garder si le patient est encombré, sinon à retirer.`,
		missing: 'Pas de fiche de travail des muscles inspiratoires (matériel spécifique).',
		sources: [REF.spruit2013, REF.hasRehabResp2014, REF.hasBpco2019],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'readaptation-cardiaque-entretien',
		title: 'Maladie coronaire : entretien à domicile après la réadaptation',
		condition:
			'Maladie coronaire stable (après infarctus, angioplastie ou pontage), à la sortie d’un programme de réadaptation cardiaque',
		category: 'cardio_respiratoire',
		summary:
			'Garder les acquis de la réadaptation : endurance quotidienne (marche), renforcement des grands groupes musculaires 2 à 3 fois par semaine, à l’intensité définie par l’épreuve d’effort. La position de l’EAPC 2021 recommande l’entraînement aérobie complété par le renforcement et la poursuite de l’activité physique sur le long terme.',
		goal: 'Garder l’habitude de bouger chaque jour, sans perdre ce qui a été gagné.',
		sessions_per_week: 3,
		duration_weeks: 12,
		items: [
			item('marche-rapide', {
				sets: 3,
				hold_seconds: 600,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 4, hold_seconds: 600, rest_seconds: 60 }]
			}),
			item('assis-debout-chaise', { sets: 2, reps: 12, rest_seconds: 60, side: 'sans_objet' }),
			item('squat-poids-du-corps', {
				sets: 2,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 12, rest_seconds: 60 }]
			}),
			item('pont-fessier', { sets: 2, reps: 12, rest_seconds: 60, side: 'sans_objet' }),
			item('tirage-elastique-rowing', {
				sets: 2,
				reps: 12,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 12, rest_seconds: 60 }]
			}),
			item('pompes-mur-plus', { sets: 2, reps: 10, rest_seconds: 60, side: 'sans_objet' }),
			item('elevation-talons-debout', { sets: 2, reps: 15, rest_seconds: 45, side: 'sans_objet' }),
			item('velo-appartement', {
				sets: 2,
				hold_seconds: 600,
				rest_seconds: 120,
				side: 'sans_objet',
				note: 'Autre choix que la marche active : le kiné garde l’un ou l’autre, ou alterne.'
			})
		],
		red_flags:
			'Douleur ou serrement dans la poitrine, la mâchoire ou le bras, malaise, essoufflement anormal, palpitations ou sensation de cœur irrégulier : ARRÊTER et appeler le 15 si cela ne cède pas au repos ou à la trinitrine prescrite. Vertiges, sueurs froides, fatigue inhabituelle les jours suivants : prévenir le médecin avant de reprendre.',
		kine_notes: `${EFFORT_NOTE} L’intensité de la marche se règle sur l’épreuve d’effort (fréquence cardiaque cible donnée par le cardiologue) ou sur l’effort perçu. Échauffement et retour au calme de quelques minutes autour de chaque séance. Pas de blocage de la respiration pendant le renforcement.`,
		missing: 'Pas de fiche d’échauffement guidé.',
		sources: [REF.ambrosetti2021, REF.garber2011, REF.bull2020],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'insuffisance-cardiaque-stable',
		title: 'Insuffisance cardiaque stable : réentraînement doux',
		condition:
			'Insuffisance cardiaque chronique stable, avec accord du cardiologue (idéalement après une réadaptation encadrée)',
		category: 'cardio_respiratoire',
		summary:
			'Endurance à intensité modérée par fractions courtes (marche), renforcement léger des jambes et des bras, avec une surveillance quotidienne des signes de décompensation. La position de l’EAPC 2021 recommande l’entraînement physique dans l’insuffisance cardiaque stable, en commençant bas et en progressant lentement.',
		goal: 'Être moins fatigué et moins essoufflé dans les activités de tous les jours.',
		sessions_per_week: 5,
		duration_weeks: 12,
		items: [
			item('marche-avec-respiration-controlee', {
				sets: 2,
				hold_seconds: 300,
				rest_seconds: 120,
				side: 'sans_objet',
				stages: [
					{ week: 3, sets: 3, hold_seconds: 300, rest_seconds: 120 },
					{ week: 6, sets: 3, hold_seconds: 480, rest_seconds: 120 }
				]
			}),
			item('assis-debout-chaise', { sets: 2, reps: 8, rest_seconds: 90, side: 'sans_objet' }),
			item('extension-genou-assis-elastique', { sets: 2, reps: 10, rest_seconds: 60 }),
			item('elevation-talons-debout', { sets: 2, reps: 10, rest_seconds: 60, side: 'sans_objet' }),
			item('tirage-elastique-rowing', { sets: 2, reps: 10, rest_seconds: 60, side: 'sans_objet' }),
			item('respiration-abdominale', { sets: 1, reps: 10, rest_seconds: 30, side: 'sans_objet' }),
			item('velo-appartement', {
				sets: 2,
				hold_seconds: 300,
				rest_seconds: 120,
				side: 'sans_objet',
				note: 'Autre choix que la marche : le kiné garde l’un ou l’autre, ou alterne.',
				stages: [{ week: 6, sets: 2, hold_seconds: 600, rest_seconds: 120 }]
			})
		],
		red_flags:
			'Prise de poids rapide (par exemple plus de 2 kg en 3 jours), chevilles qui gonflent, essoufflement en position couchée ou la nuit, toux nocturne (décompensation : ne pas faire la séance et prévenir le médecin) ; douleur dans la poitrine, malaise, palpitations, syncope (URGENCE) ; fatigue anormale qui dure le lendemain d’une séance.',
		kine_notes: `${EFFORT_NOTE} Intensité de départ basse, progression d’abord par la durée puis par le nombre de fractions. Le suivi du poids reste fait par le patient selon les consignes du médecin. Avec un défibrillateur implanté, la fréquence de déclenchement est à connaître.`,
		missing: 'Pas de fiche de pesée quotidienne.',
		sources: [REF.ambrosetti2021, REF.bull2020, REF.acsm2009],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'avc-phase-chronique',
		title: 'AVC (plus de 6 mois) : équilibre, lever et marche',
		condition: 'Hémiparésie après un AVC, phase chronique (au-delà de 6 mois), marche possible',
		category: 'neurologie',
		summary:
			'Travail de l’équilibre et du report du poids sur le côté atteint, renforcement fonctionnel (lever de chaise, marche, pont), marche quotidienne. La recommandation HAS 2022 sur la phase chronique de l’AVC recommande de poursuivre la rééducation motrice (posture, équilibre, marche) et l’activité physique aérobie.',
		goal: 'Se lever, marcher et faire demi-tour avec plus d’assurance, en sécurité à la maison.',
		sessions_per_week: 5,
		duration_weeks: 12,
		items: [
			item('transfert-poids-debout', { sets: 2, reps: 10, rest_seconds: 30, side: 'sans_objet' }),
			item('assis-debout-chaise', {
				sets: 3,
				reps: 8,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 10 }]
			}),
			item('pont-fessier', { sets: 2, reps: 10, rest_seconds: 45, side: 'sans_objet' }),
			item('montee-marche-avant', {
				sets: 2,
				reps: 8,
				rest_seconds: 60,
				side: 'a_choisir',
				stages: [{ week: 6, sets: 3, reps: 10 }]
			}),
			item('marche-laterale-appui', { sets: 2, reps: 10, rest_seconds: 45, side: 'sans_objet' }),
			item('portee-avant-debout', { sets: 2, reps: 8, rest_seconds: 45, side: 'sans_objet' }),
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
				stages: [{ week: 4, sets: 2, hold_seconds: 600, rest_seconds: 120 }]
			})
		],
		red_flags:
			'Nouveau déficit brutal : visage qui tombe, bras ou jambe qui faiblit, trouble de la parole ou de la vue, mal de tête brutal (récidive d’AVC : appeler le 15 immédiatement) ; douleur dans la poitrine, malaise ; chute avec douleur de hanche ou de poignet ; épaule du côté atteint très douloureuse ou gonflée.',
		kine_notes:
			'Le côté « à choisir » de la montée de marche est le côté atteint (jambe qui monte en premier selon la consigne du kiné). Tous les exercices debout se font près d’un appui stable, avec une personne présente si l’équilibre est précaire. Associer l’aidant (HAS 2022). La spasticité, l’orthèse et l’aide technique restent réglées en séance.',
		missing:
			'Pas de fiche de travail du membre supérieur atteint (contrainte induite, motricité fine) ni de double tâche.',
		sources: [REF.hasAvc2022, REF.garber2011, REF.sherrington2019],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'parkinson',
		title: 'Maladie de Parkinson : grands mouvements, équilibre, force',
		condition: 'Maladie de Parkinson idiopathique, stades légers à modérés, marche autonome',
		category: 'neurologie',
		summary:
			'Marche à grands pas avec repères, demi-tours décomposés, renforcement des jambes, équilibre et mobilité du tronc, activité aérobie régulière. Le guide APTA 2022 recommande avec un niveau de preuve élevé l’entraînement aérobie, le renforcement, l’équilibre et l’utilisation de repères externes (rythme, consignes) pour la marche.',
		goal: 'Garder une marche ample, se retourner et se relever sans chuter.',
		sessions_per_week: 4,
		duration_weeks: 12,
		items: [
			item('marche-rapide', {
				sets: 2,
				hold_seconds: 600,
				rest_seconds: 120,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, hold_seconds: 600, rest_seconds: 120 }]
			}),
			item('marche-sur-place-genoux-hauts', {
				sets: 2,
				hold_seconds: 30,
				rest_seconds: 30,
				side: 'sans_objet'
			}),
			item('demi-tour-sur-place', { sets: 2, reps: 6, rest_seconds: 30, side: 'sans_objet' }),
			item('assis-debout-chaise', {
				sets: 3,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 12 }]
			}),
			item('squat-poids-du-corps', { sets: 2, reps: 10, rest_seconds: 60, side: 'sans_objet' }),
			item('portee-avant-debout', { sets: 2, reps: 8, rest_seconds: 30, side: 'sans_objet' }),
			item('equilibre-pieds-en-tandem', {
				sets: 3,
				hold_seconds: 20,
				rest_seconds: 30,
				side: 'sans_objet',
				stages: [{ week: 6, sets: 3, hold_seconds: 30 }]
			}),
			item('rotation-thoracique-assis', {
				sets: 2,
				reps: 10,
				rest_seconds: 20,
				side: 'sans_objet'
			}),
			item('marche-double-tache', {
				sets: 2,
				hold_seconds: 120,
				rest_seconds: 60,
				side: 'sans_objet',
				note: 'Tâche choisie et montrée en séance ; près d’un appui au début.'
			})
		],
		red_flags:
			'Chutes qui se répètent ou blocages (freezing) de plus en plus fréquents (réévaluation) ; malaise ou chute de tension en se levant ; hallucinations ou confusion nouvelles ; fièvre ; troubles de la déglutition (fausses routes) ; nouveau déficit brutal (URGENCE).',
		kine_notes:
			'Faire les séances pendant les périodes « on » (traitement efficace). Repères externes à montrer en séance : compter, métronome ou musique, lignes au sol, consigne « grands pas ». Exercices debout près d’un appui. Le « se relever du sol » peut être ajouté par le kiné si le patient a déjà chuté.',
		missing: 'Pas de fiche de marche avec métronome.',
		sources: [REF.osborne2022, REF.strouwen2017, REF.bull2020],
		frequency: `${FREQ.cieza2021}`
	}
];
