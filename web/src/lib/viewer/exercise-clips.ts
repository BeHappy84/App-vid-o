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
	type FramePose
} from './clip-builder.ts';

type Bones = Partial<Record<string, Deg3>>;

/** Bras le long du corps, détendus (debout). */
const ARMS_RELAXED: Bones = {
	upperarm_l: [0, 0, 6],
	upperarm_r: [0, 0, -6],
	lowerarm_l: [-8, 0, 0],
	lowerarm_r: [-8, 0, 0]
};

/** Assis sur une chaise : cuisses horizontales, genoux à ~95°, mains sur les cuisses. */
const SEATED: Bones = {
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
const SEATED_PELVIS = [0, 0.56, 0] as const;

/** Sur le dos, jambes tendues, bras le long du corps. */
const SUPINE_PELVIS = [-0.05, 0.1, 0] as const;

/** Sur le dos, genoux pliés, pieds à plat. */
const SUPINE_KNEES_BENT: Bones = {
	thigh_l: [-45, 0, 0],
	thigh_r: [-45, 0, 0],
	calf_l: [100, 0, 0],
	calf_r: [100, 0, 0],
	foot_l: [35, 0, 0],
	foot_r: [35, 0, 0]
};

/** Chaise derrière le bassin assis (le patient regarde +Z). */
const chairUnderPelvis: ClipSpec['props'] = (at) => {
	const pelvis = at('pelvis');
	return [{ kind: 'chair', position: [pelvis.x, 0, pelvis.z - 0.05], height: pelvis.y - 0.11 }];
};

/** Tapis sous un corps allongé (centré sur le bassin). */
const matUnder =
	(alongX = true): ClipSpec['props'] =>
	(at) => {
		const pelvis = at('pelvis');
		return [{ kind: 'mat', position: [pelvis.x + (alongX ? 0.05 : 0), 0, pelvis.z], yaw: 0 }];
	};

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
		const rise = smooth((s - 0.2) / 0.8);
		const forward = smooth(s / 0.7);
		return {
			body: pitched(BODY.standing, lean),
			pelvis: [0, SEATED_PELVIS[1] + (0.935 - SEATED_PELVIS[1]) * rise, 0.3 * forward],
			bones: {
				...SEATED,
				// Bras croisés sur la poitrine (consigne du test de lever de chaise).
				upperarm_l: [-35, -70, -8],
				upperarm_r: [-35, 70, 8],
				lowerarm_l: [-115, 0, 0],
				lowerarm_r: [-115, 0, 0],
				spine_02: [6 * (1 - rise), 0, 0]
			},
			lock: { foot_l: [0, 0, 0], foot_r: [0, 0, 0] }
		};
	},
	props: chairUnderPelvis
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
	props: chairUnderPelvis
};

const rotationExterneEpaule: ClipSpec = {
	slug: 'rotation-externe-epaule-elastique',
	duration: 3.5,
	frame(p): FramePose {
		const k = upHoldDown(p, 0.36, 0.08, 0.46);
		return {
			bones: {
				...ARMS_RELAXED,
				// Coude à 90° collé au corps ; de l'avant-bras sur le ventre à ~50° de rotation externe.
				upperarm_l: [0, mix([-75, 0, 0], [50, 0, 0], k)[0], 2],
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
				// Genou posé sur la serviette (léger flexum) puis écrasé vers le bas.
				thigh_l: [-6 + 6 * k, 0, 0],
				calf_l: [12 - 12 * k, 0, 0],
				foot_l: [-25 * k, 0, 0],
				upperarm_l: [0, 0, 8],
				upperarm_r: [0, 0, -8]
			}
		};
	},
	props: (at) => {
		const knee = at('calf_l');
		return [...matUnder()!(at), { kind: 'towel', position: [knee.x, 0, knee.z], height: 0.09 }];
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
			bones: { upperarm_l: [0, 0, 8], upperarm_r: [0, 0, -8], foot_l: [10, 0, 0] },
			// Le talon glisse vers les fesses (tête vers +X).
			lock: { foot_l: [0.42 * k, 0, 0] }
		};
	},
	props: matUnder()
};

const elevationTalons: ClipSpec = {
	slug: 'elevation-talons-debout',
	duration: 3.5,
	frame(p): FramePose {
		// Montée 1 s, 1 s en haut, descente 1,5 s (« redescends lentement »).
		const k = upHoldDown(p, 0.24, 0.28, 0.4);
		const arms: Bones = {
			// Bout des doigts posés sur le dossier de la chaise devant soi.
			upperarm_l: [-35, 0, 4],
			upperarm_r: [-35, 0, -4],
			lowerarm_l: [-10, 0, 0],
			lowerarm_r: [-10, 0, 0]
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
};

const equilibreUnipodal: ClipSpec = {
	slug: 'equilibre-unipodal',
	duration: 5,
	frame(p): FramePose {
		// Appui sur la jambe GAUCHE : le pied droit se lève, tenue, retour.
		const k = upHoldDown(p, 0.2, 0.55, 0.2);
		return {
			pelvis: [0.045 * smooth(2 * k), 0.95, 0],
			bones: {
				...ARMS_RELAXED,
				upperarm_l: [0, 0, 22], // main au-dessus du dossier, sans appui
				lowerarm_l: [-20, 0, 0],
				thigh_r: [-22 * k, 0, 0],
				calf_r: [75 * k, 0, 0],
				foot_r: [15 * k, 0, 0],
				calf_l: [4 * k, 0, 0], // genou d'appui légèrement déverrouillé
				spine_01: [0, 0, -2 * k]
			}
		};
	},
	ground: 'each',
	anchors: ['ball_l'],
	props: (at) => {
		const hand = at('hand_l');
		return [{ kind: 'chair', position: [hand.x + 0.24, 0, hand.z], yaw: 90, height: 0.45 }];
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

/** À quatre pattes : mains sous les épaules, genoux sous les hanches. */
const QUADRUPED: Bones = {
	upperarm_l: [-83, 0, 0],
	upperarm_r: [-83, 0, 0],
	// Coudes à peine fléchis (jamais verrouillés) : de la marge pour suivre le dos.
	lowerarm_l: [-10, 0, 0],
	lowerarm_r: [-10, 0, 0],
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
const QUAD_BODY = pitched(BODY.quadruped, -7);
const QUAD_PELVIS = [0.25, 0.55, 0] as const;

const quadrupedie: ClipSpec = {
	slug: 'quadrupedie-bras-jambe-opposes',
	duration: 7,
	frame(p): FramePose {
		// Bras gauche + jambe droite, puis bras droit + jambe gauche.
		const first = p < 0.5 ? upHoldDown(p / 0.5, 0.3, 0.3, 0.3) : 0;
		const second = p >= 0.5 ? upHoldDown((p - 0.5) / 0.5, 0.3, 0.3, 0.3) : 0;
		const arm = (k: number): Deg3 => [-83 - 90 * k, 0, 0];
		const thigh = (k: number): Deg3 => [-97 + 97 * k, 0, 0];
		const calf = (k: number): Deg3 => [97 - 97 * k, 0, 0];
		const hand = (k: number): Deg3 => [-90 + 90 * k, 0, 0];
		return {
			body: QUAD_BODY,
			pelvis: QUAD_PELVIS,
			bones: {
				...QUADRUPED,
				upperarm_l: arm(first),
				hand_l: hand(first),
				thigh_r: thigh(first),
				calf_r: calf(first),
				upperarm_r: arm(second),
				hand_r: hand(second),
				thigh_l: thigh(second),
				calf_l: calf(second),
				foot_l: [70 - 30 * second, 0, 0],
				foot_r: [70 - 30 * first, 0, 0]
			}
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
		const spine = 14 * round - 11 * hollow;
		return {
			// Le bassin bascule pour que les épaules restent au-dessus des mains.
			body: pitched(QUAD_BODY, -23 * round + 17 * hollow),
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
			lock: { foot_l: [0, 0, 0], foot_r: [0, 0, 0] }
		};
	},
	props: (at) => {
		const hand = at('hand_r');
		// Main en appui sur l'avant de l'assise.
		return [{ kind: 'chair', position: [hand.x, 0, hand.z + 0.14], yaw: 180, height: 0.45 }];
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
	etirementMollet
];
