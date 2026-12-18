/**
 * Poses et accessoires partagés par les clips d'exercices (voir ../exercise-clips.ts).
 * Conventions d'angles : voir ../clip-builder.ts.
 */
import * as THREE from 'three';
import {
	BODY,
	bodyBasis,
	bodyScale,
	SPEC_PELVIS_Y,
	pitched,
	smooth,
	type ClipSpec,
	type Deg3,
	type PropSpec,
	type V3
} from '../clip-builder.ts';
import { BONES } from '../skeleton.ts';

export type Bones = Partial<Record<string, Deg3>>;

/** Bras le long du corps, détendus (debout). */
export const ARMS_RELAXED: Bones = {
	upperarm_l: [0, 0, 6],
	upperarm_r: [0, 0, -6],
	lowerarm_l: [-8, 0, 0],
	lowerarm_r: [-8, 0, 0]
};

/** Assis sur une chaise : cuisses horizontales, genoux à ~95°, mains sur les cuisses. */
export const SEATED: Bones = {
	thigh_l: [-90, 0, 0],
	thigh_r: [-90, 0, 0],
	calf_l: [95, 0, 0],
	calf_r: [95, 0, 0],
	foot_l: [-5, 0, 0],
	foot_r: [-5, 0, 0],
	upperarm_l: [-25, 0, 4],
	upperarm_r: [-25, 0, -4],
	lowerarm_l: [-38, 0, 0],
	lowerarm_r: [-38, 0, 0]
};
export const SEATED_PELVIS: V3 = [0, 0.56, 0];

/** Sur le dos, jambes tendues, bras le long du corps. */
export const SUPINE_PELVIS: V3 = [-0.05, 0.1, 0];
export const SUPINE_ARMS: Bones = { upperarm_l: [0, 0, 8], upperarm_r: [0, 0, -8] };

/** Sur le dos, genoux pliés, pieds à plat. */
export const SUPINE_KNEES_BENT: Bones = {
	thigh_l: [-45, 0, 0],
	thigh_r: [-45, 0, 0],
	calf_l: [100, 0, 0],
	calf_r: [100, 0, 0],
	foot_l: [35, 0, 0],
	foot_r: [35, 0, 0]
};

/**
 * Sur le ventre : même repère que la position à quatre pattes (tête vers −X, côté gauche
 * vers la caméra), le corps à plat.
 */
export const PRONE = BODY.quadruped;
export const PRONE_PELVIS: V3 = [0.1, 0.12, 0];
/** Sur le ventre, front posé sur les mains (coudes pliés de chaque côté de la tête). */
export const PRONE_ARMS_UNDER_HEAD: Bones = {
	upperarm_l: [-90, -60, 72],
	upperarm_r: [-90, 60, -72],
	lowerarm_l: [-120, 0, 0],
	lowerarm_r: [-120, 0, 0],
	neck_01: [10, 0, 0]
};
/** Sur le ventre, pieds en pointe (dessus du pied au sol). */
export const PRONE_LEGS: Bones = { foot_l: [55, 0, 0], foot_r: [55, 0, 0] };

/** Couché sur le côté droit, jambe du dessous pliée, tête sur le bras du dessous. */
export const SIDE_PELVIS: V3 = [0, 0.2, 0];
export const SIDE_LYING: Bones = {
	thigh_r: [-35, 0, 0],
	calf_r: [70, 0, 0],
	upperarm_r: [-165, 0, 0],
	lowerarm_r: [-40, 0, 0],
	upperarm_l: [-70, 0, -40],
	lowerarm_l: [-25, 0, 0],
	neck_01: [0, 0, -12]
};

/** À quatre pattes : mains sous les épaules, genoux sous les hanches. */
export const QUADRUPED: Bones = {
	upperarm_l: [-83, 0, 0],
	upperarm_r: [-83, 0, 0],
	// Coudes à peine fléchis (jamais verrouillés) : de la marge pour suivre le dos.
	lowerarm_l: [-15, 0, 0],
	lowerarm_r: [-15, 0, 0],
	hand_l: [-90, 0, 0],
	hand_r: [-90, 0, 0],
	thigh_l: [-97, 0, 0],
	thigh_r: [-97, 0, 0],
	calf_l: [97, 0, 0],
	calf_r: [97, 0, 0],
	foot_l: [70, 0, 0],
	foot_r: [70, 0, 0],
	neck_01: [-8, 0, 0]
};
export const QUAD_BODY = pitched(BODY.quadruped, -7);
export const QUAD_PELVIS: V3 = [0.25, 0.55, 0];

/** Chaise derrière le bassin assis (le patient regarde +Z). */
export const chairUnderPelvis: ClipSpec['props'] = (at) => {
	const pelvis = at('pelvis');
	return [{ kind: 'chair', position: [pelvis.x, 0, pelvis.z - 0.05], height: pelvis.y - 0.11 }];
};

/** Tapis sous un corps allongé (centré sur le bassin). */
export const matUnder =
	(alongX = true): ClipSpec['props'] =>
	(at) => {
		const pelvis = at('pelvis');
		return [{ kind: 'mat', position: [pelvis.x + (alongX ? 0.05 : 0), 0, pelvis.z], yaw: 0 }];
	};

/** Haltère dans une main (ou les deux). */
export const dumbbells = (...hands: ('hand_l' | 'hand_r')[]): ClipSpec['props'] => {
	return (at) =>
		hands.map((hand): PropSpec => {
			const p = at(hand);
			return { kind: 'dumbbell', position: [p.x, p.y, p.z], attach: hand };
		});
};

/** Assemble plusieurs fabriques d'accessoires. */
export const withProps =
	(...makers: ClipSpec['props'][]): ClipSpec['props'] =>
	(at) =>
		makers.flatMap((make) => make?.(at) ?? []);

/** Chaise de côté (à gauche du patient debout), dossier sous la main gauche. */
export const chairAtLeftHand: ClipSpec['props'] = (at) => {
	const hand = at('hand_l');
	return [{ kind: 'chair', position: [hand.x + 0.24, 0, hand.z], yaw: 90, height: 0.45 }];
};

/** Chaise devant le patient debout, dossier sous les deux mains. */
export const chairInFront: ClipSpec['props'] = (at) => {
	const hand = at('hand_l');
	return [{ kind: 'chair', position: [0, 0, hand.z + 0.27], height: 0.45 }];
};

/** Bras tendus vers l'avant, mains posées sur un dossier de chaise devant soi. */
export const HANDS_ON_CHAIR: Bones = {
	upperarm_l: [-35, 0, 4],
	upperarm_r: [-35, 0, -4],
	lowerarm_l: [-10, 0, 0],
	lowerarm_r: [-10, 0, 0]
};

/**
 * Mains posées sur un appui (dossier de chaise, table) : elles y restent fixes pendant tout le
 * clip (IK, clip-builder.ts), même quand le corps bouge, monte sur la pointe des pieds ou se
 * penche. Le bras garde la pose donnée par le clip au départ.
 */
export function withHandsOn(hands: readonly ('hand_l' | 'hand_r')[], spec: ClipSpec): ClipSpec {
	return {
		...spec,
		frame(p) {
			const pose = spec.frame(p);
			const lock = { ...pose.lock };
			for (const hand of hands) lock[hand] ??= [0, 0, 0];
			return { ...pose, lock };
		}
	};
}

/** Main gauche posée sur un dossier à côté de soi (bras légèrement écarté). */
export const LEFT_HAND_ON_CHAIR: Bones = { upperarm_l: [0, 0, 22], lowerarm_l: [-20, 0, 0] };

/**
 * Deux temps égaux dans une boucle (ex. jambe gauche puis jambe droite) : renvoie la
 * progression de chaque moitié, 0 hors de sa moitié.
 */
export function halves(p: number, shape: (q: number) => number): [number, number] {
	return p < 0.5 ? [shape(p / 0.5), 0] : [0, shape((p - 0.5) / 0.5)];
}

/** Oscillation douce 0 → 1 → 0 sur la boucle (sans tenue). */
export const wave = (p: number): number => 0.5 - 0.5 * Math.cos(2 * Math.PI * p);

/** Aller-retour rapide puis repos : 0 → 1 → 0 sur la fraction `active` de la boucle. */
export const pulse = (p: number, active = 1): number =>
	p < active ? Math.sin((Math.PI * p) / active) ** 2 : 0;

export { smooth };

// ---------------------------------------------------------------------------------------------
// Jambes placées par cinématique inverse (debout)
// ---------------------------------------------------------------------------------------------

/**
 * Dimensions de la jambe dans l'unité des clips (bassin debout à 0,95 : voir `bodyScale`),
 * TIRÉES DE skeleton.ts : l'IK calcule ainsi exactement les angles du vrai corps (avant le
 * 18/12/2026, elles valaient celles du premier squelette, 0,42 / 0,40 : avec le corps MPFB, la
 * cheville n'arrivait pas sur sa cible et les pieds glissaient).
 */
const boneOffset = (name: string) =>
	new THREE.Vector3(...BONES.find((b) => b.name === name)!.offset);
const THIGH = boneOffset('calf_l').length() / bodyScale;
const SHIN = boneOffset('foot_l').length() / bodyScale;
/** Écart latéral et hauteur de la hanche par rapport au bassin. */
export const HIP_X = boneOffset('thigh_l').x / bodyScale;
const HIP_DROP = -boneOffset('thigh_l').y / bodyScale;
/** Avant du pied (os `ball`) par rapport à la cheville : hauteur et longueur. */
const BALL_UP = -boneOffset('ball_l').y / bodyScale;
const BALL_FWD = boneOffset('ball_l').z / bodyScale;
const DEG = 180 / Math.PI;
const RAD = Math.PI / 180;

/** Bassin debout (avant la mise au sol) et chevilles pieds à plat sous les hanches. */
export const STAND_PELVIS: V3 = [0, SPEC_PELVIS_Y, 0];
/** Hauteur de la cheville debout, jambe tendue. */
export const ANKLE_Y = SPEC_PELVIS_Y - HIP_DROP - THIGH - SHIN;
export const ankle = (side: 'l' | 'r', z = 0, x = 0, y = 0): V3 => [
	(side === 'l' ? HIP_X : -HIP_X) + x,
	ANKLE_Y + y,
	z
];

/**
 * Angles de hanche, genou et cheville pour amener la cheville d'un côté sur `target`
 * (monde, avant la mise au sol), le corps debout éventuellement penché en avant de `pitch`
 * degrés (à donner aussi à `body: pitched(BODY.standing, pitch)`).
 * `foot` : inclinaison du pied dans le monde (0 = à plat, > 0 = talon levé) ; `maxDorsi` :
 * flexion dorsale maximale de la cheville (pied en l'air), en degrés.
 *
 * Calcul exact (18/12/2026) : le genou fixe la distance hanche-cheville, puis la cuisse est
 * orientée (écart latéral, puis flexion) pour que la jambe vise la cible, même avec un grand
 * écart (fente latérale) ; le pied est ensuite orienté dans le MONDE (pointe vers l'avant, à
 * plat ou incliné de `foot`), quelle que soit la position de la jambe : un pied d'appui ne
 * tourne donc pas sur lui-même quand le bassin se déplace (il ne glisse pas).
 */
export function legTo(
	side: 'l' | 'r',
	pelvis: V3,
	target: V3,
	opts: { pitch?: number; foot?: number; maxDorsi?: number } = {}
): Bones {
	const pitch = (opts.pitch ?? 0) * RAD;
	const body = new THREE.Quaternion().setFromAxisAngle(AXIS_X, pitch);
	const hip = new THREE.Vector3(side === 'l' ? HIP_X : -HIP_X, -HIP_DROP, 0)
		.applyQuaternion(body)
		.add(new THREE.Vector3(...pelvis));
	// Cible dans le repère du bassin (penché de `pitch`).
	const u = new THREE.Vector3(...target).sub(hip).applyQuaternion(body.clone().invert());
	const reach = THREE.MathUtils.clamp(u.length(), 0.05, THIGH + SHIN - 1e-4);
	u.setLength(reach);
	const cosKnee = (THIGH ** 2 + SHIN ** 2 - reach ** 2) / (2 * THIGH * SHIN);
	const bend = Math.PI - Math.acos(THREE.MathUtils.clamp(cosKnee, -1, 1));
	// Jambe dans le repère de la cuisse (genou plié) : v = (0, vy, vz).
	const vy = -THIGH - SHIN * Math.cos(bend);
	const vz = -SHIN * Math.sin(bend);
	// Cuisse = Rx(flex) · Rz(abd) (ordre XYZ des angles d'os) : Rz amène x, Rx tourne dans YZ.
	const abd = Math.asin(THREE.MathUtils.clamp(u.x / -vy, -1, 1));
	const y1 = vy * Math.cos(abd);
	const flex = Math.atan2(u.z, u.y) - Math.atan2(vz, y1);
	const thighQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(flex, 0, abd, 'XYZ'));
	const calfQ = new THREE.Quaternion().setFromAxisAngle(AXIS_X, bend);
	const calfWorld = body.clone().multiply(thighQ).multiply(calfQ);
	const footWorld = new THREE.Quaternion().setFromAxisAngle(AXIS_X, (opts.foot ?? 0) * RAD);
	const footQ = calfWorld.invert().multiply(footWorld);
	const foot: [number, number, number] = [...toDeg3(footQ)];
	// Flexion dorsale bornée (pied en l'air) : la pointe descend plutôt que la cheville force.
	if (opts.maxDorsi !== undefined) foot[0] = Math.max(foot[0], -opts.maxDorsi);
	return {
		[`thigh_${side}`]: [flex * DEG, 0, abd * DEG],
		[`calf_${side}`]: [bend * DEG, 0, 0],
		[`foot_${side}`]: foot,
		// Talon levé : les orteils restent à plat au sol (extension des métatarsophalangiennes),
		// sinon leur bout s'enfonce dans le sol et glisse quand le pied pivote.
		[`ball_${side}`]: [-Math.max(opts.foot ?? 0, 0), 0, 0]
	};
}
const AXIS_X = new THREE.Vector3(1, 0, 0);

/**
 * Déplacement de la cheville quand le pied pivote autour de l'avant du pied (talon qui
 * monte, θ > 0, ou qui descend sous le bord d'une marche, θ < 0) : l'avant du pied reste fixe.
 */
export function heelRaise(degrees: number): [number, number] {
	const t = degrees * RAD;
	return [
		BALL_UP * Math.cos(t) + BALL_FWD * Math.sin(t) - BALL_UP,
		BALL_UP * Math.sin(t) - BALL_FWD * Math.cos(t) + BALL_FWD
	];
}

/**
 * Marche sur place, comme sur un tapis roulant : à la phase φ (0 → 1 = un pas de chaque
 * jambe), cheville de la jambe gauche ; la droite est décalée d'un demi-cycle.
 * Appui 60 % du cycle (le pied recule au sol), envol 40 % (le pied revient devant).
 */
export interface WalkStyle {
	/** Demi-longueur du pas (m). */
	stride: number;
	/** Hauteur de passage du pied (m). */
	lift: number;
	/** Inclinaison du pied pendant l'appui (0 à plat, > 0 sur la pointe, < 0 sur les talons). */
	foot: number;
	/** Écart des pieds par rapport aux hanches (m, > 0 vers l'intérieur). */
	narrow: number;
	/** Hauteur du bassin. */
	pelvisY: number;
	/** Sens de la marche (1 en avant, −1 en arrière). */
	dir: 1 | -1;
}

export const NORMAL_WALK: WalkStyle = {
	stride: 0.18,
	lift: 0.08,
	foot: 0,
	narrow: 0,
	pelvisY: 0.925,
	dir: 1
};

/**
 * Hauteur du pied en l'air (0 → 1 → 0) : montée franche au décollage (pas de pointe qui
 * frotte), pose en douceur (vitesse verticale nulle au contact : pas d'à-coup du genou).
 */
function swingLift(q: number): number {
	const s = Math.sin(Math.PI * q);
	return q < 0.5 ? s : s * s;
}

/**
 * Avancée du pied en l'air de −s à +s (Hermite) : au décollage et à la pose, il recule à la
 * vitesse du sol qui défile (appui : 2 s pendant 60 % du cycle, soit 4 s / 3 par unité de q sur
 * les 40 % de l'envol) ; sinon il s'arrêterait en touchant le sol et glisserait dessus.
 */
function swingAdvance(q: number, s: number): number {
	const slope = (-4 * s) / 3;
	const q2 = q * q;
	const q3 = q2 * q;
	return (
		(2 * q3 - 3 * q2 + 1) * -s +
		(q3 - 2 * q2 + q) * slope +
		(-2 * q3 + 3 * q2) * s +
		(q3 - q2) * slope
	);
}

function walkAnkle(
	side: 'l' | 'r',
	phase: number,
	style: WalkStyle
): { at: V3; foot: number; maxDorsi?: number } {
	const f = ((phase % 1) + 1) % 1;
	const x = (side === 'l' ? HIP_X : -HIP_X) - (side === 'l' ? 1 : -1) * style.narrow;
	const s = style.stride * style.dir;
	// Marche arrière : on pose d'abord l'avant du pied (talon levé de BACK_LANDING), puis le
	// talon descend au début de l'appui ; sinon la pointe, plus basse que le talon en fin de
	// pas, frotte le sol avant la pose.
	const landTilt = style.dir === -1 ? style.foot + BACK_LANDING : style.foot;
	if (f < 0.6) {
		// Appui : le pied recule à plat ; le talon se décolle à la fin (sauf sur les talons).
		const q = f / 0.6;
		const roll = style.dir === 1 && style.foot >= 0 ? 25 * smooth((q - 0.75) / 0.25) : 0;
		const landing = (landTilt - style.foot) * (1 - smooth(q / 0.25));
		const tilt = style.foot + roll + landing;
		const [dy, dz] = tilt > 0 ? heelRaise(tilt) : [0, 0];
		return { at: [x, ANKLE_Y + dy, s * (1 - 2 * q) + dz], foot: tilt };
	}
	const q = (f - 0.6) / 0.4;
	const m = smooth(q);
	const endTilt = style.dir === 1 && style.foot >= 0 ? style.foot + 25 : style.foot;
	const tilt = endTilt + (landTilt - endTilt) * smooth(q / 0.6);
	const [dy0, dz0] = endTilt > 0 ? heelRaise(endTilt) : [0, 0];
	// Arrivée : la cheville rejoint exactement la position du début de l'appui (pied incliné de
	// `landTilt`), sinon elle saute d'une image à l'autre (marche sur la pointe des pieds).
	const [dy1, dz1] = landTilt > 0 ? heelRaise(landTilt) : [0, 0];
	return {
		at: [
			x,
			ANKLE_Y + dy0 * (1 - m) + dy1 * m + style.lift * swingLift(q),
			swingAdvance(q, s) + dz0 * (1 - m) + dz1 * m
		],
		foot: tilt,
		// Borne de flexion dorsale : aucune au décollage et à la pose (le pied garde
		// l'inclinaison de l'appui), SWING_DORSI au milieu du pas, sans à-coup entre les deux.
		maxDorsi: SWING_DORSI + 15 * (1 - Math.sin(Math.PI * q))
	};
}

/**
 * Clip de marche « sur tapis roulant » : `cycles` cycles (deux pas chacun) par boucle. Le
 * sol défile sous les pieds à la vitesse du pied d'appui (belt.ts) : il recule de 2 × `stride`
 * pendant l'appui (60 % du cycle).
 */
export function walkClip(
	slug: string,
	style: Partial<WalkStyle>,
	duration: number,
	cycles = 1
): ClipSpec {
	const s: WalkStyle = { ...NORMAL_WALK, ...style };
	return {
		slug,
		duration,
		frame: (p) => walkPose(cycles * p, s),
		ground: 'each',
		belt: (-2 * s.stride * s.dir * cycles) / (0.6 * duration)
	};
}

/** Marche arrière : talon levé à la pose de l'avant du pied (degrés). */
const BACK_LANDING = 20;

/** Flexion dorsale maximale du pied en l'air pendant la marche (degrés). */
const SWING_DORSI = 10;

/** Pose des jambes, du bassin et des bras pour la marche sur place à la phase φ. */
export function walkPose(
	phase: number,
	style: WalkStyle = NORMAL_WALK
): { pelvis: V3; bones: Bones } {
	// Le bassin monte un peu au milieu de chaque appui.
	const pelvis: V3 = [0, style.pelvisY + 0.012 * Math.cos(4 * Math.PI * (phase - 0.15)), 0];
	const left = walkAnkle('l', phase, style);
	const right = walkAnkle('r', phase + 0.5, style);
	const swing = 18 * Math.sin(2 * Math.PI * (phase - 0.15)) * style.dir;
	return {
		pelvis,
		bones: {
			// Jambe en l'air : cheville proche du neutre (tibia vertical au milieu du pas), pas un
			// pied gardé parallèle au sol qui forcerait la flexion dorsale.
			...legTo('l', pelvis, left.at, {
				foot: left.foot,
				maxDorsi: left.maxDorsi
			}),
			...legTo('r', pelvis, right.at, {
				foot: right.foot,
				maxDorsi: right.maxDorsi
			}),
			// Bras opposés aux jambes.
			upperarm_l: [swing, 0, 6],
			upperarm_r: [-swing, 0, -6],
			lowerarm_l: [-15, 0, 0],
			lowerarm_r: [-15, 0, 0]
		}
	};
}

// ---------------------------------------------------------------------------------------------
// Autres positions
// ---------------------------------------------------------------------------------------------

/** Couché sur le côté GAUCHE (droite en haut), tête vers +X, visage vers la caméra. */
export const SIDE_LYING_LEFT = bodyBasis([0, -1, 0], [1, 0, 0], [0, 0, 1]);

/** Assis par terre, jambes allongées, buste un peu en arrière, mains au sol derrière soi. */
export const LONG_SIT_LEAN = -12;
export const LONG_SIT_BODY = pitched(BODY.standing, LONG_SIT_LEAN);
export const LONG_SIT_PELVIS: V3 = [0, 0.12, 0];
export const LONG_SIT: Bones = {
	thigh_l: [-90 - LONG_SIT_LEAN, 0, 0],
	thigh_r: [-90 - LONG_SIT_LEAN, 0, 0],
	foot_l: [-5, 0, 0],
	foot_r: [-5, 0, 0],
	upperarm_l: [40, 0, 14],
	upperarm_r: [40, 0, -14],
	lowerarm_l: [-5, 0, 0],
	lowerarm_r: [-5, 0, 0],
	hand_l: [-60, 0, 0],
	hand_r: [-60, 0, 0]
};

/** Conversion quaternion → angles d'os (degrés, ordre XYZ). */
export function toDeg3(q: THREE.Quaternion): Deg3 {
	const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
	return [e.x * DEG, e.y * DEG, e.z * DEG];
}

const quatOf = (r: Deg3) =>
	new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * RAD, r[1] * RAD, r[2] * RAD));

/**
 * Orientation d'un os de membre en trois gestes lisibles, appliqués dans cet ordre :
 * rotation autour de l'axe du membre (`roll`, + = rotation externe à gauche), écart latéral
 * (`abd`, + = abduction à gauche), puis flexion/extension (`flex`, même signe que l'axe X).
 */
export function limb(flex: number, abd: number, roll = 0): Deg3 {
	const q = new THREE.Quaternion()
		.setFromAxisAngle(new THREE.Vector3(1, 0, 0), flex * RAD)
		.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), abd * RAD))
		.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), roll * RAD));
	return toDeg3(q);
}

/**
 * Fait tourner tout un membre (2 os) d'un angle donné autour de l'axe qui joint sa racine
 * et son extrémité : l'extrémité ne bouge pas. Sert au « coquillage » (le genou s'ouvre,
 * les pieds restent collés) ou aux essuie-glaces.
 */
export function swivel(
	upper: Deg3,
	lower: Deg3,
	degrees: number,
	lengths: [number, number] = [THIGH, SHIN]
): Deg3 {
	const qu = quatOf(upper);
	const tip = new THREE.Vector3(0, -lengths[1], 0)
		.applyQuaternion(quatOf(lower))
		.add(new THREE.Vector3(0, -lengths[0], 0))
		.applyQuaternion(qu);
	const turn = new THREE.Quaternion().setFromAxisAngle(tip.normalize(), degrees * RAD);
	return toDeg3(turn.multiply(qu));
}

/**
 * Applique une rotation supplémentaire `degrees` autour d'un axe du repère PARENT, après la
 * rotation `inner` (ex. bras levé puis amené en travers de la poitrine).
 */
export function thenAbout(axis: V3, degrees: number, inner: Deg3): Deg3 {
	const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...axis), degrees * RAD);
	return toDeg3(q.multiply(quatOf(inner)));
}
