/**
 * Clips des fiches ajoutées le 20/12/2026 (tâches D3 et D3b : scripts/exercises/complements-d3.js
 * et complements-d3b.js), faits le 21/12/2026.
 *
 * Sans animation, et pourquoi :
 * - « Pied court » : le geste (voûte qui se creuse, orteils immobiles) se passe DANS le pied ;
 *   le squelette n'a qu'un os de pied et un d'avant-pied, rien ne bougerait à l'écran.
 * - « Écarter le pouce contre un élastique » : le squelette n'a pas de doigts (comme les autres
 *   exercices des doigts de la bibliothèque).
 * - « Petits sauts avec réception amortie » : un saut a une phase en l'air, que le contrôle C6
 *   (le corps doit toucher à chaque image) ne sait pas encore distinguer d'un corps qui flotte.
 * Les clips de ce fichier n'illustrent que la position et le geste de la fiche ; la dose (durée,
 * vitesse, profondeur) reste celle fixée par le kiné.
 */
import {
	BODY,
	bodyScale,
	pitched,
	type ClipSpec,
	type FramePose,
	type V3
} from '../clip-builder.ts';
import { BIKE, INCLINE, inclineTop } from '../props.ts';
import {
	ankle,
	ANKLE_Y,
	ARMS_RELAXED,
	HIP_X,
	chairAtLeftHand,
	heelRaise,
	LEFT_HAND_ON_CHAIR,
	legTo,
	matUnder,
	relaxFoot,
	smooth,
	walkPose,
	type Bones
} from './common.ts';

/** Progression lissée de `p` entre `a` et `b` (0 avant, 1 après). */
const span = (p: number, a: number, b: number): number => smooth((p - a) / (b - a));

// ---------------------------------------------------------------------------------------------
// Marche en double tâche, reprise de la course
// ---------------------------------------------------------------------------------------------

/**
 * Marche en double tâche : la marche est celle de la bibliothèque (pas un peu raccourci, comme
 * quand l'attention est partagée) ; la tâche (compter, citer des mots) ne se voit pas.
 */
const marcheDoubleTache: ClipSpec = {
	slug: 'marche-double-tache',
	duration: 2.8,
	frame: (p) => walkPose(p, { stride: 0.15, lift: 0.07, foot: 0, narrow: 0, pelvisY: 0.928, dir: 1 }),
	ground: 'each',
	qc: {
		slides: [
			{
				bones: ['foot_l', 'ball_l', 'foot_r', 'ball_r'],
				reason: 'marche sur place, comme sur un tapis roulant : le pied d’appui recule au sol'
			}
		]
	}
};

/**
 * Reprise de la course, foulée tranquille : pas courts, genoux plus pliés, coudes pliés à
 * 90° qui balancent. Le pied se pose SOUS le corps (fiche : « petites foulées, pied sous toi »).
 * Pas de phase de vol montrée : à petite vitesse elle est courte, et le contrôle C6 exige un
 * appui à chaque image (limite dite dans le rapport).
 */
const repriseCourse: ClipSpec = {
	slug: 'reprise-course-alternee',
	duration: 2,
	frame(t): FramePose {
		const pose = walkPose(2 * t, {
			stride: 0.14,
			lift: 0.11,
			foot: 0,
			narrow: 0.02,
			pelvisY: 0.9,
			dir: 1
		});
		const swing = 24 * Math.sin(2 * Math.PI * (2 * t - 0.15));
		return {
			pelvis: pose.pelvis,
			bones: {
				...pose.bones,
				spine_01: [4, 0, 0],
				upperarm_l: [swing - 10, 0, 10],
				upperarm_r: [-swing - 10, 0, -10],
				lowerarm_l: [-90, 0, 0],
				lowerarm_r: [-90, 0, 0]
			}
		};
	},
	ground: 'each',
	qc: {
		slides: [
			{
				bones: ['foot_l', 'ball_l', 'foot_r', 'ball_r'],
				reason: 'course sur place, comme sur un tapis roulant : le pied d’appui recule au sol'
			}
		]
	}
};

// ---------------------------------------------------------------------------------------------
// Pas chassés
// ---------------------------------------------------------------------------------------------

/**
 * Pas chassés, genoux un peu pliés : trois pas vers la gauche (le pied gauche s'écarte, le droit
 * le rejoint), arrêt, puis trois pas vers la droite. Chaque pied ne bouge qu'en l'air (il se
 * lève, se déplace, se pose) : aucun glissement au sol.
 */
const CHASSE_STEP = 0.2;
const CHASSE_STEPS = 3;
/** Position (m, vers la gauche) d'un pied et sa hauteur à l'instant p. */
function chasseFoot(p: number, side: 'l' | 'r'): { x: number; lift: number } {
	// Aller (0 → 0,45), pause, retour (0,5 → 0,95), pause. Chaque pas = demi-pas du pied qui
	// mène, puis demi-pas du pied qui suit.
	const out = p < 0.5;
	const q = out ? p / 0.45 : (p - 0.5) / 0.45;
	const k = Math.min(Math.max(q, 0), 1) * CHASSE_STEPS * 2;
	const half = Math.min(Math.floor(k), CHASSE_STEPS * 2 - 1);
	const f = Math.min(k - half, 1);
	// Le pied qui mène : gauche à l'aller, droit au retour.
	const leads = out ? side === 'l' : side === 'r';
	const moving = leads ? half % 2 === 0 : half % 2 === 1;
	const done = leads ? Math.ceil(half / 2) : Math.floor(half / 2);
	const u = q >= 1 ? 1 : moving ? smooth(Math.min(f / 0.9, 1)) : 0;
	const steps = q >= 1 ? CHASSE_STEPS : done + u;
	const x = out ? CHASSE_STEP * steps : CHASSE_STEP * (CHASSE_STEPS - steps);
	const lift = moving && q < 1 ? 0.05 * Math.sin(Math.PI * Math.min(f / 0.9, 1)) : 0;
	return { x, lift };
}

const pasChasses: ClipSpec = {
	slug: 'pas-chasses-changements-direction',
	duration: 5,
	frame(p): FramePose {
		const l = chasseFoot(p, 'l');
		const r = chasseFoot(p, 'r');
		const pelvis: V3 = [(l.x + r.x) / 2, 0.915, 0];
		const bones: Bones = {
			// Pied en l'air : angle relatif à la jambe (pas de flexion dorsale forcée « à plat »).
			...relaxFoot(legTo('l', pelvis, ankle('l', 0, l.x + 0.03, l.lift)), 'l', l.lift / 0.05),
			...relaxFoot(legTo('r', pelvis, ankle('r', 0, r.x - 0.03, r.lift)), 'r', r.lift / 0.05),
			spine_01: [8, 0, 0],
			upperarm_l: [-20, 0, 25],
			upperarm_r: [-20, 0, -25],
			lowerarm_l: [-60, 0, 0],
			lowerarm_r: [-60, 0, 0]
		};
		return { pelvis, bones };
	},
	ground: 'each'
};

// ---------------------------------------------------------------------------------------------
// Abduction de hanche statique, allongé
// ---------------------------------------------------------------------------------------------

/**
 * Sur le dos, jambes tendues légèrement écartées, ceinture au-dessus des genoux : les cuisses
 * poussent contre la ceinture SANS bouger (isométrique). Seul signe visible : les pointes de
 * pied qui s'ouvrent à peine et le souffle (la fiche dit de ne pas bloquer la respiration).
 */
const abductionIsometrique: ClipSpec = {
	slug: 'abduction-hanche-isometrique-couche',
	duration: 5,
	frame(p): FramePose {
		// Effort qui monte (1 s), tenue (2,5 s), relâchement (1 s).
		const k = span(p, 0.04, 0.24) - span(p, 0.74, 0.94);
		return {
			body: BODY.supine,
			pelvis: [-0.05, 0.1, 0],
			bones: {
				thigh_l: [0, 0, 7],
				thigh_r: [0, 0, -7],
				foot_l: [25, 0, 0],
				foot_r: [25, 0, 0],
				// Seul signe visible de l'effort : le souffle reste libre (épaules qui bougent à peine).
				clavicle_l: [0, 0, 1.5 * k],
				clavicle_r: [0, 0, -1.5 * k],
				upperarm_l: [0, 0, 10],
				upperarm_r: [0, 0, -10]
			}
		};
	},
	props: (at) => {
		const knee = at('calf_l');
		return [
			...matUnder()!(at),
			// Ceinture serrée autour des cuisses, juste au-dessus des genoux : d'un genou à l'autre.
			{ kind: 'band', position: [knee.x, knee.y, knee.z], from: 'calf_r', attach: 'calf_l' }
		];
	},
	qc: {
		contacts: [
			{
				bones: ['pelvis', 'spine_03', 'head', 'foot_l', 'foot_r'],
				on: 'support',
				reason: 'allongé sur le dos, jambes tendues posées : rien ne se soulève (exercice statique)'
			}
		],
		still: [
			{
				bones: ['calf_l', 'calf_r', 'foot_l', 'foot_r'],
				tolerance: 0.01,
				reason: 'contraction sur place : les genoux et les chevilles ne bougent pas'
			}
		]
	}
};

// ---------------------------------------------------------------------------------------------
// Squat sur plan incliné
// ---------------------------------------------------------------------------------------------

/**
 * Debout sur la planche inclinée (talons en haut, orteils en bas, pente de 25°), main gauche
 * sur un dossier à côté : descente LENTE (2,6 s) en pliant les genoux, dos droit, genoux qui
 * avancent au-dessus des orteils ; remontée plus rapide (1,2 s, « aide-toi des deux jambes »),
 * puis pause. Les pieds suivent la pente : inclinés de 25°, talon levé, à plat SUR la planche.
 * Animé sur les deux pieds (le kiné précise la jambe qui porte le poids).
 */
/** Distance horizontale (m) entre le centre de la planche et l'avant des orteils. */
const INCLINE_TOE = 0.17;
/** Avant des orteils par rapport à la base des orteils (os `ball`), à plat. */
const TOE_AHEAD = 0.05;
/** Petit jeu (m) au-dessus de la planche : la peau de la cheville suit le tibia quand le genou avance. */
const FLOOR_GAP = 0.012;

const squatDeclive: ClipSpec = {
	slug: 'squat-declive-excentrique',
	duration: 5,
	frame(p): FramePose {
		// Descente 0 → 0,52 (2,6 s), remontée 0,52 → 0,76 (1,2 s), pause.
		const k = p < 0.52 ? smooth(p / 0.52) : 1 - smooth((p - 0.52) / 0.24);
		const tilt = INCLINE.angle;
		const [dy, dz] = heelRaise(tilt);
		const pitch = 8 * k;
		const pelvis: V3 = [0, 0.93 - 0.17 * k, -0.03 * k];
		return {
			body: pitched(BODY.standing, pitch),
			pelvis,
			bones: {
				...ARMS_RELAXED,
				...LEFT_HAND_ON_CHAIR,
				...legTo('l', pelvis, ankle('l', dz, 0, dy), { pitch, foot: tilt }),
				...legTo('r', pelvis, ankle('r', dz, 0, dy), { pitch, foot: tilt })
			},
			lock: { hand_l: [0, 0, 0] }
		};
	},
	// Les orteils (point le plus bas du corps) sont posés sur la planche à chaque image.
	ground: 'each',
	floor: () => inclineTop(INCLINE_TOE) + FLOOR_GAP,
	props: (at) => {
		const ball = at('ball_l');
		return [
			...chairAtLeftHand(at),
			{ kind: 'incline', position: [0, 0, ball.z + TOE_AHEAD - INCLINE_TOE] }
		];
	},
	qc: {
		contacts: [
			{
				bones: ['foot_l', 'foot_r', 'ball_l', 'ball_r'],
				on: 'support',
				reason: 'pieds posés à plat sur la planche inclinée pendant tout le squat'
			}
		]
	}
};

// ---------------------------------------------------------------------------------------------
// Vélo d'appartement
// ---------------------------------------------------------------------------------------------

/**
 * Assis sur la selle, buste un peu penché, mains au guidon : les chevilles tournent autour de
 * l'axe du pédalier (cercle de la manivelle, pied à plat sur une pédale qui n'est pas dessinée),
 * les jambes opposées. Deux tours en 2,4 s (50 tours/min, allure d'échauffement). Repères du
 * vélo : BIKE (props.ts, monde) ramenés aux unités des clips (÷ bodyScale).
 */
const BIKE_PELVIS: V3 = [0, 0.95, 0];
/** Hauteur (m, monde) de l'origine du bassin au-dessus du dessus de la selle (buste penché). */
const SEAT_UNDER_PELVIS = 0.11;
const CRANK_SPEC: V3 = [
	0,
	BIKE_PELVIS[1] - (SEAT_UNDER_PELVIS + BIKE.crankBelow) / bodyScale,
	BIKE.crankAhead / bodyScale
];
const CRANK_R = BIKE.crank / bodyScale;

/** Cheville d'un côté quand la manivelle de ce côté fait l'angle `a` (0 = en bas, vers l'avant). */
function pedalAnkle(side: 'l' | 'r', a: number): V3 {
	return [
		side === 'l' ? HIP_X : -HIP_X,
		CRANK_SPEC[1] - CRANK_R * Math.cos(a) + ANKLE_Y,
		CRANK_SPEC[2] + CRANK_R * Math.sin(a)
	];
}

const BIKE_LEAN = 15;

const veloAppartement: ClipSpec = {
	slug: 'velo-appartement',
	duration: 2.4,
	frame(p): FramePose {
		const a = 2 * (2 * Math.PI * p);
		// Cheville qui accompagne le tour : pointe un peu basse en haut et en arrière du cercle.
		const ankling = (x: number) => 10 + 12 * (1 - Math.cos(x)) - 6 * Math.sin(x);
		return {
			body: pitched(BODY.standing, BIKE_LEAN),
			pelvis: BIKE_PELVIS,
			bones: {
				...legTo('l', BIKE_PELVIS, pedalAnkle('l', a), { pitch: BIKE_LEAN, foot: ankling(a) }),
				...legTo('r', BIKE_PELVIS, pedalAnkle('r', a + Math.PI), {
					pitch: BIKE_LEAN,
					foot: ankling(a + Math.PI)
				}),
				spine_02: [4, 0, 0],
				neck_01: [-8, 0, 0],
				// Bras vers le guidon, coudes un peu pliés.
				upperarm_l: [-58, 0, 12],
				upperarm_r: [-58, 0, -12],
				lowerarm_l: [-22, 0, 0],
				lowerarm_r: [-22, 0, 0]
			}
		};
	},
	// Appui le plus bas = la pédale la plus basse (le pied gauche est en bas au départ).
	floor: (p) => FLOOR_PEDAL + BIKE.crank * (1 - Math.abs(Math.cos(4 * Math.PI * p))),
	props: (at) => {
		const pelvis = at('pelvis');
		const seatTop = pelvis.y - SEAT_UNDER_PELVIS;
		return [
			{
				kind: 'bike',
				position: [0, 0, pelvis.z + BIKE.crankAhead],
				height: seatTop
			}
		];
	},
	qc: {
		slides: [
			{
				bones: ['thigh_l', 'thigh_r'],
				reason:
					'l’intérieur de la cuisse frôle le bec de la selle à chaque tour, comme sur un vrai vélo ; la cuisse rigide du mannequin le touche forcément (même raison que les montées de genoux assis)'
			}
		],
		contacts: [
			{
				bones: ['pelvis'],
				on: 'support',
				reason: 'assis sur la selle pendant tout le pédalage'
			}
		],
		still: [
			{
				bones: ['thigh_l', 'thigh_r', 'upperarm_l', 'upperarm_r'],
				tolerance: 0.01,
				reason: 'seules les jambes tournent : bassin et épaules restent en place sur le vélo'
			}
		]
	}
};
/** Hauteur (m, monde) du point le plus bas au départ : bas du pied sur la pédale basse. */
const FLOOR_PEDAL = 0.15;

export const COMPLEMENT_CLIPS: readonly ClipSpec[] = [
	marcheDoubleTache,
	repriseCourse,
	pasChasses,
	abductionIsometrique,
	squatDeclive,
	veloAppartement
];
