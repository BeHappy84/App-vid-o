/**
 * Contrôle qualité des clips faits dans Blender (`assets-3d/exercices-blender/<slug>.glb`) :
 * le fichier exporté est lu comme le lecteur le lit (prepareClip sur les os du mannequin,
 * matériel = nœuds `prop_*` de la scène) puis passé au même `checkClip` que les clips du code.
 *
 * Clé des défauts : `<slug>@blender`, pour ne pas les confondre avec ceux du clip généré du
 * même exercice (gardé en secours, contrôlé lui aussi).
 * Exceptions (glissements voulus…) : seules celles ÉCRITES dans la spécification du code du même
 * exercice (`spec.qc`, avec leur raison) sont reprises ; rien n'est déduit du fichier.
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EXERCISE_LIBRARY } from '../../../../../scripts/exercise-library.js';
import { animationFile, blenderSlugs } from '../../../../../scripts/exercise-assets.js';
import { prepareClip } from '../clip.ts';
import type { PropSpec } from '../clip-builder.ts';
import { EXERCISE_CLIPS } from '../exercise-clips.ts';
import { createBones } from '../mannequin.ts';
import { readPropData } from '../props.ts';
import { checkClip, type QcInput, type QcReport } from './clip-qc.ts';

/** Suffixe des rapports de clips Blender. */
export const BLENDER_SUFFIX = '@blender';

/** Identifiants des exercices qui ont un clip Blender. */
export function blenderQcSlugs(): string[] {
	return blenderSlugs();
}

/** Matériel du clip : nœuds `prop_*` de la scène, à leur place dans le monde. */
export function propsOfScene(scene: THREE.Object3D): PropSpec[] {
	scene.updateMatrixWorld(true);
	const props: PropSpec[] = [];
	scene.traverse((node) => {
		const data = readPropData(node);
		if (!data) return;
		const position = new THREE.Vector3();
		const quaternion = new THREE.Quaternion();
		node.matrixWorld.decompose(position, quaternion, new THREE.Vector3());
		const yaw = THREE.MathUtils.radToDeg(new THREE.Euler().setFromQuaternion(quaternion, 'YXZ').y);
		props.push({ ...data, position: [position.x, position.y, position.z], yaw });
	});
	return props;
}

async function loadGlb(path: string) {
	const buf = readFileSync(path);
	return new GLTFLoader().parseAsync(
		buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
		''
	);
}

/**
 * Entrée du contrôle pour un fichier .glb quelconque, lu comme le lecteur le lit (ex. ancienne
 * version d'un clip gardée pour les tests C6). Exceptions : celles de la spécification du code.
 */
export async function glbQcInput(path: string, slug: string): Promise<QcInput> {
	const gltf = await loadGlb(path);
	const { clip } = prepareClip(gltf.animations, gltf.scene, createBones());
	const spec = EXERCISE_CLIPS.find((s) => s.slug === slug);
	const sheet = EXERCISE_LIBRARY.find((e) => e.slug === slug);
	return {
		slug,
		clip,
		props: propsOfScene(gltf.scene),
		notes: spec?.qc,
		stretch: sheet?.type === 'etirement'
	};
}

/** Entrée du contrôle pour le clip Blender d'un exercice. */
export async function blenderQcInput(slug: string): Promise<QcInput> {
	const file = animationFile(slug);
	if (file?.source !== 'blender') throw new Error(`${slug} : pas de clip Blender`);
	const gltf = await loadGlb(file.path);
	const { clip } = prepareClip(gltf.animations, gltf.scene, createBones());
	const spec = EXERCISE_CLIPS.find((s) => s.slug === slug);
	const sheet = EXERCISE_LIBRARY.find((e) => e.slug === slug);
	return {
		slug: `${slug}${BLENDER_SUFFIX}`,
		clip,
		props: propsOfScene(gltf.scene),
		notes: spec?.qc,
		stretch: sheet?.type === 'etirement'
	};
}

export async function checkBlenderClip(slug: string): Promise<QcReport> {
	return checkClip(await blenderQcInput(slug));
}
