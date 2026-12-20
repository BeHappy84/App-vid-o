// @ts-check
/**
 * Fiches ajoutées le 20/12/2026 (tâche D3b : reprise du sport après ligamentoplastie du LCA ou
 * entorse du genou), à valider par un kiné diplômé. Sans animation 3D pour l'instant. Fichier
 * chargé EN DERNIER : l'ordre de la bibliothèque fixe les identifiants du seed
 * (scripts/exercises/index.js).
 *
 * Source : guide KNGF (van Melick 2016), déjà vérifié et cité par le modèle « Ligamentoplastie
 * du LCA ». Le réseau de la session ne permettait pas de relire le texte intégral : les
 * repères chiffrés ne sont donc PAS repris ici (« à relire dans la recommandation »), seule la
 * logique du guide l'est (passage d'une phase à l'autre sur critères, décidé par le kiné).
 * Transferts, escalier avec canne et plancher pelvien attendent une source vérifiable (backlog).
 */
import { AEROBIC_DOSAGE, NEUROMOTOR_DOSAGE, REF, STRENGTH_DOSAGE } from './refs.js';
import { p, sheet } from './sheet.js';

const KNGF_CRITERIA =
	'Guide KNGF (van Melick 2016, ligamentoplastie du LCA) : la course, les sauts puis les changements de direction arrivent dans les dernières phases, et l’on passe d’une phase à l’autre sur critères (genou sans épanchement, amplitude, force, contrôle du mouvement), pas seulement sur les semaines ; critères et chiffres exacts : à relire dans la recommandation.';

export const COMPLEMENTS_D3B = [
	sheet({
		slug: 'reprise-course-alternee',
		title: 'Reprise de la course (marche et course alternées)',
		body_areas: ['genou', 'global'],
		type: 'cardio',
		level: 3,
		equipment: ['aucun'],
		start_position:
			'Debout, chaussures de course, sur un sol plat et régulier (piste, chemin stable, tapis de course). Échauffe-toi d’abord 5 minutes en marchant vite.',
		instructions: p(
			'Alterne une courte période de course tranquille et une période de marche, comme l’a fixé ton kiné (par exemple 1 minute de course, 2 minutes de marche).',
			'Cours lentement, à petites foulées, en posant le pied sous toi, sans taper le sol.',
			'Termine par 5 minutes de marche. Le lendemain, regarde ton genou : s’il a gonflé ou s’il fait plus mal, ne cours pas et préviens ton kiné.'
		),
		common_errors:
			'Courir trop vite ou trop longtemps dès la première fois ; grandes foulées qui attaquent par le talon ; courir sur un sol en pente ou irrégulier ; reprendre alors que le genou a gonflé la veille.',
		muscles: 'Quadriceps, ischio-jambiers, fessiers, mollets ; système cardio-respiratoire.',
		dosage_reference: `${KNGF_CRITERIA}\n${AEROBIC_DOSAGE}\nRapport course/marche, durée et progression : décision du kiné.`,
		sources: [REF.vanMelick2016, REF.bull2020],
		precautions:
			'Seulement quand ton kiné t’a donné son accord pour courir. Arrête en cas de douleur vive, de genou qui se dérobe ou qui gonfle. Préviens ton kiné si le genou est plus gonflé le lendemain.'
	}),
	sheet({
		slug: 'sauts-reception-amortie',
		title: 'Petits sauts avec réception amortie',
		body_areas: ['genou', 'cheville'],
		type: 'renforcement',
		level: 3,
		equipment: ['aucun'],
		start_position:
			'Debout, pieds écartés de la largeur des hanches, chaussures fermées, sur un sol qui ne glisse pas, avec un appui stable à portée de main au début.',
		instructions: p(
			'Fais un petit saut sur place avec les deux pieds.',
			'Reçois-toi en douceur sur l’avant des pieds, en pliant les genoux et les hanches, genoux dans l’axe des pieds (ils ne rentrent pas vers l’intérieur).',
			'Tiens 2 secondes, bien stable, puis recommence. Sur un seul pied ou en sautant plus loin : seulement quand ton kiné le dit.'
		),
		common_errors:
			'Atterrir jambes tendues et bruyamment ; genoux qui rentrent vers l’intérieur à la réception ; enchaîner les sauts sans se stabiliser ; continuer alors que la qualité baisse avec la fatigue.',
		muscles: 'Quadriceps, fessiers, ischio-jambiers, mollets ; contrôle de la réception.',
		dosage_reference: `${KNGF_CRITERIA}\n${STRENGTH_DOSAGE}\nNombre de sauts, passage à un pied et hauteur : décision du kiné, sur la qualité de la réception.`,
		sources: [REF.vanMelick2016, REF.acsm2009],
		precautions:
			'Seulement quand ton kiné te l’a proposé. Arrête dès que la réception devient moins contrôlée (fatigue), en cas de douleur vive, de dérobement ou de genou qui gonfle.'
	}),
	sheet({
		slug: 'pas-chasses-changements-direction',
		title: 'Pas chassés et changements de direction',
		body_areas: ['genou', 'cheville', 'global'],
		type: 'proprioception',
		level: 3,
		equipment: ['aucun'],
		start_position:
			'Debout, genoux légèrement pliés, dans un espace dégagé de quelques mètres, sol qui ne glisse pas, chaussures de sport.',
		instructions: p(
			'Fais 3 à 4 pas chassés vers la droite, lentement, sans croiser les pieds.',
			'Arrête-toi en douceur, genoux pliés et dans l’axe des pieds, puis repars vers la gauche.',
			'Quand c’est facile et sans douleur, et seulement si ton kiné le dit : va plus vite, puis ajoute des changements de direction en avant et en arrière.'
		),
		common_errors:
			'Pivoter sur un pied fixé au sol ; genou qui rentre vers l’intérieur au changement de direction ; aller trop vite trop tôt ; le faire sur un sol glissant.',
		muscles: 'Fessiers, quadriceps, adducteurs, mollets ; équilibre et contrôle du genou.',
		dosage_reference: `${KNGF_CRITERIA}\n${NEUROMOTOR_DOSAGE}\nVitesse, angles et durée : décision du kiné.`,
		sources: [REF.vanMelick2016, REF.garber2011],
		precautions:
			'Seulement quand ton kiné te l’a proposé, après la course et les sauts. Arrête en cas de douleur, de dérobement du genou ou de genou qui gonfle.'
	})
];
