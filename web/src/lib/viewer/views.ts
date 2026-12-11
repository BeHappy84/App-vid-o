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
	extraElevation = 0
): Vec3 {
	const { azimuth, elevation } = VIEW_ANGLES[view];
	const az = (azimuth * Math.PI) / 180;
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
