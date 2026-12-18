/**
 * Clips du membre supérieur (épaule, coude, poignet) : voir scripts/exercises/epaule.js et
 * membre-superieur-distal.js. Exercices d'un seul côté animés à GAUCHE (miroir automatique).
 *
 * Repère de la main (mannequin) : au repos, bras pendant, la paume regarde vers l'arrière ;
 * lowerarm_l +Y = supination (+90 : paume vers la cuisse, +180 : paume vers l'avant) ;
 * hand −X = extension du poignet, +X = flexion, ±Z = inclinaisons.
 * Les doigts ne sont pas articulés : les exercices des doigts n'ont pas d'animation.
 */
import type { QcNotes } from '../qc/clip-qc.ts';
import {
	BODY,
	pitched,
	upHoldDown,
	type ClipSpec,
	type FramePose,
	type PropSpec,
	type V3
} from '../clip-builder.ts';
import {
	ankle,
	ARMS_RELAXED,
	chairUnderPelvis,
	dumbbells,
	legTo,
	limb,
	armPose,
	matUnder,
	PRONE,
	PRONE_ARMS_UNDER_HEAD,
	PRONE_LEGS,
	PRONE_PELVIS,
	SEATED,
	SEATED_PELVIS,
	SIDE_LYING,
	SIDE_PELVIS,
	smooth,
	SUPINE_ARMS,
	SUPINE_KNEES_BENT,
	SUPINE_PELVIS,
	thenAbout,
	withProps,
	type Bones
} from './common.ts';

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

/** Élastique fixé à un point (porte, poignée…) et tenu par une main. */
const bandTo =
	(hand: 'hand_l' | 'hand_r', anchor: (at: Parameters<NonNullable<ClipSpec['props']>>[0]) => V3) =>
	(at: Parameters<NonNullable<ClipSpec['props']>>[0]): PropSpec[] => [
		{ kind: 'band', position: anchor(at), attach: hand }
	];

/** Bâton tenu à deux mains (dessiné d'une main à l'autre). */
const stick: ClipSpec['props'] = () => [{ kind: 'stick', position: [0, 0, 0] }];

/** Sur le ventre, bras droit sous le front (le bras gauche travaille). */
const PRONE_RIGHT_ARM_UNDER_HEAD: Bones = {
	upperarm_r: PRONE_ARMS_UNDER_HEAD.upperarm_r,
	lowerarm_r: PRONE_ARMS_UNDER_HEAD.lowerarm_r,
	neck_01: PRONE_ARMS_UNDER_HEAD.neck_01
};

/** Assis, avant-bras gauche posé à plat sur une table à côté de soi, main au bord. */
const FOREARM_ON_TABLE: Bones = {
	...SEATED,
	upperarm_l: limb(-35, 14),
	lowerarm_l: [-55, 0, 0]
};

/**
 * Table à gauche du patient assis : dessus juste sous l'avant-bras, bord avant au poignet
 * (la main dépasse dans le vide), pieds de table hors des cuisses.
 */
const tableUnderForearm =
	(overhang = true): ClipSpec['props'] =>
	(at) => {
		const wrist = at('hand_l');
		const elbow = at('lowerarm_l');
		return [
			{
				kind: 'table',
				// Pieds de table 5 cm à gauche de la cuisse (C2 : un pied entrait de 4 cm dans la
				// cuisse quand la table était 5 cm plus à droite).
				position: [wrist.x + 0.35, 0, (overhang ? wrist.z : wrist.z + 0.15) - 0.3],
				height: Math.min(wrist.y, elbow.y) - 0.04
			}
		];
	};

const seatedAtTable = (overhang = true): ClipSpec['props'] =>
	withProps(chairUnderPelvis, tableUnderForearm(overhang));

// =============================================================================================
// Épaule
// =============================================================================================

const rotationExterneCouche: ClipSpec = {
	slug: 'rotation-externe-couche-cote',
	duration: 4,
	frame(p): FramePose {
		// Couché sur le côté droit, coude gauche collé au flanc : l'avant-bras part devant le
		// ventre et tourne vers le plafond.
		const k = upHoldDown(p, 0.4, 0.1, 0.45);
		return {
			body: BODY.sideLying,
			pelvis: SIDE_PELVIS,
			bones: {
				...SIDE_LYING,
				thigh_l: [-35, 0, 0],
				calf_l: [70, 0, 0],
				upperarm_l: [0, -60 + 100 * k, 10],
				lowerarm_l: [-90, 0, 0],
				hand_l: [0, 0, 0]
			}
		};
	},
	props: withProps(matUnder(), dumbbells('hand_l'))
};

const rotationInterneElastique: ClipSpec = {
	slug: 'rotation-interne-elastique',
	duration: 3.5,
	frame(p): FramePose {
		// Coude à 90° collé au corps : la main revient de l'extérieur vers le ventre.
		const k = upHoldDown(p, 0.36, 0.08, 0.46);
		return {
			bones: {
				...ARMS_RELAXED,
				// Coude décollé de 2 doigts (10° d'abduction) : l'avant-bras arrive devant le
				// ventre sans y entrer (C2 : 3 cm dans le tronc avec le coude collé).
				upperarm_l: [0, 35 - 105 * k, 10],
				lowerarm_l: [-90, 0, 0],
				hand_l: [0, 0, 0]
			}
		};
	},
	// Élastique fixé du même côté (à gauche), à hauteur du coude.
	props: bandTo('hand_l', (at) => [0.6, at('lowerarm_l').y, 0.2])
};

const abductionHorizontaleVentre: ClipSpec = {
	slug: 'abduction-horizontale-ventre-rotation-externe',
	duration: 4,
	frame(p): FramePose {
		// Sur le ventre (illustré au sol : sur un lit, le bras part pendant dans le vide) :
		// le bras tendu monte sur le côté, pouce vers le plafond.
		const k = upHoldDown(p, 0.4, 0.15, 0.4);
		return {
			body: PRONE,
			pelvis: PRONE_PELVIS,
			bones: {
				...PRONE_LEGS,
				...PRONE_RIGHT_ARM_UNDER_HEAD,
				// Pouce vers le plafond : 55° de rotation externe (+ ≈ 30° apportés par l'ouverture),
				// sous les 90° de l'AAOS.
				upperarm_l: thenAbout([0, 1, 0], -4 + 28 * k, limb(0, 88, 55 * k)),
				clavicle_l: [0, 10 * k, 0]
			}
		};
	},
	props: withProps(matUnder(), dumbbells('hand_l'))
};

const elevationBrasY: ClipSpec = {
	slug: 'elevation-bras-ventre-en-y',
	duration: 4,
	frame(p): FramePose {
		// Bras en Y au-dessus de la tête : ils décollent de quelques centimètres.
		const k = upHoldDown(p, 0.3, 0.3, 0.3);
		// Bras à ≈ 140° d'élévation, un peu en avant du plan frontal (le « Y »), pouces vers le
		// plafond (rotation externe 40°) ; ils montent en passant en arrière du plan frontal.
		const elevation = 140;
		const plane = 12 - 22 * k;
		return {
			body: PRONE,
			pelvis: PRONE_PELVIS,
			bones: {
				...PRONE_LEGS,
				upperarm_l: armPose('l', elevation, plane, 40),
				upperarm_r: armPose('r', elevation, plane, 40),
				clavicle_l: [0, 6 * k, -6 * k],
				clavicle_r: [0, -6 * k, 6 * k],
				neck_01: [12, 0, 0]
			}
		};
	},
	props: matUnder()
};

const extensionBrasVentre: ClipSpec = {
	slug: 'extension-bras-sur-le-ventre',
	duration: 4,
	frame(p): FramePose {
		// Sur le ventre (au sol : sur un lit, le bras part pendant) : le bras tendu le long du
		// corps monte vers le plafond, omoplate serrée.
		const k = upHoldDown(p, 0.4, 0.15, 0.4);
		return {
			body: PRONE,
			pelvis: PRONE_PELVIS,
			bones: {
				...PRONE_LEGS,
				...PRONE_RIGHT_ARM_UNDER_HEAD,
				upperarm_l: [32 * k, 0, 8],
				lowerarm_l: [0, 0, 0],
				clavicle_l: [0, 10 * k, 0]
			}
		};
	},
	props: matUnder()
};

const flexionBrasCouche: ClipSpec = {
	slug: 'flexion-bras-couche-cote',
	duration: 5,
	frame(p): FramePose {
		// Couché sur le côté droit, bras du dessus tendu : il monte devant puis au-dessus de la tête.
		const k = upHoldDown(p, 0.4, 0.1, 0.45);
		return {
			body: BODY.sideLying,
			pelvis: SIDE_PELVIS,
			bones: {
				...SIDE_LYING,
				thigh_l: [-35, 0, 0],
				calf_l: [70, 0, 0],
				upperarm_l: [-160 * k, 0, 6],
				lowerarm_l: [-5, 0, 0]
			}
		};
	},
	props: withProps(matUnder(), dumbbells('hand_l'))
};

const scaption: ClipSpec = {
	slug: 'elevation-plan-omoplate-pouce-haut',
	duration: 4,
	frame(p): FramePose {
		// Bras tendu levé à 30° en avant du plan du corps, jusqu'à l'horizontale, pouce en haut.
		const k = upHoldDown(p, 0.4, 0.1, 0.45);
		return {
			bones: {
				...ARMS_RELAXED,
				upperarm_l: thenAbout([0, 1, 0], -30, limb(0, 6 + 84 * k, 0)),
				lowerarm_l: [-8, 90, 0]
			}
		};
	},
	props: dumbbells('hand_l')
};

const rowing: ClipSpec = {
	slug: 'tirage-elastique-rowing',
	duration: 4,
	frame(p): FramePose {
		// Bras tendus devant, l'élastique fixé à hauteur de poitrine : les coudes reculent le
		// long du corps, omoplates serrées.
		const k = upHoldDown(p, 0.4, 0.12, 0.45);
		return {
			bones: {
				upperarm_l: [-75 + 95 * k, 0, 8],
				upperarm_r: [-75 + 95 * k, 0, -8],
				lowerarm_l: [-5 - 100 * k, 90, 0],
				lowerarm_r: [-5 - 100 * k, -90, 0],
				clavicle_l: [0, 14 * k, 0],
				clavicle_r: [0, -14 * k, 0]
			}
		};
	},
	props: (at) => {
		const y = at('spine_03').y;
		return [
			{ kind: 'band', position: [0.1, y, 0.95], attach: 'hand_l' },
			{ kind: 'band', position: [-0.1, y, 0.95], attach: 'hand_r' }
		];
	}
};

/** Distance hanche-cheville, jambes tendues dans l'axe du corps. */
const LEG = 0.87;

const pompesMurPlus: ClipSpec = {
	slug: 'pompes-mur-plus',
	duration: 6,
	frame(p): FramePose {
		// 0 → 0,6 : la poitrine s'approche du mur puis revient ; 0,6 → 1 : « plus », les
		// omoplates s'écartent en poussant encore (le haut du dos s'arrondit un peu).
		const bend = p < 0.6 ? Math.sin((Math.PI * p) / 0.6) ** 2 : 0;
		const plus = p >= 0.6 ? Math.sin((Math.PI * (p - 0.6)) / 0.4) ** 2 : 0;
		const lean = 16 + 11 * bend;
		return {
			// Corps gainé qui bascule autour des chevilles.
			body: pitched(BODY.standing, lean),
			pelvis: [0, 0.08 + LEG * Math.cos(lean * RAD), LEG * Math.sin(lean * RAD)],
			bones: {
				foot_l: [-lean, 0, 0],
				foot_r: [-lean, 0, 0],
				// Pas d'écart latéral : les mains sont bloquées (cinématique inverse dans le plan).
				upperarm_l: [-100, 0, 0],
				upperarm_r: [-100, 0, 0],
				lowerarm_l: [-20, 0, 0],
				lowerarm_r: [-20, 0, 0],
				// Poignet à 70° d'extension (borne AAOS ; C2 : 75°).
				hand_l: [-70, 0, 0],
				hand_r: [-70, 0, 0],
				// « Plus » : le haut du dos s'arrondit (la protraction des omoplates, latérale,
				// sortirait du plan de la cinématique inverse des bras).
				spine_02: [6 * plus, 0, 0],
				spine_03: [9 * plus, 0, 0]
			},
			lock: { hand_l: [0, 0, 0], hand_r: [0, 0, 0] }
		};
	},
	props: (at) => [{ kind: 'wall', position: [0, 0, at('hand_l').z + 0.05] }]
};

const coupDePoingPlafond: ClipSpec = {
	slug: 'coup-de-poing-plafond-couche',
	duration: 3.5,
	frame(p): FramePose {
		// Sur le dos, bras tendu vers le plafond : l'omoplate décolle du sol (le poing monte).
		const k = upHoldDown(p, 0.3, 0.2, 0.4);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				...SUPINE_KNEES_BENT,
				upperarm_r: SUPINE_ARMS.upperarm_r,
				upperarm_l: [-90, 0, 0],
				lowerarm_l: [0, 90, 0],
				clavicle_l: [0, -18 * k, 0]
			}
		};
	},
	props: withProps(matUnder(), dumbbells('hand_l'))
};

const elevationLaterale: ClipSpec = {
	slug: 'elevation-laterale-bras',
	duration: 4,
	frame(p): FramePose {
		// Les deux bras montent sur les côtés jusqu'à l'horizontale, coudes à peine fléchis.
		const k = upHoldDown(p, 0.4, 0.1, 0.45);
		return {
			bones: {
				upperarm_l: [0, 0, 6 + 82 * k],
				upperarm_r: [0, 0, -6 - 82 * k],
				lowerarm_l: [-10, 90, 0],
				lowerarm_r: [-10, -90, 0]
			}
		};
	},
	props: dumbbells('hand_l', 'hand_r')
};

const elevationFrontale: ClipSpec = {
	slug: 'elevation-frontale-bras',
	duration: 4,
	frame(p): FramePose {
		// Le bras tendu monte devant soi jusqu'à hauteur d'épaule.
		const k = upHoldDown(p, 0.4, 0.1, 0.45);
		return {
			bones: {
				...ARMS_RELAXED,
				upperarm_l: limb(-90 * k, 6),
				lowerarm_l: [-6, 90, 0]
			}
		};
	},
	props: dumbbells('hand_l')
};

const haussementEpaules: ClipSpec = {
	slug: 'haussement-epaules-poids',
	duration: 3.5,
	frame(p): FramePose {
		// Les épaules montent vers les oreilles, tenue, descente lente.
		const k = upHoldDown(p, 0.25, 0.25, 0.4);
		return {
			bones: {
				// Les bras restent verticaux pendant que les épaules montent.
				upperarm_l: [0, 0, 6 - 14 * k],
				upperarm_r: [0, 0, -6 + 14 * k],
				lowerarm_l: [-6, 90, 0],
				lowerarm_r: [-6, -90, 0],
				clavicle_l: [0, 0, 14 * k],
				clavicle_r: [0, 0, -14 * k]
			}
		};
	},
	props: dumbbells('hand_l', 'hand_r')
};

const rotationExterne90: ClipSpec = {
	slug: 'rotation-externe-90-elastique',
	duration: 4,
	frame(p): FramePose {
		// Bras écarté à l'horizontale, coude à 90° : l'avant-bras pivote de l'avant vers le haut.
		const k = upHoldDown(p, 0.4, 0.1, 0.45);
		return {
			bones: {
				...ARMS_RELAXED,
				upperarm_l: limb(0, 88, 88 * k),
				lowerarm_l: [-90, 0, 0]
			}
		};
	},
	props: bandTo('hand_l', (at) => [0.35, at('upperarm_l').y, 1.0])
};

const marcheDoigtsMur: ClipSpec = {
	slug: 'marche-des-doigts-mur',
	duration: 7,
	frame(p): FramePose {
		// Les doigts montent le long du mur par petits pas (5 « pas »), puis redescendent.
		const k = upHoldDown(p, 0.5, 0.15, 0.3);
		const stairs = 5 * k;
		const steps = (Math.floor(stairs) + smooth(stairs - Math.floor(stairs))) / 5;
		return {
			bones: {
				...ARMS_RELAXED,
				upperarm_l: [-45, 0, 0],
				lowerarm_l: [-85, 0, 0],
				hand_l: [-40, 0, 0]
			},
			lock: { hand_l: [0, 0.34 * steps, 0] },
			free: ['hand_l']
		};
	},
	props: (at) => [{ kind: 'wall', position: [0, 0, at('hand_l').z + 0.04] }]
};

const flexionBatonCouche: ClipSpec = {
	slug: 'flexion-epaule-baton-couche',
	duration: 5,
	frame(p): FramePose {
		// Sur le dos, bâton à deux mains au-dessus de la poitrine : il monte au-dessus de la tête.
		const k = upHoldDown(p, 0.4, 0.15, 0.4);
		const flex = -80 - 80 * k;
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				...SUPINE_KNEES_BENT,
				upperarm_l: limb(flex, 4),
				upperarm_r: limb(flex, -4),
				lowerarm_l: [-5, 0, 0],
				lowerarm_r: [-5, 0, 0]
			}
		};
	},
	props: withProps(matUnder(), stick)
};

const rotationExterneBaton: ClipSpec = {
	slug: 'rotation-externe-baton',
	duration: 4,
	frame(p): FramePose {
		// Coudes à 90° collés au corps : la main droite pousse le bâton, l'avant-bras gauche
		// tourne vers l'extérieur.
		const k = upHoldDown(p, 0.4, 0.15, 0.4);
		const turn = 50 * k;
		return {
			bones: {
				upperarm_l: [0, -10 + turn, 3],
				upperarm_r: [0, 10 + turn, -3],
				lowerarm_l: [-90, 90, 0],
				lowerarm_r: [-90, -90, 0]
			}
		};
	},
	props: stick
};

const glissementTable: ClipSpec = {
	slug: 'glissement-table-epaule',
	duration: 5,
	frame(p): FramePose {
		// Avant-bras posé sur la table : la main glisse vers l'avant pendant que le buste se penche.
		const k = upHoldDown(p, 0.4, 0.15, 0.4);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...FOREARM_ON_TABLE,
				upperarm_l: [-35, 0, 0],
				spine_01: [14 * k, 0, 0],
				spine_02: [16 * k, 0, 0],
				spine_03: [12 * k, 0, 0]
			},
			lock: { hand_l: [0, 0, 0.22 * k] }
		};
	},
	props: seatedAtTable(false),
	qc: {
		slides: [
			{
				bones: ['lowerarm_l', 'hand_l'],
				reason: 'l’avant-bras glisse vers l’avant sur la table (exercice de glissement, fiche)'
			}
		]
	}
};

const etirementBrasCroise: ClipSpec = {
	slug: 'etirement-bras-croise',
	duration: 5,
	frame(p): FramePose {
		// Bras gauche tendu devant, ramené vers l'épaule opposée par la main droite (au-dessus
		// du coude).
		const k = upHoldDown(p, 0.3, 0.4, 0.3);
		return {
			bones: {
				upperarm_l: thenAbout([0, 1, 0], -48 * k, [-88, 0, 0]),
				lowerarm_l: [-5, 0, 0],
				upperarm_r: thenAbout([0, 1, 0], 25 + 20 * k, limb(-50, -5, 0)),
				lowerarm_r: [-110 + 15 * k, 0, 0]
			},
			// La main droite tient le bras gauche juste au-dessus du coude et le suit
			// (C2 : les avant-bras se traversaient de 4 cm).
			// (main sous le bras, devant, 4 cm au-dessus du coude)
			reach: { hand_r: { bone: 'lowerarm_l', offset: [0.04, -0.05, 0.05] } }
		};
	},
	qc: {
		rightSideMoves:
			'étirement du bras GAUCHE (côté prescrit, miroir si le kiné choisit la droite) : c’est la main droite qui le ramène vers l’épaule opposée (fiche)'
	}
};

// Serviette dans le dos : la main passe derrière le dos par l'extension (50°) et
// l'abduction (20°) de l'épaule, pas par une rotation interne extrême (l'ancienne
// pose mesurait 137° de rotation interne, au-delà de la borne passive de 90°).
// Contrôle C2 : rotation interne sous 90°, main et avant-bras hors du tronc.
const TOWEL_EXT = 50;
const TOWEL_ABD = 20;
const TOWEL_ROLL = -75;

const rotationInterneServiette: ClipSpec = {
	slug: 'rotation-interne-serviette-dos',
	duration: 5,
	frame(p): FramePose {
		// Main gauche dans le bas du dos, main droite au-dessus de l'épaule : la main du haut
		// tire la serviette, la main du bas remonte le long du dos.
		const k = upHoldDown(p, 0.35, 0.3, 0.35);
		return {
			bones: {
				// Rotation interne tenue sous 90° (borne passive : AAOS 70° + 20°) : la main monte
				// dans le dos surtout par la flexion du coude.
				upperarm_l: limb(TOWEL_EXT, TOWEL_ABD, TOWEL_ROLL - 5 * k),
				lowerarm_l: [-80 - 45 * k, 0, 0],
				upperarm_r: limb(-165 + 10 * k, -10, 10),
				lowerarm_r: [-145 + 25 * k, 0, 0]
			}
		};
	}
};

const etirementPectorauxPorte: ClipSpec = {
	slug: 'etirement-pectoraux-porte',
	duration: 5,
	frame(p): FramePose {
		// Avant-bras contre l'encadrement, coudes à hauteur d'épaule, pied gauche devant : le
		// buste avance de 8 cm, les coudes restent posés (étirement à l'avant des épaules).
		// Coude fixe : abduction horizontale θ = asin(avancée / longueur du bras), si bien que le
		// coude garde sa distance au montant (il glisse seulement de 29·(1 − cos θ) ≈ 1 cm vers
		// l'intérieur, le long du montant).
		const k = upHoldDown(p, 0.3, 0.4, 0.3);
		const forward = 0.08 * k;
		const pelvis: V3 = [0, 0.92, 0.06 + forward];
		const back = Math.asin(forward / 0.29) * DEG;
		return {
			pelvis,
			bones: {
				...legTo('l', pelvis, ankle('l', 0.32)),
				...legTo('r', pelvis, ankle('r', -0.06)),
				upperarm_l: thenAbout([0, 1, 0], back, limb(0, 88, 88)),
				upperarm_r: thenAbout([0, 1, 0], -back, limb(0, -88, -88)),
				lowerarm_l: [-90, 0, 0],
				lowerarm_r: [-90, 0, 0]
			}
		};
	},
	ground: 'each',
	props: (at) => {
		// Montants de porte (0,9 m de large) juste DEVANT les coudes (rayon du bras : 4,6 cm),
		// bord intérieur 2 cm en dedans du coude.
		const z = at('lowerarm_l').z + 0.046;
		const inner = Math.abs(at('lowerarm_l').x) - 0.02;
		return [
			{ kind: 'wall', position: [inner + 0.45, 0, z], yaw: 0 },
			{ kind: 'wall', position: [-inner - 0.45, 0, z], yaw: 0 }
		];
	}
};

// =============================================================================================
// Coude, poignet
// =============================================================================================

const flexionCoude: ClipSpec = {
	slug: 'flexion-coude-poids',
	duration: 3.5,
	frame(p): FramePose {
		// Paume vers l'avant, coude collé au corps : le poids monte vers l'épaule.
		const k = upHoldDown(p, 0.35, 0.08, 0.5);
		return {
			bones: {
				...ARMS_RELAXED,
				upperarm_l: [-8 * k, 0, 4],
				lowerarm_l: [-6 - 124 * k, 180, 0]
			}
		};
	},
	props: dumbbells('hand_l')
};

const extensionCoudeTete: ClipSpec = {
	slug: 'extension-coude-poids-au-dessus-tete',
	duration: 4,
	frame(p): FramePose {
		// Assis, bras vertical, le poids derrière la tête : le coude se tend vers le plafond.
		// La main droite soutient le coude gauche.
		const k = upHoldDown(p, 0.4, 0.1, 0.45);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				upperarm_l: limb(-168, 8, 0),
				lowerarm_l: [-135 + 125 * k, 90, 0],
				upperarm_r: thenAbout([0, 1, 0], 30, limb(-120, -10, 0)),
				lowerarm_r: [-115, 0, 0]
			}
		};
	},
	props: withProps(chairUnderPelvis, dumbbells('hand_l'))
};

/** Poignet sur table : clip générique (`hand` = rotation de la main à la progression k). */
function wristOnTable(
	slug: string,
	duration: number,
	shape: (p: number) => number,
	hand: (k: number) => readonly [number, number, number],
	options: {
		/** Rotation de l'avant-bras (supination, degrés) selon k. */
		supination?: (k: number) => number;
		weight?: boolean;
		overhang?: boolean;
		qc?: QcNotes;
	} = {}
): ClipSpec {
	return {
		slug,
		duration,
		frame(p): FramePose {
			const k = shape(p);
			return {
				pelvis: SEATED_PELVIS,
				bones: {
					...FOREARM_ON_TABLE,
					lowerarm_l: [-55, options.supination?.(k) ?? 0, 0],
					hand_l: hand(k)
				}
			};
		},
		props: withProps(
			seatedAtTable(options.overhang ?? true),
			options.weight ? dumbbells('hand_l') : undefined
		),
		qc: options.qc
	};
}

const extensionPoignetExcentrique = wristOnTable(
	'extension-poignet-excentrique',
	6,
	// L'autre main remonte le poignet vite (0 → 0,2), puis il descend lentement (0,3 → 0,9).
	(p) => (p < 0.2 ? smooth(p / 0.2) : p < 0.3 ? 1 : p < 0.9 ? 1 - smooth((p - 0.3) / 0.6) : 0),
	(k) => [40 - 85 * k, 0, 0],
	{ weight: true }
);

const pronoSupination = wristOnTable(
	'prono-supination-marteau',
	5,
	(p) => Math.sin(2 * Math.PI * p),
	() => [0, 0, 0],
	// Marteau « tête en haut » : avant-bras en position neutre (+90°), puis ±70° autour.
	{
		supination: (k) => 90 + 70 * k,
		weight: true,
		qc: {
			slides: [
				{
					bones: ['lowerarm_l'],
					reason:
						'l’avant-bras tourne sur son axe, posé sur la table : chez un vrai patient la peau reste sur place pendant que le radius tourne autour du cubitus ; l’avant-bras rigide du mannequin frotte forcément'
				}
			]
		}
	}
);

const etirementExtenseursPoignet: ClipSpec = {
	slug: 'etirement-extenseurs-poignet',
	duration: 5,
	frame(p): FramePose {
		// Bras tendu devant, paume vers le bas : le poignet plie, la main droite accentue.
		const k = upHoldDown(p, 0.3, 0.4, 0.3);
		return {
			bones: {
				...ARMS_RELAXED,
				upperarm_l: limb(-88, 0, 0),
				lowerarm_l: [-2, 0, 0],
				hand_l: [70 * k, 0, 0],
				upperarm_r: thenAbout([0, 1, 0], 42, limb(-80 - 4 * k, -4, 0)),
				lowerarm_r: [-22 + 8 * k, 0, 0]
			}
		};
	}
};

const etirementFlechisseursPoignet: ClipSpec = {
	slug: 'etirement-flechisseurs-poignet',
	duration: 5,
	frame(p): FramePose {
		// Bras tendu devant, paume vers le haut : les doigts descendent vers le sol, la main
		// droite les tire doucement vers soi.
		const k = upHoldDown(p, 0.3, 0.4, 0.3);
		return {
			bones: {
				...ARMS_RELAXED,
				upperarm_l: limb(-88, 0, 0),
				lowerarm_l: [-2, 180, 0],
				hand_l: [-70 * k, 0, 0],
				upperarm_r: thenAbout([0, 1, 0], 42, limb(-80 - 4 * k, -4, 0)),
				lowerarm_r: [-22 + 8 * k, 0, 0]
			}
		};
	}
};

const flexionPoignetPoids = wristOnTable(
	'flexion-poignet-poids',
	3.5,
	(p) => upHoldDown(p, 0.35, 0.08, 0.5),
	// Paume vers le haut : la main monte en fléchissant le poignet.
	(k) => [-45 + 95 * k, 0, 0],
	{ supination: () => 180, weight: true }
);

const extensionPoignetPoids = wristOnTable(
	'extension-poignet-poids',
	3.5,
	(p) => upHoldDown(p, 0.35, 0.08, 0.5),
	// Paume vers le bas : le dos de la main monte vers le plafond.
	(k) => [45 - 95 * k, 0, 0],
	{ weight: true }
);

const flexionExtensionPoignet = wristOnTable(
	'flexion-extension-poignet-active',
	5,
	(p) => Math.sin(2 * Math.PI * p),
	(k) => [-55 * Math.max(k, 0) - 60 * Math.min(k, 0), 0, 0]
);

const inclinaisonsPoignet = wristOnTable(
	'inclinaisons-poignet-active',
	4,
	(p) => Math.sin(2 * Math.PI * p),
	// Main à plat sur la table : glisse côté pouce puis côté petit doigt.
	(k) => [0, 0, k > 0 ? 18 * k : 28 * k],
	{ overhang: false }
);

const glissementNerfMedian: ClipSpec = {
	slug: 'glissement-nerf-median',
	duration: 7,
	frame(p): FramePose {
		// Bras le long du corps → paume tournée vers le haut, poignet en extension, bras écarté
		// et coude tendu ; la tête penche du côté opposé. Retour au départ.
		const k = upHoldDown(p, 0.45, 0.15, 0.35);
		const a = smooth(k / 0.5);
		const b = smooth((k - 0.5) / 0.5);
		return {
			bones: {
				...ARMS_RELAXED,
				upperarm_l: limb(0, 6 + 84 * b, 0),
				lowerarm_l: [-90 * a * (1 - b), 180 * a, 0],
				hand_l: [-55 * a, 0, 0],
				neck_01: [0, 0, 14 * b],
				head: [0, 0, 8 * b]
			}
		};
	}
};

// =============================================================================================

export const UPPER_LIMB_CLIPS: readonly ClipSpec[] = [
	rotationExterneCouche,
	rotationInterneElastique,
	abductionHorizontaleVentre,
	elevationBrasY,
	extensionBrasVentre,
	flexionBrasCouche,
	scaption,
	rowing,
	pompesMurPlus,
	coupDePoingPlafond,
	elevationLaterale,
	elevationFrontale,
	haussementEpaules,
	rotationExterne90,
	marcheDoigtsMur,
	flexionBatonCouche,
	rotationExterneBaton,
	glissementTable,
	etirementBrasCroise,
	rotationInterneServiette,
	etirementPectorauxPorte,
	flexionCoude,
	extensionCoudeTete,
	extensionPoignetExcentrique,
	pronoSupination,
	etirementExtenseursPoignet,
	etirementFlechisseursPoignet,
	flexionPoignetPoids,
	extensionPoignetPoids,
	flexionExtensionPoignet,
	inclinaisonsPoignet,
	glissementNerfMedian
];

/** Exercices des doigts, sans animation (le mannequin n'a pas de doigts articulés). */
export const FINGER_ONLY_SLUGS = [
	'glissements-tendineux-doigts',
	'serrage-balle-mousse',
	'pince-pouce-index',
	'opposition-pouce',
	'ouverture-doigts-elastique',
	'poing-ouvert-ferme'
] as const;
