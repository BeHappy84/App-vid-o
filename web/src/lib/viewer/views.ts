/**
 * Les 3 vues prédéfinies du lecteur (charte : mêmes vues et même focale pour tous les
 * exercices). Calculs purs, sans Three.js, pour être testés.
 *
 * Le personnage regarde vers +Z ; son côté gauche est en +X.
 */
import type { Vec3 } from './skeleton.ts';

export type ViewName = 'front' | 'side' | 'three_quarter';

export const VIEW_LABELS: Record<ViewName, string> = {
	front: 'Face',
	side: 'Profil',
	three_quarter: 'Trois-quarts'
};

/** Vue de départ choisie par le kiné (champ `default_view`) ; vide ou inconnue = trois-quarts. */
export function startView(value: string | null | undefined): ViewName {
	return value === 'front' || value === 'side' || value === 'three_quarter'
		? value
		: 'three_quarter';
}

/**
 * Orientation du corps (degrés) au début du clip, pour que les vues gardent leur sens quand le
 * tronc est horizontal : debout, 0 (le personnage regarde vers +Z) ; allongé ou à quatre
 * pattes (tête et bassin presque à la même hauteur), angle qui place la vue « Profil » sur le
 * côté du corps. Sans ce calcul, « Profil » d'un exercice couché regardait le patient
 * par le sommet du crâne.
 */
/** Hauteur maximale du bassin (m) pour considérer le corps allongé. */
const LYING_PELVIS_MAX = 0.4;

export function bodyYaw(pelvis: Vec3, head: Vec3): number {
	const dx = head[0] - pelvis[0];
	const dy = head[1] - pelvis[1];
	const dz = head[2] - pelvis[2];
	const horizontal = Math.hypot(dx, dz);
	if (horizontal < 1e-6 || Math.abs(dy) >= horizontal) return 0; // debout, assis, penché
	// Tronc horizontal : « Profil » toujours sur le côté du corps. « Face » : côté tête à
	// quatre pattes (on regarde le patient en face), côté pieds allongé (bassin près du sol).
	const lying = pelvis[1] <= LYING_PELVIS_MAX;
	const sign = lying ? -1 : 1;
	return (Math.atan2(sign * dx, sign * dz) * 180) / Math.PI;
}

/** Angle autour du personnage (0 = de face) et légère plongée, en degrés. */
const VIEW_ANGLES: Record<ViewName, { azimuth: number; elevation: number }> = {
	front: { azimuth: 0, elevation: 8 },
	side: { azimuth: 90, elevation: 8 }, // profil gauche
	three_quarter: { azimuth: 40, elevation: 14 }
};

/** Focale unique (champ vertical, degrés) : peu de déformation, corps entier cadré. */
export const CAMERA_FOV = 30;

/**
 * Distance caméra ↔ centre pour que le corps (hauteur `height`, largeur `width`, en mètres)
 * tienne dans l'image avec une marge, quel que soit le format (portrait sur téléphone).
 */
export function fitDistance(height: number, width: number, fovDeg: number, aspect: number): number {
	const margin = 1.18;
	const vFov = (fovDeg * Math.PI) / 180;
	const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
	const forHeight = (height * margin) / 2 / Math.tan(vFov / 2);
	const forWidth = (width * margin) / 2 / Math.tan(hFov / 2);
	return Math.max(forHeight, forWidth);
}

/**
 * Position de la caméra pour une vue, autour de `target`, à `distance`.
 * `extraElevation` (degrés) : plongée supplémentaire, pour les exercices près du sol.
 */
export function cameraPosition(
	view: ViewName,
	target: Vec3,
	distance: number,
	extraElevation = 0,
	mirrored = false,
	yaw = 0
): Vec3 {
	const { elevation } = VIEW_ANGLES[view];
	const azimuth = VIEW_ANGLES[view].azimuth + yaw;
	// Personnage en miroir (exercice prescrit côté droit) : la caméra passe aussi de l'autre
	// côté, pour que le profil montre toujours le membre qui travaille, au premier plan.
	const az = ((mirrored ? -azimuth : azimuth) * Math.PI) / 180;
	const el = ((elevation + extraElevation) * Math.PI) / 180;
	return [
		target[0] + distance * Math.cos(el) * Math.sin(az),
		target[1] + distance * Math.sin(el),
		target[2] + distance * Math.cos(el) * Math.cos(az)
	];
}

/** Transition douce entre deux vues (0 → 1), sans à-coup au départ ni à l'arrivée. */
export function easeInOut(t: number): number {
	const x = Math.min(Math.max(t, 0), 1);
	return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}
