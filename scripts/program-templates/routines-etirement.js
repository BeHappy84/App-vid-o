// @ts-check
/**
 * Routines d'étirement par zone du corps (tâche D17, demande de Nathan du 28/12/2026 :
 * « on essaie d'étirer / d'assouplir certaines zones du corps humain »).
 *
 * Ce sont des programmes modèles de la catégorie `souplesse` : même collection, mêmes règles
 * que les modèles par pathologie (sources de refs.js, « Pour qui », « à valider », aucun seuil),
 * mais classés par ZONE et jamais par diagnostic. Le kiné les lit dans la rubrique
 * « Étirements » ; il peut en rendre une disponible à un patient (collection `patient_routines`,
 * copie faite par le kiné) ou la copier dans un programme. L'app ne propose jamais une routine
 * d'elle-même.
 *
 * Contraintes propres aux routines (testées par program-templates.test.ts) :
 * - exercices d'étirement ou de mobilité seulement ;
 * - côté « des deux côtés » ou « sans objet » (jamais « à choisir » : le patient les lit tels
 *   quels) ; pas de palier (une routine n'a pas de progression datée).
 *
 * Dosage commun (Garber 2011, ACSM) : maintien de 10 à 30 s (30 à 60 s chez la personne âgée),
 * 2 à 4 répétitions, environ 60 s cumulées par groupe musculaire, au moins 2 à 3 jours par
 * semaine. Bandy 1997 : 30 s aussi efficaces que 60 s chez l'adulte sain ; Feland 2001 : 60 s
 * plus efficaces après 65 ans.
 */
import { REF } from '../exercises/refs.js';
import { item } from './helpers.js';

/** Pourquoi les étirements ont leur place dans la bibliothèque (fréquence de la demande). */
const FREQUENCY = `${REF.garber2011} — les exercices de souplesse font partie des recommandations pour tous les adultes (au moins 2 à 3 jours par semaine).`;

/** Précautions communes à toutes les routines (affichées au kiné). */
const COMMON_RED_FLAGS =
	'Pas d’étirement sur une zone qui vient d’être opérée, fracturée ou d’un muscle récemment déchiré sans accord du chirurgien ou du kiné ; arrêter en cas de douleur vive, de fourmillements, d’engourdissement ou de douleur qui descend dans un membre ; pas d’à-coups ni de rebonds. Douleur inexpliquée, nocturne ou qui s’aggrave : avis médical avant de continuer.';

/** Notes communes (dosage et moment de l'étirement). */
const COMMON_NOTES =
	'Garber 2011 (ACSM) : maintien de 10 à 30 s chez l’adulte, 30 à 60 s chez la personne âgée, 2 à 4 répétitions, environ 60 s cumulées par groupe musculaire, au moins 2 à 3 jours par semaine (tous les jours est le plus efficace). Bandy 1997 : chez l’adulte sain, 30 s aussi efficaces que 60 s (ischio-jambiers). Feland 2001 : après 65 ans, 60 s ont donné des gains plus rapides et plus durables. Page 2012 : l’étirement statique augmente l’amplitude, mais juste avant un effort de course ou de saut il peut diminuer la force : à placer après l’effort ou à un autre moment de la journée.';

/** Sources communes, dans cet ordre (les numéros de « Pour qui » s'y réfèrent). */
const SOURCES = [REF.garber2011, REF.pageStretch2012, REF.bandy1997, REF.feland2001];

/** @type {import('./helpers.js').TemplateInput[]} */
export const ROUTINES_ETIREMENT = [
	{
		slug: 'routine-cou-haut-du-dos',
		title: 'Routine d’étirement : cou et haut du dos',
		condition: 'Assouplir le cou, le haut des épaules et le haut du dos',
		category: 'souplesse',
		summary:
			'Quatre exercices assis ou debout : haut de l’épaule (trapèze), arrière du cou, rotation du haut du dos, avant de l’épaule (pectoraux). Environ 10 minutes, sans matériel sauf une chaise.',
		goal: 'Garder un cou et un haut du dos souples au quotidien.',
		sessions_per_week: 5,
		duration_weeks: 6,
		items: [
			item('etirement-trapeze-superieur', { sets: 2, hold_seconds: 30, rest_seconds: 15 }),
			item('etirement-elevateur-scapula', { sets: 2, hold_seconds: 30, rest_seconds: 15 }),
			item('rotation-thoracique-assis', {
				sets: 1,
				reps: 10,
				rest_seconds: 15,
				side: 'sans_objet'
			}),
			item('etirement-pectoraux-porte', {
				sets: 2,
				hold_seconds: 30,
				rest_seconds: 15,
				side: 'sans_objet'
			})
		],
		red_flags: `${COMMON_RED_FLAGS} Cou : arrêter et demander un avis en cas de vertiges, de troubles de la vue ou de la parole, de fourmillements dans les bras.`,
		kine_notes: COMMON_NOTES,
		sources: SOURCES,
		frequency: FREQUENCY,
		for_whom: {
			profile: 'Adulte qui veut garder ou gagner de la souplesse au cou et au haut du dos.',
			phase: 'En dehors d’une douleur aiguë : routine d’entretien, à côté du programme.',
			entry: [
				'Les mouvements du cou sont possibles sans douleur vive ni vertiges.',
				'Le patient tient assis sur une chaise stable et sait s’arrêter à la sensation de tension.'
			],
			not_covered: [
				'Cervicalgie ou céphalée qui demande un programme suivi (modèles « Cervicalgie », « Céphalée cervicogène »).',
				'Douleur qui descend dans le bras ou signes neurologiques.'
			],
			refs: [1, 2]
		}
	},
	{
		slug: 'routine-epaules',
		title: 'Routine d’étirement : épaules',
		condition: 'Assouplir l’avant, l’arrière et la rotation des épaules',
		category: 'souplesse',
		summary:
			'Trois étirements debout : arrière de l’épaule (bras croisé), pectoraux dans l’encadrement d’une porte, main dans le dos avec une serviette. Environ 8 minutes.',
		goal: 'Lever et tourner les bras plus facilement (s’habiller, se coiffer).',
		sessions_per_week: 5,
		duration_weeks: 6,
		items: [
			item('etirement-bras-croise', { sets: 2, hold_seconds: 30, rest_seconds: 15 }),
			item('etirement-pectoraux-porte', {
				sets: 2,
				hold_seconds: 30,
				rest_seconds: 15,
				side: 'sans_objet'
			}),
			item('rotation-interne-serviette-dos', { sets: 2, hold_seconds: 30, rest_seconds: 15 })
		],
		red_flags: `${COMMON_RED_FLAGS} Épaule : pas après une luxation récente ou une chirurgie de l’épaule sans accord ; arrêter si l’épaule « se déboîte » ou fait mal la nuit.`,
		kine_notes: COMMON_NOTES,
		sources: SOURCES,
		frequency: FREQUENCY,
		for_whom: {
			profile: 'Adulte qui veut garder ou gagner de la souplesse aux épaules.',
			phase: 'En dehors d’une douleur aiguë et à distance de toute chirurgie de l’épaule.',
			entry: [
				'Les bras se lèvent au-dessus de l’horizontale sans douleur vive.',
				'Pas d’instabilité connue de l’épaule (luxation).'
			],
			not_covered: [
				'Capsulite ou épaule opérée : programme suivi (modèles « Capsulite rétractile », « Coiffe opérée »).',
				'Épaule douloureuse qui demande du renforcement (modèle « Épaule douloureuse »).'
			],
			refs: [1, 2]
		}
	},
	{
		slug: 'routine-bas-du-dos',
		title: 'Routine d’étirement : bas du dos',
		condition: 'Assouplir le bas du dos et le bassin',
		category: 'souplesse',
		summary:
			'Cinq exercices couché ou à genoux sur un tapis : genou-poitrine, deux genoux-poitrine, rotation couché, posture de l’enfant, fessier en 4. Environ 12 minutes.',
		goal: 'Un bas du dos plus souple et moins raide le matin ou après être resté assis.',
		sessions_per_week: 5,
		duration_weeks: 6,
		items: [
			item('genou-poitrine', { sets: 1, reps: 10, hold_seconds: 5, rest_seconds: 15 }),
			item('deux-genoux-poitrine', {
				sets: 2,
				hold_seconds: 30,
				rest_seconds: 15,
				side: 'sans_objet'
			}),
			item('rotation-lombaire-couche', { sets: 1, reps: 10, rest_seconds: 15, side: 'sans_objet' }),
			item('posture-enfant', { sets: 2, hold_seconds: 30, rest_seconds: 15, side: 'sans_objet' }),
			item('etirement-fessier-figure-4', { sets: 2, hold_seconds: 30, rest_seconds: 15 })
		],
		red_flags: `${COMMON_RED_FLAGS} Dos : signes d’alerte de la lombalgie (perte de force ou de sensibilité dans les jambes, troubles urinaires ou du transit, fièvre, perte de poids) = avis médical urgent.`,
		kine_notes: COMMON_NOTES,
		sources: SOURCES,
		frequency: FREQUENCY,
		for_whom: {
			profile: 'Adulte qui veut garder ou gagner de la souplesse au bas du dos et au bassin.',
			phase: 'En dehors d’une douleur aiguë : routine d’entretien.',
			entry: [
				'Le patient sait se coucher sur un tapis et se relever (ou le faire sur son lit).',
				'Les mouvements du dos ne déclenchent pas de douleur dans la jambe.'
			],
			not_covered: [
				'Lombalgie qui demande un programme suivi (modèles « Lombalgie commune », « Lombalgie chronique »).',
				'Patient qui ne peut pas se mettre au sol : routine « douce, sur une chaise ».'
			],
			refs: [1, 2]
		}
	},
	{
		slug: 'routine-hanches-fessiers',
		title: 'Routine d’étirement : hanches et fessiers',
		condition: 'Assouplir l’avant de la hanche, les fessiers et l’intérieur des cuisses',
		category: 'souplesse',
		summary:
			'Quatre exercices sur un tapis : avant de la hanche (un genou au sol), fessier en 4, adducteurs en papillon, rotations des hanches couché. Environ 10 minutes.',
		goal: 'Des hanches plus libres pour marcher, monter les escaliers, enfiler les chaussures.',
		sessions_per_week: 5,
		duration_weeks: 6,
		items: [
			item('etirement-flechisseurs-hanche-genou-au-sol', {
				sets: 2,
				hold_seconds: 30,
				rest_seconds: 15
			}),
			item('etirement-fessier-figure-4', { sets: 2, hold_seconds: 30, rest_seconds: 15 }),
			item('etirement-adducteurs-papillon', {
				sets: 2,
				hold_seconds: 30,
				rest_seconds: 15,
				side: 'sans_objet'
			}),
			item('rotations-hanche-couche-essuie-glace', {
				sets: 1,
				reps: 10,
				rest_seconds: 15,
				side: 'sans_objet'
			})
		],
		red_flags: `${COMMON_RED_FLAGS} Hanche : pas de rotation ni de jambe croisée après une prothèse de hanche sans l’accord du chirurgien ou du kiné.`,
		kine_notes: COMMON_NOTES,
		sources: SOURCES,
		frequency: FREQUENCY,
		for_whom: {
			profile: 'Adulte qui veut garder ou gagner de la souplesse aux hanches.',
			phase: 'En dehors d’une douleur aiguë et à distance de toute chirurgie de la hanche.',
			entry: [
				'Le patient sait se mettre à genoux sur un tapis (ou un coussin sous le genou).',
				'Pas de prothèse de hanche récente (précautions de luxation).'
			],
			not_covered: [
				'Arthrose ou prothèse de hanche : programme suivi (modèles « Coxarthrose », « Prothèse totale de hanche »).',
				'Patient qui ne peut pas se mettre au sol : routine « douce, sur une chaise ».'
			],
			refs: [1, 2]
		}
	},
	{
		slug: 'routine-cuisses',
		title: 'Routine d’étirement : cuisses',
		condition: 'Assouplir l’arrière, l’avant et l’intérieur des cuisses',
		category: 'souplesse',
		summary:
			'Quatre étirements : ischio-jambiers couché avec une serviette, quadriceps debout, adducteurs en papillon, avant de la hanche. Environ 10 minutes.',
		goal: 'Des cuisses plus souples pour se pencher, s’accroupir et marcher à grands pas.',
		sessions_per_week: 5,
		duration_weeks: 6,
		items: [
			item('etirement-ischio-jambiers-couche-serviette', {
				sets: 2,
				hold_seconds: 30,
				rest_seconds: 15
			}),
			item('etirement-quadriceps-debout', { sets: 2, hold_seconds: 30, rest_seconds: 15 }),
			item('etirement-adducteurs-papillon', {
				sets: 2,
				hold_seconds: 30,
				rest_seconds: 15,
				side: 'sans_objet'
			}),
			item('etirement-flechisseurs-hanche-genou-au-sol', {
				sets: 2,
				hold_seconds: 30,
				rest_seconds: 15
			})
		],
		red_flags: `${COMMON_RED_FLAGS} Cuisse : pas d’étirement d’un muscle récemment claqué (douleur brutale pendant un effort) sans avis du kiné.`,
		kine_notes: COMMON_NOTES,
		sources: SOURCES,
		frequency: FREQUENCY,
		for_whom: {
			profile: 'Adulte qui veut garder ou gagner de la souplesse aux cuisses.',
			phase: 'En dehors d’une douleur aiguë : routine d’entretien ou après l’effort.',
			entry: [
				'Le patient tient debout sur une jambe avec un appui (chaise, mur) pour le quadriceps.',
				'Il sait se coucher sur un tapis et se relever.'
			],
			not_covered: [
				'Rééducation du genou (modèles « Gonarthrose », « Prothèse totale du genou », « LCA »).',
				'Équilibre debout trop juste : routine « douce, sur une chaise » (quadriceps couché sur le côté).'
			],
			refs: [1, 3]
		}
	},
	{
		slug: 'routine-mollets-pieds',
		title: 'Routine d’étirement : mollets, chevilles et pieds',
		condition: 'Assouplir les mollets, les chevilles et la voûte plantaire',
		category: 'souplesse',
		summary:
			'Quatre exercices : mollet genou tendu et genou plié contre un mur, voûte plantaire assis, cercles de cheville. Environ 8 minutes.',
		goal: 'Des chevilles plus souples pour marcher, monter les escaliers et s’accroupir.',
		sessions_per_week: 5,
		duration_weeks: 6,
		items: [
			item('etirement-mollet-mur', { sets: 2, hold_seconds: 30, rest_seconds: 15 }),
			item('etirement-soleaire-mur', { sets: 2, hold_seconds: 30, rest_seconds: 15 }),
			item('etirement-fascia-plantaire-assis', { sets: 2, hold_seconds: 30, rest_seconds: 15 }),
			item('mobilisation-cheville-cercles', { sets: 1, reps: 10, rest_seconds: 15 })
		],
		red_flags: `${COMMON_RED_FLAGS} Mollet : mollet chaud, gonflé et douloureux d’un seul côté = avis médical urgent (phlébite) ; pas d’étirement du tendon d’Achille juste après une rupture ou une chirurgie.`,
		kine_notes: COMMON_NOTES,
		sources: SOURCES,
		frequency: FREQUENCY,
		for_whom: {
			profile: 'Adulte qui veut garder ou gagner de la souplesse aux mollets et aux chevilles.',
			phase: 'En dehors d’une douleur aiguë : routine d’entretien ou après la marche.',
			entry: [
				'Le patient tient debout face à un mur, les mains posées dessus.',
				'Pas de rupture récente du tendon d’Achille.'
			],
			not_covered: [
				'Tendinopathie d’Achille, fasciite plantaire, entorse : programmes suivis (modèles du même nom).'
			],
			refs: [1, 2]
		}
	},
	{
		slug: 'routine-avant-bras-poignets',
		title: 'Routine d’étirement : avant-bras et poignets',
		condition: 'Assouplir les avant-bras et les poignets',
		category: 'souplesse',
		summary:
			'Trois exercices assis ou debout : muscles du dessus et du dessous de l’avant-bras, flexion-extension active du poignet. Environ 6 minutes, utile entre deux temps de travail sur ordinateur ou manuel.',
		goal: 'Des poignets moins raides après le travail sur clavier ou les gestes répétés.',
		sessions_per_week: 5,
		duration_weeks: 6,
		items: [
			item('etirement-extenseurs-poignet', { sets: 2, hold_seconds: 30, rest_seconds: 15 }),
			item('etirement-flechisseurs-poignet', { sets: 2, hold_seconds: 30, rest_seconds: 15 }),
			item('flexion-extension-poignet-active', { sets: 1, reps: 10, rest_seconds: 15 })
		],
		red_flags: `${COMMON_RED_FLAGS} Poignet et main : fourmillements la nuit dans les doigts ou faiblesse de la main = avis du kiné ou du médecin.`,
		kine_notes: COMMON_NOTES,
		sources: SOURCES,
		frequency: FREQUENCY,
		for_whom: {
			profile: 'Adulte qui veut garder ou gagner de la souplesse aux avant-bras et aux poignets.',
			phase: 'En dehors d’une douleur aiguë et à distance de toute fracture du poignet.',
			entry: [
				'Le poignet se plie et se tend sans douleur vive.',
				'Pas de fourmillements ni de perte de force dans la main.'
			],
			not_covered: [
				'Épicondylalgie, canal carpien, fracture du poignet : programmes suivis (modèles du même nom).'
			],
			refs: [1, 2]
		}
	},
	{
		slug: 'routine-douce-chaise',
		title: 'Routine d’étirement douce, sur une chaise',
		condition: 'Assouplir tout le corps sans se coucher au sol ni tenir en équilibre',
		category: 'souplesse',
		summary:
			'Six exercices assis sur une chaise ou debout avec un appui, plus un couché sur le côté (sur le lit) : arrière de la cuisse, fessier, haut de l’épaule, rotation du haut du dos, voûte plantaire, mollet au mur, quadriceps couché sur le côté. Maintiens longs (60 s). Environ 15 minutes.',
		goal: 'Garder de la souplesse pour les gestes du quotidien (s’habiller, se chausser, se retourner).',
		sessions_per_week: 5,
		duration_weeks: 6,
		items: [
			item('etirement-ischio-jambiers-assis', { sets: 2, hold_seconds: 60, rest_seconds: 15 }),
			item('etirement-fessier-assis', { sets: 2, hold_seconds: 60, rest_seconds: 15 }),
			item('etirement-trapeze-superieur', { sets: 2, hold_seconds: 30, rest_seconds: 15 }),
			item('rotation-thoracique-assis', {
				sets: 1,
				reps: 10,
				rest_seconds: 15,
				side: 'sans_objet'
			}),
			item('etirement-fascia-plantaire-assis', { sets: 2, hold_seconds: 30, rest_seconds: 15 }),
			item('etirement-mollet-mur', { sets: 2, hold_seconds: 60, rest_seconds: 15 }),
			item('etirement-quadriceps-couche-cote', { sets: 2, hold_seconds: 60, rest_seconds: 15 })
		],
		red_flags: `${COMMON_RED_FLAGS} Personne âgée : chaise stable sans roulettes, calée contre un mur ; se relever lentement (vertiges en se levant) ; après une prothèse de hanche, pas de jambe croisée sans accord.`,
		kine_notes: `${COMMON_NOTES} Maintiens de 60 s dans cette routine pour les grands groupes musculaires des membres inférieurs (Feland 2001, personnes de 65 à 97 ans) ; à raccourcir si la position n’est pas tenable.`,
		sources: SOURCES,
		frequency: FREQUENCY,
		for_whom: {
			profile:
				'Personne âgée ou peu mobile qui ne peut pas se coucher au sol ni tenir debout en équilibre sans appui.',
			phase: 'Routine d’entretien, en dehors d’une douleur aiguë.',
			entry: [
				'Le patient s’assoit et se relève d’une chaise seul (ou avec un appui sûr).',
				'Il peut se coucher sur le côté sur son lit pour le dernier exercice (sinon, le retirer).'
			],
			not_covered: [
				'Prévention des chutes (équilibre, force) : modèle « Prévention des chutes ».',
				'Fragilité marquée : modèle « Sarcopénie et fragilité ».'
			],
			refs: [1, 4]
		}
	}
];
