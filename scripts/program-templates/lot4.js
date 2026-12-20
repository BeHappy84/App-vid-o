// @ts-check
/**
 * Programmes modèles, lot 4 (18/12/2026) : épaule raide ou opérée, genou opéré, main et poignet.
 * Contenu clinique « à valider » par Nathan ; sources = scripts/exercises/refs.js (vérifiées).
 */
import { REF } from '../exercises/refs.js';
import { FREQ } from './frequency.js';
import { item } from './helpers.js';

/** @type {import('./helpers.js').TemplateInput[]} */
export const LOT4 = [
	{
		slug: 'capsulite-retractile',
		title: 'Capsulite rétractile : mobilité de l’épaule au quotidien',
		condition: 'Capsulite rétractile (épaule gelée), phase douloureuse ou raide',
		category: 'membre_superieur',
		summary:
			'Exercices de mobilité quotidiens, doux et répétés, dont l’intensité suit la sensibilité de l’épaule, et explication de l’évolution naturelle (longue mais favorable le plus souvent). Le guide APTA 2013 recommande l’éducation du patient et des exercices d’étirement adaptés au niveau d’irritabilité.',
		goal: 'Retrouver peu à peu les gestes du quotidien (s’habiller, se coiffer, attraper en hauteur).',
		sessions_per_week: 7,
		duration_weeks: 12,
		items: [
			item('pendulaire-epaule', { sets: 2, reps: 20, rest_seconds: 20, side: 'a_choisir' }),
			item('glissement-table-epaule', { sets: 2, reps: 10, rest_seconds: 20, side: 'a_choisir' }),
			item('flexion-epaule-baton-couche', {
				sets: 2,
				reps: 10,
				rest_seconds: 20,
				side: 'a_choisir'
			}),
			item('rotation-externe-baton', { sets: 2, reps: 10, rest_seconds: 20, side: 'a_choisir' }),
			item('marche-des-doigts-mur', { sets: 2, reps: 8, rest_seconds: 20, side: 'a_choisir' }),
			item('rotation-interne-serviette-dos', {
				sets: 2,
				reps: 8,
				rest_seconds: 20,
				side: 'a_choisir',
				stages: [{ week: 4, sets: 3, reps: 10 }]
			}),
			item('etirement-bras-croise', {
				sets: 3,
				hold_seconds: 30,
				rest_seconds: 15,
				side: 'a_choisir'
			})
		],
		red_flags:
			'Traumatisme ou chute récente (luxation, fracture) ; perte brutale de force sans raideur (rupture de coiffe) ; fièvre, épaule chaude ; douleur d’effort avec essoufflement ou sueurs (origine cardiaque : URGENCE) ; perte de poids, antécédent de cancer, douleur de l’apex pulmonaire chez un fumeur.',
		kine_notes:
			'Kelley 2013 : en phase très irritable, mouvements courts et peu intenses, sans douleur qui persiste après l’exercice ; en phase moins irritable, étirements plus longs et plus intenses. Le kiné ajuste séries et maintien selon cette irritabilité. Penser au dépistage du diabète et des troubles thyroïdiens par le médecin si non fait.',
		missing: '',
		sources: [REF.kelley2013, REF.long2010, REF.garber2011],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'coiffe-operee',
		title: 'Réparation de la coiffe des rotateurs : phase de mobilisation',
		condition:
			'Après réparation chirurgicale de la coiffe des rotateurs, à la levée de l’immobilisation (selon le chirurgien)',
		category: 'post_operatoire',
		summary:
			'Récupérer la mobilité passive puis active-aidée de l’épaule et le contrôle des omoplates, sans renforcement contre résistance tant que le chirurgien ne l’autorise pas. La HAS (2008) décrit le suivi en rééducation après réparation de la coiffe ; les exercices pendulaires et aidés sont ceux qui sollicitent le moins la coiffe (Long 2010).',
		goal: 'Lever le bras pour les gestes simples du quotidien, sans forcer sur la réparation.',
		sessions_per_week: 7,
		duration_weeks: 8,
		items: [
			item('pendulaire-epaule', { sets: 3, reps: 20, rest_seconds: 20, side: 'a_choisir' }),
			item('glissement-table-epaule', { sets: 2, reps: 10, rest_seconds: 20, side: 'a_choisir' }),
			item('flexion-epaule-baton-couche', {
				sets: 2,
				reps: 10,
				rest_seconds: 20,
				side: 'a_choisir'
			}),
			item('rotation-externe-baton', { sets: 2, reps: 10, rest_seconds: 20, side: 'a_choisir' }),
			item('serrage-omoplates-assis', {
				sets: 2,
				reps: 10,
				hold_seconds: 5,
				rest_seconds: 20,
				side: 'sans_objet'
			}),
			item('marche-des-doigts-mur', {
				sets: 2,
				reps: 8,
				rest_seconds: 20,
				side: 'a_choisir',
				stages: [{ week: 4, sets: 3, reps: 10 }]
			})
		],
		red_flags:
			'Signes d’infection (cicatrice rouge, chaude, qui coule, fièvre) ; douleur qui augmente nettement, perte soudaine du mouvement actif après un effort ou une chute (rupture de la réparation : avis chirurgical) ; bras gonflé, douloureux (thrombose) ; fourmillements ou faiblesse de la main.',
		kine_notes:
			'Les délais et amplitudes autorisés dépendent du chirurgien (taille de la rupture, qualité du tendon, technique) : vérifier son protocole avant la copie. Le renforcement (« rotation externe couché sur le côté », « avec élastique ») est à ajouter par le kiné seulement après accord du chirurgien, souvent vers 12 semaines. Pas de port de charge avec le bras opéré pendant cette phase.',
		missing: '',
		sources: [REF.hasCoiffe2008, REF.long2010, REF.reinold2004],
		frequency: `${FREQ.hasRefsMs} ${FREQ.hasRefsPthPtg}`
	},
	{
		slug: 'meniscectomie',
		title: 'Après méniscectomie partielle : genou mobile et fort',
		condition: 'Après méniscectomie partielle sous arthroscopie',
		category: 'post_operatoire',
		summary:
			'Récupérer l’extension et la flexion, réveiller le quadriceps, puis renforcer en charge et travailler l’équilibre. Le guide APTA 2018 (lésions du ménisque et du cartilage) recommande, après méniscectomie, des exercices de mobilité précoces et un renforcement progressif du quadriceps et des ischio-jambiers, avec un programme à domicile.',
		goal: 'Marcher normalement, monter les escaliers et reprendre ses activités en quelques semaines.',
		sessions_per_week: 5,
		duration_weeks: 6,
		items: [
			item('contraction-statique-quadriceps', {
				sets: 3,
				reps: 10,
				hold_seconds: 5,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('flexion-extension-genou-assis', {
				sets: 2,
				reps: 15,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('elevation-jambe-tendue', { sets: 3, reps: 10, rest_seconds: 45, side: 'a_choisir' }),
			item('extension-genou-assis-elastique', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				side: 'a_choisir',
				stages: [{ week: 3, sets: 3, reps: 15 }]
			}),
			item('pont-fessier', { sets: 3, reps: 12, rest_seconds: 45, side: 'sans_objet' }),
			item('mini-squat-appui-chaise', {
				sets: 3,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 3, sets: 3, reps: 15 }]
			}),
			item('montee-marche-avant', {
				sets: 2,
				reps: 10,
				rest_seconds: 60,
				side: 'a_choisir',
				stages: [{ week: 4, sets: 3, reps: 10 }]
			}),
			item('equilibre-unipodal', {
				sets: 3,
				hold_seconds: 20,
				rest_seconds: 30,
				side: 'a_choisir',
				stages: [{ week: 3, sets: 3, hold_seconds: 30 }]
			}),
			item('velo-appartement', {
				sets: 1,
				hold_seconds: 600,
				side: 'sans_objet',
				note: 'Sans résistance au début ; selle haute.'
			})
		],
		red_flags:
			'Genou chaud, rouge, cicatrices qui coulent ou fièvre (infection : avis rapide) ; mollet douloureux et gonflé (thrombose) ; épanchement qui augmente après les exercices ; blocage du genou ; douleur qui s’aggrave au lieu de diminuer après la 2e semaine.',
		kine_notes:
			'Ne concerne pas la suture méniscale (appui et flexion souvent limités par le chirurgien : autre programme). Surveiller l’épanchement d’une séance à l’autre pour régler la progression. Si genou arthrosique associé, voir aussi le modèle « gonarthrose ».',
		sources: [REF.logerstedt2018, REF.acsm2009],
		frequency: `${FREQ.hasRefsMs}`
	},
	{
		slug: 'canal-carpien',
		title: 'Syndrome du canal carpien : glissements et conseils',
		condition: 'Syndrome du canal carpien léger à modéré, non opéré',
		category: 'membre_superieur',
		summary:
			'Exercices de glissement du nerf médian et des tendons fléchisseurs, mobilité du poignet, en complément de l’orthèse de nuit et des conseils d’activité. Le guide APTA 2019 recommande en priorité l’orthèse de poignet en position neutre la nuit ; les exercices de glissement ont un niveau de preuve faible (revue Cochrane 2012) et sont proposés en complément, en informant le patient.',
		goal: 'Avoir moins de fourmillements la nuit et dans les gestes de la main.',
		sessions_per_week: 7,
		duration_weeks: 6,
		items: [
			item('glissement-nerf-median', { sets: 2, reps: 5, rest_seconds: 20, side: 'a_choisir' }),
			item('glissements-tendineux-doigts', {
				sets: 2,
				reps: 5,
				rest_seconds: 20,
				side: 'a_choisir'
			}),
			item('flexion-extension-poignet-active', {
				sets: 2,
				reps: 10,
				rest_seconds: 20,
				side: 'a_choisir'
			}),
			item('poing-ouvert-ferme', { sets: 2, reps: 10, rest_seconds: 20, side: 'a_choisir' })
		],
		red_flags:
			'Faiblesse de la pince ou fonte des muscles à la base du pouce, engourdissement permanent (atteinte sévère : avis chirurgical) ; symptômes qui dépassent la main ou douleur de cou (atteinte cervicale) ; symptômes dans les deux mains avec troubles de la marche (myélopathie) ; gonflement important du poignet, traumatisme récent.',
		kine_notes:
			'Le glissement du nerf ne doit pas réveiller les fourmillements de façon durable : diminuer l’amplitude si c’est le cas. L’orthèse de nuit et l’adaptation des gestes au travail sont prescrites et expliquées en séance (pas de fiche). Erickson 2019 : réévaluer au bout de quelques semaines et orienter si pas d’amélioration.',
		missing: 'Pas de fiche sur l’orthèse de nuit ni sur l’adaptation du poste de travail.',
		sources: [REF.erickson2019, REF.page2012],
		frequency: `${FREQ.hasRefsMs}`
	},
	{
		slug: 'fracture-poignet',
		title: 'Fracture du poignet : après l’immobilisation',
		condition:
			'Fracture de l’extrémité distale du radius, après le plâtre ou l’ostéosynthèse (selon le chirurgien)',
		category: 'membre_superieur',
		summary:
			'Récupérer la mobilité des doigts, du poignet et de l’avant-bras, puis la force de préhension et du poignet. Le guide APTA 2024 recommande des exercices actifs à domicile, avec une progression vers le renforcement quand la consolidation le permet.',
		goal: 'Retrouver une main utile : s’habiller, tourner une clé, porter un sac.',
		sessions_per_week: 7,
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
			item('flexion-extension-poignet-active', {
				sets: 3,
				reps: 10,
				rest_seconds: 20,
				side: 'a_choisir'
			}),
			item('inclinaisons-poignet-active', {
				sets: 2,
				reps: 10,
				rest_seconds: 20,
				side: 'a_choisir'
			}),
			item('prono-supination-marteau', { sets: 2, reps: 10, rest_seconds: 20, side: 'a_choisir' }),
			item('serrage-balle-mousse', {
				sets: 2,
				reps: 10,
				hold_seconds: 3,
				rest_seconds: 30,
				side: 'a_choisir',
				stages: [{ week: 3, sets: 3, reps: 10, hold_seconds: 5 }]
			}),
			item('extension-poignet-poids', {
				sets: 2,
				reps: 10,
				rest_seconds: 45,
				side: 'a_choisir',
				load: 'à vide (sans poids)',
				stages: [{ week: 5, sets: 3, reps: 12, load: 'poids léger fixé par le kiné' }]
			})
		],
		red_flags:
			'Douleur disproportionnée, gonflement, changement de couleur, de température ou de sudation de la main (syndrome douloureux régional complexe : avis médical rapide) ; fourmillements ou engourdissement des doigts (compression nerveuse) ; impossibilité soudaine de relever le pouce (rupture du tendon long extenseur) ; douleur qui augmente au lieu de diminuer, déplacement visible.',
		kine_notes:
			'Le renforcement du poignet (« extension du poignet avec poids ») ne commence qu’après accord sur la consolidation : le palier de la semaine 5 est indicatif, à décaler par le kiné. Mehta 2024 : l’âge > 65 ans et une forte gêne au départ annoncent une récupération plus lente. Penser au dépistage de l’ostéoporose et à la prévention des chutes (modèle « prévention des chutes »).',
		missing: '',
		sources: [REF.mehta2024, REF.acsm2009],
		frequency: `${FREQ.cieza2021} ${FREQ.drees2023}`
	}
];
