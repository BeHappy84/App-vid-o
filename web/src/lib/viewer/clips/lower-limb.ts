/**
 * Clips du membre inférieur (genou, hanche, cheville) : fiches de scripts/exercises/genou.js,
 * hanche.js et cheville.js. Mêmes règles que ../exercise-clips.ts (une boucle = une
 * répétition, côté travaillé = GAUCHE, amplitudes reprises des consignes des fiches).
 */
import {
	BODY,
	pitched,
	smooth,
	upHoldDown,
	type ClipSpec,
	type Deg3,
	type FramePose,
	type V3
} from '../clip-builder.ts';
import {
	ankle,
	ARMS_RELAXED,
	chairAtLeftHand,
	chairUnderHand,
	curlLeg,
	chairInFront,
	chairUnderPelvis,
	halves,
	HANDS_ON_CHAIR,
	heelRaise,
	heelTiltFor,
	LEFT_HAND_ON_CHAIR,
	legTo,
	limb,
	LONG_SIT,
	LONG_SIT_BODY,
	LONG_SIT_PELVIS,
	matUnder,
	NORMAL_WALK,
	PRONE,
	PRONE_ARMS_UNDER_HEAD,
	PRONE_LEGS,
	PRONE_PELVIS,
	SEATED,
	SEATED_PELVIS,
	SIDE_LYING,
	SIDE_LYING_LEFT,
	SIDE_PELVIS,
	SUPINE_ARMS,
	SUPINE_KNEES_BENT,
	SUPINE_PELVIS,
	swivel,
	TREADMILL_QC,
	walkPose,
	relaxFoot,
	ANKLE_Y,
	peelOff,
	liftLeg,
	stepPath,
	withProps,
	withHandsOn,
	type Bones,
	type WalkStyle
} from './common.ts';

/** Hauteur d'une marche d'escalier (m). */
const STEP = 0.17;
const SHIN = 0.4;
const RAD = Math.PI / 180;

/** Phase d'une étape [a, b] de la boucle, lissée (0 avant, 1 après). */
const span = (p: number, a: number, b: number): number => smooth((p - a) / (b - a));

/** Mains posées sur le dossier devant soi, bloquées. */
const HANDS_LOCK = { hand_l: [0, 0, 0], hand_r: [0, 0, 0] } as const;
/** Bassin debout du squelette au repos. */
const STAND_PELVIS: V3 = [0, 0.95, 0];
/** Bras le long du corps, un peu écartés (équilibre pendant un pas). */
const ARMS_OUT: Bones = {
	upperarm_l: [0, 0, 14],
	upperarm_r: [0, 0, -14],
	lowerarm_l: [-12, 0, 0],
	lowerarm_r: [-12, 0, 0]
};

/** Mur derrière le dos (squat contre le mur). */
const wallBehind: ClipSpec['props'] = (at) => [
	{ kind: 'wall', position: [0, 0, at('spine_02').z - 0.17] }
];

/** Mur devant soi, sous les mains. */
const wallAtHands: ClipSpec['props'] = (at) => [
	{ kind: 'wall', position: [0, 0, at('hand_l').z + 0.04] }
];

/** Chaise à droite du patient, dossier sous la paume droite. */
const chairAtRightHand = chairUnderHand('r');

/** Élastique en boucle autour des deux chevilles. */
const bandAnkles: ClipSpec['props'] = (at) => {
	const foot = at('foot_l');
	return [{ kind: 'band', position: [foot.x, foot.y, foot.z], from: 'foot_r', attach: 'foot_l' }];
};

// =============================================================================================
// Genou
// =============================================================================================

const extensionTerminale: ClipSpec = {
	slug: 'extension-terminale-genou-serviette',
	duration: 5,
	frame(p): FramePose {
		// Talon qui décolle jusqu'au genou tendu, tenue 2 s (« 3 à 5 s » raccourcis), retour.
		const k = upHoldDown(p, 0.2, 0.4, 0.25);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				...SUPINE_ARMS,
				thigh_r: SUPINE_KNEES_BENT.thigh_r,
				calf_r: SUPINE_KNEES_BENT.calf_r,
				foot_r: SUPINE_KNEES_BENT.foot_r,
				thigh_l: [-16, 0, 0],
				calf_l: [32 * (1 - k), 0, 0],
				foot_l: [10 - 25 * k, 0, 0]
			}
		};
	},
	props: (at) => {
		const knee = at('calf_l');
		return [...matUnder()!(at), { kind: 'towel', position: [knee.x, 0, knee.z], height: 0.13 }];
	}
};

const squatMur: ClipSpec = {
	slug: 'squat-dos-au-mur',
	duration: 6,
	frame(p): FramePose {
		// Glisse le long du mur (≈ 60° de flexion de genou), tenue, remontée.
		const k = upHoldDown(p, 0.25, 0.4, 0.25);
		const pelvis: V3 = [0, 0.875 - 0.12 * k, 0];
		return {
			pelvis,
			bones: {
				...ARMS_RELAXED,
				...legTo('l', pelvis, ankle('l', 0.32)),
				...legTo('r', pelvis, ankle('r', 0.32)),
				head: [-4, 0, 0]
			}
		};
	},
	props: wallBehind
};

const miniSquat: ClipSpec = {
	slug: 'mini-squat-appui-chaise',
	duration: 4,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.32, 0.1, 0.38);
		const pitch = 16 * k;
		const pelvis: V3 = [0, 0.93 - 0.11 * k, -0.08 * k];
		return {
			body: pitched(BODY.standing, pitch),
			pelvis,
			bones: {
				...HANDS_ON_CHAIR,
				...legTo('l', pelvis, ankle('l'), { pitch }),
				...legTo('r', pelvis, ankle('r'), { pitch }),
				neck_01: [-pitch * 0.6, 0, 0]
			},
			lock: HANDS_LOCK
		};
	},
	props: chairInFront
};

const squat: ClipSpec = {
	slug: 'squat-poids-du-corps',
	duration: 4,
	frame(p): FramePose {
		// Descente 1,3 s jusqu'aux cuisses presque parallèles au sol, remontée 1,4 s.
		const k = upHoldDown(p, 0.33, 0.07, 0.36);
		const pitch = 34 * k;
		const pelvis: V3 = [0, 0.92 - 0.32 * k, -0.17 * k];
		return {
			body: pitched(BODY.standing, pitch),
			pelvis,
			bones: {
				...legTo('l', pelvis, ankle('l', 0, 0.04), { pitch }),
				...legTo('r', pelvis, ankle('r', 0, -0.04), { pitch }),
				// Bras tendus devant soi (horizontaux).
				upperarm_l: [-80 + pitch, 0, 8],
				upperarm_r: [-80 + pitch, 0, -8],
				neck_01: [-pitch * 0.7, 0, 0]
			}
		};
	}
};

/**
 * Fente : pas de la jambe `stepper` (avant ou arrière), descente, tenue, remontée, retour.
 * La jambe arrière finit sur la pointe du pied (talon décollé).
 */
function lunge(slug: string, forward: boolean): ClipSpec {
	return {
		slug,
		duration: 5.5,
		frame(p): FramePose {
			const out = p < 0.5 ? span(p, 0, 0.2) : 1 - span(p, 0.82, 1);
			const down = p < 0.5 ? span(p, 0.2, 0.42) : 1 - span(p, 0.6, 0.82);
			const length = 0.6 * out * (forward ? 1 : -1);
			const pelvis: V3 = [0, 0.92 - 0.1 * out - 0.26 * down, length / 2];
			if (forward) {
				// Pied avant : décolle, avance et se pose à plat sans frotter (peelOff).
				const step = peelOff('l', out, [0, 0, 0.6], 0);
				const air = p < 0.2 || p > 0.82 ? Math.sin(Math.PI * smooth((out - 0.15) / 0.85)) ** 2 : 0;
				// Pied arrière : talon qui monte, l'avant du pied reste au sol (53° en bas : flexion
				// dorsale en charge sous 40°, Bennell 1998).
				const heel = 20 * out + 33 * down;
				const [hy, hz] = heelRaise(heel);
				return {
					pelvis,
					bones: {
						...ARMS_OUT,
						...relaxFoot(legTo('l', pelvis, step.at, { foot: step.foot }), 'l', air, 0),
						...legTo('r', pelvis, ankle('r', hz, 0, hy), { foot: heel })
					},
					// Cheville arrière placée par l'IK du vrai corps : l'avant du pied reste au sol
					// (C9 : avec les longueurs de jambe de `legTo`, il décollait de 4 cm en bas).
					lock: { foot_r: [0, hy, hz] },
					free: ['foot_r']
				};
			}
			// Fente arrière : le pied droit décolle en pivotant sur l'avant-pied, recule, et se
			// pose sur l'avant-pied talon levé de 40° (cheville sous 20° de flexion dorsale en
			// l'air, C2 : 40° auparavant) ; le talon monte encore de 13° pendant la descente
			// (flexion dorsale en charge sous 40°, Bennell 1998). Retour : même chemin à l'envers.
			const land = heelRaise(LUNGE_HEEL);
			const heel = LUNGE_HEEL + 13 * down;
			const [hy, hz] = heelRaise(heel);
			const step = peelOff('r', out, [0, land[0], -0.6 + land[1]], LUNGE_HEEL);
			const target: V3 = down > 0 ? ankle('r', -0.6 + hz, 0, hy) : step.at;
			const rest = ankle('r');
			const air = p < 0.2 || p > 0.82 ? Math.sin(Math.PI * smooth((out - 0.15) / 0.85)) ** 2 : 0;
			return {
				pelvis,
				bones: {
					...ARMS_OUT,
					...legTo('l', pelvis, ankle('l')),
					...relaxFoot(
						legTo('r', pelvis, target, { foot: down > 0 ? heel : step.foot }),
						'r',
						air,
						0
					)
				},
				// Cheville droite placée par l'IK du vrai corps (C9, comme la fente avant).
				lock: { foot_r: [target[0] - rest[0], target[1] - rest[1], target[2] - rest[2]] },
				free: ['foot_r']
			};
		}
	};
}

/** Talon arrière levé à la pose du pied (fente arrière). */
const LUNGE_HEEL = 40;

const fenteAvant = lunge('fente-avant', true);
const fenteArriere = lunge('fente-arriere', false);

/** Marche posée devant (montée avant) ou à gauche (montée latérale). */
export function stepUp(slug: string, lateral: boolean): ClipSpec {
	// Pas de côté : 26 cm (jambe peu inclinée à la pose, pied à plat sans éversion forcée).
	const reach = lateral ? 0.26 : 0.38;
	const at = (side: 'l' | 'r', d: number, lift: number): V3 =>
		lateral ? ankle(side, 0, d, lift) : ankle(side, d, 0, lift);
	/** Décalage vers l'avant (pied qui pivote sur l'avant-pied). */
	const offset = (v: V3, dz: number): V3 => [v[0], v[1], v[2] + dz];
	return {
		slug,
		duration: 6.5,
		frame(p): FramePose {
			// 1. le pied gauche se pose sur la marche ; 2. on monte, le pied droit rejoint ;
			// 3. tenue ; 4. le pied droit redescend en freinant ; 5. le pied gauche redescend.
			const a = p < 0.5 ? span(p, 0, 0.15) : 1 - span(p, 0.8, 0.95);
			const q = p < 0.5 ? span(p, 0.15, 0.45) : 1 - span(p, 0.55, 0.8);
			// Le pied monte au-dessus du nez de marche, avance, puis se pose (et l'inverse à la
			// descente) : la pointe ne heurte jamais la marche.
			const [aGo, aUp] = stepPath(a, STEP);
			const [qGo, qUp] = stepPath(q, STEP);
			// Pied qui quitte le sol ou s'y repose en contrebas de la marche : sur l'avant-pied
			// (talon levé de 18°, la cheville pivote autour de la base des orteils), sinon la
			// cheville serait en flexion dorsale > 20° jambe en arrière.
			const toe = (k: number) => 18 * smooth(k / 0.15) * (1 - smooth((k - 0.45) / 0.3));
			// Pied gauche posé sur la marche talon un peu haut (12°, 22° de côté), puis le talon descend sous
			// charge quand le corps monte (la cheville ne force pas en flexion dorsale en l'air).
			const landL = (lateral ? 22 : 12) * smooth((a - 0.5) / 0.35) * (1 - smooth(q / 0.2));
			const tiltL = toe(a) + landL;
			const [ay, az] = heelRaise(tiltL);
			const [qy, qz] = heelRaise(toe(q));
			// Pas de côté : le bassin glisse un peu vers la marche dès que le pied s'y pose.
			const pelvis: V3 = lateral
				? [0.08 * a + (reach - 0.08) * q, 0.92 + STEP * q, 0]
				: [0, 0.92 + STEP * q, reach * q];
			const pitch = lateral ? 0 : 10 * Math.sin(Math.PI * q);
			const targetL = offset(at('l', reach * aGo, aUp + ay), az);
			const targetR = offset(at('r', reach * qGo, qUp + qy), qz);
			const fromRest = (t: V3, side: 'l' | 'r'): V3 => {
				const r = ankle(side);
				return [t[0] - r[0], t[1] - r[1], t[2] - r[2]];
			};
			// En l'air, cheville détendue (relative à la jambe) ; à plat au contact.
			const air = (k: number) => 0.6 * Math.sin(Math.PI * k) ** 2;
			return {
				body: pitched(BODY.standing, pitch),
				pelvis,
				bones: {
					...ARMS_OUT,
					...relaxFoot(legTo('l', pelvis, targetL, { pitch, foot: tiltL }), 'l', air(a), -10),
					...relaxFoot(legTo('r', pelvis, targetR, { pitch, foot: toe(q) }), 'r', air(q), -10),
					spine_01: lateral ? [0, 0, -4 * Math.sin(Math.PI * q)] : [0, 0, 0]
				},
				// Chevilles placées par l'IK du vrai corps : un pied posé sur la marche ou au sol
				// n'y glisse plus (C9 : jusqu'à 18 cm avec les longueurs de jambe de `legTo`).
				lock: { foot_l: fromRest(targetL, 'l'), foot_r: fromRest(targetR, 'r') },
				free: ['foot_l', 'foot_r']
			};
		},
		floor: (p) => (p >= 0.15 && p < 0.8 ? STEP : 0),
		props: (pos) => {
			const foot = pos('foot_l');
			return [
				lateral
					? {
							kind: 'step',
							// Bord proche à 18 cm du pied de départ (pied posé à 11 cm du bord).
							position: [foot.x + reach + 0.02, 0, foot.z + 0.04],
							yaw: 90,
							height: STEP
						}
					: { kind: 'step', position: [0, 0, foot.z + reach + 0.06], height: STEP }
			];
		}
	};
}

const monteeMarcheAvant = stepUp('montee-marche-avant', false);
const monteeMarcheLaterale = stepUp('montee-marche-laterale', true);

const descenteMarche: ClipSpec = {
	slug: 'descente-marche-controlee',
	duration: 5,
	frame(p): FramePose {
		// Descente lente du talon libre (≈ 3 s), effleure le sol, remontée.
		const k = upHoldDown(p, 0.55, 0.05, 0.3);
		const pelvis: V3 = [0.03, 0.92 + STEP - 0.17 * k, -0.04 * k];
		const pitch = 12 * k;
		return {
			body: pitched(BODY.standing, pitch),
			pelvis,
			bones: {
				...ARMS_OUT,
				...legTo('l', pelvis, ankle('l', 0, 0, STEP), { pitch }),
				...legTo('r', pelvis, ankle('r', 0.26, 0, STEP + 0.02 - 0.15 * k), { pitch, foot: -12 })
			}
		};
	},
	floor: () => STEP,
	props: (at) => [{ kind: 'step', position: [0, 0, at('foot_l').z - 0.03], height: STEP }]
};

const squatUnipodal: ClipSpec = {
	slug: 'squat-unipodal-assiste',
	duration: 4.5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.33, 0.1, 0.37);
		const pitch = 14 * k;
		const pelvis: V3 = [0.05, 0.925 - 0.1 * k, -0.06 * k];
		// Pied droit tenu en l'air, un peu en avant, à hauteur fixe (cheville à 20 cm du sol) :
		// le genou droit plie pendant la descente, le pied ne touche jamais le sol. Le pied
		// GAUCHE porte tout le poids (C2 : la jambe droite était posée et glissait de 25 cm, le
		// pied gauche flottait à 3 cm du sol).
		const free: V3 = [-0.04, ANKLE_Y + 0.12, 0.1 - 0.04 * k];
		return {
			body: pitched(BODY.standing, pitch),
			pelvis,
			bones: {
				...ARMS_RELAXED,
				...LEFT_HAND_ON_CHAIR,
				...legTo('l', pelvis, ankle('l'), { pitch }),
				...relaxFoot(legTo('r', pelvis, free, { pitch }), 'r', 1, 5)
			},
			// Main(s) posée(s) sur le dossier : elles ne glissent pas quand le corps bouge.
			lock: { hand_l: [0, 0, 0] }
		};
	},
	props: chairAtLeftHand
};

const extensionGenouElastique: ClipSpec = {
	slug: 'extension-genou-assis-elastique',
	duration: 4.5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.3, 0.25, 0.4);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				// La cuisse se soulève à peine (3°) au début, puis le genou s'étend : le pied
				// quitte le sol au lieu de glisser vers l'avant (C2 : 13 cm).
				thigh_l: [-90 - 3 * smooth(k / 0.2), 0, 0],
				calf_l: [95 - 92 * smooth((k - 0.15) / 0.85), 0, 0],
				foot_l: [-5 - 12 * k, 0, 0]
			}
		};
	},
	props: (at) => {
		const pelvis = at('pelvis');
		const knee = at('calf_l');
		return [
			...chairUnderPelvis!(at),
			// Élastique attaché au pied avant de la chaise, côté gauche.
			{ kind: 'band', position: [knee.x, 0.06, pelvis.z + 0.14], attach: 'foot_l' }
		];
	}
};

/**
 * Poignet visé sur le côté externe de la cheville, un peu au-dessus et en arrière. Le bras du
 * mannequin arrive au bout de sa longueur avant : le poignet reste ~15 cm au-dessus de la
 * cheville et la paume (17 cm) descend le long du bord externe du pied, qu'elle tient.
 */
const GRAB: V3 = [0.07, 0.05, -0.06];

/**
 * C6 (geste parasite) : talon vers la fesse debout, la cuisse reste verticale, le genou ne part
 * pas en avant (avant C2 bis, il avançait de 20 à 30 cm). 5 cm de jeu : le bassin se décale un
 * peu sur la jambe d'appui.
 */
const KNEE_UNDER_HIP = {
	bones: ['calf_l'],
	tolerance: 0.05,
	reason: 'talon vers la fesse, cuisse verticale : le genou reste sous la hanche'
};

const flexionGenouDebout: ClipSpec = {
	slug: 'flexion-genou-debout-elastique',
	duration: 4,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.3, 0.1, 0.4);
		return {
			// Cuisse verticale, talon vers la fesse (genou à 95°, pointe à 15° de flexion plantaire).
			bones: { ...HANDS_ON_CHAIR, ...curlLeg('l', STAND_PELVIS, k, { knee: 95, foot: 15 }) },
			lock: HANDS_LOCK
		};
	},
	qc: { still: [KNEE_UNDER_HIP] },
	props: withProps(chairInFront, bandAnkles)
};

const flexionGenouVentre: ClipSpec = {
	slug: 'flexion-genou-sur-le-ventre',
	duration: 4.5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.38, 0.08, 0.42);
		return {
			body: PRONE,
			pelvis: PRONE_PELVIS,
			bones: {
				...PRONE_ARMS_UNDER_HEAD,
				...PRONE_LEGS,
				calf_l: [115 * k, 0, 0],
				foot_l: [55 - 40 * k, 0, 0]
			}
		};
	},
	props: matUnder()
};

const flexionGenouGlisse: ClipSpec = {
	slug: 'flexion-genou-assis-glisse',
	duration: 5,
	frame(p): FramePose {
		// Le pied glisse sous la chaise, tenue (« 5 s » raccourcies), retour vers l'avant.
		const k = upHoldDown(p, 0.3, 0.35, 0.3);
		// Cuisse immobile sur l'assise : seul le genou plie (25°), la cheville recule de 17 cm
		// et monte un peu (2 cm), le talon se lève d'autant pour que l'avant-pied reste au sol.
		// (C2 : la cuisse s'enfonçait de 3,4 cm dans la chaise quand la cheville était tirée
		// vers l'arrière à hauteur fixe.)
		const knee = 95 + 24.7 * k;
		const rise = SHIN * (Math.cos(5 * RAD) - Math.cos((knee - 95 - 5) * RAD));
		const tilt = heelTiltFor(rise);
		return {
			pelvis: SEATED_PELVIS,
			bones: { ...SEATED, calf_l: [knee, 0, 0], foot_l: [tilt - (knee - 90), 0, 0] }
		};
	},
	props: chairUnderPelvis,
	qc: {
		slides: [
			{
				bones: ['foot_l'],
				reason:
					'le pied glisse vers l’arrière sur le sol (serviette ou chaussette sur sol lisse, fiche) ; le talon ne se lève qu’en fin de course'
			}
		]
	}
};

const extensionPassive: ClipSpec = {
	slug: 'extension-passive-genou-talon-sureleve',
	duration: 6,
	frame(p): FramePose {
		// Le genou se détend vers le sol sous l'effet de la pesanteur, reste, puis se replie un peu.
		const k = upHoldDown(p, 0.3, 0.45, 0.2);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				thigh_l: [-95, 0, 0],
				calf_l: [25, 0, 0],
				foot_l: [-5, 0, 0],
				upperarm_l: [-15, 0, 8],
				lowerarm_l: [-20, 0, 0]
			},
			// Le genou se tend : le talon glisse un peu vers l'avant sur l'assise.
			lock: { foot_l: [0, 0, 0.015 * k] }
		};
	},
	props: (at) => {
		const heel = at('foot_l');
		return [
			...chairUnderPelvis!(at),
			// Deuxième chaise sous le talon, dossier vers l'extérieur.
			{ kind: 'chair', position: [heel.x, 0, heel.z + 0.06], yaw: 180, height: heel.y - 0.07 }
		];
	}
};

const presseJambe: ClipSpec = {
	slug: 'presse-jambe-elastique-couche',
	duration: 4,
	frame(p): FramePose {
		// Pousse le pied jusqu'à tendre le genou (jambe à ~45°), retour en freinant.
		const k = upHoldDown(p, 0.33, 0.07, 0.45);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				thigh_r: SUPINE_KNEES_BENT.thigh_r,
				calf_r: SUPINE_KNEES_BENT.calf_r,
				foot_r: SUPINE_KNEES_BENT.foot_r,
				thigh_l: [-105 + 62 * k, 0, 0],
				calf_l: [115 - 115 * k, 0, 0],
				foot_l: [-10, 0, 0],
				// Mains près de la poitrine, une extrémité de l'élastique dans chaque main.
				upperarm_l: [-40, 0, 12],
				upperarm_r: [-40, 0, -12],
				lowerarm_l: [-100, 0, 0],
				lowerarm_r: [-100, 0, 0]
			}
		};
	},
	props: (at) => {
		const foot = at('ball_l');
		return [
			...matUnder()!(at),
			{ kind: 'band', position: [foot.x, foot.y, foot.z], from: 'hand_l', attach: 'ball_l' },
			{ kind: 'band', position: [foot.x, foot.y, foot.z], from: 'hand_r', attach: 'ball_l' }
		];
	}
};

const pontIschioChaise: ClipSpec = {
	slug: 'pont-ischio-pieds-sur-chaise',
	duration: 5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.28, 0.4, 0.32);
		const lift = 0.13 * k;
		const tilt = Math.asin(lift / 0.38) * (180 / Math.PI);
		const legs: Bones = {
			thigh_l: [-40, 0, 0],
			thigh_r: [-40, 0, 0],
			calf_l: [25, 0, 0],
			calf_r: [25, 0, 0],
			foot_l: [-5, 0, 0],
			foot_r: [-5, 0, 0]
		};
		return {
			body: pitched(BODY.supine, -tilt),
			pelvis: [SUPINE_PELVIS[0], SUPINE_PELVIS[1] + lift, SUPINE_PELVIS[2]],
			bones: {
				...legs,
				// Nuque plus fléchie que dans le pont fessier (bassin plus haut, pieds sur la
				// chaise) : la tête reste posée sur le tapis (C2 : elle s'y enfonçait de 3,3 cm).
				spine_03: [0.3 * tilt, 0, 0],
				neck_01: [0.9 * tilt, 0, 0],
				head: [0.3 * tilt, 0, 0],
				upperarm_l: [0.6 * tilt, 0, 8],
				upperarm_r: [0.6 * tilt, 0, -8]
			},
			lock: { foot_l: [0, 0, 0], foot_r: [0, 0, 0] }
		};
	},
	anchors: ['spine_03'],
	props: (at) => {
		const heel = at('foot_l');
		return [
			...matUnder()!(at),
			// Assise sous les talons, dossier côté opposé au patient.
			{ kind: 'chair', position: [heel.x - 0.12, 0, 0], yaw: 90, height: heel.y - 0.07 }
		];
	}
};

/** Hauteur de l'origine du bassin au-dessus de l'axe des hanches. */
const ISCHIA = 0.05;
/** Rayon de la cuisse du mannequin (`mannequin.ts`) : la cuisse repose SUR l'assise. */
const THIGH_RADIUS = 0.075;

const ischioAssis: ClipSpec = {
	slug: 'etirement-ischio-jambiers-assis',
	duration: 6,
	frame(p): FramePose {
		// Penché en avant à partir des hanches, dos droit, tenue, redressement.
		const k = upHoldDown(p, 0.25, 0.45, 0.25);
		const lean = 28 * k;
		// Bascule autour de l'axe des hanches (5 cm sous l'origine du bassin), pas autour du
		// centre du bassin : les cuisses et les fesses ne glissent pas sur la chaise (C2 : 5,8 cm).
		const t = lean * RAD;
		const seat: V3 = [0, SEATED_PELVIS[1] - ISCHIA, 0.1];
		return {
			body: pitched(BODY.standing, lean),
			pelvis: [0, seat[1] + ISCHIA * Math.cos(t), seat[2] + ISCHIA * Math.sin(t)],
			bones: {
				...SEATED,
				// Jambe gauche tendue devant, talon au sol, pointe vers le plafond.
				thigh_l: [-58 - lean, 0, 0],
				calf_l: [0, 0, 0],
				foot_l: [-18, 0, 0],
				thigh_r: [-90 - lean, 0, 0],
				foot_r: [-5, 0, 0],
				upperarm_l: [-40 + lean * 0.3, 0, 6],
				upperarm_r: [-40 + lean * 0.3, 0, -6],
				lowerarm_l: [-10, 0, 0],
				lowerarm_r: [-10, 0, 0],
				neck_01: [-lean * 0.5, 0, 0]
			}
		};
	},
	// Assis au bord de la chaise : le bord avant de l'assise est 2,5 cm derrière la hanche, la cuisse
	// de la jambe tendue descend vers le sol sans traverser l'assise (C2 : 6,5 cm).
	props: (at) => [
		{ kind: 'chair', position: [0, 0, 0.1 - 0.025 - 0.21], height: at('thigh_l').y - THIGH_RADIUS }
	]
};

const ischioCoucheServiette: ClipSpec = {
	slug: 'etirement-ischio-jambiers-couche-serviette',
	duration: 6,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.25, 0.45, 0.25);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				thigh_r: SUPINE_KNEES_BENT.thigh_r,
				calf_r: SUPINE_KNEES_BENT.calf_r,
				foot_r: SUPINE_KNEES_BENT.foot_r,
				thigh_l: [-20 - 52 * k, 0, 0],
				calf_l: [8 * (1 - k), 0, 0],
				foot_l: [-10, 0, 0],
				// Les mains tiennent la serviette passée sous le pied.
				upperarm_l: [-55 - 35 * k, 0, 6],
				upperarm_r: [-55 - 35 * k, 0, -6],
				lowerarm_l: [-25, 0, 0],
				lowerarm_r: [-25, 0, 0]
			}
		};
	},
	props: (at) => {
		const foot = at('ball_l');
		return [
			...matUnder()!(at),
			{ kind: 'band', position: [foot.x, foot.y, foot.z], from: 'hand_l', attach: 'ball_l' },
			{ kind: 'band', position: [foot.x, foot.y, foot.z], from: 'hand_r', attach: 'ball_l' }
		];
	}
};

const quadricepsDebout: ClipSpec = {
	slug: 'etirement-quadriceps-debout',
	duration: 6,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.25, 0.45, 0.25);
		const pelvis: V3 = [-0.03 * k, 0.95, 0];
		return {
			pelvis,
			bones: {
				// Main droite sur le dossier, main gauche qui tient la cheville.
				upperarm_r: [0, 0, -22],
				lowerarm_r: [-20, 0, 0],
				hand_r: LEFT_HAND_ON_CHAIR.hand_l,
				// Talon vers la fesse, cuisse verticale, sans frotter le sol (curlLeg).
				...curlLeg('l', pelvis, k, { knee: 140, foot: 35 }),
				// Jambe d'appui : le pied reste en place quand le bassin se décale.
				...legTo('r', pelvis, ankle('r')),
				upperarm_l: [28 * k, 0, 8 + 4 * k],
				lowerarm_l: [-10 * k, 0, 0]
			},
			// Main droite posée sur le dossier.
			lock: { hand_r: [0, 0, 0] },
			// Main gauche qui rejoint le cou-de-pied quand il arrive près de la fesse (avant C2 bis,
			// elle restait à 26 cm sur le côté du pied).
			reach: { hand_l: { bone: 'foot_l', offset: GRAB, weight: smooth((k - 0.55) / 0.4) } }
		};
	},
	qc: { still: [KNEE_UNDER_HIP] },
	props: chairAtRightHand
};

// =============================================================================================
// Hanche
// =============================================================================================

/** Couché sur le côté droit, hanches à 45°, genoux à 90°, pieds l'un sur l'autre. */
const CLAM_THIGH: Deg3 = [-45, 0, 0];
const CLAM_CALF: Deg3 = [90, 0, 0];

function clam(slug: string, band: boolean): ClipSpec {
	return {
		slug,
		duration: 4,
		frame(p): FramePose {
			const k = upHoldDown(p, 0.3, 0.2, 0.4);
			return {
				body: BODY.sideLying,
				pelvis: SIDE_PELVIS,
				bones: {
					...SIDE_LYING,
					thigh_r: CLAM_THIGH,
					calf_r: CLAM_CALF,
					// Le genou du dessus s'ouvre, les pieds restent collés.
					thigh_l: swivel(CLAM_THIGH, CLAM_CALF, -40 * k),
					calf_l: CLAM_CALF
				}
			};
		},
		props: band
			? (at) => {
					const knee = at('calf_l');
					return [
						...matUnder()!(at),
						{ kind: 'band', position: [knee.x, knee.y, knee.z], from: 'calf_r', attach: 'calf_l' }
					];
				}
			: matUnder()
	};
}

const clamCoquillage = clam('clam-coquillage', false);
const clamElastique = clam('clam-elastique', true);

const pontUnipodal: ClipSpec = {
	slug: 'pont-fessier-unipodal',
	duration: 5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.28, 0.4, 0.32);
		const lift = 0.15 * k;
		const tilt = Math.asin(lift / 0.36) * (180 / Math.PI);
		return {
			body: pitched(BODY.supine, -tilt),
			pelvis: [SUPINE_PELVIS[0], SUPINE_PELVIS[1] + lift, SUPINE_PELVIS[2]],
			bones: {
				thigh_l: SUPINE_KNEES_BENT.thigh_l,
				calf_l: SUPINE_KNEES_BENT.calf_l,
				foot_l: SUPINE_KNEES_BENT.foot_l,
				// Jambe droite tendue dans le prolongement de la cuisse gauche.
				thigh_r: [-45 + tilt, 0, 0],
				calf_r: [0, 0, 0],
				foot_r: [-5, 0, 0],
				spine_03: [0.3 * tilt, 0, 0],
				neck_01: [0.7 * tilt, 0, 0],
				head: [0.3 * tilt, 0, 0],
				upperarm_l: [0.6 * tilt, 0, 8],
				upperarm_r: [0.6 * tilt, 0, -8]
			},
			lock: { foot_l: [0, 0, 0] }
		};
	},
	anchors: ['spine_03'],
	props: matUnder()
};

const marcheLaterale: ClipSpec = {
	slug: 'marche-laterale-elastique',
	duration: 5,
	frame(p): FramePose {
		// Pas à gauche (gauche puis droite), puis retour à droite (droite puis gauche).
		const w = 0.25;
		const l1 = span(p, 0, 0.2);
		const r1 = span(p, 0.25, 0.45);
		const r2 = span(p, 0.5, 0.7);
		const l2 = span(p, 0.75, 0.95);
		const left = w * (l1 - l2);
		const right = w * (r1 - r2);
		const lift = (q: number) => 0.05 * Math.sin(Math.PI * q);
		// Pied levé : talon un peu plus haut que la pointe (16° au plus), sinon la cheville resterait
		// à ≈ 30° de flexion dorsale en l'air (genoux fléchis ; borne active AAOS 20°).
		const tip = (q: number) => 16 * Math.sin(Math.PI * q) ** 2;
		const pelvis: V3 = [(left + right) / 2, 0.89, 0];
		return {
			pelvis,
			bones: {
				upperarm_l: [-10, 0, 12],
				upperarm_r: [-10, 0, -12],
				lowerarm_l: [-60, 0, 0],
				lowerarm_r: [-60, 0, 0],
				...legTo('l', pelvis, ankle('l', 0, 0.04 + left, lift(l1) + lift(l2)), {
					foot: tip(l1) + tip(l2)
				}),
				...legTo('r', pelvis, ankle('r', 0, -0.04 + right, lift(r1) + lift(r2)), {
					foot: tip(r1) + tip(r2)
				})
			}
		};
	},
	props: bandAnkles
};

/**
 * Jambe gauche TENDUE qui s'écarte ou part en arrière (abduction, extension de hanche
 * debout). C2 bis : `liftLeg` faisait d'abord monter le pied de 6 cm, le genou pliait jusqu'à
 * 55° et la hanche fléchissait de 28° avant que la jambe s'écarte. Ici le pied quitte le sol
 * de 2 cm à la verticale (genou ≈ 25° un instant : c'est le minimum pour décoller un pied
 * sans hausser le bassin), puis la jambe tendue décrit son arc autour de la hanche ; au
 * retour, le pied se repose à la verticale (aucun glissement au sol).
 */
function straightLift(
	pelvis: V3,
	k: number,
	pose: { thigh: number; foot: number; abd?: number }
): Bones {
	const h = smooth((k - 0.12) / 0.88);
	// Décollage de 2 cm, rendu une fois la jambe écartée (elle monte alors d'elle-même).
	const lift = 0.02 * smooth(k / 0.12) * (1 - smooth((k - 0.6) / 0.4));
	// Jambe tendue (0,82 m) tournée de `thigh` (X, + = extension) puis `abd` (Z) : cheville.
	const L = 0.82;
	const ax = pose.thigh * h * RAD;
	const az = (pose.abd ?? 0) * h * RAD;
	const target: V3 = [
		pelvis[0] + 0.09 + L * Math.sin(az),
		pelvis[1] - 0.05 - L * Math.cos(az) * Math.cos(ax) + lift,
		pelvis[2] - L * Math.cos(az) * Math.sin(ax)
	];
	// Une fois décollé, le pied suit la jambe (pas d'inversion forcée pour rester à plat).
	return relaxFoot(
		legTo('l', pelvis, target, { foot: (pose.thigh + pose.foot) * h }),
		'l',
		smooth((k - 0.5) / 0.5),
		pose.foot
	);
}

/** Debout derrière une chaise, en appui sur la jambe droite, la gauche travaille. */
function standingHip(
	slug: string,
	pose: { thigh: number; calf: number; foot: number; abd?: number },
	band = false,
	extra: (k: number) => Bones = () => ({})
): ClipSpec {
	return {
		slug,
		duration: 4,
		frame(p): FramePose {
			const k = upHoldDown(p, 0.3, 0.15, 0.4);
			// Le poids passe un peu sur la jambe droite (les mains, bloquées, suivent mal un
			// grand déplacement latéral : il reste discret).
			const pelvis: V3 = [-0.01 * smooth(3 * k), 0.95, 0];
			return {
				pelvis,
				bones: { ...HANDS_ON_CHAIR, ...straightLift(pelvis, k, pose), ...extra(k) },
				lock: HANDS_LOCK
			};
		},
		props: band ? withProps(chairInFront, bandAnkles) : chairInFront
	};
}

const abductionDebout = standingHip(
	'abduction-hanche-debout',
	{ thigh: 0, abd: 26, calf: 0, foot: 5 },
	false,
	(k) => ({ spine_01: [0, 0, -3 * k] })
);
const abductionDeboutElastique = standingHip(
	'abduction-hanche-debout-elastique',
	{ thigh: 0, abd: 24, calf: 0, foot: 5 },
	true,
	(k) => ({ spine_01: [0, 0, -3 * k] })
);
const extensionDebout = standingHip('extension-hanche-debout', {
	thigh: 22,
	calf: 0,
	foot: -6
});

const extensionVentre: ClipSpec = {
	slug: 'extension-hanche-sur-le-ventre',
	duration: 4.5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.25, 0.4, 0.3);
		return {
			body: PRONE,
			pelvis: PRONE_PELVIS,
			bones: { ...PRONE_ARMS_UNDER_HEAD, ...PRONE_LEGS, thigh_l: [14 * k, 0, 0] }
		};
	},
	props: matUnder()
};

const souleveTerreUnipodal: ClipSpec = {
	slug: 'souleve-de-terre-unipodal',
	duration: 5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.4, 0.1, 0.4);
		const pitch = 62 * k;
		const pelvis: V3 = [0.05, 0.925 - 0.05 * k, -0.12 * k];
		return {
			body: pitched(BODY.standing, pitch),
			pelvis,
			bones: {
				...legTo('l', pelvis, ankle('l'), { pitch }),
				// Jambe droite qui part en arrière dans le prolongement du buste.
				thigh_r: [-6 * (1 - k), 0, 0],
				calf_r: [12 + 45 * (1 - k), 0, 0],
				foot_r: [20, 0, 0],
				// Main gauche qui glisse sur le dossier, main droite libre.
				upperarm_l: [-pitch * 0.8, 0, 22],
				lowerarm_l: [-20, 0, 0],
				hand_l: LEFT_HAND_ON_CHAIR.hand_l,
				upperarm_r: [-pitch * 0.9, 0, -8],
				lowerarm_r: [-10, 0, 0],
				neck_01: [-pitch * 0.4, 0, 0]
			},
			// Main(s) posée(s) sur le dossier : elles ne glissent pas quand le corps bouge.
			// et pied d'appui fixé au sol (C9 : il glissait de 3,5 cm).
			lock: { hand_l: [0, 0, 0], foot_l: [0, 0, 0] }
		};
	},
	props: chairAtLeftHand
};

const fenteLaterale: ClipSpec = {
	slug: 'fente-laterale',
	duration: 5,
	frame(p): FramePose {
		const out = p < 0.5 ? span(p, 0, 0.2) : 1 - span(p, 0.8, 1);
		const down = p < 0.5 ? span(p, 0.2, 0.42) : 1 - span(p, 0.58, 0.8);
		// Pied gauche : il se lève d'abord, s'écarte, puis se pose (aucun frottement au sol).
		const air = p < 0.2 || p > 0.8;
		const arc = air ? 0.06 * (smooth(out / 0.3) - smooth((out - 0.7) / 0.3)) : 0;
		const side = air ? smooth((out - 0.25) / 0.5) : 1;
		const pitch = 25 * down;
		// Le bassin accompagne le pied qui s'écarte (jambe moins inclinée à la pose).
		const pelvis: V3 = [0.3 * out + 0.12 * down, 0.93 - 0.05 * out - 0.1 * down, -0.1 * down];
		return {
			body: pitched(BODY.standing, pitch),
			pelvis,
			bones: {
				// Mains sur les hanches.
				upperarm_l: [10, -40, 40],
				upperarm_r: [10, 40, -40],
				lowerarm_l: [-95, 0, 0],
				lowerarm_r: [-95, 0, 0],
				// Pieds écartés de 10 cm au départ (pas de contact entre les jambes).
				...relaxFoot(
					// Pointe du pied tournée vers l'extérieur (20°) dans la fente, comme on le fait
					// naturellement : genou dans l'axe du pied, plante à plat sans éversion forcée.
					legTo('l', pelvis, ankle('l', 0, -0.04 + 0.59 * side, arc), { pitch, yaw: 20 * side }),
					'l',
					arc / 0.06
				),
				...legTo('r', pelvis, ankle('r', 0, 0.04), { pitch }),
				neck_01: [-pitch * 0.5, 0, 0]
			}
		};
	}
};

const adductionCote: ClipSpec = {
	slug: 'adduction-hanche-couche-cote',
	duration: 4.5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.28, 0.35, 0.3);
		return {
			// Couché sur le côté GAUCHE : la jambe du dessous (gauche) monte.
			body: SIDE_LYING_LEFT,
			pelvis: SIDE_PELVIS,
			bones: {
				upperarm_l: [-165, 0, 0],
				lowerarm_l: [-40, 0, 0],
				upperarm_r: [-70, 0, 40],
				lowerarm_r: [-25, 0, 0],
				neck_01: [0, 0, 12],
				// Jambe du dessus pliée, pied posé au sol devant le genou du dessous.
				thigh_r: [-75, 0, 28],
				calf_r: [80, 0, 0],
				foot_r: [0, 0, 0],
				thigh_l: [0, 0, -14 * k],
				foot_l: [-5, 0, 0]
			}
		};
	},
	props: matUnder()
};

const genouxHauts: ClipSpec = {
	slug: 'marche-sur-place-genoux-hauts',
	duration: 5,
	frame(p): FramePose {
		// Genou gauche, puis genou droit, comme une marche au ralenti.
		const [l, r] = halves(p, (q) => upHoldDown(q, 0.4, 0.15, 0.4));
		// Le bassin passe au-dessus du pied d'appui, qui reste fixe (jambe d'appui par IK) ; le
		// pied qui monte décolle le talon puis la pointe, sans frotter (C2 : 10 cm de glissement).
		const pelvis: V3 = [0.02 * (r - l), 0.948, 0];
		const knee = { thigh: -88, calf: 92, foot: 10, brake: 0.25 };
		return {
			pelvis,
			bones: {
				...ARMS_RELAXED,
				...LEFT_HAND_ON_CHAIR,
				...(l > 0 ? liftLeg('l', pelvis, l, knee) : legTo('l', pelvis, ankle('l'))),
				...(r > 0 ? liftLeg('r', pelvis, r, knee) : legTo('r', pelvis, ankle('r')))
			},
			// Main(s) posée(s) sur le dossier : elles ne glissent pas quand le corps bouge.
			lock: { hand_l: [0, 0, 0] }
		};
	},
	props: chairAtLeftHand
};

const flechisseursGenouSol: ClipSpec = {
	slug: 'etirement-flechisseurs-hanche-genou-au-sol',
	duration: 6,
	frame(p): FramePose {
		// Rétroversion, puis le bassin avance (≈ 10 cm), tenue, retour.
		const k = upHoldDown(p, 0.25, 0.45, 0.25);
		const pitch = -6 * k;
		// Genou gauche posé au sol derrière, immobile.
		const kneeZ = -0.06;
		const kneeY = 0.05;
		const hipZ = -0.02 + 0.11 * k;
		const ext = Math.asin((hipZ - kneeZ) / 0.42) * (180 / Math.PI);
		const hipY = kneeY + 0.42 * Math.cos((ext * Math.PI) / 180);
		const pelvis: V3 = [0, hipY + 0.05, hipZ];
		return {
			body: pitched(BODY.standing, pitch),
			pelvis,
			bones: {
				thigh_l: [ext - pitch, 0, 0],
				calf_l: [90 - ext, 0, 0],
				foot_l: [60, 0, 0],
				...legTo('r', pelvis, ankle('r', 0.46), { pitch }),
				upperarm_l: [-30, 0, 10],
				upperarm_r: [-38, 0, -10],
				lowerarm_l: [-35, 0, 0],
				lowerarm_r: [-35, 0, 0]
			}
		};
	},
	props: (at) => {
		const knee = at('calf_l');
		return [{ kind: 'mat', position: [knee.x, 0, knee.z], yaw: 90 }];
	}
};

const fessierFigure4: ClipSpec = {
	slug: 'etirement-fessier-figure-4',
	duration: 6,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.28, 0.42, 0.25);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				// Jambe droite ramenée vers soi, cheville gauche posée sur le genou droit.
				thigh_r: [-50 - 30 * k, 0, 0],
				calf_r: [100, 0, 0],
				foot_r: [30, 0, 0],
				// (pose trouvée par recherche : cheville gauche sur le genou droit, genou gauche ouvert)
				thigh_l: limb(-85 - 30 * k, 30, 60),
				calf_l: [105, 0, 0],
				foot_l: [-10, 0, 0],
				upperarm_l: [-70 - 20 * k, 0, 4],
				upperarm_r: [-70 - 20 * k, 0, -4],
				lowerarm_l: [-40, 0, 0],
				lowerarm_r: [-40, 0, 0]
			}
		};
	},
	props: matUnder()
};

const papillon: ClipSpec = {
	slug: 'etirement-adducteurs-papillon',
	duration: 6,
	frame(p): FramePose {
		// Les genoux descendent doucement vers le sol, tenue, relâchement.
		const k = upHoldDown(p, 0.3, 0.4, 0.25);
		// Plantes des pieds jointes devant le bassin, chevilles quasi fixes (à 1 cm près), genoux
		// qui s'ouvrent et descendent (10 cm → 5 cm au-dessus des hanches). Poses cherchées en
		// flexion / abduction / rotation (convention du contrôle qualité) : rotation externe
		// 45° → 50°, sous la borne passive de 65° (C2 : 75°, pieds qui glissaient et se croisaient) ;
		// chevilles à 16 cm l'une de l'autre : les plantes se touchent sans se traverser.
		const flex = -135 + 5 * k;
		const abd = 60 + 5 * k;
		const roll = 45 + 5 * k;
		const pelvis: V3 = [0, 0.13, 0];
		const legs: Bones = {
			thigh_l: limb(flex, abd, roll),
			thigh_r: limb(flex, -abd, -roll),
			calf_l: [150, 0, 0],
			calf_r: [150, 0, 0],
			foot_l: [0, 0, 0],
			foot_r: [0, 0, 0]
		};
		return {
			pelvis,
			bones: {
				...legs,
				// Mains sur les chevilles.
				upperarm_l: [-45, 0, -4],
				upperarm_r: [-45, 0, 4],
				lowerarm_l: [-15, 0, 0],
				lowerarm_r: [-15, 0, 0]
			}
		};
	},
	ground: 'each',
	props: matUnder(false)
};

const essuieGlace: ClipSpec = {
	slug: 'rotations-hanche-couche-essuie-glace',
	duration: 4,
	frame(p): FramePose {
		// Rotation interne (pointes qui se rapprochent) puis externe (pointes qui s'écartent).
		const r = 28 * Math.sin(2 * Math.PI * p);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				...SUPINE_ARMS,
				// Rotation autour de l'axe de la cuisse PUIS abduction de 6° (limb) : la jambe
				// roule sur le tapis au lieu d'y pivoter (C2 : cuisses qui glissaient de 4,6 cm).
				thigh_l: limb(0, 6, -r),
				thigh_r: limb(0, -6, r),
				foot_l: [10, 0, 0],
				foot_r: [10, 0, 0]
			}
		};
	},
	props: matUnder(),
	qc: {
		slides: [
			{
				bones: ['thigh_l', 'thigh_r'],
				reason:
					'la jambe tourne sur son axe, posée sur le tapis : chez un vrai patient la peau et les muscles restent sur place pendant que le fémur tourne ; la cuisse rigide du mannequin (7,5 cm de rayon) frotte forcément'
			}
		]
	}
};

// =============================================================================================
// Cheville
// =============================================================================================

/** Assis jambes allongées : mouvement du pied gauche, élastique selon l'exercice. */
function longSitAnkle(
	slug: string,
	foot: (k: number) => Deg3,
	band: (
		at: (bone: string) => { x: number; y: number; z: number }
	) => ReturnType<NonNullable<ClipSpec['props']>>
): ClipSpec {
	return {
		slug,
		duration: 3.5,
		frame(p): FramePose {
			const k = upHoldDown(p, 0.3, 0.12, 0.42);
			return {
				body: LONG_SIT_BODY,
				pelvis: LONG_SIT_PELVIS,
				bones: { ...LONG_SIT, foot_l: foot(k) }
			};
		},
		props: band
	};
}

const flexionDorsaleElastique = longSitAnkle(
	'flexion-dorsale-cheville-elastique',
	(k) => [20 - 40 * k, 0, 0],
	(at) => {
		const ball = at('ball_l');
		return [{ kind: 'band', position: [ball.x, 0.06, ball.z + 0.4], attach: 'ball_l' }];
	}
);
const flexionPlantaireElastique: ClipSpec = {
	slug: 'flexion-plantaire-cheville-elastique',
	duration: 3.5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.3, 0.12, 0.42);
		return {
			// Buste droit, une extrémité de l'élastique dans chaque main.
			pelvis: LONG_SIT_PELVIS,
			bones: {
				...LONG_SIT,
				thigh_l: [-90, 0, 0],
				thigh_r: [-90, 0, 0],
				upperarm_l: [-45, 0, 10],
				upperarm_r: [-45, 0, -10],
				lowerarm_l: [-40, 0, 0],
				lowerarm_r: [-40, 0, 0],
				hand_l: [0, 0, 0],
				hand_r: [0, 0, 0],
				foot_l: [-10 + 45 * k, 0, 0]
			}
		};
	},
	props: (at) => {
		const ball = at('ball_l');
		return [
			{ kind: 'band', position: [ball.x, ball.y, ball.z], from: 'hand_l', attach: 'ball_l' },
			{ kind: 'band', position: [ball.x, ball.y, ball.z], from: 'hand_r', attach: 'ball_l' }
		];
	}
};

const eversionElastique = longSitAnkle(
	'eversion-cheville-elastique',
	// Éversion tenue à 15° (borne AAOS ; C2 : 25°).
	(k) => [5, 0, 15 * k],
	(at) => {
		const ball = at('ball_l');
		return [{ kind: 'band', position: [ball.x - 0.3, 0.06, ball.z + 0.05], attach: 'ball_l' }];
	}
);
const inversionElastique = longSitAnkle(
	'inversion-cheville-elastique',
	(k) => [5, 0, -28 * k],
	(at) => {
		const ball = at('ball_l');
		return [{ kind: 'band', position: [ball.x + 0.35, 0.06, ball.z + 0.05], attach: 'ball_l' }];
	}
);

const cerclesCheville: ClipSpec = {
	slug: 'mobilisation-cheville-cercles',
	duration: 6,
	frame(p): FramePose {
		// Un grand cercle dans un sens, puis un dans l'autre ; la jambe reste immobile.
		const a = 2 * Math.PI * (p < 0.5 ? p * 2 : (1 - p) * 2);
		const fadeIn = Math.sin(Math.PI * (p < 0.5 ? p * 2 : (p - 0.5) * 2));
		const fade = Math.abs(fadeIn) ** 0.3;
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				calf_l: [18, 0, 0],
				// Le cercle passe par l'inversion (jusqu'à 24°) ET l'éversion (jusqu'à 12°, sous la
				// borne AAOS de 15°) ; C2 : il n'allait que du côté de l'éversion, jusqu'à 20°.
				foot_l: [8 + 22 * Math.sin(a) * fade, 0, (-6 - 18 * Math.cos(a)) * fadeIn ** 2]
			}
		};
	},
	props: chairUnderPelvis
};

const genouAuMur: ClipSpec = {
	slug: 'genou-au-mur-flexion-dorsale',
	duration: 4,
	frame(p): FramePose {
		// Le genou avance vers le mur, talon au sol, puis revient.
		const k = upHoldDown(p, 0.35, 0.1, 0.4);
		const pelvis: V3 = [0, 0.9 - 0.06 * k, 0.02 + 0.14 * k];
		return {
			pelvis,
			bones: {
				upperarm_l: [-72, 0, 8],
				upperarm_r: [-72, 0, -8],
				lowerarm_l: [-30, 0, 0],
				lowerarm_r: [-30, 0, 0],
				hand_l: [-60, 0, 0],
				hand_r: [-60, 0, 0],
				...legTo('l', pelvis, ankle('l', 0.24)),
				...legTo('r', pelvis, ankle('r', -0.26))
			},
			lock: HANDS_LOCK
		};
	},
	props: wallAtHands
};

const unipodalYeuxFermes: ClipSpec = {
	slug: 'equilibre-unipodal-yeux-fermes',
	duration: 6,
	frame(p): FramePose {
		// Appui sur la jambe gauche ; petites oscillations, yeux fermés (tête un peu baissée).
		const k = upHoldDown(p, 0.15, 0.65, 0.15);
		const sway = 0.012 * Math.sin(6 * Math.PI * p) * k;
		const pelvis: V3 = [0.045 * smooth(2 * k) + sway, 0.95, 0.008 * Math.sin(4 * Math.PI * p) * k];
		return {
			pelvis,
			bones: {
				...ARMS_RELAXED,
				upperarm_l: [0, 0, 22],
				lowerarm_l: [-20, 0, 0],
				hand_l: LEFT_HAND_ON_CHAIR.hand_l,
				upperarm_r: [0, 0, -6 - 10 * k],
				// Pied droit décollé talon d'abord, sans frotter le sol (liftLeg).
				...liftLeg('r', pelvis, k, { thigh: -22, calf: 75, foot: 15 }),
				calf_l: [4 * k, 0, 0],
				head: [8 * k, 0, 0]
			},
			// Main(s) posée(s) sur le dossier : elles ne glissent pas quand le corps bouge.
			lock: { hand_l: [0, 0, 0] }
		};
	},
	// Appui unipodal gauche : la jambe droite se lève, c'est voulu.
	qc: { rightSideMoves: 'appui sur la jambe gauche : la jambe droite se lève' },
	ground: 'each',
	anchors: ['ball_l'],
	props: chairAtLeftHand
};

const tandem: ClipSpec = {
	slug: 'equilibre-pieds-en-tandem',
	duration: 6,
	frame(p): FramePose {
		// Le pied gauche se place devant le droit (talon contre les orteils), tenue, retour.
		const k = p < 0.5 ? span(p, 0, 0.2) : 1 - span(p, 0.8, 1);
		const arc = 0.04 * Math.sin(Math.PI * k) * (p < 0.2 || p > 0.8 ? 1 : 0);
		const pelvis: V3 = [-0.05 * k, 0.94, 0.12 * k];
		return {
			pelvis,
			bones: {
				...ARMS_RELAXED,
				...LEFT_HAND_ON_CHAIR,
				...legTo('l', pelvis, ankle('l', 0.24 * k, -0.16 * k, arc)),
				...legTo('r', pelvis, ankle('r'))
			},
			// Main(s) posée(s) sur le dossier : elles ne glissent pas quand le corps bouge.
			lock: { hand_l: [0, 0, 0] }
		};
	},
	props: chairAtLeftHand
};

/** Marche sur place (deux pas par boucle), dans un style donné. */
function walk(slug: string, style: Partial<WalkStyle>, duration = 2.4): ClipSpec {
	const s: WalkStyle = { ...NORMAL_WALK, ...style };
	return {
		slug,
		duration,
		frame: (p) => walkPose(p, s),
		ground: 'each',
		qc: TREADMILL_QC
	};
}

const marcheTalonPointe = walk(
	'marche-talon-pointe',
	{ stride: 0.13, narrow: 0.06, lift: 0.06, pelvisY: 0.935 },
	3
);
const marcheTalons = walk('marche-sur-les-talons', { stride: 0.13, foot: -22, lift: 0.06 }, 2.6);
const marchePointes = walk(
	'marche-sur-la-pointe-des-pieds',
	{ stride: 0.13, foot: 32, lift: 0.06, pelvisY: 0.98 },
	2.6
);

const talonsUnipodal: ClipSpec = withHandsOn(['hand_l', 'hand_r'], {
	slug: 'elevation-talons-unipodale',
	duration: 4,
	frame(p): FramePose {
		// Montée 1 s, redescente lente (2 s).
		const k = upHoldDown(p, 0.25, 0.1, 0.5);
		return {
			pelvis: [0.04, 0.95, 0],
			bones: {
				...HANDS_ON_CHAIR,
				// Coudes un peu fléchis : de la marge pour rester sur le dossier en montant (C9).
				lowerarm_l: [-25, 0, 0],
				lowerarm_r: [-25, 0, 0],
				foot_l: [30 * k, 0, 0],
				thigh_r: [-12, 0, 0],
				calf_r: [70, 0, 0],
				foot_r: [10, 0, 0]
			}
		};
	},
	ground: 'each',
	anchors: ['ball_l'],
	props: chairInFront
});

/** Excentrique du mollet sur une marche (genou tendu ou plié). */
function eccentricCalf(slug: string, kneeBent: boolean): ClipSpec {
	const reach = kneeBent ? 0.76 : 0.815;
	return {
		slug,
		duration: 6,
		frame(p): FramePose {
			// Montée sur les deux pointes, pied droit levé, descente lente du talon gauche
			// sous le niveau de la marche (≈ 3 s), pied droit reposé (l'avant-pied d'abord, puis
			// le talon descend sous charge au niveau du gauche), retour au niveau à deux pieds.
			const up = span(p, 0, 0.14);
			const rightOff = p < 0.6 ? span(p, 0.14, 0.24) : 1 - span(p, 0.7, 0.8);
			const lower = span(p, 0.24, 0.72);
			const back = span(p, 0.86, 1);
			const heelL = 28 * up - 43 * lower + 15 * back;
			// Talon droit (inclinaison du pied dans le monde) : sur la pointe au décollage, presque
			// à plat (+5°, ou +14° genou plié) pour la pose, puis il rejoint le gauche une fois en appui.
			// (genou plié : talon un peu plus haut, sinon la cheville dépasse 20° de flexion dorsale)
			const land = kneeBent ? 14 : 5;
			let heelR = heelL;
			if (p < 0.8) heelR = 28 * up + (land - 28 * up) * span(p, 0.45, 0.7);
			else if (p < 0.86) heelR = land + (heelL - land) * span(p, 0.8, 0.86);
			const [ly, lz] = heelRaise(heelL);
			const [ry, rz] = heelRaise(heelR);
			const ankleL = ankle('l', lz, 0, STEP + ly);
			const pelvis: V3 = [0.04 * rightOff, ankleL[1] + reach + 0.05, ankleL[2]];
			// Le pied droit se lève vers l'arrière (genou fléchi) par IK : trajectoire continue,
			// décollage et pose à la verticale (le recul ne commence qu'une fois le pied levé).
			const backR = smooth((rightOff - 0.3) / 0.7);
			const ankleR = ankle('r', rz - 0.14 * backR, 0, STEP + ry + 0.12 * smooth(rightOff / 0.4));
			const legR = legTo('r', pelvis, ankleR, { foot: heelR });
			// Jambe reculée : pied détendu (15° de flexion plantaire) plutôt que « à plat » dans
			// le monde, ce qui demanderait une flexion dorsale au-delà des 20° actifs (AAOS).
			const relax = smooth((rightOff - 0.1) / 0.5);
			const footR = legR.foot_r ?? [0, 0, 0];
			legR.foot_r = [footR[0] * (1 - relax) + 15 * relax, footR[1], footR[2]];
			return {
				pelvis,
				bones: {
					// Main droite sur la rampe (bras un peu écarté).
					...ARMS_RELAXED,
					upperarm_r: [-10, 0, -20],
					...legTo('l', pelvis, ankleL, { foot: heelL }),
					...legR
				}
			};
		},
		// La jambe droite se lève pour laisser tout le poids sur le mollet gauche travaillé.
		qc: { rightSideMoves: 'jambe droite levée : le mollet gauche travaille seul' },
		floor: () => STEP,
		anchors: ['ball_l'],
		props: (at) => [
			// Bord de la marche juste derrière l'avant-pied (marche profonde de 36 cm, centrée
			// 14 cm devant la base des orteils) : talons dans le vide.
			{ kind: 'step', position: [0, 0, at('ball_l').z + 0.14], height: STEP }
		]
	};
}

const excentriqueTendu = eccentricCalf('excentrique-mollet-marche-genou-tendu', false);
const excentriquePlie = eccentricCalf('excentrique-mollet-marche-genou-plie', true);

const soleaireMur: ClipSpec = {
	slug: 'etirement-soleaire-mur',
	duration: 6,
	frame(p): FramePose {
		// Les deux genoux plient, talon arrière (gauche) au sol, tenue, remontée.
		const k = upHoldDown(p, 0.25, 0.45, 0.25);
		// Genou arrière de 2° à 36° de flexion : flexion dorsale en charge sous 40° (Bennell 1998 ;
		// C2 : 54°, bassin trop bas dès le départ).
		const pelvis: V3 = [0, 0.92 - 0.06 * k, 0];
		return {
			body: pitched(BODY.standing, 6),
			pelvis,
			bones: {
				upperarm_l: [-74, 0, 8],
				upperarm_r: [-74, 0, -8],
				lowerarm_l: [-30, 0, 0],
				lowerarm_r: [-30, 0, 0],
				// Mains à plat sur le mur, doigts vers le haut (C2 : les doigts entraient de 2 cm
				// dans le mur avec 60° d'extension du poignet ; 70° = borne AAOS).
				hand_l: [-70, 0, 0],
				hand_r: [-70, 0, 0],
				...legTo('l', pelvis, ankle('l', -0.28), { pitch: 6 }),
				...legTo('r', pelvis, ankle('r', 0.2), { pitch: 6 })
			},
			lock: HANDS_LOCK
		};
	},
	props: wallAtHands
};

const fasciaPlantaire: ClipSpec = {
	slug: 'etirement-fascia-plantaire-assis',
	duration: 6,
	frame(p): FramePose {
		// Cheville gauche sur le genou droit ; la main tire les orteils vers le tibia.
		const k = upHoldDown(p, 0.25, 0.45, 0.25);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				// Cheville gauche posée SUR la cuisse droite, près du genou (pose cherchée :
				// cheville 12 cm au-dessus de la hanche, 36 cm devant ; C2 : le pied traversait
				// la cuisse droite de 4,6 cm).
				thigh_l: limb(-135, 30, 60),
				calf_l: [120, 0, 0],
				foot_l: [-10 - 20 * k, 0, 0],
				upperarm_l: [-45, 0, 25],
				lowerarm_l: [-70, 0, 0],
				upperarm_r: [-45, 0, -10],
				lowerarm_r: [-70, 0, 0],
				spine_01: [8, 0, 0]
			},
			// La main droite tient les orteils et suit le pied ; la main gauche repose sur le
			// genou gauche (C2 : les bras traversaient la jambe gauche).
			reach: {
				hand_r: { bone: 'ball_l', offset: [0, 0.06, 0.04] },
				hand_l: { bone: 'calf_l', offset: [0, 0.1, -0.05] }
			}
		};
	},
	props: chairUnderPelvis
};

// =============================================================================================

export const LOWER_LIMB_CLIPS: readonly ClipSpec[] = [
	extensionTerminale,
	squatMur,
	miniSquat,
	squat,
	fenteAvant,
	fenteArriere,
	monteeMarcheAvant,
	monteeMarcheLaterale,
	descenteMarche,
	squatUnipodal,
	extensionGenouElastique,
	flexionGenouDebout,
	flexionGenouVentre,
	flexionGenouGlisse,
	extensionPassive,
	presseJambe,
	pontIschioChaise,
	ischioAssis,
	ischioCoucheServiette,
	quadricepsDebout,
	clamCoquillage,
	clamElastique,
	pontUnipodal,
	marcheLaterale,
	abductionDebout,
	abductionDeboutElastique,
	extensionDebout,
	extensionVentre,
	souleveTerreUnipodal,
	fenteLaterale,
	adductionCote,
	genouxHauts,
	flechisseursGenouSol,
	fessierFigure4,
	papillon,
	essuieGlace,
	flexionDorsaleElastique,
	flexionPlantaireElastique,
	eversionElastique,
	inversionElastique,
	cerclesCheville,
	genouAuMur,
	unipodalYeuxFermes,
	tandem,
	marcheTalonPointe,
	marcheTalons,
	marchePointes,
	talonsUnipodal,
	excentriqueTendu,
	excentriquePlie,
	soleaireMur,
	fasciaPlantaire
];
