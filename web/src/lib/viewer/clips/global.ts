/**
 * Clips des exercices « globaux » (marche, équilibre, cardio assis, respiration) : voir
 * scripts/exercises/global.js.
 *
 * Sans animation : « marche en huit » (trajet dans la pièce) et « se relever du sol »
 * (enchaînement de plusieurs positions, à montrer par le kiné).
 */
import * as THREE from 'three';
import {
	BODY,
	pitched,
	upHoldDown,
	type ClipSpec,
	type FramePose,
	type V3
} from '../clip-builder.ts';
import {
	ankle,
	ARMS_RELAXED,
	chairAtLeftHand,
	chairInFront,
	chairUnderPelvis,
	dumbbells,
	halves,
	HANDS_ON_CHAIR,
	LEFT_HAND_ON_CHAIR,
	legTo,
	relaxFoot,
	limb,
	matUnder,
	NORMAL_WALK,
	PRONE,
	SEATED,
	SEATED_PELVIS,
	smooth,
	TREADMILL_QC,
	walkPose,
	type Bones,
	type WalkStyle
} from './common.ts';
import { stepUp } from './lower-limb.ts';

const RAD = Math.PI / 180;

/** Progression lissée de `p` entre `a` et `b` (0 avant, 1 après). */
const span = (p: number, a: number, b: number): number => smooth((p - a) / (b - a));

/** Marche sur place (`cycles` × deux pas par boucle), dans un style donné. */
function walk(slug: string, style: Partial<WalkStyle>, duration: number, cycles = 1): ClipSpec {
	const s: WalkStyle = { ...NORMAL_WALK, ...style };
	return {
		slug,
		duration,
		frame: (p) => walkPose(cycles * p, s),
		ground: 'each',
		qc: TREADMILL_QC
	};
}

/** Répète un mouvement `n` fois dans la boucle (rythmes rapides : boucle ≥ 2 s). */
const repeat = (p: number, n: number): number => (n * p) % 1;

/**
 * Respiration : inspiration sur la fraction `inhale` de la boucle, expiration sur le reste.
 * Renvoie 0 (poumons vides) → 1 (inspiration complète).
 */
const breath = (p: number, inhale: number): number =>
	p < inhale ? smooth(p / inhale) : 1 - smooth((p - inhale) / (1 - inhale));

/** Assis, haut du corps qui se soulève à peine à l'inspiration (épaules, dos). */
const seatedBreath = (b: number): Bones => ({
	spine_02: [-1.5 * b, 0, 0],
	spine_03: [-2.5 * b, 0, 0],
	clavicle_l: [0, 0, 2.5 * b],
	clavicle_r: [0, 0, -2.5 * b],
	head: [-2 * b, 0, 0]
});

// =============================================================================================
// Marche
// =============================================================================================

const marcheRapide = walk('marche-rapide', { stride: 0.24, lift: 0.09, pelvisY: 0.915 }, 3.4, 2);

const marcheRespiration = walk('marche-avec-respiration-controlee', { stride: 0.17 }, 2.6);

const marcheArriere = walk(
	'marche-arriere-appui',
	{ stride: 0.14, lift: 0.06, dir: -1, pelvisY: 0.93 },
	3
);

const marcheSurPlaceDynamique: ClipSpec = {
	slug: 'marche-sur-place-dynamique',
	duration: 2.8,
	frame(t): FramePose {
		const p = repeat(t, 2);
		// Genoux qui montent en rythme, bras qui balancent (la chaise est à portée de main).
		const [l, r] = halves(p, (q) => Math.sin(Math.PI * q) ** 2);
		const swing = 30 * Math.sin(2 * Math.PI * p);
		// Les deux jambes par IK : pied d'appui fixe ; le pied qui monte suit un chemin qui part
		// et revient à la verticale (avancée en u^1,5 contre montée en u), sans glisser au sol
		// (C2 : 7 cm de glissement, angles bruts et bassin qui sautait).
		const pelvis: V3 = [0, 0.948, 0];
		const leg = (side: 'l' | 'r', u: number) =>
			relaxFoot(legTo(side, pelvis, ankle(side, 0.2 * u ** 1.5, 0, 0.3 * u)), side, u, 15);
		return {
			pelvis,
			bones: {
				...leg('l', l),
				...leg('r', r),
				upperarm_l: [swing, 0, 8],
				upperarm_r: [-swing, 0, -8],
				lowerarm_l: [-70, 0, 0],
				lowerarm_r: [-70, 0, 0]
			}
		};
	},
	ground: 'each',
	// Chaise à portée de main mais hors du balancement du bras (C2 : la main la frôlait).
	props: (at) => {
		const hand = at('hand_l');
		return [{ kind: 'chair', position: [hand.x + 0.32, 0, hand.z], yaw: 90, height: 0.45 }];
	}
};

const monteesEscalier = stepUp('montees-escalier', false);

const marcheLateraleAppui: ClipSpec = {
	slug: 'marche-laterale-appui',
	duration: 5,
	frame(p): FramePose {
		// Pas chassés le long du plan de travail : gauche, droite rejoint, puis retour
		// (droite, gauche rejoint). Les mains glissent sur le plan.
		const W = 0.25;
		const a = span(p, 0, 0.25) - span(p, 0.75, 1); // pied gauche
		const b = span(p, 0.25, 0.5) - span(p, 0.5, 0.75); // pied droit
		const lift = (q: number) => 0.06 * Math.sin(Math.PI * q);
		const liftL = p < 0.25 ? lift(p / 0.25) : p >= 0.75 ? lift((p - 0.75) / 0.25) : 0;
		const liftR = p >= 0.25 && p < 0.75 ? lift(((p - 0.25) % 0.25) / 0.25) : 0;
		const pelvis: V3 = [W * (a + b) * 0.5, 0.935, 0];
		return {
			pelvis,
			bones: {
				...HANDS_ON_CHAIR,
				...legTo('l', pelvis, ankle('l', 0, W * a, liftL)),
				...legTo('r', pelvis, ankle('r', 0, W * b, liftR))
			}
		};
	},
	ground: 'each',
	props: (at) => {
		const hand = at('hand_l');
		// Plan de travail (table) devant soi, sous les mains.
		return [{ kind: 'table', position: [0.12, 0, hand.z + 0.27], height: hand.y - 0.03 }];
	},
	qc: {
		slides: [
			{
				bones: ['hand_l', 'hand_r'],
				reason:
					'les mains posées sur le plan de travail glissent le long du bord pendant les pas de côté (fiche : mains posées dessus, marche le long du plan)'
			}
		]
	}
};

/**
 * Demi-tour par petits pas sur place, puis retour dans l'autre sens. Chaque pied posé garde
 * son orientation au sol pendant que le corps tourne (la hanche tourne sous lui) ; il prend la
 * nouvelle orientation pendant qu'il est en l'air. 7 cycles de pas par boucle de 7 s (durée maximale
 * d'une répétition) ; le corps tourne pendant 46 % de la boucle dans chaque sens. À chaque appui,
 * la rotation du corps par rapport au pied reste sous la borne AAOS de 45° (contrôle qualité).
 */
const TURN_CYCLES = 7;
const turnAngle = (p: number): number => 180 * upHoldDown(((p % 1) + 1) % 1, 0.46, 0.04, 0.46);
/** Orientation (degrés) du pied d'un côté : celle du corps au milieu de l'appui en cours. */
function turnFootYaw(p: number, side: 'l' | 'r'): number {
	const phase = TURN_CYCLES * p + (side === 'r' ? 0.5 : 0);
	const cycle = Math.floor(phase);
	const f = phase - cycle;
	const midStance = (c: number) => turnAngle((c + 0.3 - (side === 'r' ? 0.5 : 0)) / TURN_CYCLES);
	if (f < 0.6) return midStance(cycle);
	// Le pied ne tourne qu'une fois décollé (pas de vrille de l'avant-pied au sol).
	return midStance(cycle) + (midStance(cycle + 1) - midStance(cycle)) * smooth((f - 0.7) / 0.2);
}

const demiTour: ClipSpec = {
	slug: 'demi-tour-sur-place',
	duration: 7,
	frame(p): FramePose {
		const turn = turnAngle(p);
		const steps = walkPose(
			TURN_CYCLES * p,
			{ ...NORMAL_WALK, stride: 0, lift: 0.07, narrow: -0.05, pelvisY: 0.93 },
			{ l: turnFootYaw(p, 'l') - turn, r: turnFootYaw(p, 'r') - turn }
		);
		return {
			body: new THREE.Quaternion()
				.setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn * RAD)
				.multiply(BODY.standing),
			pelvis: steps.pelvis,
			bones: { ...steps.bones, ...ARMS_RELAXED }
		};
	},
	ground: 'each'
};

// =============================================================================================
// Équilibre, appuis
// =============================================================================================

const equilibrePiedsJoints: ClipSpec = {
	slug: 'equilibre-pieds-joints',
	duration: 6,
	frame(p): FramePose {
		// Les pieds se rapprochent jusqu'à se toucher, petites oscillations, retour.
		const k = p < 0.5 ? span(p, 0, 0.15) : 1 - span(p, 0.85, 1);
		const arc = p < 0.15 || p > 0.85 ? 0.035 * Math.sin(Math.PI * k) : 0;
		const sway = 0.01 * Math.sin(6 * Math.PI * p) * upHoldDown(p, 0.2, 0.6, 0.2);
		const pelvis: V3 = [0.045 * k + sway, 0.95, 0.006 * Math.sin(4 * Math.PI * p)];
		return {
			pelvis,
			bones: {
				...ARMS_RELAXED,
				...LEFT_HAND_ON_CHAIR,
				...legTo('l', pelvis, ankle('l')),
				...legTo('r', pelvis, ankle('r', 0, 0.09 * k, arc))
			},
			// Main(s) posée(s) sur le dossier : elles ne glissent pas quand le corps bouge.
			lock: { hand_l: [0, 0, 0] }
		};
	},
	props: chairAtLeftHand
};

const transfertPoids: ClipSpec = {
	slug: 'transfert-poids-debout',
	duration: 7,
	frame(p): FramePose {
		// Poids sur le pied droit puis gauche, puis vers l'avant (orteils) et l'arrière (talons).
		const side = p < 0.5 ? -0.06 * Math.sin(4 * Math.PI * p) : 0;
		const front = p >= 0.5 ? 0.04 * Math.sin(4 * Math.PI * (p - 0.5)) : 0;
		const pelvis: V3 = [side, 0.94, front];
		return {
			pelvis,
			bones: {
				...HANDS_ON_CHAIR,
				// Coudes un peu plus fléchis (30°) : quand le poids passe sur les talons (bassin
				// 4 cm en arrière), les bras atteignent encore le dossier.
				lowerarm_l: [-30, 0, 0],
				lowerarm_r: [-30, 0, 0],
				...legTo('l', pelvis, ankle('l')),
				...legTo('r', pelvis, ankle('r'))
			},
			// Main(s) posée(s) sur le dossier : elles ne glissent pas quand le corps bouge.
			lock: { hand_l: [0, 0, 0], hand_r: [0, 0, 0] }
		};
	},
	// C6 : avant C2 bis, les mains flottaient 6 cm au-dessus du dossier.
	qc: {
		contacts: [
			{
				bones: ['hand_l', 'hand_r'],
				on: 'support',
				reason: 'fiche : mains posées sur le dossier de la chaise'
			}
		]
	},
	// Chaise dont la barre du dossier passe SOUS les paumes (coudes fléchis de 30°). C2 bis :
	// avec la chaise standard, les mains flottaient 6 cm au-dessus ; C6 : la chaise de C2 bis
	// (calée avant le corps MPFB) laissait encore les mains 5,6 cm au-dessus et devant la barre.
	// Barre à 18 cm de l'assise vers le patient (comme `chairUnderHand`), haut du dossier
	// 3,5 cm sous l'axe du poignet (la paume repose dessus).
	props: (at) => {
		const hand = at('hand_l');
		return [{ kind: 'chair', position: [0, 0, hand.z + 0.18], height: hand.y - 0.035 - 0.405 }];
	}
};

const porteeAvant: ClipSpec = {
	slug: 'portee-avant-debout',
	duration: 6,
	frame(p): FramePose {
		// Main gauche sur le plan d'appui, bras droit tendu qui va chercher loin devant ;
		// les fesses reculent, les talons restent au sol.
		const k = upHoldDown(p, 0.4, 0.15, 0.4);
		const pitch = 28 * k;
		const pelvis: V3 = [0, 0.95 - 0.02 * k, -0.07 * k];
		return {
			body: pitched(BODY.standing, pitch),
			pelvis,
			bones: {
				...legTo('l', pelvis, ankle('l'), { pitch }),
				...legTo('r', pelvis, ankle('r'), { pitch }),
				upperarm_l: [-pitch, 0, 22],
				lowerarm_l: [-20, 0, 0],
				hand_l: LEFT_HAND_ON_CHAIR.hand_l,
				upperarm_r: limb(-(90 + pitch) * smooth(Math.min(1, 2.5 * k)), -4),
				lowerarm_r: [-5, 0, 0],
				neck_01: [-pitch * 0.5, 0, 0]
			},
			// Main(s) posée(s) sur le dossier : elles ne glissent pas quand le corps bouge.
			lock: { hand_l: [0, 0, 0] }
		};
	},
	props: chairAtLeftHand
};

// =============================================================================================
// Renforcement global
// =============================================================================================

/** Distance genou-bassin, corps gainé sur les genoux (cuisse 0,42 + hanche 0,05). */
const KNEE_TO_PELVIS = 0.47;

const pompesGenoux: ClipSpec = {
	slug: 'pompes-sur-les-genoux',
	duration: 4,
	frame(p): FramePose {
		// Corps droit des genoux aux épaules : les coudes plient, la poitrine descend vers le
		// sol, puis on repousse bras tendus. Les genoux et les mains ne bougent pas.
		const k = upHoldDown(p, 0.45, 0.05, 0.4);
		const e = 33 - 17 * k;
		const c = Math.cos(e * RAD);
		const s = Math.sin(e * RAD);
		// Genoux au sol à x = 0 ; la tête est vers −X.
		const pelvis: V3 = [-KNEE_TO_PELVIS * c, 0.05 + KNEE_TO_PELVIS * s, 0];
		return {
			body: pitched(PRONE, -e),
			pelvis,
			bones: {
				upperarm_l: [-(90 - e), 0, 0],
				upperarm_r: [-(90 - e), 0, 0],
				lowerarm_l: [0, 0, 0],
				lowerarm_r: [0, 0, 0],
				hand_l: [-90, 0, 0],
				hand_r: [-90, 0, 0],
				neck_01: [-e * 0.4, 0, 0],
				calf_l: [e, 0, 0],
				calf_r: [e, 0, 0],
				foot_l: [60, 0, 0],
				foot_r: [60, 0, 0]
			},
			lock: { hand_l: [0, 0, 0], hand_r: [0, 0, 0] }
		};
	},
	props: matUnder()
};

const souleveTerreJambesTendues: ClipSpec = {
	slug: 'souleve-de-terre-jambes-tendues-poids',
	duration: 5,
	frame(p): FramePose {
		// Le buste se penche dos droit, les fesses reculent, les poids descendent le long des
		// cuisses jusqu'aux genoux ; remontée en serrant les fessiers.
		const k = upHoldDown(p, 0.45, 0.05, 0.4);
		const pitch = 55 * k;
		const pelvis: V3 = [0, 0.93 - 0.05 * k, -0.13 * k];
		return {
			body: pitched(BODY.standing, pitch),
			pelvis,
			bones: {
				...legTo('l', pelvis, ankle('l'), { pitch }),
				...legTo('r', pelvis, ankle('r'), { pitch }),
				// Bras qui pendent à la verticale, poids devant les cuisses.
				upperarm_l: [-pitch - 6, 0, 4],
				upperarm_r: [-pitch - 6, 0, -4],
				lowerarm_l: [0, 0, 0],
				lowerarm_r: [0, 0, 0],
				neck_01: [-pitch * 0.4, 0, 0]
			},
			// Pieds fixés au sol (C9 : ils glissaient de 3 cm quand les fesses reculaient).
			lock: { foot_l: [0, 0, 0], foot_r: [0, 0, 0] }
		};
	},
	props: dumbbells('hand_l', 'hand_r')
};

// =============================================================================================
// Cardio assis
// =============================================================================================

const monteesGenouxAssis: ClipSpec = {
	slug: 'montees-genoux-assis',
	duration: 3.2,
	frame(t): FramePose {
		const p = repeat(t, 2);
		// Marche assise : un genou puis l'autre, bras qui balancent.
		const [l, r] = halves(p, (q) => Math.sin(Math.PI * q) ** 2);
		const swing = 28 * Math.sin(2 * Math.PI * p);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				thigh_l: [-90 - 28 * l, 0, 0],
				thigh_r: [-90 - 28 * r, 0, 0],
				calf_l: [95 - 10 * l, 0, 0],
				calf_r: [95 - 10 * r, 0, 0],
				upperarm_l: [-20 + swing, 0, 8],
				upperarm_r: [-20 - swing, 0, -8],
				lowerarm_l: [-80, 0, 0],
				lowerarm_r: [-80, 0, 0]
			}
		};
	},
	props: chairUnderPelvis,
	qc: {
		slides: [
			{
				bones: ['thigh_l', 'thigh_r'],
				reason:
					'la cuisse pivote autour de la hanche, posée sur l’assise : chez un vrai patient les muscles sous la cuisse restent sur la chaise pendant que le fémur tourne ; la cuisse rigide du mannequin (axe 7,5 cm au-dessus de l’assise) frotte forcément'
			}
		]
	}
};

const boxeAssise: ClipSpec = {
	slug: 'boxe-assise',
	// 3,6 s pour 4 coups : gestes vifs mais contrôlés, lisibles à l'écran (C2 : 2,4 s,
	// bras à 680 °/s).
	duration: 3.6,
	frame(p): FramePose {
		// Garde (poings devant le menton) ; coup de poing gauche, droit, puis vers le haut.
		const guard = (side: 'l' | 'r', punch: number, up: number): Bones => {
			const sign = side === 'l' ? 1 : -1;
			const flex = -40 - 50 * punch - 130 * up;
			return {
				[`upperarm_${side}`]: limb(flex, sign * (18 - 14 * Math.max(punch, up)), 0),
				[`lowerarm_${side}`]: [-125 + 120 * Math.max(punch, up), sign * 90, 0]
			};
		};
		const q = (a: number) => Math.sin(Math.PI * Math.min(Math.max((p - a) / 0.25, 0), 1)) ** 2;
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				...guard('l', q(0), q(0.5)),
				...guard('r', q(0.25), q(0.75)),
				spine_02: [0, 6 * (q(0.25) - q(0)), 0]
			}
		};
	},
	props: chairUnderPelvis
};

// =============================================================================================
// Respiration
// =============================================================================================

/** Assis, main gauche sur le ventre, main droite sur la poitrine. */
const HANDS_ON_BELLY_CHEST: Bones = {
	upperarm_l: limb(-22, 0, -72),
	lowerarm_l: [-92, 0, 0],
	upperarm_r: limb(-40, 0, 70),
	lowerarm_r: [-118, 0, 0]
};

const respirationAbdominale: ClipSpec = {
	slug: 'respiration-abdominale',
	duration: 6,
	frame(p): FramePose {
		// Inspiration par le nez (le ventre pousse la main gauche vers l'avant), expiration lente.
		const b = breath(p, 0.4);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				...HANDS_ON_BELLY_CHEST,
				upperarm_l: limb(-22 - 4 * b, 0, -72),
				spine_01: [-2 * b, 0, 0]
			},
			// Poignets de part et d'autre de la ligne médiane : la main gauche couvre le ventre,
			// la droite la poitrine, sans se croiser (C2 : 4 cm d'interpénétration).
			reach: {
				hand_l: { bone: 'spine_01', offset: [0.08, 0.1, 0.15] },
				hand_r: { bone: 'spine_03', offset: [-0.08, 0, 0.15] }
			}
		};
	},
	props: chairUnderPelvis
};

const respirationLevres: ClipSpec = {
	slug: 'respiration-levres-pincees',
	duration: 6,
	frame(p): FramePose {
		// Inspiration ≈ 2 s, expiration lèvres pincées deux fois plus longue.
		const b = breath(p, 0.33);
		return {
			pelvis: SEATED_PELVIS,
			bones: { ...SEATED, ...seatedBreath(b) }
		};
	},
	props: chairUnderPelvis
};

const positionRecuperation: ClipSpec = {
	slug: 'position-de-recuperation-essoufflement',
	duration: 6,
	frame(p): FramePose {
		// Penché en avant, avant-bras sur les cuisses, épaules relâchées ; respiration calme.
		const lean = 22 * span(p, 0, 0.2) * (1 - span(p, 0.85, 1));
		const b = breath(p, 0.33) * (lean / 22);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				spine_01: [lean * 0.4, 0, 0],
				spine_02: [lean * 0.35 - 1.5 * b, 0, 0],
				spine_03: [lean * 0.25 - 2 * b, 0, 0],
				upperarm_l: [-25 + lean * 0.9, 0, 6],
				upperarm_r: [-25 + lean * 0.9, 0, -6],
				lowerarm_l: [-38 - lean * 1.6, 0, 0],
				lowerarm_r: [-38 - lean * 1.6, 0, 0],
				neck_01: [-lean * 0.3, 0, 0]
			}
		};
	},
	props: chairUnderPelvis
};

const ouvertureThoracique: ClipSpec = {
	slug: 'ouverture-thoracique-bras',
	duration: 7,
	frame(p): FramePose {
		// Inspiration : les bras s'ouvrent sur les côtés, la poitrine s'ouvre ; expiration : retour.
		const b = breath(p, 0.45);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				...seatedBreath(b),
				// Départ à 10° d'écart : les mains ne frottent pas l'assise en montant (C9 : à 6°,
				// elles glissaient de 3 cm sur la chaise).
				upperarm_l: limb(-10 * (1 - b), 10 + 70 * b, 60 * b),
				upperarm_r: limb(-10 * (1 - b), -10 - 70 * b, -60 * b),
				lowerarm_l: [-15, 0, 0],
				lowerarm_r: [-15, 0, 0]
			}
		};
	},
	props: chairUnderPelvis
};

const huff: ClipSpec = {
	slug: 'expiration-forcee-huff',
	duration: 5,
	frame(p): FramePose {
		// Inspiration moyenne (0 → 0,35), expiration brève et forte (0,4 → 0,5), repos.
		const inhale = 0.7 * span(p, 0, 0.35);
		const out = span(p, 0.38, 0.5);
		const b = inhale * (1 - out);
		const push = Math.sin(Math.PI * Math.min(Math.max((p - 0.38) / 0.2, 0), 1));
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				...seatedBreath(b),
				spine_02: [4 * push - 1.5 * b, 0, 0],
				spine_03: [5 * push - 2.5 * b, 0, 0],
				neck_01: [4 * push, 0, 0]
			}
		};
	},
	props: chairUnderPelvis
};

// =============================================================================================

export const GLOBAL_CLIPS: readonly ClipSpec[] = [
	marcheRapide,
	marcheSurPlaceDynamique,
	monteesEscalier,
	monteesGenouxAssis,
	boxeAssise,
	equilibrePiedsJoints,
	transfertPoids,
	marcheLateraleAppui,
	marcheArriere,
	demiTour,
	porteeAvant,
	pompesGenoux,
	souleveTerreJambesTendues,
	respirationAbdominale,
	respirationLevres,
	marcheRespiration,
	positionRecuperation,
	ouvertureThoracique,
	huff
];
