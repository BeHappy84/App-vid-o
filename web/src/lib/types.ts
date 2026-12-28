/**
 * Types des enregistrements PocketBase, calqués sur la migration
 * pb/pb_migrations/1796920000_create_schema.js. À mettre à jour en même temps qu'elle.
 */
import type { RecordModel } from 'pocketbase';

export const ROLES = ['kine', 'patient'] as const;
export const BODY_AREAS = [
	'cheville',
	'genou',
	'hanche',
	'rachis_lombaire',
	'rachis_cervical',
	'epaule',
	'coude',
	'poignet_main',
	'global'
] as const;
export const EXERCISE_TYPES = [
	'mobilite',
	'renforcement',
	'etirement',
	'proprioception',
	'cardio',
	'respiratoire'
] as const;
export const EQUIPMENT = [
	'aucun',
	'chaise',
	'elastique',
	'ballon',
	'step',
	'tapis',
	'poids',
	'velo',
	'plan_incline'
] as const;
export const EXERCISE_STATUSES = ['brouillon', 'a_valider', 'valide'] as const;
export const SIDES = ['les_deux', 'gauche', 'droite', 'sans_objet'] as const;
export const ITEM_STATUSES = ['actif', 'en_pause', 'arrete'] as const;
export const FEELINGS = ['facile', 'adapte', 'difficile'] as const;
export const ALERT_TYPES = [
	'douleur_elevee',
	'douleur_en_hausse',
	'inactivite',
	'effort_eleve',
	'fc_elevee',
	'essoufflement_eleve',
	'saturation_basse'
] as const;

export type Role = (typeof ROLES)[number];
export type BodyArea = (typeof BODY_AREAS)[number];
export type ExerciseType = (typeof EXERCISE_TYPES)[number];
export type Equipment = (typeof EQUIPMENT)[number];
export type ExerciseStatus = (typeof EXERCISE_STATUSES)[number];
export type Side = (typeof SIDES)[number];
export type ItemStatus = (typeof ITEM_STATUSES)[number];
export type Feeling = (typeof FEELINGS)[number];
export type AlertType = (typeof ALERT_TYPES)[number];

/** Dates PocketBase : chaîne « AAAA-MM-JJ HH:MM:SS.mmmZ » (UTC), "" si vide. */
export type PbDate = string;

export interface User extends RecordModel {
	email: string;
	/** Identifiant de connexion des patients (sans e-mail) ; vide pour les kinés. */
	username: string;
	name: string;
	role: Role;
	verified: boolean;
}

export interface Patient extends RecordModel {
	kine: string;
	user: string;
	first_name: string;
	last_name: string;
	birth_year: number; // 0 = non renseigné
	reason: string;
	created: PbDate;
	expand?: { user?: User };
}

export interface PatientNote extends RecordModel {
	patient: string;
	kine: string;
	text: string;
	created: PbDate;
	updated: PbDate;
}

/** Test fonctionnel répété (tâche A8), voir assessments.ts. */
export type AssessmentTest = 'lever_chaise_30s' | 'tug' | 'marche_6min';

/** Mesure de suivi saisie par le kiné ; lisible par le patient concerné. */
export interface Assessment extends RecordModel {
	patient: string;
	kine: string;
	test: AssessmentTest;
	/** Jour du test, « AAAA-MM-JJ ». */
	day: string;
	/** Levers, secondes ou mètres selon le test. */
	value: number;
	/** FC en fin de test (battements/min) ; 0 = non mesurée. */
	heart_rate: number;
	/** Effort ressenti en fin de test (Borg CR10) ; 0 = non noté ou nul. */
	effort: number;
	note: string;
	/** Conditions de passation (20/12/2026) : aide technique habituelle ; '' = non précisée. */
	aid: AssessmentAid | '';
	/** Arrêts pendant la marche de 6 min, "0"…"10" ; '' = non noté. */
	stops: string;
	/** Longueur du couloir de la marche de 6 min (m) ; 0 = non notée. */
	track_m: number;
	/** Oxygène pendant le test (l/min) ; 0 = sans. */
	oxygen_lpm: number;
	/** Saturation en fin de test (%) ; 0 = non mesurée. */
	spo2: number;
	/** Essoufflement en fin de test (Borg 0 à 10), "0"…"10" ; '' = non noté. */
	dyspnea: string;
	created: PbDate;
	updated: PbDate;
}

export type AssessmentAid = 'aucune' | 'canne' | 'deux_cannes' | 'deambulateur' | 'autre';

export interface Invitation extends RecordModel {
	patient: string;
	code: string;
	expires_at: PbDate;
	used: boolean;
	created: PbDate;
}

export interface Exercise extends RecordModel {
	slug: string;
	title: string;
	body_areas: BodyArea[];
	type: ExerciseType;
	level: number;
	start_position: string;
	instructions: string; // HTML simple (<p>, <br>), voir rich-text.ts
	breathing: string;
	common_errors: string;
	precautions: string;
	/** Muscles principalement sollicités (montré aussi au patient). */
	muscles: string;
	/** Une référence par ligne, voir sources.ts. */
	sources: string;
	equipment: Equipment[];
	animation: string; // nom du fichier .glb, "" si absent
	/** Vue de départ de l'animation choisie par le kiné ; "" = trois-quarts. */
	default_view: '' | 'front' | 'side' | 'three_quarter';
	thumbnail: string;
	easier: string;
	harder: string;
	status: ExerciseStatus;
	validated_by: string;
	author: string;
}

/**
 * Repère de dosage de la littérature pour un exercice (collection `exercise_dosages`, 1-1 avec
 * l'exercice) : information pour le kiné, jamais appliquée ni montrée au patient. Lisible par
 * les kinés SEULEMENT (règle serveur), d'où une collection séparée de `exercises`.
 */
export interface ExerciseDosage extends RecordModel {
	exercise: string;
	dosage_reference: string;
}

export interface Program extends RecordModel {
	patient: string;
	kine: string;
	title: string;
	goal: string;
	start_date: PbDate;
	end_date: PbDate;
	active: boolean;
	sessions_per_week: number;
	pain_threshold: number;
	auto_pause_on_pain: boolean;
	inactivity_days_alert: number;
	/** Seuil d'effort perçu (1-10) fixé par le kiné ; 0 = pas d'alerte d'effort. */
	effort_threshold: number;
	/** Objectif d'activité hebdomadaire en minutes, fixé par le kiné ; 0 = pas d'objectif. */
	activity_goal_minutes: number;
	/** Pause datée décidée par le kiné : premier et dernier jour (inclus) ; vides = pas de pause. */
	pause_start: PbDate;
	pause_end: PbDate;
	/** Mot du kiné affiché au patient pendant la pause. */
	pause_note: string;
	/** Consigne de sécurité écrite par le kiné (A14), montrée au début et à la fin des séances. */
	safety_note: string;
	/** FC de fin demandée au patient (B11) ; fourchette visée et seuil d'alerte du kiné, 0 = aucun. */
	ask_heart_rate: boolean;
	hr_target_min: number;
	hr_target_max: number;
	hr_alert: number;
	/** B12 : essoufflement demandé en fin de séance ; alerte si ≥ seuil (0 = aucune). */
	ask_dyspnea: boolean;
	dyspnea_alert: number;
	/** B12 : saturation demandée ; alerte si ≤ seuil en % (0 = aucune). */
	ask_spo2: boolean;
	spo2_alert: number;
}

export interface ProgramItem extends RecordModel {
	program: string;
	exercise: string;
	order: number;
	sets: number;
	reps: number; // 0 = non utilisé
	hold_seconds: number; // 0 = non utilisé
	rest_seconds: number;
	side: Side;
	load: string;
	custom_instructions: string;
	status: ItemStatus;
	pause_reason: string;
	/** Fractionné (idée 8) : durée d'un intervalle actif en secondes, 0 = exercice ordinaire. */
	work_seconds?: number;
	/** Fractionné : échauffement et retour au calme, en minutes (0 = aucun). */
	warmup_minutes?: number;
	cooldown_minutes?: number;
	expand?: { exercise?: Exercise };
}

/** Dosage d'un exercice (programme ou palier) : 0 = non utilisé, comme program_items. */
export interface Dosage {
	sets: number;
	reps: number;
	hold_seconds: number;
	rest_seconds: number;
	load: string;
	/** Fractionné (D13, paliers D15) : durée active ; 0 ou absent = exercice ordinaire. */
	work_seconds?: number;
	warmup_minutes?: number;
	cooldown_minutes?: number;
}

/**
 * Palier de progression planifié par le kiné (B7) : dosage visé à partir de `due_day`.
 * Lisible par le kiné du programme seulement ; jamais appliqué automatiquement.
 */
export interface ItemStage extends RecordModel, Dosage {
	item: string;
	/** Premier jour du palier, « AAAA-MM-JJ ». */
	due_day: string;
	note: string;
	/** Quand le kiné l'a appliqué ; "" = pas encore. */
	applied_at: PbDate;
	/** Dosage remplacé au moment de l'application (historique). */
	previous: Dosage | null;
	expand?: {
		item?: ProgramItem & {
			expand?: { exercise?: Exercise; program?: Program & { expand?: { patient?: Patient } } };
		};
	};
}

export interface Session extends RecordModel {
	patient: string;
	program: string;
	performed_at: PbDate;
	pain_before: number;
	pain_after: number;
	feeling: Feeling | '';
	comment: string;
	/** Effort perçu CR10 ("0" … "10"), "" = non renseigné (voir effort.ts). */
	effort_rpe: string;
	/** Durée en minutes, 0 = non renseignée. */
	duration_minutes: number;
	/** FC de fin saisie par le patient (B11), 0 = non donnée. */
	heart_rate: number;
	/** Essoufflement de fin (B12, Borg "0" … "10"), "" = non renseigné. */
	dyspnea: string;
	/** Saturation de fin (B12, %), 0 = non donnée. */
	spo2: number;
}

export interface SessionItem extends RecordModel {
	session: string;
	program_item: string;
	done: boolean;
	sets_done: number;
	pain: number;
	expand?: { program_item?: ProgramItem };
}

export interface Alert extends RecordModel {
	patient: string;
	kine: string;
	program_item: string;
	type: AlertType;
	message: string;
	read: boolean;
	created: PbDate;
	expand?: { patient?: Patient };
}

/** Carnet d'activité du patient (tâche B6) : une ligne par jour et par activité. */
export interface DailyActivity extends RecordModel {
	patient: string;
	/** Jour du calendrier du patient, « AAAA-MM-JJ ». */
	day: string;
	kind: 'marche' | 'velo' | 'autre';
	minutes: number;
}

/** Catégories des programmes modèles (migration program_templates). */
export const TEMPLATE_CATEGORIES = [
	'rachis',
	'membre_inferieur',
	'membre_superieur',
	'post_operatoire',
	'neurologie',
	'cardio_respiratoire',
	'geriatrie',
	// Routines d'étirement par zone du corps (D17, 28/12/2026) : jamais par diagnostic.
	'souplesse',
	// Activité physique adaptée des maladies chroniques (D19, 28/12/2026).
	'chronique'
] as const;
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];

/** Palier d'un modèle : dosage visé à partir de la semaine `week` (1 = semaine du début). */
export interface TemplateStage extends Dosage {
	week: number;
	note: string;
}

/** Exercice d'un modèle, désigné par le slug de la fiche. `a_choisir` : côté à préciser. */
export interface TemplateItem extends Dosage {
	exercise: string;
	side: 'les_deux' | 'sans_objet' | 'a_choisir';
	note: string;
	stages: TemplateStage[];
}

/**
 * Programme modèle (lecture par les kinés seulement). Le kiné le copie lui-même dans le
 * brouillon d'un nouveau programme ; l'app ne le propose jamais à partir d'un diagnostic.
 */
export interface ProgramTemplate extends RecordModel {
	slug: string;
	title: string;
	condition: string;
	category: TemplateCategory;
	summary: string;
	goal: string;
	sessions_per_week: number;
	duration_weeks: number;
	items: TemplateItem[];
	red_flags: string;
	kine_notes: string;
	missing: string;
	/** « Pour qui » (20/12/2026) ; absent sur une base pas encore synchronisée. */
	for_whom?: TemplateForWhom | null;
	sources: string;
	status: 'a_valider' | 'valide';
}

/** « Pour qui » d'un modèle : description du modèle, jamais une suggestion pour un patient. */
export interface TemplateForWhom {
	profile: string;
	phase: string;
	entry: string[];
	not_covered: string[];
	/** Numéros (à partir de 1) dans la liste `sources` du modèle. */
	refs: number[];
}

/**
 * Exercice d'une routine d'étirement de patient (D17) : copie du modèle faite par le kiné ;
 * `exercise` = identifiant de la fiche. Pas de côté « à choisir » ni de palier.
 */
export interface RoutineItem {
	exercise: string;
	sets: number;
	reps: number;
	hold_seconds: number;
	rest_seconds: number;
	side: 'les_deux' | 'sans_objet';
	note: string;
}

/**
 * Routine d'étirement rendue disponible à un patient par SON kiné (collection
 * patient_routines, D17). Le patient la lit et la suit ; seul le kiné la crée ou la retire.
 */
export interface PatientRoutine extends RecordModel {
	patient: string;
	/** Modèle d'origine (information) ; vide si le modèle a disparu. */
	template: string;
	title: string;
	/** Mot du kiné (300 caractères). */
	note: string;
	items: RoutineItem[];
	/** Écrit par le serveur à partir de `items` : ouvre au patient la lecture des fiches. */
	exercises: string[];
	created: PbDate;
	updated: PbDate;
	expand?: { exercises?: Exercise[] };
}
