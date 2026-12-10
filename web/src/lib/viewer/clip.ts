/**
 * Préparation d'un clip d'exercice avant de l'appliquer à l'avatar.
 *
 * - On garde seulement les rotations des os, plus la position de la racine et du bassin
 *   (voir `isUsableTrack`). Blender exporte aussi positions et échelles de chaque os : les
 *   appliquer déformerait un avatar aux proportions différentes.
 * - La position du bassin est rendue RELATIVE : le clip dit « le bassin descend de 30 cm »,
 *   pas « le bassin est à 65 cm du sol ». Ainsi un clip fait sur le mannequin provisoire
 *   reste juste sur le vrai avatar, même s'il n'a pas la même taille.
 */
import * as THREE from 'three';
import { checkClipBones, isUsableTrack, parseTrackName, type ClipBoneReport } from './skeleton.ts';

export interface PreparedClip {
	clip: THREE.AnimationClip;
	report: ClipBoneReport;
}

export class ClipBonesError extends Error {
	readonly report: ClipBoneReport;
	constructor(report: ClipBoneReport) {
		super('Aucun os du clip ne correspond à l’avatar');
		this.name = 'ClipBonesError';
		this.report = report;
	}
}

/**
 * @param clips animations du fichier (on prend la première : un fichier = un exercice)
 * @param clipScene scène du fichier du clip (pour lire la pose de repos de ses os)
 * @param avatarBones os de l'avatar par nom, avec leur position DE REPOS
 */
export function prepareClip(
	clips: readonly THREE.AnimationClip[],
	clipScene: THREE.Object3D | null,
	avatarBones: ReadonlyMap<string, { readonly position: THREE.Vector3 }>
): PreparedClip {
	const source = clips[0];
	const names = new Set(avatarBones.keys());
	const report = checkClipBones(source ? source.tracks.map((t) => t.name) : [], names);
	if (!source || report.matched.length === 0) throw new ClipBonesError(report);

	const tracks: THREE.KeyframeTrack[] = [];
	for (const track of source.tracks) {
		if (!isUsableTrack(track.name, names)) continue;
		const { bone, property } = parseTrackName(track.name)!;
		if (property !== 'position') {
			tracks.push(track.clone());
			continue;
		}
		// Position relative : avatar au repos + (position du clip − repos du clip).
		const avatarRest = avatarBones.get(bone)!.position;
		const clipRest =
			clipScene?.getObjectByName(bone)?.position ??
			new THREE.Vector3(track.values[0], track.values[1], track.values[2]);
		const values = Float32Array.from(track.values);
		for (let i = 0; i < values.length; i += 3) {
			values[i] = avatarRest.x + values[i] - clipRest.x;
			values[i + 1] = avatarRest.y + values[i + 1] - clipRest.y;
			values[i + 2] = avatarRest.z + values[i + 2] - clipRest.z;
		}
		tracks.push(new THREE.VectorKeyframeTrack(track.name, Array.from(track.times), values));
	}
	const clip = new THREE.AnimationClip(source.name || 'exercice', source.duration, tracks);
	clip.optimize(); // retire les images clés inutiles (os immobiles)
	return { clip, report };
}
