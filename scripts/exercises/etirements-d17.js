// @ts-check
/**
 * Fiches ajoutées le 28/12/2026 (tâche D17 « Étirements et souplesse », demande de Nathan) :
 * deux étirements faits SANS se mettre debout en équilibre ni au sol sur le dos, pour les
 * personnes qui ne peuvent pas tenir l'étirement du quadriceps debout ou se coucher au sol
 * (routine « douce, sur une chaise »). Sans animation 3D pour l'instant (clips à faire, voir le
 * backlog). À valider par un kiné diplômé. Fichier chargé EN DERNIER : l'ordre de la
 * bibliothèque fixe les identifiants du seed (scripts/exercises/index.js).
 *
 * Sources : repères ACSM (Garber 2011) et revue clinique de Page 2012 (l'étirement statique
 * augmente l'amplitude) ; durée de maintien chez la personne âgée : Feland 2001.
 */
import { REF, STRETCH_DOSAGE } from './refs.js';
import { p, sheet } from './sheet.js';

const OLDER_HOLD =
	'Feland 2001 (62 personnes de 65 à 97 ans, ischio-jambiers) : 60 s de maintien ont donné des gains plus rapides et plus durables que 30 s ou 15 s ; résultat sur un autre muscle à vérifier par le kiné.';

export const ETIREMENTS_D17 = [
	sheet({
		slug: 'etirement-quadriceps-couche-cote',
		title: 'Étirement du quadriceps couché sur le côté',
		body_areas: ['genou', 'hanche'],
		type: 'etirement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Couché sur le côté (sur un tapis ou sur ton lit), la tête posée sur ton bras ou sur un coussin. La jambe du dessous est pliée devant toi pour bien te caler.',
		instructions: p(
			'Plie la jambe du dessus et attrape ta cheville (ou une serviette passée autour) avec la main du dessus.',
			'Ramène doucement le talon vers la fesse, genou dans l’alignement de la hanche, jusqu’à sentir un étirement à l’avant de la cuisse.',
			'Serre un peu les fessiers pour ne pas creuser le dos, tiens, puis relâche doucement. Tourne-toi pour faire l’autre côté.'
		),
		common_errors:
			'Creuser le bas du dos ; laisser le genou partir vers l’avant ; tirer d’un coup sur la cheville.',
		muscles: 'Quadriceps (dont le droit fémoral) ; fléchisseurs de hanche.',
		dosage_reference: `${STRETCH_DOSAGE}\n${OLDER_HOLD}`,
		sources: [REF.garber2011, REF.pageStretch2012, REF.feland2001]
	}),
	sheet({
		slug: 'etirement-fessier-assis',
		title: 'Étirement du fessier assis sur une chaise',
		body_areas: ['hanche'],
		type: 'etirement',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis au bord d’une chaise stable, les deux pieds à plat. Pose la cheville de la jambe à étirer sur le genou de l’autre jambe (jambe « en 4 »).',
		instructions: p(
			'Garde le dos droit et penche doucement le buste vers l’avant à partir des hanches, jusqu’à sentir un étirement dans la fesse.',
			'Tiens sans rebondir, respire, puis redresse-toi et change de jambe.'
		),
		common_errors:
			'Arrondir le dos pour aller plus loin ; appuyer fort sur le genou ; chaise qui glisse (cale-la contre un mur).',
		muscles: 'Fessiers et rotateurs externes de la hanche (dont le piriforme).',
		precautions:
			'L’étirement doit tirer sans faire mal, sans à-coups. Arrête en cas de douleur à l’aine ou au genou, de fourmillements ou d’engourdissement dans la jambe. Après une prothèse de hanche, ne fais cet étirement que si ton kiné ou ton chirurgien l’autorise.',
		dosage_reference: `${STRETCH_DOSAGE}\n${OLDER_HOLD}`,
		sources: [REF.garber2011, REF.pageStretch2012, REF.feland2001]
	})
];
