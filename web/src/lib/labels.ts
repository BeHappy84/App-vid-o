/** Libellés français des valeurs stockées en base (les valeurs elles-mêmes restent techniques). */
import type {
	AlertType,
	BodyArea,
	Equipment,
	ExerciseStatus,
	ExerciseType,
	Feeling,
	ItemStatus,
	Side
} from './types.ts';

export const BODY_AREA_LABELS: Record<BodyArea, string> = {
	cheville: 'Cheville',
	genou: 'Genou',
	hanche: 'Hanche',
	rachis_lombaire: 'Rachis lombaire',
	rachis_cervical: 'Rachis cervical',
	epaule: 'Épaule',
	coude: 'Coude',
	poignet_main: 'Poignet / main',
	global: 'Global'
};

export const EXERCISE_TYPE_LABELS: Record<ExerciseType, string> = {
	mobilite: 'Mobilité',
	renforcement: 'Renforcement',
	etirement: 'Étirement',
	proprioception: 'Proprioception',
	cardio: 'Cardio',
	respiratoire: 'Respiratoire'
};

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
	aucun: 'Aucun',
	chaise: 'Chaise',
	elastique: 'Élastique',
	ballon: 'Ballon',
	step: 'Step',
	tapis: 'Tapis',
	poids: 'Poids',
	velo: 'Vélo d’appartement',
	plan_incline: 'Plan incliné'
};

export const EXERCISE_STATUS_LABELS: Record<ExerciseStatus, string> = {
	brouillon: 'Brouillon',
	a_valider: 'À valider',
	valide: 'Validé'
};

export const SIDE_LABELS: Record<Side, string> = {
	les_deux: 'Les deux côtés',
	gauche: 'Côté gauche',
	droite: 'Côté droit',
	sans_objet: 'Sans objet'
};

export const ITEM_STATUS_LABELS: Record<ItemStatus, string> = {
	actif: 'Actif',
	en_pause: 'En pause',
	arrete: 'Arrêté'
};

export const FEELING_LABELS: Record<Feeling, string> = {
	facile: 'Facile',
	adapte: 'Adapté',
	difficile: 'Difficile'
};

export const ALERT_TYPE_LABELS: Record<AlertType, string> = {
	douleur_elevee: 'Douleur élevée',
	douleur_en_hausse: 'Douleur en hausse',
	inactivite: 'Inactivité',
	effort_eleve: 'Effort ressenti élevé',
	fc_elevee: 'Fréquence cardiaque élevée',
	essoufflement_eleve: 'Essoufflement élevé',
	saturation_basse: 'Saturation basse'
};

export const LEVEL_LABELS: Record<number, string> = {
	1: 'Niveau 1 — facile',
	2: 'Niveau 2 — intermédiaire',
	3: 'Niveau 3 — difficile'
};

/** Transforme un dictionnaire de libellés en options pour un <select>. */
export function toOptions<K extends string>(
	labels: Record<K, string>
): { value: K; label: string }[] {
	return (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }));
}
