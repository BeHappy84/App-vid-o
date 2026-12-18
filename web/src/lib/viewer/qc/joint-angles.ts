/**
 * Angles anatomiques lus sur les rotations locales des os du squelette de référence
 * (conventions : voir ../clip-builder.ts). Sert au contrôle qualité des clips.
 *
 * Choix de mesure (proches des recommandations ISB, simplifiées pour un mannequin à charnières) :
 * - hanche, genou, cheville, coude, poignet : angles d'Euler dans l'ordre X (flexion), Z
 *   (abduction / inclinaison), Y (rotation autour de l'os), c'est-à-dire l'ordre de
 *   `limb(flex, abd, roll)` de clips/common.ts ;
 * - épaule : humérus par rapport au thorax (clavicule × bras), en élévation (angle avec la
 *   verticale), extension (dans le plan sagittal, bras sous l'horizontale) et rotation autour de
 *   l'humérus (décomposition « swing-twist ») ;
 * - tronc : spine_01 × spine_02 × spine_03 par rapport au bassin ; cou : neck_01 × head.
 *
 * Toutes les valeurs sont en degrés, positives dans le sens du mouvement nommé
 * (une valeur négative veut dire « mouvement inverse », comptée dans l'autre borne).
 */
import * as THREE from 'three';

const DEG = 180 / Math.PI;
const DOWN = new THREE.Vector3(0, -1, 0);

export type LocalRotations = (bone: string) => THREE.Quaternion;

/** Une mesure : mouvement (id de joint-limits.ts), côté, valeur (degrés). */
export interface AngleSample {
	motion: string;
	side: 'l' | 'r' | null;
	value: number;
}

const euler = new THREE.Euler();
function xzy(q: THREE.Quaternion): [number, number, number] {
	euler.setFromQuaternion(q, 'XZY');
	return [euler.x * DEG, euler.y * DEG, euler.z * DEG];
}

/** Rotation de l'humérus autour de son axe, après le « swing » le plus court depuis le repos. */
export function twistAboutBone(q: THREE.Quaternion): number {
	const dir = DOWN.clone().applyQuaternion(q);
	const swing = new THREE.Quaternion().setFromUnitVectors(DOWN, dir);
	const twist = swing.invert().multiply(q);
	// Rotation résiduelle autour de Y (l'axe de l'os).
	let angle = 2 * Math.atan2(twist.y, twist.w) * DEG;
	if (angle > 180) angle -= 360;
	if (angle < -180) angle += 360;
	return angle;
}

/** Mesures anatomiques d'une pose (rotations locales des os). */
export function anatomicalAngles(rot: LocalRotations): AngleSample[] {
	const out: AngleSample[] = [];
	const push = (motion: string, side: 'l' | 'r' | null, value: number) =>
		out.push({ motion, side, value });

	for (const side of ['l', 'r'] as const) {
		const sign = side === 'l' ? 1 : -1;
		// Hanche
		const [hx, hy, hz] = xzy(rot(`thigh_${side}`));
		push('hip.flexion', side, -hx);
		push('hip.extension', side, hx);
		push('hip.abduction', side, sign * hz);
		push('hip.adduction', side, -sign * hz);
		push('hip.external', side, sign * hy);
		push('hip.internal', side, -sign * hy);
		// Genou
		const [kx, ky, kz] = xzy(rot(`calf_${side}`));
		push('knee.flexion', side, kx);
		push('knee.hyperextension', side, -kx);
		push('knee.varusValgus', side, Math.abs(kz));
		push('knee.rotation', side, Math.abs(ky));
		// Cheville (Z = axe long du pied). À gauche (+X = dehors), une rotation + autour de Z
		// lève le bord EXTERNE du pied (X → Y) : la plante regarde en dehors = ÉVERSION.
		// (C2 : le signe était inversé, l'inversion de 28° du clip d'inversion était lue comme
		// une éversion au-delà de 15°.)
		const [ax, , az] = xzy(rot(`foot_${side}`));
		push('ankle.plantarflexion', side, ax);
		push('ankle.dorsiflexion', side, -ax);
		push('ankle.eversion', side, sign * az);
		push('ankle.inversion', side, -sign * az);
		// Épaule : humérus / thorax
		const hum = rot(`clavicle_${side}`)
			.clone()
			.multiply(rot(`upperarm_${side}`));
		const d = DOWN.clone().applyQuaternion(hum);
		const elevation = Math.acos(THREE.MathUtils.clamp(-d.y, -1, 1)) * DEG;
		push('shoulder.elevation', side, elevation);
		// Extension : bras derrière le corps, sous l'horizontale, à peu près dans le plan sagittal.
		const sagittal = Math.hypot(d.y, d.z);
		const ext =
			d.z < 0 && d.y < 0 && Math.abs(d.x) < 0.5 * sagittal ? Math.atan2(-d.z, -d.y) * DEG : 0;
		push('shoulder.extension', side, ext);
		// Rotation : référencée au plan d'élévation (forme « swing-twist » : bras à 90° d'abduction,
		// avant-bras vers l'avant = 0, comme la mesure clinique). Elle n'a plus de sens près de la
		// verticale (singularité de la séquence YXY de l'ISB, Wu 2005) : non mesurée au-delà de 135°.
		if (elevation < 135) {
			const twist = twistAboutBone(hum);
			push('shoulder.external', side, sign * twist);
			push('shoulder.internal', side, -sign * twist);
		}
		// Coude
		const [ex] = xzy(rot(`lowerarm_${side}`));
		push('elbow.flexion', side, -ex);
		push('elbow.hyperextension', side, ex);
		// Poignet (paume vers l'avant au repos : + Z à gauche = côté du pouce = radial)
		const [wx, , wz] = xzy(rot(`hand_${side}`));
		push('wrist.flexion', side, wx);
		push('wrist.extension', side, -wx);
		push('wrist.radial', side, sign * wz);
		push('wrist.ulnar', side, -sign * wz);
	}
	// Tronc et cou (rotation et inclinaison : des deux côtés, en valeur absolue)
	const trunk = rot('spine_01').clone().multiply(rot('spine_02')).multiply(rot('spine_03'));
	const [tx, ty, tz] = xzy(trunk);
	push('trunk.flexion', null, tx);
	push('trunk.extension', null, -tx);
	push('trunk.lateral', null, Math.abs(tz));
	push('trunk.rotation', null, Math.abs(ty));
	const neck = rot('neck_01').clone().multiply(rot('head'));
	const [nx, ny, nz] = xzy(neck);
	push('neck.flexion', null, nx);
	push('neck.extension', null, -nx);
	push('neck.lateral', null, Math.abs(nz));
	push('neck.rotation', null, Math.abs(ny));
	return out;
}
