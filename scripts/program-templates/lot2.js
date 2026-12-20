// @ts-check
/**
 * Programmes modèles, lot 2 (18/12/2026) : rachis, hanche, épaule.
 * Contenu clinique « à valider » par Nathan ; sources = scripts/exercises/refs.js (vérifiées).
 */
import { REF } from '../exercises/refs.js';
import { FREQ } from './frequency.js';
import { item } from './helpers.js';

const BACK_RED_FLAGS =
	'Drapeaux rouges (HAS 2019) : syndrome de la queue de cheval (troubles urinaires ou anaux, anesthésie en selle : URGENCE), déficit moteur progressif, fièvre, altération de l’état général ou perte de poids inexpliquée, antécédent de cancer, douleur non mécanique (nocturne, permanente), traumatisme important, ostéoporose ou corticothérapie au long cours. Drapeaux jaunes : peur du mouvement, catastrophisme, retentissement au travail.';

/** @type {import('./helpers.js').TemplateInput[]} */
export const LOT2 = [
	{
		slug: 'lombalgie-chronique',
		title: 'Lombalgie chronique : renforcement progressif et activité',
		condition: 'Lombalgie commune chronique (plus de 3 mois), sans drapeau rouge',
		category: 'rachis',
		summary:
			'Renforcement progressif du tronc, des fessiers et des jambes, gestes du quotidien (ramasser, s’accroupir) et activité physique régulière. Dans la lombalgie chronique, l’exercice thérapeutique est recommandé en première intention (HAS 2019, APTA 2021) ; la fiche HAS 2024 insiste sur une activité physique progressive et durable.',
		goal: 'Être plus fort et plus endurant au quotidien, malgré la douleur.',
		sessions_per_week: 3,
		duration_weeks: 8,
		items: [
			item('pont-fessier', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 15 }]
			}),
			item('gainage-ventral-genoux', {
				sets: 3,
				hold_seconds: 30,
				rest_seconds: 45,
				side: 'sans_objet',
				stages: [{ week: 3, sets: 3, hold_seconds: 45 }]
			}),
			item('gainage-lateral-genoux', {
				sets: 2,
				hold_seconds: 20,
				rest_seconds: 45,
				stages: [{ week: 4, sets: 3, hold_seconds: 30 }]
			}),
			item('insecte-mort-dead-bug', { sets: 3, reps: 8, rest_seconds: 45, side: 'sans_objet' }),
			item('superman-alterne-ventre', { sets: 2, reps: 10, rest_seconds: 45, side: 'sans_objet' }),
			item('squat-poids-du-corps', {
				sets: 3,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 12 }]
			}),
			item('souleve-de-terre-jambes-tendues-poids', {
				sets: 3,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet',
				load: 'charge légère',
				stages: [{ week: 5, sets: 3, reps: 12 }]
			}),
			item('marche-rapide', {
				sets: 2,
				hold_seconds: 600,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, hold_seconds: 600 }]
			})
		],
		red_flags: BACK_RED_FLAGS,
		kine_notes:
			'Approche progressive : augmenter une seule chose à la fois (répétitions, maintien, charge) quand la séance précédente est bien tolérée. Expliquer que la douleur chronique ne reflète pas une lésion qui s’aggrave. La charge du « ramasser un poids » est à fixer en séance. Associer un objectif d’activité au quotidien (réglage « activité » du programme).',
		missing: 'Pas de fiche de vélo, de natation ni de marche nordique.',
		sources: [REF.hasLcc2024, REF.hasLombalgie2019, REF.george2021, REF.acsm2009],
		frequency: `${FREQ.cieza2021} ${FREQ.hasLombalgieMs}`
	},
	{
		slug: 'cervicalgie',
		title: 'Cervicalgie : muscles profonds du cou et omoplates',
		condition: 'Douleur cervicale commune (subaiguë ou chronique), sans drapeau rouge',
		category: 'rachis',
		summary:
			'Renforcement des muscles profonds du cou et des muscles des omoplates, mobilité du cou et du haut du dos, étirements doux. Le guide APTA 2017 recommande, pour la cervicalgie chronique, l’exercice de renforcement et d’endurance du cou et de la ceinture scapulaire, associé à la mobilisation du rachis thoracique.',
		goal: 'Tourner la tête et tenir les positions du quotidien (écran, conduite) avec moins de douleur.',
		sessions_per_week: 4,
		duration_weeks: 6,
		items: [
			item('flechisseurs-profonds-cou-couche', {
				sets: 3,
				reps: 10,
				hold_seconds: 10,
				rest_seconds: 30,
				side: 'sans_objet'
			}),
			item('rentree-menton', {
				sets: 3,
				reps: 10,
				hold_seconds: 5,
				rest_seconds: 30,
				side: 'sans_objet'
			}),
			item('rotation-cou-active', { sets: 2, reps: 10, rest_seconds: 20, side: 'sans_objet' }),
			item('isometrique-cou-lateral', { sets: 2, reps: 5, hold_seconds: 5, rest_seconds: 30 }),
			item('serrage-omoplates-assis', {
				sets: 3,
				reps: 10,
				hold_seconds: 5,
				rest_seconds: 30,
				side: 'sans_objet'
			}),
			item('tirage-elastique-rowing', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				side: 'sans_objet',
				stages: [{ week: 3, sets: 3, reps: 15 }]
			}),
			item('rotation-thoracique-assis', {
				sets: 2,
				reps: 10,
				rest_seconds: 20,
				side: 'sans_objet'
			}),
			item('etirement-trapeze-superieur', { sets: 3, hold_seconds: 30, rest_seconds: 15 })
		],
		red_flags:
			'Signes de myélopathie (troubles de la marche, maladresse ou fourmillements des deux mains) ; signes évoquant une atteinte artérielle cervicale (vertiges, troubles de la vue, de la parole ou de la déglutition, céphalée brutale inhabituelle) : URGENCE ; traumatisme récent (règles canadiennes du rachis cervical) ; fièvre, antécédent de cancer, perte de poids, déficit neurologique d’un bras.',
		kine_notes:
			'Le hochement de tête couché doit rester un petit mouvement sans pousser avec les muscles superficiels (Jull 2002). Paliers proposés à la semaine 3. Conseils de posture de travail à donner en séance (pas de fiche).',
		missing: '',
		sources: [REF.blanpied2017, REF.jull2002, REF.cools2007, REF.acsm2009],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'coxarthrose',
		title: 'Arthrose de hanche : force et mobilité',
		condition: 'Coxarthrose symptomatique (arthrose de la hanche)',
		category: 'membre_inferieur',
		summary:
			'Renforcement des fessiers et des cuisses, mobilité douce de la hanche, travail fonctionnel et marche. Les guides APTA (2017, révisé en 2025) et ACR 2019 recommandent l’exercice (renforcement, mobilité, endurance) dans l’arthrose de hanche.',
		goal: 'Marcher plus longtemps, se lever et s’habiller avec moins de douleur.',
		sessions_per_week: 3,
		duration_weeks: 12,
		items: [
			item('pont-fessier', {
				sets: 3,
				reps: 10,
				rest_seconds: 45,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 15 }]
			}),
			item('abduction-hanche-couche-cote', {
				sets: 3,
				reps: 10,
				rest_seconds: 45,
				stages: [{ week: 4, sets: 3, reps: 15 }]
			}),
			item('clam-coquillage', { sets: 2, reps: 12, rest_seconds: 45 }),
			item('extension-hanche-debout', { sets: 2, reps: 10, rest_seconds: 45 }),
			item('assis-debout-chaise', {
				sets: 3,
				reps: 8,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 12 }]
			}),
			item('rotations-hanche-couche-essuie-glace', {
				sets: 2,
				reps: 10,
				rest_seconds: 20,
				side: 'sans_objet'
			}),
			item('marche-rapide', {
				sets: 1,
				hold_seconds: 600,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 2, hold_seconds: 600 }]
			}),
			item('velo-appartement', {
				sets: 1,
				hold_seconds: 600,
				side: 'sans_objet',
				note: 'Autre choix que la marche active : le kiné garde l’un ou l’autre, ou alterne.',
				stages: [{ week: 4, sets: 2, hold_seconds: 600, rest_seconds: 120 }]
			})
		],
		red_flags:
			'Douleur de l’aine brutale, nocturne ou au repos (ostéonécrose, fracture de fatigue, chute récente : radiographie) ; fièvre ; douleur d’origine lombaire ou abdominale à éliminer ; mollet douloureux et gonflé. Une boiterie qui s’aggrave vite justifie un avis médical.',
		kine_notes:
			'La douleur pendant l’exercice doit rester tolérable et revenir à son niveau habituel dans la journée (règle à expliquer par le kiné). Ajouter un élastique (« coquillage avec élastique », « écarté de la jambe debout avec élastique ») quand 3 × 15 est facile. Suivi : lever de chaise 30 s, test de marche de 6 min.',
		missing: 'Pas de fiche d’aquagym.',
		sources: [REF.koc2025, REF.cibulka2017, REF.kolasinski2020, REF.acsm2009],
		frequency: `${FREQ.cieza2021} ${FREQ.drees2023}`
	},
	{
		slug: 'prothese-totale-hanche',
		title: 'Prothèse totale de hanche : retour à domicile',
		condition: 'Après prothèse totale de hanche (PTH), phase de retour à domicile',
		category: 'post_operatoire',
		summary:
			'Réveiller les muscles de la hanche et de la cuisse, retrouver l’assis-debout, l’équilibre et la marche, dans le respect des consignes du chirurgien. Le NICE (NG157, 2020) recommande une rééducation après PTH, autonome ou supervisée, avec des exercices remis au patient.',
		goal: 'Marcher sans canne et reprendre les gestes du quotidien en sécurité.',
		sessions_per_week: 5,
		duration_weeks: 8,
		items: [
			item('contraction-statique-quadriceps', {
				sets: 3,
				reps: 10,
				hold_seconds: 5,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('glissement-talon', { sets: 2, reps: 10, rest_seconds: 30, side: 'a_choisir' }),
			item('abduction-hanche-debout', {
				sets: 2,
				reps: 10,
				rest_seconds: 45,
				side: 'a_choisir',
				stages: [{ week: 3, sets: 3, reps: 12 }]
			}),
			item('extension-hanche-debout', {
				sets: 2,
				reps: 10,
				rest_seconds: 45,
				side: 'a_choisir',
				stages: [{ week: 3, sets: 3, reps: 12 }]
			}),
			item('pont-fessier', {
				sets: 2,
				reps: 10,
				rest_seconds: 45,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 12 }]
			}),
			item('assis-debout-chaise', {
				sets: 2,
				reps: 8,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 10 }]
			}),
			item('elevation-talons-debout', { sets: 2, reps: 12, rest_seconds: 45, side: 'sans_objet' }),
			item('equilibre-pieds-en-tandem', {
				sets: 3,
				hold_seconds: 20,
				rest_seconds: 30,
				side: 'sans_objet',
				stages: [{ week: 5, sets: 3, hold_seconds: 30 }]
			}),
			item('marche-rapide', {
				sets: 1,
				hold_seconds: 600,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 2, hold_seconds: 600 }]
			})
		],
		red_flags:
			'Luxation de la prothèse (douleur brutale, jambe raccourcie ou tournée, appui impossible : URGENCE) ; signes d’infection (cicatrice rouge, chaude, qui coule, fièvre) ; mollet douloureux ou gonflé (thrombose) ; essoufflement brutal ou douleur dans la poitrine (embolie : URGENCE). Les précautions de mouvement dépendent de la voie d’abord : celles du chirurgien priment sur ce modèle.',
		kine_notes:
			'Vérifier avant la copie : appui autorisé, amplitudes interdites (flexion au-delà de 90°, rotation, croisement des jambes selon la voie d’abord). Le glissement du talon et le pont se font dans ces limites. Le travail d’équilibre suppose un appui complet. Suivi : Timed Up and Go, lever de chaise 30 s.',
		missing:
			'Pas de fiche de montée et descente d’escalier avec canne ni de transferts (lit, voiture).',
		sources: [REF.nice2020, REF.acsm2009],
		frequency: `${FREQ.hasRefsPthPtg} ${FREQ.drees2023}`
	},
	{
		slug: 'epaule-douloureuse',
		title: 'Épaule douloureuse (coiffe des rotateurs) sans chirurgie',
		condition:
			'Douleur d’épaule d’origine sous-acromiale ou de la coiffe des rotateurs, non opérée, sans rupture traumatique',
		category: 'membre_superieur',
		summary:
			'Renforcement progressif de la coiffe des rotateurs et des muscles des omoplates, avec mobilité et étirement de l’arrière de l’épaule. Le guide néerlandais 2014 recommande le traitement non chirurgical, fondé sur l’exercice, en première intention ; les études EMG (Reinold 2004, Escamilla 2009) guident le choix des exercices.',
		goal: 'Lever le bras et porter des objets avec moins de douleur.',
		sessions_per_week: 3,
		duration_weeks: 12,
		items: [
			item('pendulaire-epaule', { sets: 2, reps: 20, rest_seconds: 20, side: 'a_choisir' }),
			item('rotation-externe-couche-cote', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				side: 'a_choisir'
			}),
			item('rotation-externe-epaule-elastique', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				side: 'a_choisir',
				stages: [{ week: 4, sets: 3, reps: 15 }]
			}),
			item('elevation-plan-omoplate-pouce-haut', {
				sets: 3,
				reps: 10,
				rest_seconds: 45,
				side: 'a_choisir',
				stages: [{ week: 6, sets: 3, reps: 12 }]
			}),
			item('tirage-elastique-rowing', { sets: 3, reps: 12, rest_seconds: 45, side: 'sans_objet' }),
			item('pompes-mur-plus', { sets: 2, reps: 10, rest_seconds: 45, side: 'sans_objet' }),
			item('etirement-bras-croise', {
				sets: 3,
				hold_seconds: 30,
				rest_seconds: 15,
				side: 'a_choisir'
			})
		],
		red_flags:
			'Traumatisme avec perte brutale de force pour lever le bras (rupture aiguë de la coiffe : avis chirurgical rapide) ; épaule bloquée, surtout en rotation externe (capsulite, luxation) ; fièvre ; douleur à l’effort sans lien avec le bras, essoufflement, sueurs (origine cardiaque : URGENCE) ; masse, perte de poids, antécédent de cancer ; déficit neurologique du bras.',
		kine_notes:
			'Les exercices se font dans une amplitude où la douleur reste tolérable ; la charge (couleur d’élastique, petit poids) est fixée en séance. Ajouter la « rotation externe bras à l’horizontale » ou les « bras en Y sur le ventre » quand le patient progresse. Évaluer l’effet à 6 et 12 semaines.',
		missing: '',
		sources: [REF.diercks2014, REF.reinold2004, REF.escamilla2009, REF.cools2007, REF.acsm2009],
		frequency: `${FREQ.cieza2021} ${FREQ.hasRefsPthPtg}`
	}
];
