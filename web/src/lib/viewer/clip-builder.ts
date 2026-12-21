/**
 * Fabrique de clips d'exercice À PARTIR DU CODE (sans Blender), sur le squelette de référence.
 *
 * Un clip est décrit par une fonction `frame(p)` (p = progression 0 → 1 dans la répétition)
 * qui donne la pose : rotations des os (degrés), orientation et position du bassin, et
 * éventuellement des pieds ou des mains « bloqués » au sol. Le constructeur :
 *
 * 1. pose le mannequin (cinématique directe) ;
 * 2. résout la cinématique inverse à 2 os (hanche-genou ou épaule-coude) pour garder un pied
 *    ou une main à la position qu'il avait au début de la répétition, plus un décalage
 *    éventuel (talon qui glisse…). Le pied / la main garde aussi son orientation : la plante
 *    reste à plat ;
 * 3. pose le corps au sol (le point le plus bas du mannequin touche y = 0), soit une fois
 *    pour toute la répétition, soit à chaque image (montée sur pointe : le corps monte) ;
 * 4. garde fixe la position horizontale d'os « ancres » (ex. l'avant du pied).
 *
 * Cinématique inverse en 3D (charnière au genou / au coude, plus petite rotation à la racine) :
 * un écart latéral du bassin est compensé.
 *
 * Sortie : un `AnimationClip` Three.js (rotation de chaque os + position de la racine) et la
 * liste des accessoires (chaise, tapis…) à exporter avec le clip.
 *
 * Repères : voir skeleton.ts (Y en haut, le personnage regarde +Z, sa gauche est en +X).
 * Conventions d'angles (os au repos = identité, membres vers -Y) :
 *   thigh +X = extension de hanche, −X = flexion ; +Z (gauche) = abduction
 *   calf +X = flexion du genou ; foot +X = flexion plantaire, −X = flexion dorsale
 *   spine/neck/head +X = flexion (vers l'avant) ; −X = extension
 *   upperarm −X = flexion d'épaule ; +Z (gauche) = abduction ; +Y (gauche, coude à 90°) =
 *   rotation externe ; lowerarm −X = flexion du coude ; hand −X = extension du poignet.
 */
import * as THREE from 'three';
import { createRigidMannequin } from './mannequin.ts';
import { BONES } from './skeleton.ts';
import type { QcNotes } from './qc/clip-qc.ts';

export type Deg3 = readonly [number, number, number];
export type V3 = readonly [number, number, number];

/** Extrémités que l'on peut bloquer, avec leur chaîne de 2 os et le sens de pliage. */
const CHAINS = {
	foot_l: { upper: 'thigh_l', lower: 'calf_l', bend: 1 },
	foot_r: { upper: 'thigh_r', lower: 'calf_r', bend: 1 },
	hand_l: { upper: 'upperarm_l', lower: 'lowerarm_l', bend: -1 },
	hand_r: { upper: 'upperarm_r', lower: 'lowerarm_r', bend: -1 }
} as const;
export type Effector = keyof typeof CHAINS;

export interface FramePose {
	/** Rotations des os (degrés, ordre XYZ). Les os absents restent au repos. */
	bones: Partial<Record<string, Deg3>>;
	/** Orientation du corps entier (racine). Par défaut : debout. */
	body?: THREE.Quaternion;
	/**
	 * Position voulue du bassin (monde, avant la mise au sol). Par défaut : debout.
	 * Écrite pour un corps « de référence » au bassin à `SPEC_PELVIS_Y` (0,95 m) : elle est
	 * mise à l'échelle du squelette réel (voir `bodyScale`).
	 */
	pelvis?: V3;
	/**
	 * Extrémités bloquées : décalage (monde, mètres) par rapport à leur position à p = 0.
	 * [0, 0, 0] = immobile. Doit valoir [0, 0, 0] à p = 0. Comme `pelvis`, écrit pour le corps
	 * de référence et multiplié par `bodyScale`.
	 */
	lock?: Partial<Record<Effector, V3>>;
	/**
	 * Extrémités bloquées dont l'orientation suit la pose au lieu de rester celle du départ
	 * (talon qui se décolle pendant une fente, pied qui se pose sur une marche…).
	 */
	free?: Effector[];
	/**
	 * Mains (ou pieds) qui VONT vers un os du corps, recalculé à chaque image après la mise au
	 * sol : main sur la cheville, doigts sur les orteils… `offset` : décalage monde (mètres)
	 * depuis cet os ; `weight` (0 → 1, 1 par défaut) : part du chemin parcouru depuis la pose en
	 * angles. Le coude garde le plan de la pose donnée ; l'orientation de la main aussi.
	 */
	reach?: Partial<Record<Effector, { bone: string; offset?: V3; weight?: number }>>;
}

export type PropKind =
	| 'chair'
	| 'mat'
	| 'towel'
	| 'band'
	| 'wall'
	| 'step'
	| 'dumbbell'
	| 'stick'
	| 'table'
	| 'incline'
	| 'bike';

export interface PropSpec {
	kind: PropKind;
	/** Position (monde, après mise au sol). */
	position: V3;
	/** Rotation autour de la verticale (degrés). */
	yaw?: number;
	/**
	 * Élastique : os auquel l'autre bout est accroché (la main) ; haltère : main qui le tient.
	 * Bâton : toujours de la main droite à la main gauche (pas de réglage).
	 */
	attach?: string;
	/**
	 * Élastique en boucle entre deux os (chevilles, genoux) : os qui porte l'autre bout, au lieu
	 * d'une attache fixe.
	 */
	from?: string;
	/** Chaise : hauteur de l'assise ; serviette : diamètre ; marche, table : hauteur (mètres). */
	height?: number;
}

export interface ClipSpec {
	slug: string;
	/** Durée d'une répétition (secondes). */
	duration: number;
	frame: (p: number) => FramePose;
	/** 'start' : le corps est posé au sol une fois (défaut) ; 'each' : à chaque image. */
	ground?: 'start' | 'each';
	/**
	 * Hauteur de l'appui le plus bas à l'instant p (défaut : 0, le sol). Sert quand le
	 * patient est debout sur une marche : le point le plus bas du corps est posé à cette
	 * hauteur (au départ, ou à chaque image avec `ground: 'each'`).
	 */
	floor?: (p: number) => number;
	/** Os dont la position horizontale reste celle de p = 0 (moyenne si plusieurs). */
	anchors?: string[];
	/** Accessoires, placés d'après la pose de départ (positions des os, monde). */
	props?: (start: BonePositions) => PropSpec[];
	/** Exceptions voulues pour le contrôle qualité (qc/clip-qc.ts), chacune avec sa raison. */
	qc?: QcNotes;
}

export type BonePositions = (bone: string) => THREE.Vector3;

export interface BuiltClip {
	clip: THREE.AnimationClip;
	props: PropSpec[];
	/** Positions (monde) de chaque os à chaque image : pour les tests. */
	samples: { time: number; positions: Map<string, THREE.Vector3>; minY: number }[];
}

export const CLIP_FPS = 30;
const PELVIS_REST = BONES.find((b) => b.name === 'pelvis')!.offset;
/**
 * Les positions de bassin des clips ont été écrites en mètres pour un premier squelette plus
 * grand (bassin à 0,95 m debout). Pour ne pas réécrire ~110 valeurs à chaque changement de
 * proportions, elles sont lues comme des proportions du corps : × (bassin réel / 0,95 m).
 * Idem pour les déplacements des mains et des pieds bloqués (`lock`). Le matériel (hauteur de
 * chaise, de marche) reste en vraies dimensions.
 */
export const SPEC_PELVIS_Y = 0.95;
export const bodyScale = PELVIS_REST[1] / SPEC_PELVIS_Y;
const deg = THREE.MathUtils.degToRad;

/** Quaternion d'un repère : où vont les axes X, Y, Z du corps (vecteurs unitaires, monde). */
export function bodyBasis(x: V3, y: V3, z: V3): THREE.Quaternion {
	const m = new THREE.Matrix4().makeBasis(
		new THREE.Vector3(...x),
		new THREE.Vector3(...y),
		new THREE.Vector3(...z)
	);
	return new THREE.Quaternion().setFromRotationMatrix(m);
}

/** Orientations de base du corps (la gauche du patient côté caméra de face quand c'est utile). */
export const BODY = {
	standing: new THREE.Quaternion(),
	/** Sur le dos, tête vers +X, visage vers le haut, côté gauche vers la caméra (+Z). */
	supine: bodyBasis([0, 0, 1], [1, 0, 0], [0, 1, 0]),
	/** Couché sur le côté DROIT (gauche en haut), tête vers −X, visage vers la caméra. */
	sideLying: bodyBasis([0, 1, 0], [-1, 0, 0], [0, 0, 1]),
	/** À quatre pattes, tête vers −X, ventre vers le sol, côté gauche vers la caméra. */
	quadruped: bodyBasis([0, 0, 1], [-1, 0, 0], [0, -1, 0])
} as const;

/** Rotation supplémentaire du corps autour de son propre axe X (flexion du tronc entier). */
export function pitched(base: THREE.Quaternion, degrees: number): THREE.Quaternion {
	return base.clone().multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_X, deg(degrees)));
}
const AXIS_X = new THREE.Vector3(1, 0, 0);

// ---------------------------------------------------------------------------------------------
// Profils de progression (toujours 0 au début et à la fin : la boucle est continue)
// ---------------------------------------------------------------------------------------------

export const smooth = (x: number): number => {
	const t = Math.min(Math.max(x, 0), 1);
	return t * t * (3 - 2 * t);
};

/**
 * Aller (0 → 1), tenue, retour (1 → 0), repos. Fractions de la durée :
 * `rise` pour l'aller, `hold` pour la tenue ; le retour prend `fall` (défaut : comme l'aller),
 * le reste est un temps de repos en position de départ.
 */
export function upHoldDown(p: number, rise: number, hold: number, fall = rise): number {
	if (p < rise) return smooth(p / rise);
	if (p < rise + hold) return 1;
	return smooth(1 - (p - rise - hold) / fall);
}

/** Interpolation linéaire entre deux triplets. */
export function mix(a: Deg3, b: Deg3, k: number): Deg3 {
	return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

/** Mélange de deux poses d'os (même liste d'os conseillée). */
export function mixBones(
	a: Partial<Record<string, Deg3>>,
	b: Partial<Record<string, Deg3>>,
	k: number
): Partial<Record<string, Deg3>> {
	const out: Partial<Record<string, Deg3>> = {};
	for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
		out[name] = mix(a[name] ?? [0, 0, 0], b[name] ?? [0, 0, 0], k);
	}
	return out;
}

// ---------------------------------------------------------------------------------------------
// Construction
// ---------------------------------------------------------------------------------------------

interface Rig {
	root: THREE.Bone;
	bones: Map<string, THREE.Bone>;
	model: THREE.Object3D;
}

function createRig(): Rig {
	const material = new THREE.MeshBasicMaterial();
	const { object, bones } = createRigidMannequin(material);
	return { root: bones.get('root')!, bones, model: object };
}

function applyPose(rig: Rig, pose: FramePose): void {
	const e = new THREE.Euler();
	for (const [name, bone] of rig.bones) {
		const r = pose.bones[name];
		bone.quaternion.setFromEuler(r ? e.set(deg(r[0]), deg(r[1]), deg(r[2])) : e.set(0, 0, 0));
	}
	const body = pose.body ?? BODY.standing;
	rig.root.quaternion.copy(body);
	// Racine placée pour que le bassin soit à la position demandée.
	const pelvis = pose.pelvis
		? new THREE.Vector3(...pose.pelvis).multiplyScalar(bodyScale)
		: new THREE.Vector3(...PELVIS_REST);
	const offset = new THREE.Vector3(...PELVIS_REST).applyQuaternion(body);
	rig.root.position.copy(pelvis.sub(offset));
	rig.model.updateMatrixWorld(true);
}

function worldPos(rig: Rig, bone: string): THREE.Vector3 {
	return rig.bones.get(bone)!.getWorldPosition(new THREE.Vector3());
}

function worldQuat(rig: Rig, bone: string): THREE.Quaternion {
	return rig.bones.get(bone)!.getWorldQuaternion(new THREE.Quaternion());
}

/**
 * Cinématique inverse à 2 os, en 3D : place l'extrémité `effector` sur `target` (monde).
 * 1. L'os du bas (genou, coude) plie autour de son axe X, d'après la distance racine → cible
 *    (loi des cosinus) : c'est une charnière, comme l'articulation ;
 * 2. l'os du haut tourne du plus petit angle qui amène l'extrémité sur la cible : son
 *    orientation de départ (celle de la pose) est gardée autant que possible, y compris un
 *    écart latéral (bassin qui se décale, main posée sur un dossier à côté de soi).
 * Version d'avant le 18/12/2026 (C2) : dans le plan sagittal seulement, d'où des appuis qui
 * glissaient dès que le corps se décalait de côté.
 */
function solveTwoBone(rig: Rig, effector: Effector, target: THREE.Vector3): void {
	const chain = CHAINS[effector];
	const upper = rig.bones.get(chain.upper)!;
	const lower = rig.bones.get(chain.lower)!;
	const end = rig.bones.get(effector)!;
	const l1 = lower.position.length();
	const l2 = end.position.length();

	const root = upper.getWorldPosition(new THREE.Vector3());
	const reach = THREE.MathUtils.clamp(
		target.distanceTo(root),
		Math.abs(l1 - l2) + 1e-4,
		l1 + l2 - 1e-4
	);
	// 1. Angle « plié » entre les deux os (0 = tendu), signé selon l'articulation.
	const cosInner = (l1 * l1 + l2 * l2 - reach * reach) / (2 * l1 * l2);
	const bendAngle = chain.bend * (Math.PI - Math.acos(THREE.MathUtils.clamp(cosInner, -1, 1)));
	lower.quaternion.setFromAxisAngle(AXIS_X, bendAngle);
	rig.model.updateMatrixWorld(true);
	// 2. Plus petite rotation de l'os du haut (dans le repère monde) vers la cible.
	const now = end.getWorldPosition(new THREE.Vector3()).sub(root).normalize();
	const goal = target.clone().sub(root).normalize();
	const swing = new THREE.Quaternion().setFromUnitVectors(now, goal);
	const parentQuat = upper.parent!.getWorldQuaternion(new THREE.Quaternion());
	const upperWorld = upper.getWorldQuaternion(new THREE.Quaternion());
	upper.quaternion.copy(parentQuat.invert().multiply(swing.multiply(upperWorld)));
	rig.model.updateMatrixWorld(true);
}

/** Point le plus bas du mannequin (sommets réels des pièces, pas leurs boîtes). */
function lowestPoint(rig: Rig): number {
	return new THREE.Box3().setFromObject(rig.model, true).min.y;
}

function track(rig: Rig): Map<string, THREE.Vector3> {
	return new Map([...rig.bones.keys()].map((name) => [name, worldPos(rig, name)]));
}

export function buildClip(spec: ClipSpec): BuiltClip {
	const rig = createRig();
	const frames = Math.round(spec.duration * CLIP_FPS);
	const times = Array.from({ length: frames + 1 }, (_, i) => i / CLIP_FPS);

	// Pose de départ : positions et orientations des extrémités bloquées, sol, ancres.
	const start = spec.frame(0);
	for (const [name, offset] of Object.entries(start.lock ?? {})) {
		if (offset.some((v) => Math.abs(v) > 1e-9)) {
			throw new Error(`${spec.slug} : ${name} doit avoir un décalage nul au départ`);
		}
	}
	applyPose(rig, start);
	const floor = spec.floor ?? (() => 0);
	const groundStart = floor(0) - lowestPoint(rig);
	rig.root.position.y += groundStart;
	rig.model.updateMatrixWorld(true);
	const lockStart = new Map<string, { pos: THREE.Vector3; quat: THREE.Quaternion }>();
	for (const name of Object.keys(CHAINS)) {
		lockStart.set(name, { pos: worldPos(rig, name), quat: worldQuat(rig, name) });
	}
	const anchorPoint = (r: Rig) => {
		const sum = new THREE.Vector3();
		for (const a of spec.anchors ?? []) sum.add(worldPos(r, a));
		return sum.multiplyScalar(1 / Math.max(spec.anchors?.length ?? 1, 1));
	};
	const anchorStart = anchorPoint(rig);

	const rootPos: number[] = [];
	const rotations = new Map<string, number[]>();
	const samples: BuiltClip['samples'] = [];

	for (const time of times) {
		// Dernière image = première : boucle sans saut, même si la durée n'est pas « ronde ».
		const p = time >= spec.duration - 1e-9 ? 0 : time / spec.duration;
		const pose = spec.frame(p);
		applyPose(rig, pose);
		// 1. Hauteur fixée au départ (le corps entier, extrémités bloquées comprises).
		if (spec.ground !== 'each') rig.root.position.y += groundStart;
		// 2. Ancres horizontales (avant le blocage : les extrémités se placent ensuite).
		if (spec.anchors?.length) {
			rig.model.updateMatrixWorld(true);
			const shift = anchorStart.clone().sub(anchorPoint(rig));
			rig.root.position.x += shift.x;
			rig.root.position.z += shift.z;
		}
		rig.model.updateMatrixWorld(true);

		// 3. Blocage des extrémités (position + orientation de la plante / de la paume).
		const applyLocks = () => {
			for (const [name, offset] of Object.entries(pose.lock ?? {}) as [Effector, V3][]) {
				const ref = lockStart.get(name)!;
				const goal = ref.pos.clone().add(new THREE.Vector3(...offset).multiplyScalar(bodyScale));
				// Le calcul est exact dans le plan du membre ; les petits décalages hors du plan
				// (avant-bras décalé de 2 cm…) sont rattrapés en visant un peu à côté, 3 fois.
				const aim = goal.clone();
				for (let i = 0; i < 4; i++) {
					solveTwoBone(rig, name, aim);
					aim.add(goal.clone().sub(worldPos(rig, name)));
				}
				if (pose.free?.includes(name)) continue;
				const end = rig.bones.get(name)!;
				const parentQuat = end.parent!.getWorldQuaternion(new THREE.Quaternion());
				end.quaternion.copy(parentQuat.invert().multiply(ref.quat));
				rig.model.updateMatrixWorld(true);
			}
		};
		applyLocks();

		// 4. Au sol à chaque image (le corps monte et descend : montée sur pointe…).
		if (spec.ground === 'each') {
			rig.root.position.y += floor(p) - lowestPoint(rig);
			// Les ancres ne bougent pas en hauteur ; on recale l'horizontale après coup.
			if (spec.anchors?.length) {
				rig.model.updateMatrixWorld(true);
				const shift = anchorStart.clone().sub(anchorPoint(rig));
				rig.root.position.x += shift.x;
				rig.root.position.z += shift.z;
			}
			// La mise au sol a déplacé tout le corps (montée sur la pointe des pieds…) : les
			// extrémités bloquées (mains sur le dossier) sont replacées sur leur appui (C9, repris
			// de la branche c2-defauts-graves).
			rig.model.updateMatrixWorld(true);
			applyLocks();
		}
		rig.model.updateMatrixWorld(true);

		// 5. Extrémités qui vont vers un os du corps (main sur la cheville…).
		for (const [name, goalSpec] of Object.entries(pose.reach ?? {}) as [
			Effector,
			{ bone: string; offset?: V3; weight?: number }
		][]) {
			// `weight` (0 → 1) : la main part de sa pose en angles et rejoint l'os peu à peu.
			const goal = worldPos(rig, name).lerp(
				worldPos(rig, goalSpec.bone).add(
					new THREE.Vector3(...(goalSpec.offset ?? [0, 0, 0])).multiplyScalar(bodyScale)
				),
				THREE.MathUtils.clamp(goalSpec.weight ?? 1, 0, 1)
			);
			const aim = goal.clone();
			for (let i = 0; i < 4; i++) {
				solveTwoBone(rig, name, aim);
				aim.add(goal.clone().sub(worldPos(rig, name)));
			}
			rig.model.updateMatrixWorld(true);
		}

		rootPos.push(...rig.root.position.toArray());
		for (const [name, bone] of rig.bones) {
			if (name === 'root') continue;
			const values = rotations.get(name) ?? [];
			values.push(...bone.quaternion.toArray());
			rotations.set(name, values);
		}
		const values = rotations.get('root') ?? [];
		values.push(...rig.root.quaternion.toArray());
		rotations.set('root', values);
		samples.push({ time, positions: track(rig), minY: lowestPoint(rig) });
	}

	const tracks: THREE.KeyframeTrack[] = [
		new THREE.VectorKeyframeTrack('root.position', times, rootPos)
	];
	for (const [name, values] of rotations) {
		// Os jamais tournés : inutile de les écrire (fichier plus léger).
		if (values.every((v, i) => (i % 4 === 3 ? Math.abs(v - 1) < 1e-6 : Math.abs(v) < 1e-6))) {
			continue;
		}
		tracks.push(new THREE.QuaternionKeyframeTrack(`${name}.quaternion`, times, values));
	}
	const clip = new THREE.AnimationClip(spec.slug, spec.duration, tracks);

	// Accessoires : d'après la pose de départ, une fois le corps posé au sol.
	const first = samples[0].positions;
	const props = spec.props?.((bone) => first.get(bone)!.clone()) ?? [];
	return { clip, props, samples };
}
