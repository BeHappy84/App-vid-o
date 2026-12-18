/**
 * Fabrique les clips 3D des exercices de démo à partir de leur description en code
 * (`src/lib/viewer/exercise-clips.ts`) : un fichier `assets-3d/exercices/<slug>.glb` par
 * exercice, avec seulement le squelette, l'animation et les accessoires (nœuds `prop_*`).
 *
 * Lancement : cd web && npm run make:clips
 * Les fichiers produits sont commités ; le seed (scripts/seed.js) les envoie dans PocketBase.
 *
 * Clips faits dans Blender (`assets-3d/exercices-blender/`) : ce script n'écrit JAMAIS dans
 * ce dossier. Il régénère quand même la version de secours, et liste les exercices dont la
 * version Blender sera utilisée à la place (voir scripts/exercise-assets.js).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { buildClip } from '#lib/viewer/clip-builder.ts';
import { EXERCISE_CLIPS } from '#lib/viewer/exercise-clips.ts';
import { createBones } from '#lib/viewer/mannequin.ts';
import { beltNode } from '#lib/viewer/belt.ts';
import { propNode } from '#lib/viewer/props.ts';
import { blenderSlugs, GENERATED_DIR } from '../../scripts/exercise-assets.js';

/** `FileReader` minimal pour l'exporteur de Three.js (absent de Node). */
class NodeFileReader {
	result: ArrayBuffer | string | null = null;
	onload: (() => void) | null = null;
	onloadend: (() => void) | null = null;
	readAsArrayBuffer(blob: Blob): void {
		void blob.arrayBuffer().then((buf) => this.finish(buf));
	}
	readAsDataURL(blob: Blob): void {
		void blob.arrayBuffer().then((buf) => {
			this.finish(`data:${blob.type};base64,${Buffer.from(buf).toString('base64')}`);
		});
	}
	private finish(result: ArrayBuffer | string): void {
		this.result = result;
		this.onload?.();
		this.onloadend?.();
	}
}
(globalThis as unknown as { FileReader: unknown }).FileReader = NodeFileReader;

const outDir = GENERATED_DIR;
mkdirSync(outDir, { recursive: true });
const fromBlender = new Set(blenderSlugs());

for (const spec of EXERCISE_CLIPS) {
	const { clip, props, belt } = buildClip(spec);
	const scene = new THREE.Scene();
	scene.add(createBones().get('root')!);
	for (const prop of props) scene.add(propNode(prop));
	if (belt) scene.add(beltNode(belt));
	const result = await new GLTFExporter().parseAsync(scene, {
		binary: true,
		animations: [clip],
		trs: true
	});
	const file = resolve(outDir, `${spec.slug}.glb`);
	writeFileSync(file, Buffer.from(result as ArrayBuffer));
	const note = fromBlender.has(spec.slug) ? ' — secours : remplacé par Blender' : '';
	console.log(
		`✔ ${spec.slug}.glb (${((result as ArrayBuffer).byteLength / 1024).toFixed(1)} Ko)${note}`
	);
}
if (fromBlender.size > 0) {
	console.log(
		`\nRemplacés par Blender (assets-3d/exercices-blender/, non modifiés) : ${[...fromBlender].join(', ')}`
	);
}
