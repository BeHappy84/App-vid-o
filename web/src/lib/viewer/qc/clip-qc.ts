/**
 * Contrôle qualité des clips d'exercice, image par image.
 *
 * Il lit un `AnimationClip` (fabriqué par le code ou chargé d'un .glb fait dans Blender) et la
 * liste de ses accessoires, pose le mannequin de référence à chaque image et mesure :
 *
 * 1. pénétration du sol et du matériel (chaise, tapis, table, mur, marche, serviette) ;
 * 2. glissement des appuis (un point du corps qui touche le sol ou un accessoire et qui se
 *    déplace pendant le contact : « footskate », Kovar et al. 2002) ;
 * 3. amplitudes articulaires comparées aux bornes normales sourcées (joint-limits.ts),
 *    y compris hyperextension du genou et du coude, torsion du genou, rotation du tronc ;
 * 4. interpénétration de deux parties du corps (main dans la cuisse, avant-bras dans le thorax) ;
 * 5. sauts et à-coups : vitesse et accélération angulaires de chaque os, vitesse du bassin ;
 * 6. boucle : la dernière image reprend la première, sans cassure de vitesse ;
 * 7. côté animé : un exercice d'un seul côté est animé à GAUCHE (le lecteur fait le miroir).
 *
 * Seuils : voir `QC_THRESHOLDS` (chacun est justifié). Gravité : « grave » = défaut visible ou
 * faux pour un kiné, à corriger ; « modéré » = visible de près, à corriger si possible.
 * Le module ne modifie rien : il mesure et rapporte.
 */
import * as THREE from 'three';
import type { PropSpec } from '../clip-builder.ts';
import { createBones, createParts, type PartShape } from '../mannequin.ts';
import { createPropMesh, HELD_PROPS, type PropMaterials } from '../props.ts';
import { BONES } from '../skeleton.ts';
import { anatomicalAngles } from './joint-angles.ts';
import { JOINT_LIMITS, limitFor, ROM_MARGIN } from './joint-limits.ts';

export type Severity = 'grave' | 'modéré';

export type CheckId =
	| 'sol'
	| 'materiel'
	| 'glissement'
	| 'amplitude'
	| 'interpenetration'
	| 'a-coup'
	| 'boucle'
	| 'cote'
	| 'flotte'
	| 'parasite';

export interface Defect {
	check: CheckId;
	severity: Severity;
	/** Ce qui est en cause (os, accessoire, mouvement). */
	subject: string;
	/** Valeur mesurée et seuil, dans l'unité du contrôle. */
	value: number;
	limit: number;
	unit: 'cm' | '°' | '°/s' | '°/s²' | 'm/s' | '';
	/** Instant du pire cas (secondes). */
	time: number;
	message: string;
}

/**
 * Seuils (justification) :
 * - pénétration et interpénétration : 1,5 cm = environ 5 pixels pour un mannequin de 1,70 m
 *   dans un lecteur de 600 px de haut (à peine visible, et compatible avec l'écrasement des
 *   tissus mous en appui) ; 3 cm = nettement visible ;
 * - glissement : un appui censé être fixe ne doit pas bouger (Kovar 2002) ; 1 cm = marge de la
 *   bande de contact, 3 cm = visible ;
 * - amplitude : borne normale (modéré) ; borne + 5° (marge de mesure goniométrique) = grave ;
 * - vitesse angulaire : 400 °/s au-delà de ce que montre un geste de rééducation lent et contrôlé
 *   (ordre de grandeur : un genou qui passe de 90° à 0° en 0,5 s = 180 °/s) ; 600 °/s = saut ;
 * - accélération angulaire : 6 000 °/s² modéré, 12 000 °/s² grave (à 30 images/s, un
 *   changement de vitesse de 200 à 400 °/s d'une image à l'autre : un à-coup visible) ;
 * - vitesse du bassin : 1,5 m/s (se lever d'une chaise : moins de 1 m/s) ; 3 m/s = saut ;
 * - boucle : 1 mm et 0,5° d'écart entre la première et la dernière image.
 */
export const QC_THRESHOLDS = {
	contactBand: 0.01,
	penetration: { moderate: 0.015, severe: 0.03 },
	selfPenetration: { moderate: 0.015, severe: 0.03 },
	slide: { moderate: 0.01, severe: 0.03 },
	angularVelocity: { moderate: 400, severe: 600 },
	angularAcceleration: { moderate: 6000, severe: 12000 },
	pelvisSpeed: { moderate: 1.5, severe: 3 },
	loop: { distance: 0.001, angle: 0.5 },
	/**
	 * Corps qui flotte (C6) : écart entre un os qui doit toucher et son appui (sol, matériel ou
	 * corps), au-delà de la bande de contact. Mêmes valeurs que la pénétration : 1,5 cm = à peine
	 * visible, 3 cm = nettement visible (la revue de C2 a trouvé 6 cm et 21 cm).
	 */
	floating: { moderate: 0.015, severe: 0.03 },
	/** Côté : un côté est « actif » s'il bouge 2 fois plus que l'autre et d'au moins 20°. */
	side: { ratio: 2, minExcursion: 20 }
} as const;

/** Exceptions déclarées par le clip, chacune avec sa raison (affichée dans le rapport). */
export interface QcNotes {
	/** Os dont le glissement au contact est voulu (talon qui glisse, mains au mur…). */
	slides?: { bones: string[]; reason: string }[];
	/** Le côté droit bouge plus que le gauche, et c'est voulu (appui unipodal gauche…). */
	rightSideMoves?: string;
	/**
	 * Mouvements amenés PASSIVEMENT par l'exercice (ex. extension du dos poussée par les bras,
	 * dos détendu) : bornes passives (borne active + 20°) pour ces mouvements seulement.
	 * Clés de `JOINT_LIMITS` (ex. `trunk.extension`). Toujours avec la raison (fiche).
	 */
	passive?: { motions: string[]; reason: string };
	/**
	 * Os qui doivent TOUCHER pendant tout le clip (C6, corps qui flotte) : chaque os de la liste,
	 * à chaque image, à moins de la bande de contact de son appui — `support` = sol ou matériel,
	 * `body` = une autre partie du corps (mains posées sur le ventre…).
	 */
	contacts?: {
		bones: string[];
		on: 'support' | 'body';
		/** `body` : parties du corps visées (ex. le ventre) ; par défaut, toute partie éloignée. */
		targets?: string[];
		reason: string;
	}[];
	/**
	 * Os dont l'articulation (origine de l'os) doit rester presque IMMOBILE pendant tout le clip
	 * (C6, geste parasite : genou qui part en avant pendant un talon-fesse…). `tolerance` en m :
	 * au-delà = modéré, au-delà du double = grave.
	 */
	still?: { bones: string[]; tolerance: number; reason: string }[];
}

export interface QcInput {
	slug: string;
	clip: THREE.AnimationClip;
	props: readonly PropSpec[];
	notes?: QcNotes;
	/**
	 * Exercice d'étirement : les articulations étirées sont amenées en fin d'amplitude PASSIVE
	 * (bornes « passives », voir joint-limits.ts).
	 */
	stretch?: boolean;
	/** Images par seconde de l'échantillonnage (30 par défaut, celui des clips du code). */
	fps?: number;
}

export interface QcMetrics {
	maxPenetration: number;
	maxPropPenetration: number;
	maxSlide: number;
	maxSelfPenetration: number;
	maxAngularVelocity: number;
	maxAngularAcceleration: number;
	leftActivity: number;
	rightActivity: number;
}

export interface QcReport {
	slug: string;
	duration: number;
	frames: number;
	defects: Defect[];
	/** Exceptions déclarées (et leur raison), à relire par le kiné avec le rapport. */
	exceptions: string[];
	metrics: QcMetrics;
}

// ---------------------------------------------------------------------------------------------
// Pose du mannequin à partir des pistes
// ---------------------------------------------------------------------------------------------

interface Sampler {
	bones: Map<string, THREE.Bone>;
	root: THREE.Bone;
	apply(time: number): void;
}

function createSampler(clip: THREE.AnimationClip): Sampler {
	const bones = createBones();
	const root = bones.get('root')!;
	const holder = new THREE.Group();
	holder.add(root);
	const tracks = clip.tracks.flatMap((track) => {
		const dot = track.name.lastIndexOf('.');
		const bone = bones.get(track.name.slice(0, dot));
		const property = track.name.slice(dot + 1);
		if (!bone || (property !== 'quaternion' && property !== 'position')) return [];
		// `createInterpolant` existe sur toutes les pistes (posée par le constructeur), mais les
		// types de Three.js ne la déclarent pas.
		const interpolant = (
			track as unknown as { createInterpolant(): THREE.Interpolant }
		).createInterpolant();
		return [{ bone, property, interpolant }];
	});
	return {
		bones,
		root,
		apply(time) {
			for (const def of BONES) {
				const b = bones.get(def.name)!;
				b.position.set(...def.offset);
				b.quaternion.identity();
			}
			for (const t of tracks) {
				const v = t.interpolant.evaluate(time);
				if (t.property === 'quaternion') t.bone.quaternion.fromArray(v).normalize();
				else t.bone.position.fromArray(v);
			}
			holder.updateMatrixWorld(true);
		}
	};
}

// ---------------------------------------------------------------------------------------------
// Formes : sommets du corps, formes analytiques, accessoires
// ---------------------------------------------------------------------------------------------

interface BodyPart {
	bone: string;
	/** Points de mesure à la surface, dans le repère de l'os. */
	local: Float32Array;
	shape: PartShape;
	/** Repère de la forme dans l'os : centre, rotation inverse, rayon de la sphère englobante. */
	center: THREE.Vector3;
	inverse: THREE.Quaternion;
	halfLength: number;
	bound: number;
}

/**
 * Points de mesure à la surface d'une forme (repère de l'os), espacés d'au plus ~1,5 cm : assez
 * serrés pour qu'aucune planche de matériel (assise de 3,5 cm) ne passe entre deux points.
 * Les sommets des maillages ne suffisent pas : le cylindre d'une capsule n'a de sommets qu'à
 * ses deux bouts.
 */
function shapePoints(s: PartShape): Float32Array {
	const out: number[] = [];
	const STEP = 0.015;
	const ring = 18;
	if (s.kind === 'ball') {
		const n = Math.max(24, Math.ceil((4 * Math.PI * s.radius ** 2) / STEP ** 2));
		for (let i = 0; i < n; i++) {
			// Points de Fibonacci sur la sphère.
			const y = 1 - (2 * (i + 0.5)) / n;
			const r = Math.sqrt(1 - y * y);
			const t = i * Math.PI * (3 - Math.sqrt(5));
			out.push(
				s.center[0] + s.radius * s.scale[0] * r * Math.cos(t),
				s.center[1] + s.radius * s.scale[1] * y,
				s.center[2] + s.radius * s.scale[2] * r * Math.sin(t)
			);
		}
		return new Float32Array(out);
	}
	const a = new THREE.Vector3(...s.from);
	const b = new THREE.Vector3(...s.to);
	const axis = b.clone().sub(a);
	const length = axis.length();
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
	const mid = a.clone().add(b).multiplyScalar(0.5);
	const half = Math.max((length - 2 * s.radius) / 2, 0.0005);
	const p = new THREE.Vector3();
	const emit = (x: number, y: number, z: number) => {
		p.set(x * s.sx, y, z * s.sz)
			.applyQuaternion(q)
			.add(mid);
		out.push(p.x, p.y, p.z);
	};
	// Cylindre : anneaux tous les 1,5 cm.
	const rings = Math.max(2, Math.ceil((2 * half) / STEP) + 1);
	for (let i = 0; i < rings; i++) {
		const y = -half + (2 * half * i) / (rings - 1);
		for (let j = 0; j < ring; j++) {
			const t = (2 * Math.PI * j) / ring;
			emit(s.radius * Math.cos(t), y, s.radius * Math.sin(t));
		}
	}
	// Calottes : demi-sphères aux deux bouts.
	for (const sign of [-1, 1]) {
		for (let k = 1; k <= 4; k++) {
			const phi = (k / 4) * (Math.PI / 2);
			const r = s.radius * Math.cos(phi);
			const y = sign * (half + s.radius * Math.sin(phi));
			const n = k === 4 ? 1 : ring;
			for (let j = 0; j < n; j++) {
				const t = (2 * Math.PI * j) / ring;
				emit(r * Math.cos(t), y, r * Math.sin(t));
			}
		}
	}
	return new Float32Array(out);
}

function bodyParts(): BodyPart[] {
	return createParts().map((part) => {
		part.geometry.dispose();
		const s = part.shape;
		const local = shapePoints(s);
		if (s.kind === 'capsule') {
			const a = new THREE.Vector3(...s.from);
			const b = new THREE.Vector3(...s.to);
			const axis = b.clone().sub(a);
			const length = axis.length();
			const q = new THREE.Quaternion().setFromUnitVectors(
				new THREE.Vector3(0, 1, 0),
				axis.normalize()
			);
			return {
				bone: part.bone,
				local,
				shape: s,
				center: a.clone().add(b).multiplyScalar(0.5),
				inverse: q.invert(),
				halfLength: Math.max((length - 2 * s.radius) / 2, 0.0005),
				bound: length / 2 + s.radius * Math.max(s.sx, s.sz, 1)
			};
		}
		return {
			bone: part.bone,
			local,
			shape: s,
			center: new THREE.Vector3(...s.center),
			inverse: new THREE.Quaternion(),
			halfLength: 0,
			bound: s.radius * Math.max(...s.scale)
		};
	});
}

/** Profondeur (m) d'un point exprimé dans le repère de l'os de la forme (> 0 = dedans). */
function depthInShape(part: BodyPart, p: THREE.Vector3): number {
	const q = p.clone().sub(part.center).applyQuaternion(part.inverse);
	const s = part.shape;
	if (s.kind === 'capsule') {
		const x = q.x / s.sx;
		const z = q.z / s.sz;
		const dy = Math.max(Math.abs(q.y) - part.halfLength, 0);
		return (s.radius - Math.hypot(x, dy, z)) * Math.min(s.sx, s.sz, 1);
	}
	const v = new THREE.Vector3(q.x / s.scale[0], q.y / s.scale[1], q.z / s.scale[2]);
	return (s.radius - v.length()) * Math.min(...s.scale);
}

interface Collider {
	label: string;
	kind: 'box' | 'cylinder';
	inverse: THREE.Matrix4;
	half: THREE.Vector3; // boîte : demi-dimensions ; cylindre : (rayon, demi-hauteur, —)
	bound: THREE.Box3;
	/** Points de surface (monde), tous les 2 cm : pour mesurer le matériel DANS le corps. */
	points: THREE.Vector3[];
}

/** Points de surface d'une boîte ou d'un cylindre (repère du maillage), tous les ~2 cm. */
function colliderPoints(kind: Collider['kind'], half: THREE.Vector3): THREE.Vector3[] {
	const STEP = 0.02;
	const pts: THREE.Vector3[] = [];
	const n = (len: number) => Math.max(1, Math.ceil((2 * len) / STEP));
	const lin = (h: number, k: number, count: number) => -h + (2 * h * k) / count;
	if (kind === 'box') {
		const [hx, hy, hz] = half.toArray();
		const [nx, ny, nz] = [n(hx), n(hy), n(hz)];
		for (let i = 0; i <= nx; i++)
			for (let j = 0; j <= ny; j++)
				for (let k = 0; k <= nz; k++) {
					const onFace = i === 0 || i === nx || j === 0 || j === ny || k === 0 || k === nz;
					if (onFace) pts.push(new THREE.Vector3(lin(hx, i, nx), lin(hy, j, ny), lin(hz, k, nz)));
				}
		return pts;
	}
	const r = half.x;
	const around = Math.max(8, Math.ceil((2 * Math.PI * r) / STEP));
	const ny = n(half.y);
	for (let j = 0; j <= ny; j++)
		for (let a = 0; a < around; a++) {
			const t = (2 * Math.PI * a) / around;
			pts.push(new THREE.Vector3(r * Math.cos(t), lin(half.y, j, ny), r * Math.sin(t)));
		}
	return pts;
}

const PROP_LABEL: Record<string, string> = {
	chair: 'chaise',
	mat: 'tapis',
	towel: 'serviette',
	wall: 'mur',
	step: 'marche',
	table: 'table',
	incline: 'plan incliné',
	bike: 'vélo'
};

/** Formes pleines du matériel posé (pas l'élastique, l'haltère ni le bâton, tenus en main). */
export function propColliders(props: readonly PropSpec[]): Collider[] {
	const material = new THREE.MeshBasicMaterial();
	const mats: PropMaterials = { accent: material, soft: material, glass: material };
	const out: Collider[] = [];
	for (const spec of props) {
		if (HELD_PROPS.includes(spec.kind) || spec.kind === 'band' || spec.kind === 'stick') continue;
		const node = new THREE.Group();
		node.position.set(...spec.position);
		node.rotation.y = THREE.MathUtils.degToRad(spec.yaw ?? 0);
		node.add(createPropMesh({ kind: spec.kind, height: spec.height }, mats));
		node.updateMatrixWorld(true);
		node.traverse((o) => {
			if (!(o instanceof THREE.Mesh)) return;
			const g = o.geometry;
			let half: THREE.Vector3 | null = null;
			let kind: Collider['kind'] = 'box';
			if (g instanceof THREE.BoxGeometry) {
				const { width, height, depth } = g.parameters;
				half = new THREE.Vector3(width / 2, height / 2, depth / 2);
			} else if (g instanceof THREE.CylinderGeometry) {
				kind = 'cylinder';
				half = new THREE.Vector3(g.parameters.radiusTop, g.parameters.height / 2, 0);
			}
			if (!half) return;
			g.computeBoundingBox();
			out.push({
				label: PROP_LABEL[spec.kind] ?? spec.kind,
				kind,
				inverse: o.matrixWorld.clone().invert(),
				half,
				bound: g.boundingBox!.clone().applyMatrix4(o.matrixWorld),
				points: colliderPoints(kind, half).map((pt) => pt.applyMatrix4(o.matrixWorld))
			});
			g.dispose();
		});
	}
	return out;
}

/** Profondeur dans un accessoire (> 0 dedans) et distance à sa surface (> 0 dehors). */
function colliderDepth(c: Collider, world: THREE.Vector3, tmp: THREE.Vector3): number {
	const q = tmp.copy(world).applyMatrix4(c.inverse);
	if (c.kind === 'box') {
		const dx = Math.abs(q.x) - c.half.x;
		const dy = Math.abs(q.y) - c.half.y;
		const dz = Math.abs(q.z) - c.half.z;
		if (dx < 0 && dy < 0 && dz < 0) return -Math.max(dx, dy, dz);
		return -Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0));
	}
	const dr = Math.hypot(q.x, q.z) - c.half.x;
	const dy = Math.abs(q.y) - c.half.y;
	if (dr < 0 && dy < 0) return -Math.max(dr, dy);
	return -Math.hypot(Math.max(dr, 0), Math.max(dy, 0));
}

// ---------------------------------------------------------------------------------------------
// Analyse
// ---------------------------------------------------------------------------------------------

/**
 * Os voisins (même os, parent, grand-parent) : leurs pièces se touchent par construction (la
 * boule de l'épaule dans le thorax…). Les autres paires sont comparées à leur recouvrement au
 * repos (voir `restOverlap`).
 */
const PARENT = new Map(BONES.map((d) => [d.name, d.parent]));
function nearInHierarchy(a: string, b: string): boolean {
	const up = (x: string) => [x, PARENT.get(x) ?? null, PARENT.get(PARENT.get(x) ?? '') ?? null];
	return up(a).includes(b) || up(b).includes(a);
}

/** Profondeur maximale des sommets de la pièce `a` dans la forme `b` (repères monde donnés). */
function pairDepth(
	a: BodyPart,
	aMatrix: THREE.Matrix4,
	b: BodyPart,
	bInverse: THREE.Matrix4,
	tmp: THREE.Vector3
): number {
	let depth = 0;
	for (let k = 0; k < a.local.length; k += 3) {
		tmp
			.set(a.local[k], a.local[k + 1], a.local[k + 2])
			.applyMatrix4(aMatrix)
			.applyMatrix4(bInverse);
		const d = depthInShape(b, tmp);
		if (d > depth) depth = d;
	}
	return depth;
}

/** Distance (m) d'un point au sol ou au matériel le plus proche (0 = au contact ou dedans). */
function supportGap(v: THREE.Vector3, colliders: readonly Collider[], tmp: THREE.Vector3): number {
	let gap = Math.max(v.y, 0);
	for (const c of colliders) {
		if (c.bound.distanceToPoint(v) >= gap) continue;
		gap = Math.min(gap, Math.max(-colliderDepth(c, v, tmp), 0));
	}
	return gap;
}

/**
 * Distance (m, approchée) d'un point de l'os `bone` à la surface d'une AUTRE partie du corps
 * éloignée dans la hiérarchie (une main posée sur le ventre ; pas l'avant-bras de cette main).
 */
function bodyGap(
	v: THREE.Vector3,
	bone: string,
	parts: readonly BodyPart[],
	centers: readonly THREE.Vector3[],
	inverses: readonly THREE.Matrix4[],
	tmp: THREE.Vector3,
	targets?: readonly string[]
): number {
	let gap = Infinity;
	parts.forEach((part, pi) => {
		if (part.bone === bone || nearInHierarchy(part.bone, bone)) return;
		if (targets && !targets.includes(part.bone)) return;
		if (centers[pi].distanceTo(v) - part.bound >= gap) return;
		gap = Math.min(gap, Math.max(-depthInShape(part, tmp.copy(v).applyMatrix4(inverses[pi])), 0));
	});
	return gap;
}

const sevOf = (value: number, t: { moderate: number; severe: number }): Severity | null =>
	value > t.severe ? 'grave' : value > t.moderate ? 'modéré' : null;

const cm = (m: number) => Math.round(m * 1000) / 10;

/** Contrôle complet d'un clip. */
export function checkClip(input: QcInput): QcReport {
	const fps = input.fps ?? 30;
	const T = QC_THRESHOLDS;
	const duration = input.clip.duration;
	const frames = Math.max(Math.round(duration * fps), 1);
	const times = Array.from({ length: frames + 1 }, (_, i) => (i / frames) * duration);
	const sampler = createSampler(input.clip);
	const parts = bodyParts();
	const colliders = propColliders(input.props);
	const defects: Defect[] = [];
	const add = (d: Defect) => defects.push(d);

	const declaredSlides = new Set((input.notes?.slides ?? []).flatMap((s) => s.bones));
	const contactNotes = input.notes?.contacts ?? [];
	const stillNotes = input.notes?.still ?? [];
	for (const bone of [
		...[...contactNotes, ...stillNotes].flatMap((n) => n.bones),
		...contactNotes.flatMap((n) => n.targets ?? [])
	])
		if (!sampler.bones.has(bone))
			throw new Error(`${input.slug} : os inconnu dans spec.qc : ${bone}`);
	const stillStart = new Map<string, THREE.Vector3>();

	// Paires de pièces à tester (os éloignés dans la hiérarchie), avec leur recouvrement au
	// repos (debout, bras le long du corps) : seul l'excédent compte.
	const pairs: [number, number, number][] = [];
	{
		const rest = createSampler(new THREE.AnimationClip('repos', 1, []));
		rest.apply(0);
		const tmpRest = new THREE.Vector3();
		for (let i = 0; i < parts.length; i++)
			for (let j = 0; j < parts.length; j++) {
				if (i === j || nearInHierarchy(parts[i].bone, parts[j].bone)) continue;
				const aM = rest.bones.get(parts[i].bone)!.matrixWorld;
				const bInv = rest.bones.get(parts[j].bone)!.matrixWorld.clone().invert();
				pairs.push([i, j, pairDepth(parts[i], aM, parts[j], bInv, tmpRest)]);
			}
	}

	// Pires cas par sujet (un défaut par sujet, à l'instant le pire).
	const worst = new Map<string, { value: number; time: number }>();
	const keep = (key: string, value: number, time: number) => {
		const w = worst.get(key);
		if (!w || value > w.value) worst.set(key, { value, time });
	};

	// Suivi des contacts : par sommet (index global), support et point d'arrivée au contact.
	type Run = { support: number; anchor: THREE.Vector3 };
	const runs = new Map<number, Run>();

	const quats: Map<string, THREE.Quaternion>[] = [];
	const pelvisPos: THREE.Vector3[] = [];
	const world = new THREE.Vector3();
	const tmp = new THREE.Vector3();
	const inv = new THREE.Matrix4();
	const partWorld: THREE.Vector3[][] = parts.map(() => []);
	/** Secondes depuis le dernier appui de chaque os (bornes « en charge », joint-limits.ts). */
	const sinceContact = new Map<string, number>();
	const passiveMotions = new Set(input.notes?.passive?.motions ?? []);
	const angleMax = new Map<
		string,
		{ excess: number; value: number; limit: number; context: string; time: number }
	>();

	for (let f = 0; f <= frames; f++) {
		const time = times[f];
		sampler.apply(time);
		quats.push(new Map([...sampler.bones].map(([n, b]) => [n, b.quaternion.clone()])));
		pelvisPos.push(sampler.bones.get('pelvis')!.getWorldPosition(new THREE.Vector3()));

		// Sommets monde de chaque pièce ; os en appui (sur le sol ou le matériel) à cette image.
		const touching = new Set<string>();
		for (const [bone, since] of sinceContact)
			sinceContact.set(bone, since + (f > 0 ? times[f] - times[f - 1] : 0));
		let vertexIndex = 0;
		parts.forEach((part, pi) => {
			const m = sampler.bones.get(part.bone)!.matrixWorld;
			const list: THREE.Vector3[] = [];
			for (let k = 0; k < part.local.length; k += 3) {
				const v = new THREE.Vector3(
					part.local[k],
					part.local[k + 1],
					part.local[k + 2]
				).applyMatrix4(m);
				list.push(v);
				// 1. Sol
				if (v.y < 0) keep(`sol|${part.bone}`, -v.y, time);
				// 2. Matériel + contacts
				let support = v.y <= T.contactBand ? 0 : -1;
				colliders.forEach((c, ci) => {
					if (c.bound.distanceToPoint(v) <= T.contactBand) {
						const d = colliderDepth(c, v, tmp);
						if (d > 0) keep(`materiel|${c.label}|${part.bone}`, d, time);
						if (d >= -T.contactBand && support < 0) support = ci + 1;
					}
				});
				if (support >= 0) {
					touching.add(part.bone);
					sinceContact.set(part.bone, 0);
				}
				const run = runs.get(vertexIndex);
				if (support < 0) runs.delete(vertexIndex);
				else if (!run || run.support !== support)
					runs.set(vertexIndex, { support, anchor: v.clone() });
				else if (!declaredSlides.has(part.bone)) {
					const slide =
						support === 0
							? Math.hypot(v.x - run.anchor.x, v.z - run.anchor.z)
							: v.distanceTo(run.anchor);
					const label = support === 0 ? 'sol' : colliders[support - 1].label;
					keep(`glissement|${part.bone}|${label}`, slide, time);
				}
				vertexIndex++;
			}
			partWorld[pi] = list;
		});

		const centers = parts.map((p) =>
			p.center.clone().applyMatrix4(sampler.bones.get(p.bone)!.matrixWorld)
		);

		// 2 ter. Corps qui flotte (C6). Le corps entier : son point le plus bas doit toucher le sol
		// ou le matériel à chaque image (aucun exercice de la bibliothèque ne saute).
		let lowest = Infinity;
		partWorld.forEach((list) => {
			for (const v of list) lowest = Math.min(lowest, supportGap(v, colliders, tmp));
		});
		if (lowest > T.contactBand) keep('flotte|corps entier|sol ou matériel', lowest, time);
		// Os déclarés au contact (`notes.contacts`) : chacun, à chaque image.
		const inverses = contactNotes.some((c) => c.on === 'body')
			? parts.map((p) => sampler.bones.get(p.bone)!.matrixWorld.clone().invert())
			: [];
		for (const c of contactNotes) {
			for (const bone of c.bones) {
				let gap = Infinity;
				parts.forEach((part, pi) => {
					if (part.bone !== bone) return;
					for (const v of partWorld[pi]) {
						gap = Math.min(
							gap,
							c.on === 'support'
								? supportGap(v, colliders, tmp)
								: bodyGap(v, bone, parts, centers, inverses, world, c.targets)
						);
					}
				});
				if (gap === Infinity) continue;
				const target =
					c.on === 'support' ? 'sol ou matériel' : c.targets ? c.targets.join(', ') : 'corps';
				keep(`flotte|${bone}|${target}`, gap > T.contactBand ? gap : 0, time);
			}
		}
		// Geste parasite (C6) : articulations qui doivent rester en place (`notes.still`).
		for (const sNote of stillNotes) {
			for (const bone of sNote.bones) {
				const at = sampler.bones.get(bone)?.getWorldPosition(new THREE.Vector3());
				if (!at) continue;
				const start = stillStart.get(bone) ?? at.clone();
				stillStart.set(bone, start);
				keep(`parasite|${bone}|${sNote.tolerance}`, at.distanceTo(start), time);
			}
		}
		// 2 bis. Matériel DANS le corps (une planche fine qui traverse une cuisse : aucun point du
		// corps n'est profond dans la planche, mais la planche est profonde dans la cuisse).
		parts.forEach((part, pi) => {
			const center = centers[pi];
			let partInverse: THREE.Matrix4 | null = null;
			for (const c of colliders) {
				if (c.bound.distanceToPoint(center) > part.bound) continue;
				partInverse ??= sampler.bones.get(part.bone)!.matrixWorld.clone().invert();
				let depth = 0;
				for (const pt of c.points) {
					if (pt.distanceTo(center) > part.bound) continue;
					const d = depthInShape(part, world.copy(pt).applyMatrix4(partInverse));
					if (d > depth) depth = d;
				}
				if (depth > 0) keep(`materiel|${c.label}|${part.bone}`, depth, time);
			}
		});

		// 4. Interpénétration (sphères englobantes d'abord).
		for (const [i, j, restDepth] of pairs) {
			const a = parts[i];
			const b = parts[j];
			if (centers[i].distanceTo(centers[j]) > a.bound + b.bound) continue;
			inv.copy(sampler.bones.get(b.bone)!.matrixWorld).invert();
			let depth = -restDepth;
			for (const v of partWorld[i]) {
				const d = depthInShape(b, world.copy(v).applyMatrix4(inv)) - restDepth;
				if (d > depth) depth = d;
			}
			if (depth > 0) {
				const [x, y] = [a.bone, b.bone].sort();
				keep(`interpenetration|${x} / ${y}`, depth, time);
			}
		}

		// 3. Amplitudes
		const q = quats[f];
		for (const s of anatomicalAngles((bone) => q.get(bone)!)) {
			const lim = limitFor(s.motion, s.side, {
				stretch: !!input.stretch || passiveMotions.has(s.motion),
				sinceContact
			});
			if (!lim) continue;
			const key = `${s.motion}|${s.side ?? ''}`;
			const excess = s.value - lim.max;
			const w = angleMax.get(key);
			if (!w || excess > w.excess)
				angleMax.set(key, { excess, value: s.value, limit: lim.max, context: lim.context, time });
		}
	}

	// Défauts de pénétration, glissement, interpénétration
	let maxPenetration = 0;
	let maxPropPenetration = 0;
	let maxSlide = 0;
	let maxSelfPenetration = 0;
	for (const [key, { value, time }] of worst) {
		const [check, ...rest] = key.split('|');
		if (check === 'sol') {
			maxPenetration = Math.max(maxPenetration, value);
			const sev = sevOf(value, T.penetration);
			if (sev)
				add({
					check: 'sol',
					severity: sev,
					subject: rest[0],
					value: cm(value),
					limit: cm(T.penetration.moderate),
					unit: 'cm',
					time,
					message: `${rest[0]} traverse le sol de ${cm(value)} cm`
				});
		} else if (check === 'materiel') {
			maxPropPenetration = Math.max(maxPropPenetration, value);
			const sev = sevOf(value, T.penetration);
			if (sev)
				add({
					check: 'materiel',
					severity: sev,
					subject: `${rest[1]} → ${rest[0]}`,
					value: cm(value),
					limit: cm(T.penetration.moderate),
					unit: 'cm',
					time,
					message: `${rest[1]} entre de ${cm(value)} cm dans : ${rest[0]}`
				});
		} else if (check === 'glissement') {
			maxSlide = Math.max(maxSlide, value);
			const sev = sevOf(value, T.slide);
			if (sev)
				add({
					check: 'glissement',
					severity: sev,
					subject: `${rest[0]} sur ${rest[1]}`,
					value: cm(value),
					limit: cm(T.slide.moderate),
					unit: 'cm',
					time,
					message: `${rest[0]} glisse de ${cm(value)} cm sur : ${rest[1]}, pendant l'appui`
				});
		} else if (check === 'flotte') {
			const sev = sevOf(value, T.floating);
			if (sev)
				add({
					check: 'flotte',
					severity: sev,
					subject: `${rest[0]} → ${rest[1]}`,
					value: cm(value),
					limit: cm(T.floating.moderate),
					unit: 'cm',
					time,
					message: `${rest[0]} flotte à ${cm(value)} cm au-dessus de : ${rest[1]}`
				});
		} else if (check === 'parasite') {
			const tolerance = Number(rest[1]);
			const sev = sevOf(value, { moderate: tolerance, severe: 2 * tolerance });
			if (sev)
				add({
					check: 'parasite',
					severity: sev,
					subject: rest[0],
					value: cm(value),
					limit: cm(tolerance),
					unit: 'cm',
					time,
					message: `${rest[0]} se déplace de ${cm(value)} cm (doit rester en place)`
				});
		} else if (check === 'interpenetration') {
			maxSelfPenetration = Math.max(maxSelfPenetration, value);
			const sev = sevOf(value, T.selfPenetration);
			if (sev)
				add({
					check: 'interpenetration',
					severity: sev,
					subject: rest[0],
					value: cm(value),
					limit: cm(T.selfPenetration.moderate),
					unit: 'cm',
					time,
					message: `${rest[0]} s'interpénètrent de ${cm(value)} cm`
				});
		}
	}

	// Amplitudes
	for (const [key, { excess, value, limit: max, context, time }] of angleMax) {
		if (excess <= 0.5) continue; // arrondi : 70,4° pour une borne de 70° n'est pas un défaut
		const [motion, side] = key.split('|');
		const limit = JOINT_LIMITS[motion];
		const sideLabel = side === 'l' ? ' gauche' : side === 'r' ? ' droit(e)' : '';
		const ctx = context ? ` ${context}` : '';
		add({
			check: 'amplitude',
			// Arrondi au dixième : 90,00000000000003° (bruit de calcul) n'est pas « au-delà » de 90°.
			severity: Math.round(excess * 10) / 10 > ROM_MARGIN ? 'grave' : 'modéré',
			subject: `${limit.label}${sideLabel}`,
			value: Math.round(value),
			limit: max,
			unit: '°',
			time,
			message: `${limit.label}${sideLabel} : ${Math.round(value)}° (borne${ctx} ${max}°)`
		});
	}

	// 5. Vitesses et accélérations angulaires (boucle : indices cycliques, image N = image 0)
	let maxAngularVelocity = 0;
	let maxAngularAcceleration = 0;
	const step = duration / frames;
	const rotVec = (a: THREE.Quaternion, b: THREE.Quaternion) => {
		// Vecteur rotation (degrés) qui mène de a à b, dans le repère de a.
		const d = a.clone().invert().multiply(b);
		if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
		const angle = 2 * Math.acos(Math.min(d.w, 1));
		const s = Math.sqrt(Math.max(1 - d.w * d.w, 0));
		if (s < 1e-9) return new THREE.Vector3();
		return new THREE.Vector3(d.x / s, d.y / s, d.z / s).multiplyScalar((angle * 180) / Math.PI);
	};
	for (const name of sampler.bones.keys()) {
		const vel: THREE.Vector3[] = [];
		for (let f = 0; f < frames; f++)
			vel.push(rotVec(quats[f].get(name)!, quats[f + 1].get(name)!).divideScalar(step));
		let vMax = { value: 0, time: 0 };
		let aMax = { value: 0, time: 0 };
		for (let f = 0; f < frames; f++) {
			const v = vel[f].length();
			if (v > vMax.value) vMax = { value: v, time: times[f] };
			const a = vel[(f + 1) % frames].clone().sub(vel[f]).length() / step;
			if (a > aMax.value) aMax = { value: a, time: times[f + 1] };
		}
		maxAngularVelocity = Math.max(maxAngularVelocity, vMax.value);
		maxAngularAcceleration = Math.max(maxAngularAcceleration, aMax.value);
		const sv = sevOf(vMax.value, T.angularVelocity);
		if (sv)
			add({
				check: 'a-coup',
				severity: sv,
				subject: `${name} (vitesse)`,
				value: Math.round(vMax.value),
				limit: T.angularVelocity.moderate,
				unit: '°/s',
				time: vMax.time,
				message: `${name} tourne à ${Math.round(vMax.value)} °/s`
			});
		const sa = sevOf(aMax.value, T.angularAcceleration);
		if (sa)
			add({
				check: 'a-coup',
				severity: sa,
				subject: `${name} (accélération)`,
				value: Math.round(aMax.value),
				limit: T.angularAcceleration.moderate,
				unit: '°/s²',
				time: aMax.time,
				message: `à-coup sur ${name} : ${Math.round(aMax.value)} °/s²`
			});
	}
	let pMax = { value: 0, time: 0 };
	for (let f = 0; f < frames; f++) {
		const v = pelvisPos[f + 1].distanceTo(pelvisPos[f]) / step;
		if (v > pMax.value) pMax = { value: v, time: times[f] };
	}
	const sp = sevOf(pMax.value, T.pelvisSpeed);
	if (sp)
		add({
			check: 'a-coup',
			severity: sp,
			subject: 'bassin (vitesse)',
			value: Math.round(pMax.value * 100) / 100,
			limit: T.pelvisSpeed.moderate,
			unit: 'm/s',
			time: pMax.time,
			message: `le bassin se déplace à ${pMax.value.toFixed(2)} m/s`
		});

	// 6. Boucle
	const first = quats[0];
	const last = quats[frames];
	let loopAngle = 0;
	for (const [name, q] of first)
		loopAngle = Math.max(loopAngle, (q.angleTo(last.get(name)!) * 180) / Math.PI);
	const loopDist = pelvisPos[0].distanceTo(pelvisPos[frames]);
	if (loopAngle > T.loop.angle || loopDist > T.loop.distance)
		add({
			check: 'boucle',
			severity: 'grave',
			subject: 'première / dernière image',
			value: Math.round(loopAngle * 10) / 10,
			limit: T.loop.angle,
			unit: '°',
			time: duration,
			message: `la boucle saute (${loopAngle.toFixed(1)}°, ${cm(loopDist)} cm)`
		});

	// 7. Côté animé : excursion maximale de chaque os par rapport à la première image.
	const activity = (side: 'l' | 'r') => {
		let total = 0;
		for (const b of ['thigh', 'calf', 'foot', 'clavicle', 'upperarm', 'lowerarm', 'hand']) {
			const name = `${b}_${side}`;
			let m = 0;
			for (const q of quats)
				m = Math.max(m, (q.get(name)!.angleTo(first.get(name)!) * 180) / Math.PI);
			total += m;
		}
		return total;
	};
	const leftActivity = activity('l');
	const rightActivity = activity('r');
	if (
		rightActivity > T.side.ratio * leftActivity &&
		rightActivity > T.side.minExcursion &&
		!input.notes?.rightSideMoves
	)
		add({
			check: 'cote',
			severity: 'grave',
			subject: 'côté droit animé',
			value: Math.round(rightActivity),
			limit: Math.round(leftActivity),
			unit: '°',
			time: 0,
			message:
				"c'est le côté DROIT qui bouge : un exercice d'un seul côté s'anime à GAUCHE (le lecteur fait le miroir)"
		});

	const order = { grave: 0, modéré: 1 };
	defects.sort((a, b) => order[a.severity] - order[b.severity] || a.check.localeCompare(b.check));
	const notes = input.notes ?? {};
	const exceptions = [
		...(notes.slides ?? []).map((s) => `glissement voulu (${s.bones.join(', ')}) : ${s.reason}`),
		...(notes.rightSideMoves ? [`côté droit qui bouge : ${notes.rightSideMoves}`] : []),
		...(notes.passive
			? [`amplitude passive (${notes.passive.motions.join(', ')}) : ${notes.passive.reason}`]
			: []),
		...(notes.contacts ?? []).map(
			(c) =>
				`au contact ${c.on === 'body' ? 'du corps' : 'du sol ou du matériel'} (${c.bones.join(', ')}) : ${c.reason}`
		),
		...(notes.still ?? []).map(
			(c) => `immobile à ${cm(c.tolerance)} cm près (${c.bones.join(', ')}) : ${c.reason}`
		)
	];
	return {
		slug: input.slug,
		duration,
		frames,
		defects,
		exceptions,
		metrics: {
			maxPenetration: cm(maxPenetration),
			maxPropPenetration: cm(maxPropPenetration),
			maxSlide: cm(maxSlide),
			maxSelfPenetration: cm(maxSelfPenetration),
			maxAngularVelocity: Math.round(maxAngularVelocity),
			maxAngularAcceleration: Math.round(maxAngularAcceleration),
			leftActivity: Math.round(leftActivity),
			rightActivity: Math.round(rightActivity)
		}
	};
}
