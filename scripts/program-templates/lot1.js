// @ts-check
/**
 * Programmes modèles, lot 1 (18/12/2026) : les 5 premiers, livrés avec le format et l'écran.
 * Contenu clinique « à valider » par Nathan ; sources = scripts/exercises/refs.js (vérifiées).
 */
import { REF } from '../exercises/refs.js';
import { FREQ } from './frequency.js';
import { item } from './helpers.js';

/** @type {import('./helpers.js').TemplateInput[]} */
export const LOT1 = [
	{
		slug: 'lombalgie-commune',
		title: 'Lombalgie commune : reprise du mouvement',
		condition: 'Lombalgie commune (aiguë qui traîne, subaiguë ou chronique), sans drapeau rouge',
		category: 'rachis',
		summary:
			'Programme actif à domicile : mobilité douce du bas du dos, renforcement des fessiers et du tronc, marche quotidienne. La HAS place l’exercice thérapeutique et le maintien des activités au cœur de la prise en charge ; aucun type d’exercice n’a fait la preuve de sa supériorité, la régularité compte davantage.',
		goal: 'Reprendre ses activités habituelles en bougeant chaque jour, sans peur du mouvement.',
		sessions_per_week: 3,
		duration_weeks: 6,
		items: [
			item('bascule-bassin-couche', { sets: 2, reps: 10, rest_seconds: 30 }),
			item('rotation-lombaire-couche', { sets: 2, reps: 10, rest_seconds: 30 }),
			item('dos-rond-dos-creux', { sets: 2, reps: 10, rest_seconds: 30 }),
			item('pont-fessier', {
				sets: 2,
				reps: 10,
				rest_seconds: 45,
				stages: [{ week: 3, sets: 3, reps: 12 }]
			}),
			item('gainage-ventral-genoux', {
				sets: 3,
				hold_seconds: 20,
				rest_seconds: 45,
				stages: [{ week: 3, sets: 3, hold_seconds: 30 }]
			}),
			item('quadrupedie-bras-jambe-opposes', {
				sets: 2,
				reps: 8,
				rest_seconds: 45,
				stages: [{ week: 4, sets: 3, reps: 10 }]
			}),
			item('marche-rapide', {
				sets: 1,
				hold_seconds: 600,
				side: 'sans_objet',
				stages: [{ week: 3, sets: 2, hold_seconds: 600 }]
			})
		],
		red_flags:
			'Drapeaux rouges (HAS 2019) à rechercher avant de prescrire et à chaque séance : syndrome de la queue de cheval (troubles urinaires ou anaux, anesthésie en selle : URGENCE), déficit moteur progressif, fièvre, altération de l’état général ou perte de poids inexpliquée, antécédent de cancer, douleur non mécanique (nocturne, permanente), traumatisme important, ostéoporose ou corticothérapie au long cours, âge de début < 20 ans ou > 55 ans. Drapeaux jaunes : peur du mouvement, catastrophisme, retentissement au travail (risque de chronicité).',
		kine_notes:
			'Expliquer que bouger est sans danger et que la douleur n’est pas un signe de lésion (éducation, HAS 2019). Paliers proposés aux semaines 3 et 4 : à appliquer seulement si la séance précédente est bien tolérée. La marche peut être fractionnée. Pour la lombalgie chronique, le modèle « Lombalgie chronique » ajoute du renforcement plus soutenu.',
		missing:
			'Pas de fiche de vélo ou de natation (activités souvent conseillées) ; à noter en consigne libre si besoin.',
		sources: [REF.hasLombalgie2019, REF.george2021, REF.mcgill2016, REF.acsm2009],
		frequency: `${FREQ.cieza2021} ${FREQ.hasLombalgieMs}`
	},
	{
		slug: 'gonarthrose',
		title: 'Arthrose du genou : renforcement et endurance',
		condition: 'Gonarthrose symptomatique (arthrose du genou)',
		category: 'membre_inferieur',
		summary:
			'Renforcement du quadriceps et des hanches, travail fonctionnel (assis-debout, marche), et activité d’endurance. L’exercice est fortement recommandé dans l’arthrose du genou (ACR 2019) : il diminue la douleur et améliore la fonction.',
		goal: 'Moins de douleur et plus d’aisance pour se lever, marcher et monter les escaliers.',
		sessions_per_week: 3,
		duration_weeks: 12,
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
			item('assis-debout-chaise', {
				sets: 3,
				reps: 8,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 12 }]
			}),
			item('abduction-hanche-debout', {
				sets: 2,
				reps: 12,
				rest_seconds: 45,
				stages: [{ week: 4, sets: 3, reps: 12 }]
			}),
			item('pont-fessier', { sets: 2, reps: 12, rest_seconds: 45, side: 'sans_objet' }),
			item('elevation-talons-debout', { sets: 2, reps: 15, rest_seconds: 45, side: 'sans_objet' }),
			item('montee-marche-avant', {
				sets: 2,
				reps: 8,
				rest_seconds: 60,
				side: 'a_choisir',
				stages: [{ week: 6, sets: 3, reps: 10 }]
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
			'Genou chaud, rouge, très gonflé avec fièvre (arthrite septique : avis médical urgent) ; mollet douloureux et gonflé (thrombose) ; blocage vrai ou dérobements répétés avec chutes ; douleur nocturne inexpliquée ou altération de l’état général. Une poussée inflammatoire impose d’alléger le programme (décision du kiné).',
		kine_notes:
			'Le nombre de répétitions se règle sur la tolérance : la douleur pendant l’exercice doit rester acceptable et ne pas augmenter durablement le lendemain (règle de tolérance à expliquer par le kiné). Ajouter de la charge (élastique, lest) quand 3 × 12 devient facile (ACSM 2009). La perte de poids et l’activité physique régulière sont aussi recommandées (ACR 2019).',
		missing: 'Pas de fiche d’aquagym (activité recommandée).',
		sources: [REF.kolasinski2020, REF.acsm2009, REF.garber2011, REF.bull2020],
		frequency: `${FREQ.cieza2021} ${FREQ.drees2023}`
	},
	{
		slug: 'prothese-totale-genou',
		title: 'Prothèse totale de genou : retour à domicile',
		condition:
			'Après prothèse totale de genou (PTG), phase de retour à domicile (environ 2 à 8 semaines)',
		category: 'post_operatoire',
		summary:
			'Récupérer l’extension complète et la flexion, réveiller le quadriceps, retrouver l’assis-debout et l’équilibre. Le guide APTA 2020 recommande la mobilisation précoce, le renforcement du quadriceps et le travail fonctionnel et d’équilibre après PTG.',
		goal: 'Plier et tendre le genou, se lever et marcher sans aide technique.',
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
			item('extension-terminale-genou-serviette', {
				sets: 3,
				reps: 10,
				hold_seconds: 3,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('extension-passive-genou-talon-sureleve', {
				sets: 3,
				hold_seconds: 120,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('glissement-talon', { sets: 2, reps: 15, rest_seconds: 30, side: 'a_choisir' }),
			item('flexion-genou-assis-glisse', {
				sets: 2,
				reps: 15,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('elevation-jambe-tendue', {
				sets: 3,
				reps: 10,
				rest_seconds: 45,
				side: 'a_choisir',
				stages: [{ week: 4, sets: 3, reps: 15 }]
			}),
			item('assis-debout-chaise', {
				sets: 2,
				reps: 8,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 10 }]
			}),
			item('equilibre-pieds-en-tandem', {
				sets: 3,
				hold_seconds: 20,
				rest_seconds: 30,
				side: 'sans_objet',
				stages: [{ week: 5, sets: 3, hold_seconds: 30 }]
			}),
			item('velo-appartement', {
				sets: 1,
				hold_seconds: 300,
				side: 'sans_objet',
				note: 'Seulement quand la flexion le permet (décision du kiné) ; sans résistance au début.',
				stages: [{ week: 4, sets: 1, hold_seconds: 600 }]
			})
		],
		red_flags:
			'Signes d’infection de la cicatrice (rougeur qui s’étend, chaleur, écoulement, fièvre) ; mollet douloureux, chaud ou gonflé (thrombose) ; essoufflement brutal ou douleur dans la poitrine (embolie : URGENCE) ; douleur qui augmente nettement d’une séance à l’autre ; raideur qui ne progresse plus (avis du chirurgien). Les consignes du chirurgien (appui, amplitude, délais) priment toujours sur ce modèle.',
		kine_notes:
			'Priorité à l’extension complète (talon surélevé, serviette) et au contrôle du quadriceps. Le travail d’équilibre suppose un appui complet autorisé : sinon, retirer l’exercice. Ajouter la montée de marche quand l’assis-debout est facile. Repères de suivi : amplitude mesurée en séance, lever de chaise en 30 s et Timed Up and Go (Mesures de suivi).',
		missing: 'Pas de fiche d’électrostimulation (recommandée par l’APTA, faite en cabinet).',
		sources: [REF.jette2020, REF.hasPtg2008, REF.acsm2009],
		frequency: `${FREQ.hasRefsPthPtg} ${FREQ.drees2023}`
	},
	{
		slug: 'entorse-cheville',
		title: 'Entorse latérale de cheville : du mouvement à la stabilité',
		condition: 'Entorse du ligament latéral externe de cheville, après la phase aiguë',
		category: 'membre_inferieur',
		summary:
			'Retrouver la mobilité, renforcer les muscles de la cheville (en particulier les éverseurs) et entraîner l’équilibre, pour reprendre la marche et prévenir la récidive. L’exercice et l’entraînement proprioceptif sont recommandés après entorse et réduisent le risque de récidive (guides APTA 2021 et BJSM 2018).',
		goal: 'Marcher sans boiter et retrouver une cheville stable.',
		sessions_per_week: 4,
		duration_weeks: 6,
		items: [
			item('mobilisation-cheville-cercles', {
				sets: 2,
				reps: 15,
				rest_seconds: 20,
				side: 'a_choisir'
			}),
			item('genou-au-mur-flexion-dorsale', {
				sets: 2,
				reps: 10,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('eversion-cheville-elastique', {
				sets: 3,
				reps: 15,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('flexion-dorsale-cheville-elastique', {
				sets: 2,
				reps: 15,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('elevation-talons-debout', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				side: 'sans_objet',
				stages: [{ week: 3, sets: 3, reps: 15 }]
			}),
			item('equilibre-unipodal', {
				sets: 3,
				hold_seconds: 20,
				rest_seconds: 30,
				side: 'a_choisir',
				stages: [{ week: 3, sets: 3, hold_seconds: 30 }]
			}),
			item('etirement-mollet-mur', {
				sets: 3,
				hold_seconds: 30,
				rest_seconds: 15,
				side: 'a_choisir'
			})
		],
		red_flags:
			'Avant de commencer : critères d’Ottawa (douleur à la palpation du bord postérieur ou de la pointe d’une malléole, de la base du 5e métatarsien ou de l’os naviculaire, ou impossibilité de faire 4 pas) → radiographie à demander au médecin. Douleur haute entre tibia et fibula (atteinte de la syndesmose), engourdissement du pied, gonflement qui ne diminue pas, instabilité persistante après 6 semaines : avis médical.',
		kine_notes:
			'Paliers proposés à la semaine 3 si l’appui est indolore. Ensuite, progresser vers « équilibre sur une jambe, yeux fermés », la montée sur la pointe d’un seul pied et la marche talon-pointe (à ajouter par le kiné). Le guide APTA 2021 conseille de poursuivre l’entraînement proprioceptif plusieurs mois pour prévenir la récidive.',
		missing: 'Pas de fiche de sauts ou de changements de direction (reprise du sport).',
		sources: [REF.martin2021, REF.vuurberg2018, REF.acsm2009],
		frequency: `${FREQ.hasRefsLca}`
	},
	{
		slug: 'prevention-chutes',
		title: 'Prévention des chutes : équilibre et force (type Otago)',
		condition: 'Personne âgée à risque de chute, vivant à domicile, qui marche seule',
		category: 'geriatrie',
		summary:
			'Exercices d’équilibre et de force des jambes, inspirés du programme Otago, plus de la marche. La revue Cochrane 2019 montre que les exercices d’équilibre et fonctionnels réduisent d’environ un quart le nombre de chutes chez les personnes âgées vivant à domicile.',
		goal: 'Se sentir plus sûr(e) debout et en marchant, et éviter les chutes.',
		sessions_per_week: 3,
		duration_weeks: 12,
		items: [
			item('assis-debout-chaise', {
				sets: 2,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, reps: 10 }]
			}),
			item('elevation-talons-debout', { sets: 2, reps: 10, rest_seconds: 45, side: 'sans_objet' }),
			item('abduction-hanche-debout', { sets: 2, reps: 10, rest_seconds: 45 }),
			item('extension-hanche-debout', { sets: 2, reps: 10, rest_seconds: 45 }),
			item('equilibre-pieds-en-tandem', {
				sets: 3,
				hold_seconds: 10,
				rest_seconds: 30,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 3, hold_seconds: 20 }]
			}),
			item('equilibre-unipodal', {
				sets: 3,
				hold_seconds: 10,
				rest_seconds: 30,
				stages: [{ week: 6, sets: 3, hold_seconds: 20 }]
			}),
			item('marche-talon-pointe', { sets: 2, reps: 10, rest_seconds: 45, side: 'sans_objet' }),
			item('demi-tour-sur-place', { sets: 2, reps: 4, rest_seconds: 45, side: 'sans_objet' }),
			item('marche-rapide', {
				sets: 1,
				hold_seconds: 600,
				side: 'sans_objet',
				stages: [{ week: 4, sets: 2, hold_seconds: 600 }]
			})
		],
		red_flags:
			'Chute récente avec choc à la tête sous anticoagulant, malaise ou perte de connaissance, vertiges en se levant (hypotension orthostatique), aggravation récente de la marche ou de l’équilibre, douleur dans la poitrine ou essoufflement inhabituel à l’effort : avis médical avant de poursuivre. Tous les exercices debout se font à côté d’un appui stable.',
		kine_notes:
			'Otago : exercices environ 3 fois par semaine et marche environ 2 fois par semaine, avec une progression régulière de la difficulté (Campbell 1997). La Cochrane 2019 souligne que l’effet demande un entraînement prolongé et suffisamment difficile : paliers proposés aux semaines 4 et 6, à appliquer si l’exercice est fait sans se rattraper. Suivi : lever de chaise 30 s et Timed Up and Go.',
		missing:
			'Pas de fiche avec lest de cheville (renforcement Otago) ; « se relever du sol » existe mais n’est pas animée (à montrer en cabinet).',
		sources: [REF.sherrington2019, REF.campbell1997, REF.garber2011, REF.bull2020],
		frequency: `${FREQ.cieza2021} ${FREQ.drees2023}`
	}
];
