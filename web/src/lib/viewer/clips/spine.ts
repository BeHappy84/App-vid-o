/**
 * Clips du rachis (lombaire, cervical, dorsal) : fiches de scripts/exercises/rachis-lombaire.js
 * et rachis-cervical.js. Mêmes règles que ../exercise-clips.ts.
 */
import * as THREE from 'three';
import {
	BODY,
	pitched,
	upHoldDown,
	type ClipSpec,
	type Deg3,
	type FramePose,
	type V3
} from '../clip-builder.ts';
import {
	ankle,
	ARMS_RELAXED,
	chairUnderPelvis,
	halves,
	legTo,
	limb,
	matUnder,
	PRONE,
	PRONE_ARMS_UNDER_HEAD,
	PRONE_LEGS,
	PRONE_PELVIS,
	QUAD_BODY,
	QUAD_PELVIS,
	QUADRUPED,
	SEATED,
	SEATED_PELVIS,
	SIDE_LYING,
	SIDE_LYING_LEFT,
	SIDE_PELVIS,
	smooth,
	swivel,
	SUPINE_ARMS,
	SUPINE_KNEES_BENT,
	SUPINE_PELVIS,
	thenAbout,
	toDeg3,
	type Bones
} from './common.ts';

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

/** Orientation du corps tournée autour d'un axe du monde (degrés). */
function turned(base: THREE.Quaternion, axis: V3, degrees: number): THREE.Quaternion {
	return new THREE.Quaternion()
		.setFromAxisAngle(new THREE.Vector3(...axis), degrees * RAD)
		.multiply(base);
}

/** Colonne répartie sur ses trois étages (degrés au total, X flexion, Y rotation, Z inclinaison). */
function spine(
	x: number,
	y = 0,
	z = 0,
	weights: [number, number, number] = [0.3, 0.35, 0.35]
): Bones {
	const [a, b, c] = weights;
	return {
		spine_01: [x * a, y * a, z * a],
		spine_02: [x * b, y * b, z * b],
		spine_03: [x * c, y * c, z * c]
	};
}

/** Pieds à plat bloqués (couché sur le dos, genoux pliés). */
const FEET_LOCK = { foot_l: [0, 0, 0], foot_r: [0, 0, 0] } as const;

// =============================================================================================
// Rachis lombaire
// =============================================================================================

const genouPoitrine: ClipSpec = {
	slug: 'genou-poitrine',
	duration: 5,
	frame(p): FramePose {
		// Genou gauche ramené à deux mains vers la poitrine, tenue, pied reposé.
		const k = upHoldDown(p, 0.25, 0.4, 0.25);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				...SUPINE_KNEES_BENT,
				thigh_l: [-45 - 75 * k, 0, 0],
				calf_l: [100 + 25 * k, 0, 0],
				upperarm_l: [-55 * k, 0, 8 - 4 * k],
				upperarm_r: [-50 * k, 0, -8 + 18 * k],
				lowerarm_l: [-40 * k, 0, 0],
				lowerarm_r: [-45 * k, 0, 0]
			},
			lock: { foot_r: [0, 0, 0] }
		};
	},
	props: matUnder()
};

const deuxGenouxPoitrine: ClipSpec = {
	slug: 'deux-genoux-poitrine',
	duration: 6,
	frame(p): FramePose {
		// Un genou puis l'autre vers la poitrine, tenue, puis un pied après l'autre.
		const l = p < 0.5 ? smooth(p / 0.18) : 1 - smooth((p - 0.7) / 0.13);
		const r = p < 0.5 ? smooth((p - 0.15) / 0.18) : 1 - smooth((p - 0.82) / 0.13);
		const hands = Math.min(l, r);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				...SUPINE_KNEES_BENT,
				thigh_l: [-45 - 75 * l, 0, 0],
				calf_l: [100 + 25 * l, 0, 0],
				thigh_r: [-45 - 75 * r, 0, 0],
				calf_r: [100 + 25 * r, 0, 0],
				upperarm_l: [-55 * hands, 0, 8],
				upperarm_r: [-55 * hands, 0, -8],
				lowerarm_l: [-45 * hands, 0, 0],
				lowerarm_r: [-45 * hands, 0, 0]
			}
		};
	},
	ground: 'each',
	props: matUnder()
};

const rotationLombaire: ClipSpec = {
	slug: 'rotation-lombaire-couche',
	duration: 7,
	frame(p): FramePose {
		// Genoux qui descendent d'un côté, retour, puis de l'autre ; épaules au sol.
		const [a, b] = halves(p, (q) => upHoldDown(q, 0.35, 0.25, 0.35));
		const roll = 26 * (a - b);
		return {
			body: BODY.supine,
			// Le bord du bassin qui tourne s'enfoncerait dans le tapis : on le soulève d'autant.
			pelvis: [SUPINE_PELVIS[0], SUPINE_PELVIS[1] + 0.0006 * Math.abs(roll), SUPINE_PELVIS[2]],
			bones: {
				...SUPINE_KNEES_BENT,
				// Le bassin tourne avec les jambes, le thorax reste à plat.
				pelvis: [0, roll, 0],
				spine_01: [0, -roll * 0.6, 0],
				spine_02: [0, -roll * 0.4, 0],
				// Bras écartés en croix.
				upperarm_l: [0, 0, 85],
				upperarm_r: [0, 0, -85]
			},
			// Pieds posés à plat : ils restent en place pendant que les genoux descendent
			// (C2 : ils glissaient de 6 cm avec les jambes).
			lock: { foot_l: [0, 0, 0], foot_r: [0, 0, 0] }
		};
	},
	props: matUnder()
};

const basculeBassin: ClipSpec = {
	slug: 'bascule-bassin-couche',
	duration: 5,
	frame(p): FramePose {
		// Rétroversion (dos plaqué), relâché, légère antéversion (dos creusé), relâché.
		const tilt = -10 * Math.sin(2 * Math.PI * p);
		// Le bassin pivote autour de la charnière lombo-sacrée (base de spine_01, 10 cm au-dessus
		// de l'origine du bassin) : on recale le bassin pour que cette charnière ne bouge pas
		// (sinon le dos et la tête glissent sur le tapis). Repère couché : Z du corps = haut.
		const t = (tilt * Math.PI) / 180;
		const pelvis: V3 = [
			SUPINE_PELVIS[0],
			SUPINE_PELVIS[1] - 0.1 * Math.sin(t),
			SUPINE_PELVIS[2] - 0.1 * (Math.cos(t) - 1)
		];
		return {
			body: BODY.supine,
			pelvis,
			bones: {
				...SUPINE_KNEES_BENT,
				pelvis: [tilt, 0, 0],
				// Seul le bassin bascule : la colonne lombaire compense entièrement, le thorax et la
				// tête restent posés (C2 : la tête s'enfonçait de 3 cm dans le tapis).
				spine_01: [-tilt, 0, 0],
				thigh_l: [-45 - tilt, 0, 0],
				thigh_r: [-45 - tilt, 0, 0],
				// Mains posées sur le ventre.
				upperarm_l: [-25, -30, 18],
				upperarm_r: [-25, 30, -18],
				lowerarm_l: [-95, 0, 0],
				lowerarm_r: [-95, 0, 0],
				// Poignets fléchis (75°, borne AAOS 80°) : la paume à plat sur le ventre.
				hand_l: [75, 0, 0],
				hand_r: [75, 0, 0]
			},
			// Mains vraiment posées sur le ventre, poignets écartés de 26 cm (les doigts ne se
			// croisent pas) ; avant C2 bis, les avant-bras restaient dressés vers le plafond.
			reach: {
				hand_l: { bone: 'spine_01', offset: [0.12, 0.13, 0.13] },
				hand_r: { bone: 'spine_01', offset: [0.12, 0.13, -0.13] }
			},
			lock: FEET_LOCK
		};
	},
	// C6 : avant C2 bis, les avant-bras restaient dressés vers le plafond.
	qc: {
		contacts: [
			{
				bones: ['hand_l', 'hand_r'],
				on: 'body',
				targets: ['pelvis', 'spine_01', 'spine_02'],
				reason: 'fiche : mains posées sur le ventre'
			}
		]
	},
	props: matUnder()
};

/**
 * Sur le ventre, le buste se redresse par la colonne (le bassin reste posé) en appui sur les
 * avant-bras (« sphinx ») ou sur les mains. Les bras sont calculés dans le plan vertical.
 */
const EXT_WEIGHTS: [number, number, number] = [0.45, 0.33, 0.22];

/** Épaule (x, y), monde, avant la mise au sol, pour une extension totale `e` (degrés). */
function proneShoulder(
	e: number,
	weights: readonly [number, number, number] = EXT_WEIGHTS
): [number, number] {
	const a1 = e * weights[0] * RAD;
	const a2 = a1 + e * weights[1] * RAD;
	const a3 = e * RAD;
	const x = PRONE_PELVIS[0] - 0.1 - 0.12 * (Math.cos(a1) + Math.cos(a2) + Math.cos(a3));
	const y = PRONE_PELVIS[1] + 0.12 * (Math.sin(a1) + Math.sin(a2) + Math.sin(a3));
	return [x, y];
}

/**
 * Angles d'épaule et de coude (flexion, degrés) pour poser le poignet en `hand` depuis
 * l'épaule `shoulder`, le haut du buste incliné de `e` ; coude vers les pieds.
 */
function proneArm(shoulder: [number, number], hand: [number, number], e: number): [number, number] {
	const [l1, l2] = [0.29, 0.26];
	const dx = hand[0] - shoulder[0];
	const dy = hand[1] - shoulder[1];
	const reach = Math.min(Math.hypot(dx, dy), l1 + l2 - 1e-4);
	const bend =
		Math.PI -
		Math.acos(Math.min(Math.max((l1 ** 2 + l2 ** 2 - reach ** 2) / (2 * l1 * l2), -1), 1));
	const alpha = Math.atan2(l2 * Math.sin(bend), l1 + l2 * Math.cos(bend));
	// Direction du bras (monde, x vers les pieds) : le coude part vers les pieds.
	const upper = Math.atan2(dy, dx) + alpha;
	const lower = upper - bend;
	return [upper * DEG + e, (lower - upper) * DEG];
}

/** Extension bras tendus : la main reste posée à côté de l'épaule de départ. */
// 45° au plus : borne passive d'extension du tronc (AAOS 25° + 20°, contrôle C2).
const PRESS_UP: [number, number] = [6, 45];
const PRESS_HAND: [number, number] = [proneShoulder(PRESS_UP[0])[0] + 0.06, 0.05];

const extensionBrasTendus: ClipSpec = {
	slug: 'extension-lombaire-bras-tendus',
	duration: 4.5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.3, 0.15, 0.4);
		const e = PRESS_UP[0] + (PRESS_UP[1] - PRESS_UP[0]) * k;
		const [upper, lower] = proneArm(proneShoulder(e), PRESS_HAND, e);
		return {
			body: PRONE,
			pelvis: PRONE_PELVIS,
			bones: {
				...PRONE_LEGS,
				...spine(-e, 0, 0, EXT_WEIGHTS),
				neck_01: [8 - 8 * k, 0, 0],
				upperarm_l: [upper, 0, 0],
				upperarm_r: [upper, 0, 0],
				lowerarm_l: [lower, 0, 0],
				lowerarm_r: [lower, 0, 0],
				hand_l: [-70, 0, 0],
				hand_r: [-70, 0, 0]
			}
		};
	},
	// Fiche : « le dos détendu (seuls les bras travaillent) ».
	qc: {
		passive: {
			motions: ['trunk.extension'],
			reason: 'extension du dos poussée par les bras, dos détendu (fiche, méthode McKenzie)'
		}
	},
	props: matUnder()
};

/**
 * Sphinx : le buste se redresse sur les avant-bras, qui restent POSÉS (coudes fixes au sol, le
 * bassin ne bouge pas). Épaule-coude = longueur du bras (29 cm) à tout instant : la courbure se
 * répartit différemment le long du dos selon la hauteur (d'abord le bas du dos, puis le haut),
 * ce qui garde l'épaule à la bonne distance du coude. Coude choisi une fois pour toutes pour que
 * cela tienne sur toute l'amplitude (écart < 1 mm).
 */
const SPHINX: [number, number] = [28, 40];
const UPPER_ARM = 0.29;
const ELBOW_Y = 0.045;
/** Répartition de l'extension sur spine_01/02/03 : t = 0 bas du dos, t = 1 haut du dos. */
const sphinxWeights = (t: number): [number, number, number] => [
	0.6 - 0.4 * t,
	0.3 + 0.05 * t,
	0.1 + 0.35 * t
];
const armGap = (e: number, t: number, elbowX: number): number => {
	const [x, y] = proneShoulder(e, sphinxWeights(t));
	return Math.hypot(x - elbowX, y - ELBOW_Y) - UPPER_ARM;
};
/** Répartition (t) qui met l'épaule à 29 cm du coude, la plus proche possible. */
function sphinxSpread(e: number, elbowX: number): number {
	let best = 0;
	for (let i = 0; i <= 200; i++) {
		const t = i / 200;
		if (Math.abs(armGap(e, t, elbowX)) < Math.abs(armGap(e, best, elbowX))) best = t;
	}
	return best;
}
const SPHINX_ELBOW_X = (() => {
	let best = { x: 0, worst: Infinity };
	for (let x = PRONE_PELVIS[0] - 0.9; x <= PRONE_PELVIS[0] - 0.3; x += 0.0025) {
		let worst = 0;
		for (let e = SPHINX[0]; e <= SPHINX[1]; e += 1)
			worst = Math.max(worst, Math.abs(armGap(e, sphinxSpread(e, x), x)));
		if (worst < best.worst) best = { x, worst };
	}
	return best.x;
})();

const extensionCoudes: ClipSpec = {
	slug: 'extension-lombaire-sur-coudes',
	duration: 6,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.25, 0.45, 0.25);
		const e = SPHINX[0] + (SPHINX[1] - SPHINX[0]) * k;
		const t = sphinxSpread(e, SPHINX_ELBOW_X);
		const shoulder = proneShoulder(e, sphinxWeights(t));
		const dir = Math.atan2(ELBOW_Y - shoulder[1], SPHINX_ELBOW_X - shoulder[0]) * DEG;
		return {
			body: PRONE,
			pelvis: PRONE_PELVIS,
			bones: {
				...PRONE_LEGS,
				...spine(-e, 0, 0, sphinxWeights(t)),
				neck_01: [6 - 6 * k, 0, 0],
				upperarm_l: [dir + e, 0, 0],
				upperarm_r: [dir + e, 0, 0],
				lowerarm_l: [-180 - dir, 0, 0],
				lowerarm_r: [-180 - dir, 0, 0]
			}
		};
	},
	// Fiche : « fesses détendues », le buste est porté par les avant-bras.
	qc: {
		passive: {
			motions: ['trunk.extension'],
			reason: 'extension du dos portée par les avant-bras, dos et fesses détendus (fiche)'
		}
	},
	props: matUnder()
};

/**
 * Planche ventrale sur les avant-bras : `e` = inclinaison du corps (tête en haut), `t` =
 * pente des cuisses. Les épaules restent au-dessus des coudes.
 */
const SHOULDER_Y = 0.36;
const TRUNK = 0.46;
function plankPose(
	e: number,
	t: number,
	knees: boolean
): { body: THREE.Quaternion; pelvis: V3; bones: Bones } {
	const pelvisY = SHOULDER_Y - TRUNK * Math.sin(e * RAD);
	const pelvisX = TRUNK * Math.cos(e * RAD) - 0.3;
	return {
		body: pitched(PRONE, -e),
		pelvis: [pelvisX, pelvisY, 0],
		bones: {
			// Bras vertical sous l'épaule, avant-bras à plat vers l'avant.
			upperarm_l: [-(90 - e), 0, 6],
			upperarm_r: [-(90 - e), 0, -6],
			lowerarm_l: [-90, 0, 0],
			lowerarm_r: [-90, 0, 0],
			neck_01: [-e * 0.5, 0, 0],
			thigh_l: [e - t, 0, 0],
			thigh_r: [e - t, 0, 0],
			...(knees
				? { calf_l: [t, 0, 0], calf_r: [t, 0, 0], foot_l: [60, 0, 0], foot_r: [60, 0, 0] }
				: {
						// Orteils repliés, cheville fixe : le pied pivote avec la jambe autour de
						// l'avant-pied (C2 : la cheville qui bougeait faisait glisser les pieds de 7 cm).
						foot_l: [-15, 0, 0],
						foot_r: [-15, 0, 0]
					})
		}
	};
}

const gainageVentralGenoux: ClipSpec = {
	slug: 'gainage-ventral-genoux',
	duration: 6,
	frame(p): FramePose {
		// Le bassin décolle jusqu'à l'alignement épaules-hanches-genoux, tenue, repos.
		const k = upHoldDown(p, 0.2, 0.55, 0.2);
		const e = 28 - 8.5 * k;
		const hipY = SHOULDER_Y - (TRUNK + 0.05) * Math.sin(e * RAD);
		const t = Math.asin(Math.min((hipY - 0.05) / 0.42, 1)) * DEG;
		return plankPose(e, t, true);
	},
	props: matUnder()
};

const gainageVentral: ClipSpec = {
	slug: 'gainage-ventral',
	duration: 6,
	frame(p): FramePose {
		// Bassin au sol, puis le corps se tend d'un bloc (appui sur la pointe des pieds).
		const k = upHoldDown(p, 0.2, 0.55, 0.2);
		const e = 26 - 15 * k;
		const hipY = SHOULDER_Y - (TRUNK + 0.05) * Math.sin(e * RAD);
		const t = Math.asin(Math.min(Math.max((hipY - 0.1) / 0.82, 0), 1)) * DEG;
		return plankPose(e, t, false);
	},
	ground: 'each',
	// Avant-pieds et coudes immobiles en moyenne : le corps se tend entre ses appuis.
	anchors: ['ball_l', 'ball_r', 'lowerarm_l', 'lowerarm_r'],
	props: matUnder()
};

/**
 * Planche latérale sur l'avant-bras gauche (couché sur le côté gauche). Au repos, le bassin
 * et les jambes sont au sol, le buste soulevé sur l'avant-bras ; puis tout le corps s'aligne
 * en pivotant autour des genoux ou des pieds.
 */
function sidePlank(slug: string, knees: boolean): ClipSpec {
	const rest = 28;
	const line = knees ? 19 : 11;
	return {
		slug,
		duration: 6,
		frame(p): FramePose {
			const k = upHoldDown(p, 0.2, 0.55, 0.2);
			const tilt = rest + (line - rest) * k;
			// Jambes ramenées à plat au repos (rotation inverse de celle du corps).
			const legs = -tilt * (1 - k);
			return {
				body: turned(SIDE_LYING_LEFT, [0, 0, 1], tilt),
				pelvis: SIDE_PELVIS,
				bones: {
					// Avant-bras gauche au sol, coude sous l'épaule ; main droite sur la hanche.
					upperarm_l: [0, 0, 90 - tilt],
					lowerarm_l: [-90, 0, 0],
					upperarm_r: [0, 0, -10],
					lowerarm_r: [-30, 0, 0],
					thigh_l: [0, 0, legs],
					thigh_r: [0, 0, legs],
					...(knees ? { calf_l: [90, 0, 0], calf_r: [90, 0, 0] } : {}),
					neck_01: [0, 0, -tilt * 0.5]
				}
			};
		},
		ground: 'each',
		props: matUnder()
	};
}

const gainageLateralGenoux = sidePlank('gainage-lateral-genoux', true);
const gainageLateral = sidePlank('gainage-lateral', false);

const curlUp: ClipSpec = {
	slug: 'curl-up-modifie',
	duration: 5,
	frame(p): FramePose {
		// La tête et les épaules décollent à peine, d'un bloc, tenue, retour.
		const k = upHoldDown(p, 0.2, 0.5, 0.2);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				// Jambe droite pliée, gauche tendue ; mains sous le creux du dos.
				thigh_r: SUPINE_KNEES_BENT.thigh_r,
				calf_r: SUPINE_KNEES_BENT.calf_r,
				foot_r: SUPINE_KNEES_BENT.foot_r,
				foot_l: [5, 0, 0],
				upperarm_l: [12, 0, 22],
				upperarm_r: [12, 0, -22],
				lowerarm_l: [-55, 0, 0],
				lowerarm_r: [-55, 0, 0],
				spine_02: [5 * k, 0, 0],
				spine_03: [7 * k, 0, 0]
			}
		};
	},
	props: matUnder()
};

const deadBug: ClipSpec = {
	slug: 'insecte-mort-dead-bug',
	duration: 7,
	frame(p): FramePose {
		// Bras droit derrière la tête + jambe gauche tendue, retour, puis l'autre diagonale.
		const [a, b] = halves(p, (q) => upHoldDown(q, 0.35, 0.15, 0.4));
		const arm = (k: number): Deg3 => [-90 - 75 * k, 0, 0];
		const thigh = (k: number): Deg3 => [-90 + 70 * k, 0, 0];
		const calf = (k: number): Deg3 => [90 - 88 * k, 0, 0];
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				upperarm_r: arm(a),
				thigh_l: thigh(a),
				calf_l: calf(a),
				upperarm_l: arm(b),
				thigh_r: thigh(b),
				calf_r: calf(b),
				foot_l: [10, 0, 0],
				foot_r: [10, 0, 0]
			}
		};
	},
	props: matUnder()
};

const superman: ClipSpec = {
	slug: 'superman-alterne-ventre',
	duration: 6,
	frame(p): FramePose {
		// Bras droit + jambe gauche, puis bras gauche + jambe droite, de quelques centimètres.
		const [a, b] = halves(p, (q) => upHoldDown(q, 0.25, 0.35, 0.3));
		return {
			body: PRONE,
			pelvis: PRONE_PELVIS,
			bones: {
				...PRONE_LEGS,
				// Bras tendus devant, posés au sol.
				upperarm_l: [-172 - 14 * b, 0, 14],
				upperarm_r: [-172 - 14 * a, 0, -14],
				thigh_l: [12 * a, 0, 0],
				thigh_r: [12 * b, 0, 0],
				neck_01: [12, 0, 0]
			}
		};
	},
	props: matUnder()
};

const pontMarche: ClipSpec = {
	slug: 'pont-fessier-marche',
	duration: 7,
	frame(p): FramePose {
		// Montée en pont, pied gauche décollé puis reposé, pied droit, puis descente.
		const up = p < 0.5 ? smooth(p / 0.15) : 1 - smooth((p - 0.85) / 0.15);
		const left = Math.sin(Math.PI * Math.min(Math.max((p - 0.2) / 0.28, 0), 1)) ** 2;
		const right = Math.sin(Math.PI * Math.min(Math.max((p - 0.52) / 0.28, 0), 1)) ** 2;
		const lift = 0.15 * up;
		const tilt = Math.asin(lift / 0.36) * DEG;
		return {
			body: pitched(BODY.supine, -tilt),
			pelvis: [SUPINE_PELVIS[0], SUPINE_PELVIS[1] + lift, SUPINE_PELVIS[2]],
			bones: {
				...SUPINE_KNEES_BENT,
				spine_03: [0.3 * tilt, 0, 0],
				neck_01: [0.7 * tilt, 0, 0],
				head: [0.3 * tilt, 0, 0],
				upperarm_l: [0.6 * tilt, 0, 8],
				upperarm_r: [0.6 * tilt, 0, -8]
			},
			lock: { foot_l: [0, 0.07 * left, 0], foot_r: [0, 0.07 * right, 0] }
		};
	},
	anchors: ['spine_03'],
	props: matUnder()
};

const postureEnfant: ClipSpec = {
	slug: 'posture-enfant',
	duration: 7,
	frame(p): FramePose {
		// Depuis quatre pattes : fesses vers les talons, bras allongés, tenue, retour.
		const k = upHoldDown(p, 0.3, 0.4, 0.3);
		return {
			body: pitched(QUAD_BODY, 11 * k),
			pelvis: [QUAD_PELVIS[0] + 0.3 * k, QUAD_PELVIS[1] - 0.27 * k, 0],
			bones: {
				...QUADRUPED,
				thigh_l: [-97 - 40 * k, 0, 0],
				thigh_r: [-97 - 40 * k, 0, 0],
				...spine(4 * k),
				neck_01: [-8 - 6 * k, 0, 0]
			},
			// Les mains glissent vers l'avant : bras allongés devant soi.
			lock: {
				hand_l: [-0.14 * k, 0, 0],
				hand_r: [-0.14 * k, 0, 0],
				foot_l: [0, 0, 0],
				foot_r: [0, 0, 0]
			}
		};
	},
	props: matUnder()
};

const inclinaisonTronc: ClipSpec = {
	slug: 'inclinaison-laterale-tronc-debout',
	duration: 6,
	frame(p): FramePose {
		// La main glisse le long de la cuisse : côté gauche, retour, côté droit.
		const [a, b] = halves(p, (q) => upHoldDown(q, 0.35, 0.15, 0.4));
		const bend = 28 * (a - b);
		return {
			bones: {
				...ARMS_RELAXED,
				...spine(0, 0, -bend),
				neck_01: [0, 0, -bend * 0.2],
				// Les bras suivent l'inclinaison (40 %) : la main longe la cuisse sans y entrer
				// (C2 : 3 cm d'interpénétration à 30 %).
				upperarm_l: [0, 0, 6 + bend * 0.4],
				upperarm_r: [0, 0, -6 + bend * 0.4]
			}
		};
	},
	anchors: ['ball_l', 'ball_r']
};

const retroversionMur: ClipSpec = {
	slug: 'retroversion-bassin-debout-mur',
	duration: 4,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.3, 0.25, 0.3);
		const tilt = -9 * k;
		const pelvis: V3 = [0, 0.92, 0];
		return {
			pelvis,
			bones: {
				...ARMS_RELAXED,
				pelvis: [tilt, 0, 0],
				spine_01: [-tilt * 0.7, 0, 0],
				spine_02: [-tilt * 0.3, 0, 0],
				...legTo('l', pelvis, ankle('l', 0.15), { pitch: tilt }),
				...legTo('r', pelvis, ankle('r', 0.15), { pitch: tilt })
			}
		};
	},
	props: (at) => [{ kind: 'wall', position: [0, 0, at('spine_02').z - 0.17] }]
};

// =============================================================================================
// Rachis cervical et dorsal
// =============================================================================================

const flechisseursProfonds: ClipSpec = {
	slug: 'flechisseurs-profonds-cou-couche',
	duration: 5,
	frame(p): FramePose {
		// Petit « oui » : menton rentré, tête posée, tenue, relâchement.
		const k = upHoldDown(p, 0.2, 0.5, 0.2);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: { ...SUPINE_KNEES_BENT, ...SUPINE_ARMS, neck_01: [-5 * k, 0, 0], head: [12 * k, 0, 0] }
		};
	},
	props: matUnder()
};

/** Assis : mouvement de la tête (et du cou) des deux côtés. */
function seatedHead(slug: string, pose: (a: number, b: number) => Bones, duration = 6): ClipSpec {
	return {
		slug,
		duration,
		frame(p): FramePose {
			const [a, b] = halves(p, (q) => upHoldDown(q, 0.35, 0.15, 0.4));
			return { pelvis: SEATED_PELVIS, bones: { ...SEATED, ...pose(a, b) } };
		},
		props: chairUnderPelvis
	};
}

const rotationCou = seatedHead('rotation-cou-active', (a, b) => {
	// 58° : sous la borne AAOS de la rotation cervicale (60° ; C2 : 65°).
	const r = 58 * (a - b);
	return { neck_01: [0, r * 0.4, 0], head: [0, r * 0.6, 0] };
});
const inclinaisonCou = seatedHead('inclinaison-cou-active', (a, b) => {
	const z = 38 * (b - a);
	return { neck_01: [0, 0, z * 0.55], head: [0, 0, z * 0.45] };
});
const flexionExtensionCou = seatedHead('flexion-extension-cou-active', (a, b) => ({
	// Menton vers la poitrine, puis regard vers le plafond.
	neck_01: [30 * a - 25 * b, 0, 0],
	head: [15 * a - 18 * b, 0, 0]
}));

/** Isométrique : la main se pose, la tête pousse sans bouger (tenue), la main se retire. */
function isometric(slug: string, arms: Bones): ClipSpec {
	return {
		slug,
		duration: 6,
		frame(p): FramePose {
			const k = upHoldDown(p, 0.2, 0.55, 0.2);
			const bones: Bones = { ...SEATED };
			for (const [name, angles] of Object.entries(arms)) {
				const from = SEATED[name] ?? [0, 0, 0];
				bones[name] = [
					from[0] + (angles![0] - from[0]) * k,
					from[1] + (angles![1] - from[1]) * k,
					from[2] + (angles![2] - from[2]) * k
				];
			}
			return { pelvis: SEATED_PELVIS, bones };
		},
		props: chairUnderPelvis
	};
}

const isoFlexion = isometric('isometrique-cou-flexion', {
	upperarm_l: [-95, 0, -25],
	lowerarm_l: [-120, 0, 0],
	hand_l: [-10, 0, 0]
});
const isoLateral = isometric('isometrique-cou-lateral', {
	upperarm_l: [-35, 0, 70],
	lowerarm_l: [-140, 0, 0],
	hand_l: [-20, 0, 0]
});
// Mains croisées derrière la tête : bras pivotés autour de l'axe épaule → poignet (les mains
// ne bougent pas) pour rester sous 90° de rotation externe (AAOS ; contrôle C2).
const ISO_EXT_SWIVEL = -25;
const isoExtension = isometric('isometrique-cou-extension', {
	upperarm_l: swivel([-135, 0, 55], [-130, 0, 0], ISO_EXT_SWIVEL, [0.29, 0.26]),
	upperarm_r: swivel([-135, 0, -55], [-130, 0, 0], -ISO_EXT_SWIVEL, [0.29, 0.26]),
	lowerarm_l: [-130, 0, 0],
	lowerarm_r: [-130, 0, 0]
});

const trapezeSuperieur: ClipSpec = {
	slug: 'etirement-trapeze-superieur',
	duration: 6,
	frame(p): FramePose {
		// Main gauche tenant le bord de la chaise ; la tête penche à droite, main droite posée.
		const k = upHoldDown(p, 0.25, 0.45, 0.25);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				upperarm_l: [5, 0, 12],
				lowerarm_l: [-5, 0, 0],
				neck_01: [0, 0, 18 * k],
				head: [0, 0, 16 * k],
				upperarm_r: [-60 * k - 25 * (1 - k), 0, -75 * k - 4 * (1 - k)],
				lowerarm_r: [-38 - 100 * k, 0, 0]
			}
		};
	},
	props: chairUnderPelvis,
	qc: {
		rightSideMoves:
			'étirement du trapèze GAUCHE (côté prescrit, miroir si le kiné choisit la droite) : la main gauche tient la chaise pour garder l’épaule basse, c’est la main droite qui se pose sur la tête (fiche)'
	}
};

const elevateurScapula: ClipSpec = {
	slug: 'etirement-elevateur-scapula',
	duration: 6,
	frame(p): FramePose {
		// Tête tournée de 45° à droite, puis le nez descend vers l'aisselle droite.
		const turn = upHoldDown(p, 0.15, 0.7, 0.15);
		const k = upHoldDown(p, 0.3, 0.35, 0.2);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				upperarm_l: [5, 0, 12],
				lowerarm_l: [-5, 0, 0],
				neck_01: [22 * k, -18 * turn, 0],
				head: [18 * k, -27 * turn, 0]
			}
		};
	},
	props: chairUnderPelvis
};

const enroulementsEpaules: ClipSpec = {
	slug: 'enroulements-epaules',
	duration: 6,
	frame(p): FramePose {
		// Deux grands cercles vers l'arrière, puis deux vers l'avant.
		const a = 4 * Math.PI * (p < 0.5 ? p : 1 - p);
		const up = 14 * (0.5 - 0.5 * Math.cos(a));
		const back = 12 * Math.sin(a) * (p < 0.5 ? 1 : 1);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				// Bras écartés de 14° : les mains pendent à côté de l'assise sans la frotter (C9 :
				// à 6°, elles glissaient de 7 cm sur la chaise à chaque cercle).
				upperarm_l: [0, 0, 14],
				upperarm_r: [0, 0, -14],
				lowerarm_l: [-8, 0, 0],
				lowerarm_r: [-8, 0, 0],
				clavicle_l: [0, back, up],
				clavicle_r: [0, -back, -up]
			}
		};
	},
	props: chairUnderPelvis
};

const serrageOmoplates: ClipSpec = {
	slug: 'serrage-omoplates-assis',
	duration: 5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.2, 0.5, 0.2);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				// Coudes pliés à 90°, les omoplates se rapprochent et descendent.
				upperarm_l: [0, 0, 8],
				upperarm_r: [0, 0, -8],
				lowerarm_l: [-90, 0, 0],
				lowerarm_r: [-90, 0, 0],
				clavicle_l: [0, 16 * k, -4 * k],
				clavicle_r: [0, -16 * k, 4 * k]
			}
		};
	},
	props: chairUnderPelvis
};

const rotationThoracique: ClipSpec = {
	slug: 'rotation-thoracique-assis',
	duration: 6,
	frame(p): FramePose {
		// Bras croisés ; le buste tourne d'un côté, la tête suit, puis de l'autre côté.
		const [a, b] = halves(p, (q) => upHoldDown(q, 0.35, 0.15, 0.4));
		const r = 40 * (a - b);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				...spine(0, r, 0, [0.2, 0.4, 0.4]),
				neck_01: [0, r * 0.25, 0],
				// Avant-bras croisés l'un AU-DESSUS de l'autre (gauche plus haut) et rotation
				// interne sous 70° (C2 : avant-bras qui se traversaient de 3 cm).
				upperarm_l: [-45, -66, -8],
				upperarm_r: [-28, 66, 8],
				lowerarm_l: [-110, 0, 0],
				lowerarm_r: [-125, 0, 0]
			}
		};
	},
	props: chairUnderPelvis
};

const LIVRE_ROLL = -25;
const livreOuvert: ClipSpec = {
	slug: 'livre-ouvert-couche-cote',
	duration: 6,
	frame(p): FramePose {
		// Couché sur le côté droit : le bras gauche s'ouvre vers l'arrière comme une page.
		const k = upHoldDown(p, 0.35, 0.15, 0.4);
		const open = 150 * k;
		return {
			body: BODY.sideLying,
			pelvis: SIDE_PELVIS,
			bones: {
				...SIDE_LYING,
				// Cuisses rapprochées du sol de 6° (adduction) : C6, sans elles la jambe du dessous
				// restait 3 à 5 cm au-dessus du tapis (le corps reposait sur le seul bras).
				thigh_l: [-90, 0, -6],
				thigh_r: [-90, 0, -6],
				calf_l: [90, 0, 0],
				calf_r: [90, 0, 0],
				// Bras du dessous posé sur le tapis (main bloquée) pendant que le thorax tourne
				// au-dessus : l'épaule du dessous avance (protraction de l'omoplate, portée ici par
				// la clavicule du mannequin : 52°, soit ~13 cm à l'épaule) pour que le bras ne
				// glisse pas. C2 bis : la version C2 (sol recalculé à chaque image) soulevait tout
				// le corps de 21 cm au-dessus du tapis, défaut que les chiffres ne voyaient pas.
				clavicle_r: [0, -52 * k, 0],
				upperarm_r: limb(-90, 0, 0),
				lowerarm_r: [0, 0, 0],
				// Le bras s'ouvre en tournant un peu vers l'intérieur (paume vers le plafond) :
				// sans cela, l'ouverture horizontale vaudrait 110° de rotation externe (AAOS : 90°).
				upperarm_l: thenAbout([0, 1, 0], open * 0.75, limb(-90, 0, LIVRE_ROLL * k)),
				lowerarm_l: [0, 0, 0],
				...spine(0, open * 0.3, 0, [0.1, 0.4, 0.5]),
				neck_01: [0, open * 0.12, -12],
				head: [0, open * 0.1, 0]
			},
			lock: { hand_r: [0, 0, 0] }
		};
	},
	// C6 : la version C2 flottait de 21 cm au-dessus du tapis (bras du dessous en béquille).
	qc: {
		contacts: [
			{
				// Pas le bassin : la forme du bassin du mannequin de contrôle est plus étroite que les
				// hanches ; c'est le haut de la cuisse (grand trochanter) qui porte.
				bones: ['thigh_r', 'calf_r', 'upperarm_r', 'hand_r'],
				on: 'support',
				reason:
					'couché sur le côté droit : hanche, jambe, bras et main du dessous posés sur le tapis'
			}
		]
	},
	// Tapis décalé vers l'avant : couché sur le côté, genoux et main tendue dépassent de 40 cm
	// devant le bassin ; centré sur le bassin, les pieds sortaient du tapis (vu à l'image).
	props: (at) => {
		const pelvis = at('pelvis');
		return [{ kind: 'mat', position: [pelvis.x + 0.05, 0, pelvis.z + 0.12], yaw: 0 }];
	}
};

// =============================================================================================

export const SPINE_CLIPS: readonly ClipSpec[] = [
	genouPoitrine,
	deuxGenouxPoitrine,
	rotationLombaire,
	basculeBassin,
	extensionCoudes,
	extensionBrasTendus,
	gainageVentralGenoux,
	gainageVentral,
	gainageLateralGenoux,
	gainageLateral,
	curlUp,
	deadBug,
	superman,
	pontMarche,
	postureEnfant,
	inclinaisonTronc,
	retroversionMur,
	flechisseursProfonds,
	rotationCou,
	inclinaisonCou,
	flexionExtensionCou,
	isoFlexion,
	isoLateral,
	isoExtension,
	trapezeSuperieur,
	elevateurScapula,
	enroulementsEpaules,
	serrageOmoplates,
	rotationThoracique,
	livreOuvert
];
