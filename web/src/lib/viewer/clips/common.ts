/**
 * Poses et accessoires partagés par les clips d'exercices (voir ../exercise-clips.ts).
 * Conventions d'angles : voir ../clip-builder.ts.
 */
import * as THREE from 'three';
import {
	BODY,
	bodyBasis,
	bodyScale,
	pitched,
	SPEC_PELVIS_Y,
	smooth,
	type ClipSpec,
	type Deg3,
	type PropSpec,
	type V3
} from '../clip-builder.ts';
import type { QcNotes } from '../qc/clip-qc.ts';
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
// Coudes et mains à plat sur le tapis, mains l'une près de l'autre sous le front (pose
// cherchée par balayage des angles, contrôle C2 : plus de mains « dans » la tête).
export const PRONE_ARMS_UNDER_HEAD: Bones = {
	upperarm_l: [-70, -60, 80],
	upperarm_r: [-70, 60, -80],
	lowerarm_l: [-110, 0, 0],
	lowerarm_r: [-110, 0, 0],
	neck_01: [-5, 0, 0]
};
/** Sur le ventre, pieds en pointe (dessus du pied au sol). */
// Flexion plantaire de 45° : sous la borne active de 50° (AAOS), pieds détendus.
export const PRONE_LEGS: Bones = { foot_l: [45, 0, 0], foot_r: [45, 0, 0] };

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

/** Barre du dossier : 0,19 m derrière le centre de l'assise, haut à assise + 0,405 m (props.ts). */
const BACKREST_X = 0.18; // barre 1 cm vers l'intérieur du poignet : sous la paume
const BACKREST_TOP = 0.405;
/** Haut du dossier 2,5 cm sous l'axe du poignet : la paume (rayon 3,6 cm) repose dessus. */
const PALM_Y = 0.025;

/**
 * Mains posées sur un appui (dossier de chaise, table) : elles y restent fixes pendant tout le
 * clip (IK de clip-builder.ts), même quand le corps monte sur la pointe des pieds ou se penche.
 * Le bras garde la pose donnée au départ. Repris de la branche c2-defauts-graves (C9).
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

/**
 * Chaise de côté, dossier sous la PAUME de la main posée à plat dessus (poignet en extension,
 * `LEFT_HAND_ON_CHAIR.hand_l`). La hauteur d'assise suit la main au début du clip (≈ 0,42 m).
 * C3 : avant, la main pendait le long du montant et y entrait de 1,8 cm.
 */
export function chairUnderHand(side: 'l' | 'r', gap = 0): NonNullable<ClipSpec['props']> {
	const sign = side === 'l' ? 1 : -1;
	return (at) => {
		const hand = at(`hand_${side}`);
		return [
			{
				kind: 'chair',
				position: [hand.x + sign * BACKREST_X, 0, hand.z],
				yaw: sign * 90,
				height: hand.y - PALM_Y - BACKREST_TOP - gap
			}
		];
	};
}
export const chairAtLeftHand = chairUnderHand('l');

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

/** Main gauche posée sur un dossier à côté de soi (bras légèrement écarté). */
export const LEFT_HAND_ON_CHAIR: Bones = {
	upperarm_l: [0, 0, 22],
	lowerarm_l: [-20, 0, 0],
	// Poignet en extension : la main à plat sur le haut du dossier, doigts vers l'avant.
	hand_l: [-65, 0, 0]
};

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
 * TIRÉES DE skeleton.ts (C9b, 19/12/2026) : l'IK calcule les angles du VRAI corps. Avant, elles
 * valaient celles du premier squelette (cuisse 0,42, jambe 0,40, hanche 9 cm à côté et 5 cm
 * sous le bassin) : avec le corps MPFB (cuisse plus courte, jambe plus longue), la cheville
 * n'arrivait pas tout à fait sur sa cible, d'où des `lock` de contournement.
 */
const boneOffset = (name: string) =>
	new THREE.Vector3(...BONES.find((b) => b.name === name)!.offset);
export const THIGH = boneOffset('calf_l').length() / bodyScale;
export const SHIN = boneOffset('foot_l').length() / bodyScale;
/** Écart latéral et descente de la hanche par rapport au bassin. */
export const HIP_X = boneOffset('thigh_l').x / bodyScale;
export const HIP_DROP = -boneOffset('thigh_l').y / bodyScale;
/** Avant du pied (os `ball`) par rapport à la cheville : descente et avancée. */
const BALL_DOWN = 0.034 / bodyScale;
const BALL_FWD = 0.11 / bodyScale;
const DEG = 180 / Math.PI;
const RAD = Math.PI / 180;

/** Bassin debout (avant la mise au sol) et chevilles pieds à plat sous les hanches. */
export const STAND_PELVIS: V3 = [0, SPEC_PELVIS_Y, 0];
/** Hauteur de la cheville debout, jambe tendue, pied à plat. */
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
 * `foot` : inclinaison du pied dans le monde (0 = à plat, > 0 = talon levé).
 * `yaw` : orientation de la pointe du pied (degrés, > 0 vers la gauche ; 0 = droit devant),
 * obtenue en faisant pivoter la jambe (genou dans l'axe du pied).
 * Calcul exact (cheville atteinte au millimètre, même avec un grand écart latéral) : le genou
 * plie dans le plan de la jambe, l'abduction tient compte de la flexion du genou.
 */
export function legTo(
	side: 'l' | 'r',
	pelvis: V3,
	target: V3,
	opts: { pitch?: number; foot?: number; yaw?: number } = {}
): Bones {
	const pitch = (opts.pitch ?? 0) * RAD;
	const wantedYaw = (opts.yaw ?? 0) * RAD;
	const hip = new THREE.Vector3(
		pelvis[0] + (side === 'l' ? HIP_X : -HIP_X),
		pelvis[1] - HIP_DROP * Math.cos(pitch),
		pelvis[2] - HIP_DROP * Math.sin(pitch)
	);
	const d = new THREE.Vector3(...target).sub(hip);
	const reach = THREE.MathUtils.clamp(d.length(), 0.05, THIGH + SHIN - 1e-4);
	const cosKnee = (THIGH ** 2 + SHIN ** 2 - reach ** 2) / (2 * THIGH * SHIN);
	const bend = Math.PI - Math.acos(THREE.MathUtils.clamp(cosKnee, -1, 1));
	const u = d.normalize();
	// α : angle entre la cuisse et la corde hanche → cheville (dans le plan de la jambe).
	const alpha = Math.atan2(SHIN * Math.sin(bend), THIGH + SHIN * Math.cos(bend));
	// Cuisse = Rx(flexion)·Rz(abduction) ; la corde vaut, dans le repère de la cuisse,
	// (0, −cos α, −sin α). Sa composante X monde est donc cos α · sin(abd) : on en tire
	// l'abduction EXACTE (l'ancienne formule sin(abd) = u.x n'était juste que jambe tendue),
	// puis la flexion par l'angle de la corde dans le plan sagittal.
	const abd = Math.asin(THREE.MathUtils.clamp(u.x / Math.cos(alpha), -1, 1));
	const rawFlex =
		Math.atan2(u.z, u.y) - Math.atan2(-Math.sin(alpha), -Math.cos(alpha) * Math.cos(abd));
	// Ramené dans ]−π, π] (sinon un tour complet s'ajoute à la cheville).
	const flexWorld = rawFlex - 2 * Math.PI * Math.round(rawFlex / (2 * Math.PI));
	const thigh0: Deg3 = [(flexWorld - pitch) * DEG, 0, abd * DEG];
	const calf: Deg3 = [bend * DEG, 0, 0];
	// Genou dans l'axe du pied : on fait pivoter la jambe autour de la corde hanche → cheville
	// (la cheville ne bouge pas) pour que le pied, posé à plat, pointe droit devant au lieu de
	// tourner avec la jambe (sinon un appui « fixe » balaie le sol quand la jambe s'écarte).
	const footYaw = (turn: number) => {
		const thigh = swivel(thigh0, calf, turn);
		const foot = flatFoot(pitch, thigh, calf, opts.foot ?? 0);
		const world = new THREE.Quaternion()
			.setFromAxisAngle(AXIS_X, pitch)
			.multiply(quatOf(thigh))
			.multiply(quatOf(calf))
			.multiply(quatOf(foot));
		// Cap du pied lu sur son axe transversal (X), défini même pied très incliné.
		const across = new THREE.Vector3(1, 0, 0).applyQuaternion(world);
		return { thigh, foot, yaw: Math.atan2(-across.z, across.x) - wantedYaw };
	};
	let best = footYaw(0);
	if (bend > 1e-3 && Math.abs(best.yaw) > 1e-4) {
		// Racine la plus proche de 0 (continuité d'une image à l'autre) : balayage de −40° à 40°
		// par pas de 2°, puis dichotomie dans l'intervalle trouvé. Sans racine : pas de pivot.
		let interval: [number, number] | null = null;
		for (let i = 0; i <= 20 && !interval; i++) {
			for (const dir of i === 0 ? [1] : [1, -1]) {
				const a = dir * 2 * i;
				const b = a + dir * 2;
				if (Math.abs(b) > 40) continue;
				if (Math.sign(footYaw(a).yaw) !== Math.sign(footYaw(b).yaw)) {
					interval = [a, b];
					break;
				}
			}
		}
		if (interval) {
			let [lo, hi] = interval;
			const loSign = Math.sign(footYaw(lo).yaw);
			for (let i = 0; i < 30; i++) {
				const mid = (lo + hi) / 2;
				const r = footYaw(mid);
				if (Math.sign(r.yaw) === loSign) lo = mid;
				else hi = mid;
				best = r;
			}
		}
	}
	return {
		[`thigh_${side}`]: best.thigh,
		[`calf_${side}`]: calf,
		[`foot_${side}`]: best.foot
	};
}

/**
 * Angles du pied pour que la plante soit inclinée de `tilt` degrés dans le monde (0 = à plat,
 * > 0 = talon levé), quelle que soit l'orientation de la jambe (flexion + abduction) : on part
 * du pied « en flexion pure » puis on applique la plus petite rotation qui met la plante à
 * l'inclinaison voulue (pas de rotation inutile du pied autour de la jambe).
 */
function flatFoot(pitch: number, thigh: Deg3, calf: Deg3, tilt: number): Deg3 {
	const parent = new THREE.Quaternion()
		.setFromAxisAngle(AXIS_X, pitch)
		.multiply(quatOf(thigh))
		.multiply(quatOf(calf));
	const flex = tilt * RAD - (thigh[0] * RAD + pitch) - calf[0] * RAD;
	const current = parent.clone().multiply(quatOf([flex * DEG, 0, 0]));
	const normal = UP.clone().applyQuaternion(current);
	const wanted = UP.clone().applyAxisAngle(AXIS_X, tilt * RAD);
	const swing = new THREE.Quaternion().setFromUnitVectors(normal, wanted);
	const world = swing.multiply(current);
	return toDeg3(parent.invert().multiply(world));
}
const AXIS_X = new THREE.Vector3(1, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Pied en l'air : mélange (poids `w`, 0 → 1) entre l'angle donné par `legTo` (pied orienté dans
 * le monde, utile au contact) et un angle RELATIF à la jambe `local` (par défaut : la flexion
 * du pied à plat, bornée à 15° de flexion dorsale). Évite la flexion dorsale exagérée d'un pied « à plat » quand
 * le genou est fléchi en l'air (borne active AAOS : 20°).
 */
export function relaxFoot(leg: Bones, side: 'l' | 'r', w: number, local?: number): Bones {
	const key = `foot_${side}`;
	// Sans angle imposé : on garde la flexion du pied « à plat », bornée à 15° de flexion
	// dorsale (pointe à peine plus basse), et on retire le roulis.
	local ??= Math.max((leg[key] ?? [0, 0, 0])[0], -15);
	// Interpolation de rotations (slerp) : le pied suit aussi la jambe en roulis (pas d'éversion
	// forcée pour rester « à plat »), sans passer par des orientations parasites.
	const q = quatOf(leg[key] ?? [0, 0, 0]).slerp(quatOf([local ?? 0, 0, 0]), w);
	leg[key] = toDeg3(q);
	return leg;
}

/**
 * Pied qui QUITTE le sol (k : 0 posé → 1 pose finale), sans frotter : le talon se lève d'abord
 * en pivotant sur l'avant-pied (`pivot` degrés, la base des orteils ne bouge pas), puis la
 * cheville rejoint sa position finale `to` (décalage depuis la cheville au repos : [x, y, z])
 * pendant que le pied prend son inclinaison finale `tilt` (monde, > 0 = talon levé).
 * Renvoie la cible de cheville et l'inclinaison du pied, à donner à `legTo`.
 */
export function peelOff(
	side: 'l' | 'r',
	k: number,
	to: V3,
	tilt: number,
	pivot = 30
): { at: V3; foot: number } {
	const t0 = pivot * smooth(k / 0.2);
	const [py, pz] = heelRaise(t0);
	const g = smooth((k - 0.15) / 0.85);
	// Déplacement horizontal (et inclinaison) commencé APRÈS le décollage et terminé AVANT la
	// pose : le pied monte et se pose à la verticale, sans glisser sur le sol (C2).
	// C9b : départ à k = 0,32 et fin à 0,82 (et non 0,25 → 0,9), bosse de 5 cm : avec le vrai
	// pivot de l'avant-pied, la pointe n'était qu'à 0,5 cm du sol quand le pied partait.
	const h = smooth((k - 0.32) / 0.5);
	const rest = ankle(side);
	return {
		at: [
			rest[0] + to[0] * h,
			// + bosse de 5 cm : la pointe reste au-dessus du sol pendant que le pied se déplace.
			rest[1] + py * (1 - g) + to[1] * g + 0.05 * Math.sin(Math.PI * g),
			rest[2] + pz * (1 - h) + to[2] * h
		],
		foot: t0 * (1 - h) + tilt * h
	};
}

/**
 * Jambe debout qui se lève vers une pose donnée en angles (`thigh` flexion, `abd` abduction,
 * `calf` flexion du genou, `foot` angle local de la cheville), k : 0 (pied posé) → 1, sans
 * frotter le sol (voir `peelOff`). La pose finale est atteinte exactement (même cheville).
 */
export function liftLeg(
	side: 'l' | 'r',
	pelvis: V3,
	k: number,
	pose: {
		thigh: number;
		calf: number;
		foot: number;
		abd?: number;
		hipLift?: number;
		bump?: number;
		brake?: number;
	},
	pivot = 30
): Bones {
	const sign = side === 'l' ? 1 : -1;
	// `hipLift` : flexion de hanche passagère (degrés) pour décoller le pied quand le genou
	// plie beaucoup (talon-fesse) : le genou avance un peu, le pied monte au lieu de reculer.
	const g = smooth((k - 0.15) / 0.85);
	const hipLift = (pose.hipLift ?? 0) * Math.sin(Math.PI * g) ** 2;
	// Le genou plie d'abord lentement (g²) : le pied monte avant de reculer.
	const gKnee = g * g;
	// Après le décollage du talon, les ANGLES progressent (la cheville décrit l'arc naturel
	// autour du genou, cuisse immobile pour un talon-fesse) ; la position est ensuite atteinte
	// exactement par legTo.
	const t0 = pivot * smooth(k / 0.2);
	const [py, pz] = heelRaise(t0);
	const thighQ = quatOf([pose.thigh * g - hipLift, 0, sign * (pose.abd ?? 0) * g]);
	const knee = new THREE.Vector3(0, -THIGH, 0).applyQuaternion(thighQ);
	const shin = new THREE.Vector3(0, -SHIN, 0)
		.applyQuaternion(quatOf([pose.calf * gKnee, 0, 0]))
		.applyQuaternion(thighQ);
	const hip: V3 = [pelvis[0] + sign * HIP_X, pelvis[1] - HIP_DROP, pelvis[2]];
	const rest = ankle(side);
	const at: V3 = [
		hip[0] + knee.x + shin.x,
		// + bosse de 4 cm : la pointe reste au-dessus du sol pendant que le pied se déplace.
		hip[1] + knee.y + shin.y + py * (1 - g) + (pose.bump ?? 0.06) * Math.sin(Math.PI * g),
		hip[2] + knee.z + shin.z + pz * (1 - g)
	];
	// Jambe encore « au repos » au début : on vise la cheville au sol (pas de dérive du bassin).
	const w0 = 1 - smooth(k / 0.15);
	// `brake` : près du sol, le déplacement horizontal est freiné (décollage du talon et bosse
	// non freinés) : le pied décolle et se repose presque à la verticale. Utile quand la jambe
	// monte loin devant (montée de genou, C2 : 3 cm de glissement à la pose).
	const hs = pose.brake ? smooth(g / pose.brake) : 1;
	const base: V3 = [hip[0] + knee.x + shin.x, hip[1] + knee.y + shin.y, hip[2] + knee.z + shin.z];
	const target: V3 = [
		rest[0] + (base[0] - rest[0]) * (1 - w0) * hs + (at[0] - base[0]),
		rest[1] + (base[1] - rest[1]) * (1 - w0) + (at[1] - base[1]),
		rest[2] + (base[2] - rest[2]) * (1 - w0) * hs + (at[2] - base[2])
	];
	const foot = t0 * (1 - g) + (pose.thigh * g + pose.calf * gKnee + pose.foot * g) - hipLift;
	// Une fois décollé, le pied suit la jambe (pas d'éversion forcée pour rester à plat).
	return relaxFoot(legTo(side, pelvis, target, { foot }), side, smooth((k - 0.2) / 0.4), pose.foot);
}

/**
 * Talon vers la fesse, debout, CUISSE VERTICALE du début à la fin (flexion du genou
 * debout, étirement du quadriceps). k : 0 (pied à plat au sol) → 1 (genou à `knee`°, pied à
 * `foot`° de flexion plantaire). La cheville décrit l'arc autour du genou ; avant de partir
 * en arrière, le pied quitte le sol à la verticale (2,5 cm, le genou avance un instant de
 * quelques centimètres) et reste à plat dans l'espace : la pointe ne frotte pas le sol.
 * C2 bis : `peelOff` / `liftLeg` faisaient d'abord monter le pied droit dessous, le genou
 * partait de 20 à 30 cm en avant (hanche fléchie de 40°) avant de revenir.
 */
export function curlLeg(
	side: 'l' | 'r',
	pelvis: V3,
	k: number,
	pose: { knee: number; foot: number }
): Bones {
	const knee = pose.knee * smooth(k);
	const r = knee * RAD;
	// Pied d'abord à plat dans l'espace (cheville en flexion dorsale de 8° au plus), puis
	// passage progressif à la flexion plantaire finale.
	const blend = smooth(Math.pow(Math.max(0, knee - 8) / (pose.knee - 8), 1.5));
	const local = -Math.min(knee, 8) * (1 - blend) + pose.foot * blend;
	const lift = 0.025 * Math.sin(Math.PI * Math.min(1, k / 0.6));
	const back = smooth((k - 0.06) / 0.3);
	const rest = ankle(side);
	const target: V3 = [
		rest[0] + pelvis[0] - STAND_PELVIS[0],
		rest[1] + SHIN * (1 - Math.cos(r)) + lift,
		rest[2] + pelvis[2] - STAND_PELVIS[2] - SHIN * Math.sin(r) * back
	];
	return legTo(side, pelvis, target, { foot: knee + local });
}

/**
 * Trajectoire de la cheville pour poser le pied sur une marche (k : 0 au sol → 1 sur la marche) :
 * le pied MONTE d'abord au-dessus du nez de marche (5 cm de marge), avance ensuite, puis se
 * pose. Renvoie [avancée 0 → 1, hauteur] ; la pointe ne traverse jamais la marche.
 */
export function stepPath(k: number, height: number, clearance = 0.05): [number, number] {
	// Avancée terminée à k = 0,85, AVANT la pose verticale (pas de glissement à l'atterrissage).
	const up = (height + clearance) * smooth(k / 0.5) - clearance * smooth((k - 0.65) / 0.35);
	return [smooth((k - 0.3) / 0.55), up];
}

/** Inclinaison du pied (degrés, talon levé) qui monte la cheville de `rise` (inverse de `heelRaise`). */
export function heelTiltFor(rise: number): number {
	let lo = 0;
	let hi = 80;
	for (let i = 0; i < 30; i++) {
		const mid = (lo + hi) / 2;
		if (heelRaise(mid)[0] < rise) lo = mid;
		else hi = mid;
	}
	return (lo + hi) / 2;
}

/**
 * Déplacement de la cheville quand le pied pivote autour de l'avant du pied (talon qui
 * monte, θ > 0, ou qui descend sous le bord d'une marche, θ < 0) : l'avant du pied reste fixe.
 */
export function heelRaise(degrees: number): [number, number] {
	const t = degrees * RAD;
	return [
		BALL_DOWN * Math.cos(t) + BALL_FWD * Math.sin(t) - BALL_DOWN,
		BALL_DOWN * Math.sin(t) - BALL_FWD * Math.cos(t) + BALL_FWD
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
 * Exception du contrôle qualité des marches sur place : le pied d'appui recule au sol, comme
 * sur un tapis roulant, pour que le personnage reste au centre de l'écran (boucle sans fin).
 * Ce glissement est voulu et régulier ; tout autre glissement reste un défaut.
 */
export const TREADMILL_QC: QcNotes = {
	slides: [
		{
			bones: ['foot_l', 'ball_l', 'foot_r', 'ball_r'],
			reason: 'marche sur place, comme sur un tapis roulant : le pied d’appui recule au sol'
		}
	]
};

/** Appui : 60 % du cycle ; envol : 40 %. */
const STANCE = 0.6;

/**
 * Cheville et pied d'une jambe à la phase φ de la marche sur place.
 * - Appui : le pied recule à vitesse constante (« tapis roulant »), à plat ou incliné.
 * - Envol : trajectoire d'Hermite qui part et arrive À LA VITESSE DE L'APPUI (aucune cassure
 *   de vitesse au décollage ni à la pose), hauteur en sin² (vitesse verticale nulle au contact),
 *   et petit arc vers l'extérieur quand les pieds sont sur une ligne (le pied contourne l'autre).
 * - `relax` (0 → 1 → 0 pendant l'envol) : part de l'angle du pied donnée RELATIVEMENT à la jambe
 *   (`swingFoot`) plutôt que dans le monde ; un pied « à plat » dans le monde, jambe en arrière,
 *   demanderait une flexion dorsale bien au-delà des 20° actifs (AAOS).
 */
function walkAnkle(
	side: 'l' | 'r',
	phase: number,
	style: WalkStyle
): { at: V3; foot: number; relax: number; swingFoot: number } {
	const f = ((phase % 1) + 1) % 1;
	const outward = side === 'l' ? 1 : -1;
	const x = outward * (HIP_X - style.narrow);
	const s = style.stride * style.dir;
	const rolls = style.dir === 1 && style.foot >= 0;
	// Cheville en flexion plantaire légère pendant l'envol ; sur les talons, pointe tenue relevée
	// (12° de flexion dorsale, sous les 20° actifs).
	const swingFoot = style.foot < 0 ? -12 : style.foot > 0 ? 25 : 5;
	if (f < STANCE) {
		// Appui : le pied recule ; le talon se décolle à la fin (sauf sur les talons).
		const q = f / STANCE;
		const roll = rolls ? 25 * smooth((q - 0.7) / 0.3) : 0;
		const tilt = style.foot + roll;
		const [dy, dz] = tilt > 0 ? heelRaise(tilt) : [0, 0];
		return { at: [x, ANKLE_Y + dy, s * (1 - 2 * q) + dz], foot: tilt, relax: 0, swingFoot };
	}
	const q = (f - STANCE) / (1 - STANCE);
	const m = smooth(q);
	const endTilt = rolls ? style.foot + 25 : style.foot;
	const tilt = endTilt + (style.foot - endTilt) * smooth(q / 0.6);
	const [dy0, dz0] = endTilt > 0 ? heelRaise(endTilt) : [0, 0];
	// Arrivée sur l'inclinaison de l'appui (sur la pointe : talon déjà levé à la pose).
	const [dy1, dz1] = style.foot > 0 ? heelRaise(style.foot) : [0, 0];
	// Hermite de −s à +s, vitesse de l'appui (−2s / 0,6 par cycle) aux deux bouts.
	const v = ((-2 * s) / STANCE) * (1 - STANCE);
	const z =
		(2 * q ** 3 - 3 * q ** 2 + 1) * -s +
		(q ** 3 - 2 * q ** 2 + q) * v +
		(-2 * q ** 3 + 3 * q ** 2) * s +
		(q ** 3 - q ** 2) * v;
	const arc = Math.sin(Math.PI * q);
	const relaxEnd = style.foot < 0 || style.dir === -1 ? 0.97 : 0.8;
	return {
		at: [
			x + outward * Math.max(0, style.narrow - 0.02) * arc,
			ANKLE_Y + dy0 * (1 - m) + dy1 * m + style.lift * arc ** 2 * 1.2,
			z + dz0 * (1 - m) + dz1 * m
		],
		foot: tilt,
		// Le pied retrouve son inclinaison d'appui AVANT la pose (dernier 20 % de l'envol) : il se
		// pose à plat, sans pivoter sur la cheville une fois au sol. Sur les talons ou en marche
		// arrière, la jambe n'est pas encore devant : on garde l'angle relatif jusqu'au bout.
		relax: q < relaxEnd ? Math.sin((Math.PI * q) / relaxEnd) : 0,
		swingFoot
	};
}

/**
 * Pose d'une jambe de marche : angles par IK, pied mélangé monde / relatif pendant l'envol.
 * `yaw` (degrés) : pied tourné autour de l'axe vertical du bassin (demi-tour par petits pas :
 * le pied posé garde son orientation pendant que le corps tourne) ; la hanche tourne d'autant.
 */
function walkLeg(side: 'l' | 'r', pelvis: V3, a: ReturnType<typeof walkAnkle>, yaw = 0): Bones {
	// Toute la jambe tourne autour de l'axe vertical de SA hanche (rotation de hanche) ; on vise
	// donc, avant cette rotation, le point qui retombe sur la cheville tournée autour du bassin :
	// T = n + h − R(−yaw)·h (h : hanche, horizontalement).
	const hx = side === 'l' ? HIP_X : -HIP_X;
	const c = Math.cos(yaw * RAD);
	const sn = Math.sin(yaw * RAD);
	const [nx, ny, nz] = a.at;
	const target: V3 = yaw ? [nx + hx - hx * c, ny, nz - hx * sn] : a.at;
	const leg = legTo(side, pelvis, target, { foot: a.foot });
	const key = `foot_${side}`;
	const [fx, fy, fz] = leg[key] ?? [0, 0, 0];
	leg[key] = [fx + (a.swingFoot - fx) * a.relax, fy, fz];
	if (yaw) {
		const thigh = `thigh_${side}`;
		leg[thigh] = thenAbout([0, 1, 0], yaw, leg[thigh] ?? [0, 0, 0]);
	}
	return leg;
}

/** Pose des jambes, du bassin et des bras pour la marche sur place à la phase φ. */
export function walkPose(
	phase: number,
	style: WalkStyle = NORMAL_WALK,
	yaw: { l: number; r: number } = { l: 0, r: 0 }
): { pelvis: V3; bones: Bones } {
	// Le bassin monte un peu au milieu de chaque appui.
	const pelvis: V3 = [0, style.pelvisY + 0.012 * Math.cos(4 * Math.PI * (phase - 0.15)), 0];
	const left = walkAnkle('l', phase, style);
	const right = walkAnkle('r', phase + 0.5, style);
	const swing = 18 * Math.sin(2 * Math.PI * (phase - 0.15)) * style.dir;
	return {
		pelvis,
		bones: {
			...walkLeg('l', pelvis, left, yaw.l),
			...walkLeg('r', pelvis, right, yaw.r),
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
 * Bras (humérus) décrit comme en clinique : `elevation` (0 = le long du corps, 90 = à
 * l'horizontale), `plane` (plan d'élévation : 0 = abduction dans le plan frontal, 90 = flexion
 * vers l'avant, < 0 = en arrière du plan frontal) et `rotation` (+ = rotation externe), comptée
 * après le chemin le plus court depuis le bras pendant — la convention du contrôle qualité
 * (qc/joint-angles.ts) : la rotation demandée est exactement celle qui sera mesurée.
 */
export function armPose(side: 'l' | 'r', elevation: number, plane: number, rotation: number): Deg3 {
	const sign = side === 'l' ? 1 : -1;
	const e = elevation * RAD;
	const pl = plane * RAD;
	const dir = new THREE.Vector3(
		sign * Math.sin(e) * Math.cos(pl),
		-Math.cos(e),
		Math.sin(e) * Math.sin(pl)
	);
	const swing = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
	const twist = new THREE.Quaternion().setFromAxisAngle(
		new THREE.Vector3(0, 1, 0),
		sign * rotation * RAD
	);
	return toDeg3(swing.multiply(twist));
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
