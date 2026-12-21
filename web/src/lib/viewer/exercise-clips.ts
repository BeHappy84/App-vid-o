/**
 * Clips 3D des exercices de la bibliothèque de démo (scripts/exercise-library.js), décrits
 * pose par pose. Fabriqués en fichiers .glb par `web/scripts/make-exercise-clips.ts`.
 *
 * Règles (charte, section 9 du cahier des charges) :
 * - une boucle = une répétition, même pose au début et à la fin ;
 * - exercice d'un seul côté : animé à GAUCHE (le lecteur fait le miroir si le kiné prescrit
 *   la droite) ;
 * - amplitudes et tempo repris des fiches (ex. « tiens 2 secondes ») ; ce sont des
 *   illustrations, pas des consignes : la dose est fixée par le kiné dans le programme.
 *
 * Conventions d'angles : voir clip-builder.ts.
 */
import {
	BODY,
	mix,
	pitched,
	smooth,
	upHoldDown,
	type ClipSpec,
	type Deg3,
	type FramePose,
	type V3
} from './clip-builder.ts';
import {
	ankle,
	ARMS_RELAXED,
	legTo,
	relaxFoot,
	chairUnderPelvis,
	matUnder,
	QUAD_BODY,
	QUAD_PELVIS,
	QUADRUPED,
	SEATED,
	SEATED_PELVIS,
	SUPINE_KNEES_BENT,
	SUPINE_PELVIS,
	withHandsOn,
	type Bones
} from './clips/common.ts';
import { LOWER_LIMB_CLIPS } from './clips/lower-limb.ts';
import { SPINE_CLIPS } from './clips/spine.ts';
import { UPPER_LIMB_CLIPS } from './clips/upper-limb.ts';
import { GLOBAL_CLIPS } from './clips/global.ts';
import { COMPLEMENT_CLIPS } from './clips/complements.ts';

// ---------------------------------------------------------------------------------------------

const pontFessier: ClipSpec = {
	slug: 'pont-fessier',
	duration: 5,
	frame(p): FramePose {
		// Montée 1,4 s, tenue 2 s, descente 1,6 s.
		const k = upHoldDown(p, 0.28, 0.4, 0.32);
		const lift = 0.16 * k;
		// Le tronc pivote autour des omoplates, qui restent au sol ; la nuque se plie pour que
		// la tête reste posée, les bras restent à plat.
		const tilt = Math.asin(lift / 0.36) * (180 / Math.PI);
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
			lock: { foot_l: [0, 0, 0], foot_r: [0, 0, 0] }
		};
	},
	anchors: ['spine_03'],
	props: matUnder()
};

const assisDebout: ClipSpec = {
	slug: 'assis-debout-chaise',
	duration: 4,
	frame(p): FramePose {
		// Lever (0-40 %), debout (40-50 %), assis lentement (50-92 %), repos.
		const s = p < 0.4 ? smooth(p / 0.4) : p < 0.5 ? 1 : smooth(1 - (p - 0.5) / 0.42);
		// Le buste se penche d'abord (« le nez au-dessus des orteils »), puis se redresse.
		const lean = 40 * Math.sin(Math.PI * Math.min(s * 1.15, 1));
		// La flexion du buste se partage entre le bassin (antéversion autour des hanches : les
		// cuisses restent posées) et la colonne ; le bassin n'avance qu'en décollant.
		const rise = smooth((s - 0.15) / 0.85);
		const forward = smooth((s - 0.25) / 0.5);
		const tilt = 0.35 * lean;
		const roll = 0.05 * Math.sin(tilt * (Math.PI / 180)) * (1 - rise);
		const curl = (0.65 * lean) / 3;
		return {
			body: pitched(BODY.standing, tilt),
			pelvis: [0, SEATED_PELVIS[1] + (0.935 - SEATED_PELVIS[1]) * rise, 0.3 * forward + roll],
			bones: {
				...SEATED,
				spine_01: [curl, 0, 0],
				spine_03: [curl, 0, 0],
				neck_01: [-0.5 * curl, 0, 0],
				// Bras croisés sur la poitrine (consigne du test de lever de chaise) : avant-bras
				// gauche devant le droit, pour qu'ils ne se traversent pas.
				upperarm_l: [-45, -60, -8],
				upperarm_r: [-30, 60, 8],
				lowerarm_l: [-100, 0, 0],
				lowerarm_r: [-125, 0, 0],
				spine_02: [curl + 6 * (1 - rise), 0, 0]
			},
			lock: { foot_l: [0, 0, 0], foot_r: [0, 0, 0] }
		};
	},
	props: chairUnderPelvis
};

/**
 * Lever rapide de chaise (puissance, fiche D3) : le même geste que l'assis-debout, mais lever
 * VITE (1 s, contre 1,6 s pour l'assis-debout) et rassis LENTEMENT (2,5 s, « en 2 à 3 secondes »), puis petite pause assis.
 * Temps de l'assis-debout : lever 0 → 0,4 ; debout 0,4 → 0,5 ; rassis 0,5 → 0,92 ; repos.
 */
const LEVER_RAPIDE_TIMES: [number, number][] = [
	[0, 0],
	[1 / 4.6, 0.4],
	[1.4 / 4.6, 0.5],
	[3.9 / 4.6, 0.92],
	[1, 1]
];
const leverRapide: ClipSpec = {
	...assisDebout,
	slug: 'lever-rapide-chaise',
	duration: 4.6,
	frame(p): FramePose {
		const i = LEVER_RAPIDE_TIMES.findIndex(([t]) => t >= p);
		const [t0, s0] = LEVER_RAPIDE_TIMES[Math.max(i - 1, 0)];
		const [t1, s1] = LEVER_RAPIDE_TIMES[Math.max(i, 1)];
		return assisDebout.frame(s0 + ((s1 - s0) * (p - t0)) / (t1 - t0));
	}
};

const elevationJambeTendue: ClipSpec = {
	slug: 'elevation-jambe-tendue',
	duration: 4,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.3, 0.3, 0.32);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				// Jambe droite pliée, pied à plat (protège le bas du dos).
				thigh_r: SUPINE_KNEES_BENT.thigh_r,
				calf_r: SUPINE_KNEES_BENT.calf_r,
				foot_r: SUPINE_KNEES_BENT.foot_r,
				// Jambe gauche tendue, pointe du pied vers soi, montée à la hauteur du genou opposé.
				thigh_l: [-28 * k, 0, 0],
				foot_l: [-12, 0, 0],
				upperarm_l: [0, 0, 8],
				upperarm_r: [0, 0, -8]
			}
		};
	},
	props: matUnder()
};

const flexionExtensionGenouAssis: ClipSpec = {
	slug: 'flexion-extension-genou-assis',
	duration: 5,
	frame(p): FramePose {
		// 95° → 0° (tenue 2 s) → 115° (sous la chaise) → 95°.
		let knee: number;
		if (p < 0.24) knee = 95 - 95 * smooth(p / 0.24);
		else if (p < 0.64) knee = 0;
		else if (p < 0.82) knee = 115 * smooth((p - 0.64) / 0.18);
		else knee = 115 - 20 * smooth((p - 0.82) / 0.18);
		const foot = knee < 40 ? -10 * (1 - knee / 40) : -5;
		return {
			pelvis: SEATED_PELVIS,
			bones: { ...SEATED, calf_l: [knee, 0, 0], foot_l: [foot, 0, 0] }
		};
	},
	props: chairUnderPelvis,
	qc: {
		slides: [
			{
				bones: ['foot_l', 'ball_l'],
				reason: 'le pied glisse au sol pour replier le genou sous la chaise (fiche)'
			}
		]
	}
};

const rotationExterneEpaule: ClipSpec = {
	slug: 'rotation-externe-epaule-elastique',
	duration: 3.5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.36, 0.08, 0.46);
		return {
			bones: {
				...ARMS_RELAXED,
				// Coude à 90° près du corps ; de l'avant-bras devant le ventre (sans le traverser, C2)
				// à ~50° de rotation externe.
				upperarm_l: [0, mix([-62, 0, 0], [50, 0, 0], k)[0], 8],
				lowerarm_l: [-90, 0, 0],
				hand_l: [0, 0, 0]
			}
		};
	},
	ground: 'each',
	props: (at) => {
		const elbow = at('lowerarm_l');
		// Élastique fixé à hauteur du coude, du côté opposé (à droite, devant).
		return [{ kind: 'band', position: [-0.45, elbow.y, 0.18], attach: 'hand_l' }];
	}
};

const contractionQuadriceps: ClipSpec = {
	slug: 'contraction-statique-quadriceps',
	duration: 5,
	frame(p): FramePose {
		// Contraction 0,6 s, tenue 2,4 s (≈ « 5 s » raccourcis pour l'illustration), relâchement.
		const k = upHoldDown(p, 0.12, 0.5, 0.14);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			bones: {
				// Genou posé SUR la serviette roulée (et non à travers, C2) ; la contraction tend
				// le genou : le talon se décolle un peu, la pointe du pied vient vers soi.
				thigh_l: [-11, 0, 0],
				calf_l: [12 - 10 * k, 0, 0],
				foot_l: [-18 * k, 0, 0],
				upperarm_l: [0, 0, 8],
				upperarm_r: [0, 0, -8]
			}
		};
	},
	props: (at) => {
		const knee = at('calf_l');
		// Serviette (36 cm) décalée de 8 cm vers l'extérieur : centrée sous le genou gauche,
		// elle s'arrête avant le genou droit (C2 bis : à 16 cm, elle dépassait surtout dehors).
		return [
			...matUnder()!(at),
			{ kind: 'towel', position: [knee.x, 0, knee.z + 0.08], height: 0.09 }
		];
	}
};

const glissementTalon: ClipSpec = {
	slug: 'glissement-talon',
	duration: 4.5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.34, 0.12, 0.38);
		return {
			body: BODY.supine,
			pelvis: SUPINE_PELVIS,
			// Le pied s'allonge à plat en fin de course (flexion plantaire de 10 à 27°) : la
			// cheville ne part plus en flexion dorsale forcée (C2).
			bones: { upperarm_l: [0, 0, 8], upperarm_r: [0, 0, -8], foot_l: [10 + 17 * k, 0, 0] },
			// Le talon glisse vers les fesses (tête vers +X).
			lock: { foot_l: [0.42 * k, 0, 0] },
			free: ['foot_l']
		};
	},
	props: matUnder()
};

// Mains posées sur le dossier : elles y restent quand le corps monte (C9).
const elevationTalons: ClipSpec = withHandsOn(['hand_l', 'hand_r'], {
	slug: 'elevation-talons-debout',
	duration: 3.5,
	frame(p): FramePose {
		// Montée 1 s, 1 s en haut, descente 1,5 s (« redescends lentement »).
		const k = upHoldDown(p, 0.24, 0.28, 0.4);
		const arms: Bones = {
			// Bout des doigts posés sur le dossier de la chaise devant soi.
			upperarm_l: [-35, 0, 4],
			upperarm_r: [-35, 0, -4],
			// Coudes un peu fléchis : de la marge pour rester sur le dossier quand on monte (C9).
			lowerarm_l: [-25, 0, 0],
			lowerarm_r: [-25, 0, 0]
		};
		return { bones: { ...arms, foot_l: [32 * k, 0, 0], foot_r: [32 * k, 0, 0] } };
	},
	ground: 'each',
	anchors: ['ball_l', 'ball_r'],
	props: (at) => {
		const hand = at('hand_l');
		// Dossier (côté patient) sous le bout des doigts.
		return [{ kind: 'chair', position: [0, 0, hand.z + 0.27], height: 0.45 }];
	}
});

const equilibreUnipodal: ClipSpec = {
	slug: 'equilibre-unipodal',
	duration: 5,
	frame(p): FramePose {
		// Appui sur la jambe GAUCHE : le pied droit se lève, tenue, retour.
		const k = upHoldDown(p, 0.2, 0.55, 0.2);
		// Le poids passe d'abord sur la jambe gauche, puis le pied monte, puis part en arrière :
		// il ne frotte pas le sol (C2).
		// Les deux jambes vont à leur cible (IK) : le bassin se déplace vraiment au-dessus du
		// pied gauche, et le pied droit reste sur place tant qu'il est au sol (C2 : il glissait
		// de 4,5 cm avec le bassin). Genou d'appui légèrement déverrouillé (bassin 5 mm plus bas).
		const shift = smooth(k / 0.3);
		const pelvis: V3 = [0.045 * shift, 0.95 - 0.005 * shift, 0];
		const lifted = smooth((k - 0.2) / 0.5);
		const lift = 0.19 * lifted;
		const back = -0.16 * smooth((k - 0.3) / 0.7);
		return {
			pelvis,
			bones: {
				...ARMS_RELAXED,
				upperarm_l: [0, 0, 22], // main au-dessus du dossier, sans appui
				lowerarm_l: [-20, 0, 0],
				...legTo('l', pelvis, ankle('l')),
				// Pied détendu (légère flexion plantaire) une fois décollé seulement.
				...relaxFoot(legTo('r', pelvis, ankle('r', back, 0, lift)), 'r', lifted, 10),
				spine_01: [0, 0, -2 * k]
			},
			lock: { hand_l: [0, 0, 0] }
		};
	},
	ground: 'each',
	anchors: ['ball_l'],
	props: (at) => {
		const hand = at('hand_l');
		// Dossier à 2 cm des doigts : la main « au-dessus, sans appui » ne le traverse pas.
		return [{ kind: 'chair', position: [hand.x + 0.26, 0, hand.z], yaw: 90, height: 0.45 }];
	},
	qc: {
		rightSideMoves:
			"équilibre sur la jambe GAUCHE (côté travaillé, miroir si le kiné prescrit la droite) : c'est le pied droit qui se lève"
	}
};

const abductionHanche: ClipSpec = {
	slug: 'abduction-hanche-couche-cote',
	duration: 4.5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.3, 0.3, 0.34);
		return {
			body: BODY.sideLying,
			pelvis: [0, 0.2, 0],
			bones: {
				// Jambe du dessous (droite) pliée pour la stabilité.
				thigh_r: [-35, 0, 0],
				calf_r: [70, 0, 0],
				// Jambe du dessus tendue, légèrement en arrière, montée d'environ 35°.
				thigh_l: [4, 0, 25 * k],
				foot_l: [-5, 0, 0],
				// Tête posée sur le bras du dessous, main du dessus au sol devant soi.
				upperarm_r: [-165, 0, 0],
				lowerarm_r: [-40, 0, 0],
				upperarm_l: [-70, 0, -40],
				lowerarm_l: [-25, 0, 0],
				neck_01: [0, 0, -12]
			}
		};
	},
	props: matUnder()
};

/**
 * Quadrupédie : trajets de la main et de la cheville qui se lèvent (repère monde, tête vers −X),
 * suivis par cinématique inverse. Mesures de la pose de départ (QUADRUPED) : épaule → poignet
 * 0,55 m vers le bas ; hanche → cheville 0,54 m, 57° sous l'horizontale, vers l'arrière.
 * La main monte d'abord (le coude plie), puis le bras part vers l'avant jusqu'à l'horizontale ;
 * la jambe monte (le genou décolle aussitôt) et se tend vers l'arrière : rien ne frotte le
 * tapis (C2, version d'avant : angles seuls, main et genou traînaient jusqu'à 7 et 19 cm).
 */
/** Épaule → poignet au départ (presque vertical) ; à l'arrivée, le bras pointe vers l'avant. */
const QUAD_ARM_VECTOR: V3 = [-0.064, -0.5, 0];
const QUAD_ARM = Math.hypot(...QUAD_ARM_VECTOR);
const QUAD_ARM_START = QUAD_ARM_VECTOR.map((v) => v / QUAD_ARM);
function quadHand(k: number): V3 {
	// Le coude plie un peu pour décoller la main (bosse sans cassure : sinus au carré).
	const r = QUAD_ARM - 0.02 * smooth(k) - 0.07 * Math.sin(Math.PI * Math.min(k / 0.6, 1)) ** 2;
	const t = smooth((k - 0.12) / 0.88);
	const d = [0, 1, 2].map((i) => QUAD_ARM_START[i] * (1 - t) + (i === 0 ? -1 : 0) * t);
	const n = Math.hypot(d[0], d[1], d[2]);
	return [0, 1, 2].map((i) => (r * d[i]) / n - QUAD_ARM * QUAD_ARM_START[i]) as unknown as V3;
}
const QUAD_LEG = { start: 0.543, end: 0.8, angle: -57 };
function quadAnkle(k: number): V3 {
	const len = QUAD_LEG.start + (QUAD_LEG.end - QUAD_LEG.start) * smooth((k - 0.15) / 0.85);
	// Montée franche dès le décollage (sortie rapide, arrivée douce) : la cheville s'éloigne du
	// tapis avant que le pied ne se redresse, sinon les orteils piquent dans le sol.
	const x = Math.min(k / 0.8, 1);
	const a = ((QUAD_LEG.angle + (-QUAD_LEG.angle - 3) * x * (2 - x)) * Math.PI) / 180;
	const a0 = (QUAD_LEG.angle * Math.PI) / 180;
	return [
		len * Math.cos(a) - QUAD_LEG.start * Math.cos(a0),
		len * Math.sin(a) - QUAD_LEG.start * Math.sin(a0),
		0
	];
}

const quadrupedie: ClipSpec = {
	slug: 'quadrupedie-bras-jambe-opposes',
	duration: 7,
	frame(p): FramePose {
		// Bras gauche + jambe droite, puis bras droit + jambe gauche.
		const first = p < 0.5 ? upHoldDown(p / 0.5, 0.3, 0.3, 0.3) : 0;
		const second = p >= 0.5 ? upHoldDown((p - 0.5) / 0.5, 0.3, 0.3, 0.3) : 0;
		// Poignet : la main se redresse une fois décollée. Cheville : dos du pied à plat au sol
		// (70°, en charge) ; en l'air, jamais plus de 50° de flexion plantaire (AAOS).
		// Main à plat au sol (90°, en charge), 70° au plus en l'air, puis dans l'axe.
		const hand = (k: number): Deg3 => [
			-90 + 20 * smooth(k / 0.03) + 70 * smooth((k - 0.04) / 0.3),
			0,
			0
		];
		const foot = (k: number): Deg3 => [
			70 - 20 * smooth(k / 0.03) - 30 * smooth((k - 0.04) / 0.3),
			0,
			0
		];
		return {
			// C9c : 3° vers l'avant, paumes posées sur le tapis (2,3 cm au-dessus sans eux).
			body: pitched(QUAD_BODY, 3),
			pelvis: QUAD_PELVIS,
			bones: {
				...QUADRUPED,
				hand_l: hand(first),
				hand_r: hand(second),
				foot_l: foot(second),
				foot_r: foot(first)
			},
			lock: {
				hand_l: quadHand(first),
				hand_r: quadHand(second),
				foot_l: quadAnkle(second),
				foot_r: quadAnkle(first)
			},
			free: ['hand_l', 'hand_r', 'foot_l', 'foot_r']
		};
	},
	props: matUnder()
};

const dosRondDosCreux: ClipSpec = {
	slug: 'dos-rond-dos-creux',
	duration: 6,
	frame(p): FramePose {
		// Neutre → dos rond → neutre → dos creux → neutre, lentement.
		const wave = Math.sin(2 * Math.PI * p); // +1 dos rond, -1 dos creux
		const round = Math.max(wave, 0);
		const hollow = Math.max(-wave, 0);
		// Dos creux limité à ≈ 22° d'extension du rachis (borne AAOS 25°, C2).
		const spine = 14 * round - 8 * hollow;
		return {
			// Le bassin bascule pour que les épaules restent au-dessus des mains.
			// +3° : C9c, sans eux les paumes restaient 2,3 cm au-dessus du tapis (poignet jamais
			// « en charge » pour le contrôle) ; les mains ne sont pas avancées (décision de Nathan).
			body: pitched(QUAD_BODY, 3 - 23 * round + 22 * hollow),
			pelvis: QUAD_PELVIS,
			bones: {
				...QUADRUPED,
				spine_01: [spine, 0, 0],
				spine_02: [spine, 0, 0],
				spine_03: [spine * 0.8, 0, 0],
				neck_01: [-8 + 14 * round - 6 * hollow, 0, 0],
				head: [12 * round - 12 * hollow, 0, 0]
			},
			lock: {
				hand_l: [0, 0, 0],
				hand_r: [0, 0, 0],
				foot_l: [0, 0, 0],
				foot_r: [0, 0, 0]
			}
		};
	},
	props: matUnder()
};

const pendulaire: ClipSpec = {
	slug: 'pendulaire-epaule',
	duration: 4,
	frame(p): FramePose {
		// Deux petits cercles par boucle ; le corps se balance légèrement et entraîne le bras.
		const a = 4 * Math.PI * p;
		return {
			body: pitched(BODY.standing, 62),
			pelvis: [0, 0.92, 0.02 * (Math.cos(a) - 1)],
			bones: {
				// Jambes verticales : la hanche compense la bascule du tronc.
				thigh_l: [-62, 0, 0],
				thigh_r: [-62, 0, 0],
				spine_02: [8, 0, 0],
				neck_01: [-20, 0, 0],
				head: [-10, 0, 0],
				// Bras gauche pendant, relâché : petits cercles.
				upperarm_l: [-70 + 9 * Math.sin(a), 0, 9 * (Math.cos(a) - 1) + 4],
				lowerarm_l: [-6, 0, 0],
				// Main droite en appui sur le dossier de la chaise.
				upperarm_r: [-58, 0, -6],
				lowerarm_r: [-10, 0, 0],
				hand_r: [-30, 0, 0]
			},
			lock: { foot_l: [0, 0, 0], foot_r: [0, 0, 0], hand_r: [0, 0, 0] }
		};
	},
	props: (at) => {
		const hand = at('hand_r');
		// Main en appui sur l'avant de l'assise, chaise décalée de 6 cm vers la droite : la main
		// gauche qui tourne ne la frôle plus (C9 : elle « glissait » de 15 cm sur l'assise).
		return [{ kind: 'chair', position: [hand.x - 0.06, 0, hand.z + 0.14], yaw: 180, height: 0.45 }];
	}
};

const rentreeMenton: ClipSpec = {
	slug: 'rentree-menton',
	duration: 4,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.2, 0.45, 0.22);
		return {
			pelvis: SEATED_PELVIS,
			bones: {
				...SEATED,
				// Tête qui recule : bas du cou en légère extension, haut du cou en flexion.
				neck_01: [-12 * k, 0, 0],
				head: [16 * k, 0, 0]
			}
		};
	},
	props: chairUnderPelvis
};

const etirementMollet: ClipSpec = {
	slug: 'etirement-mollet-mur',
	duration: 5,
	frame(p): FramePose {
		// Le bassin avance vers le mur (≈ 10 cm), tenue, retour.
		const k = upHoldDown(p, 0.25, 0.45, 0.25);
		return {
			body: pitched(BODY.standing, 12),
			pelvis: [0, 0.86 - 0.05 * k, 0.02 + 0.1 * k],
			bones: {
				// Jambe gauche en arrière, tendue ; jambe droite devant, genou plié.
				thigh_l: [13, 0, 0],
				calf_l: [0, 0, 0],
				foot_l: [-25, 0, 0],
				thigh_r: [-40, 0, 0],
				calf_r: [45, 0, 0],
				foot_r: [-17, 0, 0],
				// Mains sur le mur à hauteur des épaules.
				upperarm_l: [-80, 0, 8],
				upperarm_r: [-80, 0, -8],
				lowerarm_l: [-25, 0, 0],
				lowerarm_r: [-25, 0, 0],
				hand_l: [-70, 0, 0],
				hand_r: [-70, 0, 0]
			},
			lock: { foot_l: [0, 0, 0], foot_r: [0, 0, 0], hand_l: [0, 0, 0], hand_r: [0, 0, 0] }
		};
	},
	props: (at) => {
		const hand = at('hand_l');
		return [{ kind: 'wall', position: [0, 0, hand.z + 0.05] }];
	}
};

/** Tous les clips, par identifiant d'exercice (slug). */
export const EXERCISE_CLIPS: readonly ClipSpec[] = [
	pontFessier,
	assisDebout,
	elevationJambeTendue,
	flexionExtensionGenouAssis,
	rotationExterneEpaule,
	contractionQuadriceps,
	glissementTalon,
	elevationTalons,
	equilibreUnipodal,
	abductionHanche,
	quadrupedie,
	dosRondDosCreux,
	pendulaire,
	rentreeMenton,
	etirementMollet,
	// Fiches ajoutées ensuite (scripts/exercises/), par région.
	...LOWER_LIMB_CLIPS,
	...SPINE_CLIPS,
	...UPPER_LIMB_CLIPS,
	...GLOBAL_CLIPS,
	// Fiches D3 et D3b (21/12/2026).
	leverRapide,
	...COMPLEMENT_CLIPS
];
