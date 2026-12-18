/**
 * Mannequin provisoire (section 8 du cahier des charges) : des formes simples (capsules,
 * sphères) accrochées aux os du squelette de référence. Il sert tant que le vrai avatar
 * (`static/3d/avatar.glb`) n'existe pas, et il anime les clips faits sur ce même squelette.
 *
 * Deux assemblages des mêmes pièces :
 * - `createRigidMannequin` (lecteur) : chaque pièce est un maillage enfant de son os ;
 * - `createSkinnedMannequin` (export vers Blender) : un seul maillage « skinné », chaque sommet
 *   suit à 100 % l'os de sa pièce. Blender n'importe un squelette (armature) que dans ce cas.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BONES, type Vec3 } from './skeleton.ts';

/**
 * Forme analytique d'une pièce (repère de l'os) : sert au contrôle qualité des clips
 * (`viewer/qc/`) pour mesurer les interpénétrations entre pièces sans passer par les maillages.
 */
export type PartShape =
	| { kind: 'capsule'; from: Vec3; to: Vec3; radius: number; sx: number; sz: number }
	| { kind: 'ball'; center: Vec3; radius: number; scale: Vec3 };

export interface MannequinPart {
	bone: string;
	/** Géométrie déjà placée dans le repère de l'os. */
	geometry: THREE.BufferGeometry;
	shape: PartShape;
}

export interface Mannequin {
	/** Objet à ajouter à la scène (contient la racine du squelette). */
	object: THREE.Object3D;
	bones: Map<string, THREE.Bone>;
}

/** Crée les os du squelette de référence, en pose de repos. */
export function createBones(): Map<string, THREE.Bone> {
	const bones = new Map<string, THREE.Bone>();
	for (const def of BONES) {
		const bone = new THREE.Bone();
		bone.name = def.name;
		bone.position.set(...def.offset);
		bones.set(def.name, bone);
		if (def.parent) bones.get(def.parent)!.add(bone);
	}
	return bones;
}

/**
 * Capsule allant de `from` à `to` (repère de l'os), aplatie selon `sx`/`sz`
 * (largeur / profondeur) pour le tronc.
 */
function segmentGeometry(
	from: Vec3,
	to: Vec3,
	radius: number,
	sx = 1,
	sz = 1
): THREE.BufferGeometry {
	const a = new THREE.Vector3(...from);
	const b = new THREE.Vector3(...to);
	const dir = b.clone().sub(a);
	const length = Math.max(dir.length() - 2 * radius, 0.001);
	const geo = new THREE.CapsuleGeometry(radius, length, 6, 14);
	geo.scale(sx, 1, sz);
	geo.applyQuaternion(
		new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
	);
	geo.translate(...a.add(b).multiplyScalar(0.5).toArray());
	return geo;
}

function ballGeometry(center: Vec3, radius: number, scale: Vec3 = [1, 1, 1]): THREE.BufferGeometry {
	const geo = new THREE.SphereGeometry(radius, 18, 12);
	geo.scale(...scale);
	geo.translate(...center);
	return geo;
}

type Piece = Omit<MannequinPart, 'bone'>;

function segment(from: Vec3, to: Vec3, radius: number, sx = 1, sz = 1): Piece {
	return {
		geometry: segmentGeometry(from, to, radius, sx, sz),
		shape: { kind: 'capsule', from, to, radius, sx, sz }
	};
}

function ball(center: Vec3, radius: number, scale: Vec3 = [1, 1, 1]): Piece {
	return {
		geometry: ballGeometry(center, radius, scale),
		shape: { kind: 'ball', center, radius, scale }
	};
}

/** Décalage (repère du parent) d'un os du squelette de référence. */
function off(name: string): Vec3 {
	return BONES.find((b) => b.name === name)!.offset;
}

/**
 * Pièces du mannequin. Les longueurs viennent de `skeleton.ts` (le mannequin suit toujours les
 * proportions du squelette, donc de l'avatar) ; les épaisseurs sont celles d'une adulte mince.
 * Le mannequin sert aussi au calcul des clips (contact avec le sol) : ses volumes doivent
 * rester proches de ceux de l'avatar.
 */
export function createParts(): MannequinPart[] {
	const y = (name: string) => off(name)[1];
	const parts: MannequinPart[] = [
		{ bone: 'pelvis', ...segment([-0.075, -0.02, 0], [0.075, -0.02, 0], 0.095, 1, 0.75) },
		{
			bone: 'spine_01',
			...segment([0, 0, 0], [0, y('spine_02') + 0.01, 0], 0.1, 1.2, 0.72)
		},
		{
			bone: 'spine_02',
			...segment([0, 0, 0], [0, y('spine_03') + 0.01, 0], 0.105, 1.28, 0.72)
		},
		// Poitrine : jusqu'un peu au-dessus des clavicules (l'os du cou est à la base du cou).
		{
			bone: 'spine_03',
			...segment([0, -0.01, 0], [0, y('clavicle_l') + 0.03, 0], 0.115, 1.32, 0.74)
		},
		{ bone: 'neck_01', ...segment([0, -0.03, 0], [0, y('head') + 0.01, 0], 0.042) },
		{ bone: 'head', ...ball([0, 0.08, 0.01], 0.095, [0.88, 1.12, 1]) },
		// Petit nez : indique de quel côté regarde le mannequin (vue de profil, rotation libre).
		{ bone: 'head', ...ball([0, 0.065, 0.1], 0.02) }
	];
	for (const s of ['l', 'r'] as const) {
		const seg = (child: string): Vec3 => off(`${child}_${s}`);
		parts.push(
			{ bone: `upperarm_${s}`, ...ball([0, 0, 0], 0.05) },
			{ bone: `upperarm_${s}`, ...segment([0, 0, 0], seg('lowerarm'), 0.042) },
			{ bone: `lowerarm_${s}`, ...ball([0, 0, 0], 0.038) },
			{ bone: `lowerarm_${s}`, ...segment([0, 0, 0], seg('hand'), 0.034) },
			{ bone: `hand_${s}`, ...ball([0, 0, 0], 0.03) }, // poignet
			{ bone: `hand_${s}`, ...segment([0, 0.01, 0], [0, -0.16, 0], 0.032, 1, 0.55) },
			{ bone: `thigh_${s}`, ...segment([0, 0.02, 0], seg('calf'), 0.07) },
			{ bone: `calf_${s}`, ...ball([0, 0, 0], 0.055) },
			{ bone: `calf_${s}`, ...segment([0, 0, 0], seg('foot'), 0.05) },
			{ bone: `foot_${s}`, ...ball([0, 0, 0], 0.04) }, // cheville
			// Pied : du talon aux orteils, semelle au niveau du sol (cheville à `-foot.y` du sol).
			{
				bone: `foot_${s}`,
				...segment([0, -0.032, -0.05], [0, -0.034, 0.14], 0.03, 1.2)
			}
		);
	}
	return parts;
}

/** Lecteur : pièces rigides accrochées aux os (pas de calcul de peau, très léger). */
export function createRigidMannequin(material: THREE.Material): Mannequin {
	const bones = createBones();
	// Une géométrie fusionnée par os : moins d'objets à dessiner à chaque image.
	const byBone = new Map<string, THREE.BufferGeometry[]>();
	for (const part of createParts()) {
		const list = byBone.get(part.bone) ?? [];
		list.push(part.geometry);
		byBone.set(part.bone, list);
	}
	for (const [boneName, geometries] of byBone) {
		const merged = mergeGeometries(geometries)!;
		geometries.forEach((g) => g.dispose());
		const mesh = new THREE.Mesh(merged, material);
		mesh.name = `mannequin_${boneName}`;
		mesh.castShadow = true;
		bones.get(boneName)!.add(mesh);
	}
	const object = new THREE.Group();
	object.name = 'mannequin';
	object.add(bones.get('root')!);
	return { object, bones };
}

/**
 * Export vers Blender : un seul maillage dont chaque sommet suit son os à 100 %.
 * Les pièces sont d'abord placées en coordonnées « monde » de la pose de repos.
 */
export function createSkinnedMannequin(material: THREE.Material): Mannequin {
	const bones = createBones();
	const root = bones.get('root')!;
	root.updateMatrixWorld(true);
	const boneList = [...bones.values()];
	const indexOf = new Map(boneList.map((b, i) => [b.name, i]));

	const geometries = createParts().map((part) => {
		const geo = part.geometry;
		geo.applyMatrix4(bones.get(part.bone)!.matrixWorld);
		const count = geo.getAttribute('position').count;
		const skinIndex = new Uint16Array(count * 4);
		const skinWeight = new Float32Array(count * 4);
		const boneIndex = indexOf.get(part.bone)!;
		for (let i = 0; i < count; i++) {
			skinIndex[i * 4] = boneIndex;
			skinWeight[i * 4] = 1;
		}
		geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
		geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));
		return geo;
	});
	const merged = mergeGeometries(geometries)!;
	geometries.forEach((g) => g.dispose());

	const mesh = new THREE.SkinnedMesh(merged, material);
	mesh.name = 'mannequin';
	mesh.add(root);
	mesh.bind(new THREE.Skeleton(boneList));
	const object = new THREE.Group();
	object.name = 'mannequin_reference';
	object.add(mesh);
	return { object, bones };
}
