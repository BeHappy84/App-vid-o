// @ts-check
/**
 * Programmes modèles, lot 3 (18/12/2026) : genou, tendons, pied, coude.
 * Contenu clinique « à valider » par Nathan ; sources = scripts/exercises/refs.js (vérifiées).
 */
import { REF } from '../exercises/refs.js';
import { FREQ } from './frequency.js';
import { item } from './helpers.js';

/** @type {import('./helpers.js').TemplateInput[]} */
export const LOT3 = [
	{
		slug: 'syndrome-femoro-patellaire',
		title: 'Douleur fémoro-patellaire : hanche et genou',
		condition: 'Syndrome douloureux fémoro-patellaire (douleur à l’avant du genou)',
		category: 'membre_inferieur',
		summary:
			'Renforcement associé de la hanche (fessiers) et du genou (quadriceps), puis exercices en charge (squat, montée de marche). Le guide APTA 2019 recommande en priorité l’association d’exercices de hanche et de genou, plus efficace que le genou seul à court et moyen terme.',
		goal: 'Monter et descendre les escaliers, s’accroupir et courir avec moins de douleur.',
		sessions_per_week: 3,
		duration_weeks: 8,
		items: [
			item('clam-elastique', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				stages: [{ week: 4, sets: 3, reps: 15 }]
			}),
			item('abduction-hanche-couche-cote', { sets: 3, reps: 12, rest_seconds: 45 }),
			item('pont-fessier', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				side: 'sans_objet'
			}),
			item('extension-genou-assis-elastique', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				stages: [{ week: 4, sets: 3, reps: 15 }]
			}),
			item('squat-dos-au-mur', {
				sets: 3,
				hold_seconds: 30,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 3, sets: 3, hold_seconds: 45 }]
			}),
			item('montee-marche-avant', {
				sets: 3,
				reps: 10,
				rest_seconds: 60,
				stages: [{ week: 5, sets: 3, reps: 12 }]
			}),
			item('etirement-quadriceps-debout', { sets: 3, hold_seconds: 30, rest_seconds: 15 })
		],
		red_flags:
			'Genou chaud, rouge, gonflé ou fièvre (arthrite, infection) ; blocage vrai ou dérobement (lésion méniscale ou ligamentaire) ; traumatisme avec épanchement rapide ; douleur nocturne ou de repos ; chez l’enfant ou l’adolescent, douleur de genou qui peut venir de la hanche (épiphysiolyse : avis médical).',
		kine_notes:
			'Garder une douleur tolérable pendant l’exercice et revenue à son niveau habituel le lendemain. La profondeur du squat contre le mur et la hauteur de marche sont à fixer en séance (angle de flexion moins douloureux). Donner aussi des conseils de reprise de la course et de gestion de la charge (APTA 2019).',
		missing: 'Pas de fiche de course à pied ni de saut.',
		sources: [REF.willy2019, REF.boren2011, REF.selkowitz2013, REF.acsm2009],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'tendinopathie-achille',
		title: 'Tendinopathie d’Achille : charge progressive du mollet',
		condition: 'Tendinopathie corporéale (portion moyenne) du tendon d’Achille',
		category: 'membre_inferieur',
		summary:
			'Mise en charge progressive du tendon par le renforcement du mollet : montées sur la pointe des pieds puis protocole excentrique d’Alfredson (genou tendu et genou plié). Le guide APTA 2024 recommande l’exercice de résistance (excentrique ou lent et lourd) comme traitement principal.',
		goal: 'Marcher, monter les escaliers puis reprendre le sport sans douleur qui augmente.',
		sessions_per_week: 7,
		duration_weeks: 12,
		items: [
			item('elevation-talons-debout', {
				sets: 3,
				reps: 15,
				rest_seconds: 45,
				side: 'sans_objet'
			}),
			item('excentrique-mollet-marche-genou-tendu', {
				sets: 3,
				reps: 15,
				rest_seconds: 60,
				side: 'a_choisir',
				stages: [{ week: 4, sets: 3, reps: 15, load: 'sac à dos lesté (charge fixée par le kiné)' }]
			}),
			item('excentrique-mollet-marche-genou-plie', {
				sets: 3,
				reps: 15,
				rest_seconds: 60,
				side: 'a_choisir',
				stages: [{ week: 4, sets: 3, reps: 15, load: 'sac à dos lesté (charge fixée par le kiné)' }]
			}),
			item('elevation-talons-unipodale', {
				sets: 3,
				reps: 10,
				rest_seconds: 60,
				side: 'a_choisir',
				stages: [{ week: 6, sets: 3, reps: 15 }]
			}),
			item('equilibre-unipodal', { sets: 3, hold_seconds: 30, rest_seconds: 30 })
		],
		red_flags:
			'Claquement brutal avec impression de coup de pied dans le mollet, impossibilité de se mettre sur la pointe (rupture : avis médical en urgence) ; mollet rouge, chaud et gonflé (thrombose) ; douleur après la prise de fluoroquinolones (antibiotique : avis médical) ; douleur de plusieurs tendons ou articulations (maladie inflammatoire).',
		kine_notes:
			'Protocole d’Alfredson (1998) : 3 × 15 genou tendu et 3 × 15 genou plié, deux fois par jour, 7 jours sur 7, 12 semaines ; une douleur modérée pendant l’exercice est acceptée tant qu’elle n’augmente pas d’une semaine à l’autre. La charge ajoutée (sac à dos) est fixée par le kiné quand la série devient facile. La deuxième séance du jour n’est pas représentée par le modèle : à ajuster avec le patient.',
		missing:
			'Pas de fiche de travail lent et lourd sur machine, ni de sauts pour le retour au sport.',
		sources: [REF.chimenti2024, REF.alfredson1998, REF.heberLosier2017],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'fasciite-plantaire',
		title: 'Talalgie (fasciite plantaire) : étirements et renforcement',
		condition: 'Douleur de talon d’origine plantaire (fasciite ou fasciopathie plantaire)',
		category: 'membre_inferieur',
		summary:
			'Étirements du fascia plantaire et du mollet, renforcement du mollet et du pied, gestion de la station debout et de la marche. Le guide APTA 2023 recommande l’étirement du fascia plantaire et du mollet ; le renforcement en charge peut s’y ajouter (niveau de preuve plus faible, à juger par le kiné) ; les conseils de chaussage et d’orthèse sont donnés par le kiné.',
		goal: 'Faire les premiers pas du matin et marcher longtemps avec moins de douleur.',
		sessions_per_week: 7,
		duration_weeks: 8,
		items: [
			item('etirement-fascia-plantaire-assis', {
				sets: 3,
				hold_seconds: 30,
				rest_seconds: 15,
				side: 'a_choisir'
			}),
			item('etirement-mollet-mur', { sets: 3, hold_seconds: 30, rest_seconds: 15 }),
			item('etirement-soleaire-mur', { sets: 3, hold_seconds: 30, rest_seconds: 15 }),
			item('elevation-talons-debout', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				side: 'sans_objet',
				stages: [{ week: 3, sets: 3, reps: 15 }]
			}),
			item('elevation-talons-unipodale', {
				sets: 3,
				reps: 8,
				rest_seconds: 60,
				side: 'a_choisir',
				stages: [{ week: 5, sets: 3, reps: 12 }]
			}),
			item('flexion-plantaire-cheville-elastique', { sets: 2, reps: 15, rest_seconds: 30 }),
			item('pied-court', {
				sets: 3,
				reps: 10,
				hold_seconds: 5,
				rest_seconds: 30,
				side: 'a_choisir'
			})
		],
		red_flags:
			'Douleur nocturne ou permanente, fièvre ; fourmillements ou brûlures de la plante (atteinte nerveuse, tarsien) ; douleur après une augmentation brutale de la course avec douleur à la pression du calcanéum (fracture de fatigue) ; atteinte des deux talons avec raideur matinale du dos ou d’autres articulations (maladie inflammatoire) ; traumatisme.',
		kine_notes:
			'Étirement du fascia de préférence avant les premiers pas du matin. Le renforcement unipodal peut se faire sur une marche avec une serviette roulée sous les orteils (variante de Rathleff, à montrer en séance). Les étirements sont proposés tous les jours ; le renforcement peut être ramené à un jour sur deux.',
		sources: [REF.koc2023, REF.wei2022, REF.garber2011, REF.acsm2009],
		frequency: `${FREQ.cieza2021}`
	},
	{
		slug: 'ligamentoplastie-lca',
		title: 'Ligamentoplastie du LCA : retour à domicile (semaines 2 à 12)',
		condition: 'Après reconstruction du ligament croisé antérieur (LCA)',
		category: 'post_operatoire',
		summary:
			'Récupérer l’extension complète et la flexion du genou, réveiller le quadriceps, renforcer en chaîne fermée et travailler l’équilibre, en complément des séances au cabinet. Le guide KNGF (van Melick 2016) structure la rééducation par objectifs et critères plutôt que par délais ; la HAS (2008) décrit le suivi et l’orientation.',
		goal: 'Marcher sans boiter, monter les escaliers et préparer le retour aux activités.',
		sessions_per_week: 5,
		duration_weeks: 12,
		items: [
			item('extension-passive-genou-talon-sureleve', {
				sets: 3,
				hold_seconds: 120,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('contraction-statique-quadriceps', {
				sets: 3,
				reps: 10,
				hold_seconds: 5,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('elevation-jambe-tendue', { sets: 3, reps: 10, rest_seconds: 45, side: 'a_choisir' }),
			item('flexion-genou-assis-glisse', {
				sets: 2,
				reps: 15,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('pont-fessier', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				side: 'sans_objet',
				stages: [{ week: 6, sets: 3, reps: 15 }]
			}),
			item('mini-squat-appui-chaise', {
				sets: 3,
				reps: 10,
				rest_seconds: 60,
				side: 'sans_objet',
				stages: [{ week: 5, sets: 3, reps: 15 }]
			}),
			item('elevation-talons-debout', { sets: 3, reps: 15, rest_seconds: 45, side: 'sans_objet' }),
			item('equilibre-unipodal', {
				sets: 3,
				hold_seconds: 20,
				rest_seconds: 30,
				side: 'a_choisir',
				stages: [{ week: 6, sets: 3, hold_seconds: 30 }]
			})
		],
		red_flags:
			'Genou chaud, rouge, cicatrice qui coule ou fièvre (infection : avis chirurgical rapide) ; mollet douloureux et gonflé (thrombose) ; épanchement qui augmente nettement après les exercices ; perte de l’extension complète qui s’installe (cyclope) ; dérobement ou nouvelle entorse.',
		kine_notes:
			'Consignes du chirurgien prioritaires (appui, attelle, type de greffe, suture méniscale associée qui peut limiter la flexion). KNGF : extension complète au plus tôt ; quadriceps en chaîne ouverte seulement en amplitude limitée (90° à 45°) à partir de la semaine 4, à prescrire par le kiné si voulu (« extension du genou assis avec élastique »). Passer d’une phase à l’autre sur critères (épanchement, amplitude, force), pas seulement sur les semaines.',
		missing: 'Pas de fiche de sauts, de course ni de changements de direction (phases suivantes).',
		sources: [REF.vanMelick2016, REF.hasLca2008, REF.acsm2009],
		frequency: `${FREQ.hasRefsLca}`
	},
	{
		slug: 'epicondylalgie-laterale',
		title: 'Épicondylalgie latérale (« tennis elbow »)',
		condition: 'Douleur latérale du coude d’origine tendineuse (épicondylalgie latérale)',
		category: 'membre_superieur',
		summary:
			'Renforcement progressif des extenseurs du poignet, en particulier excentrique, étirement doux et travail de préhension. Le guide APTA 2022 recommande le renforcement (excentrique ou combiné) des extenseurs du poignet ; l’essai de Tyler 2010 a montré l’intérêt de l’excentrique ajouté aux soins habituels.',
		goal: 'Serrer, porter et tourner une poignée sans douleur au coude.',
		sessions_per_week: 7,
		duration_weeks: 8,
		items: [
			item('extension-poignet-excentrique', {
				sets: 3,
				reps: 15,
				rest_seconds: 30,
				side: 'a_choisir',
				stages: [{ week: 4, sets: 3, reps: 15, load: 'charge augmentée par le kiné' }]
			}),
			item('extension-poignet-poids', {
				sets: 3,
				reps: 12,
				rest_seconds: 45,
				side: 'a_choisir'
			}),
			item('prono-supination-marteau', { sets: 2, reps: 15, rest_seconds: 30, side: 'a_choisir' }),
			item('serrage-balle-mousse', {
				sets: 3,
				reps: 10,
				hold_seconds: 5,
				rest_seconds: 30,
				side: 'a_choisir'
			}),
			item('etirement-extenseurs-poignet', {
				sets: 3,
				hold_seconds: 30,
				rest_seconds: 15,
				side: 'a_choisir'
			})
		],
		red_flags:
			'Traumatisme ou chute sur le coude ; coude chaud, gonflé ou fièvre ; fourmillements ou faiblesse de la main (atteinte nerveuse, origine cervicale) ; blocage du coude ; douleur qui irradie du cou.',
		kine_notes:
			'Tyler 2010 : excentrique 3 × 15 par jour, une douleur légère pendant l’exercice est acceptée. La charge (petite bouteille, haltère, barre souple) est fixée en séance et augmentée quand 3 × 15 deviennent faciles. Le modèle prévoit 7 séances par semaine pour l’excentrique ; le renforcement classique peut être ramené à un jour sur deux.',
		missing: 'Pas de fiche avec barre souple (exercice de torsion de Tyler).',
		sources: [REF.lucado2022, REF.tyler2010, REF.acsm2009],
		frequency: `${FREQ.cieza2021}`
	}
];
