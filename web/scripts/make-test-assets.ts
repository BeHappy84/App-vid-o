/**
 * Fabrique les fichiers 3D de test à partir du code (aucun Blender requis) :
 * - `web/static/3d/clip-test.glb` : le clip de test du lecteur (squelette + animation, sans
 *   maillage, comme un vrai clip d'exercice) ;
 * - `assets-3d/avatar/mannequin-reference.glb` : le mannequin provisoire avec son squelette,
 *   à importer dans Blender pour animer de premiers clips sur les bons noms d'os.
 *
 * Lancement (Node 22.18 ou plus, qui exécute directement le TypeScript) :
 *   cd web && npm run make:test-assets
 * Les fichiers produits sont commités : ce script ne sert qu'à les refaire.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createBones, createSkinnedMannequin } from '#lib/viewer/mannequin.ts';
import { createTestClip } from '#lib/viewer/test-clip.ts';

/**
 * L'exporteur de Three.js lit ses données avec `FileReader`, qui existe dans les navigateurs
 * mais pas dans Node. Version minimale, suffisante pour lui.
 */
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

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');

async function exportGlb(
	input: THREE.Object3D,
	animations: THREE.AnimationClip[],
	file: string
): Promise<void> {
	const exporter = new GLTFExporter();
	const result = await exporter.parseAsync(input, { binary: true, animations, trs: true });
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, Buffer.from(result as ArrayBuffer));
	console.log(
		`✔ ${file.replace(repo + '/', '')} (${((result as ArrayBuffer).byteLength / 1024).toFixed(1)} Ko)`
	);
}

// 1. Clip de test : seulement les os (comme un clip exporté de Blender par export_clips.py).
const bones = createBones();
const clipScene = new THREE.Scene();
clipScene.add(bones.get('root')!);
await exportGlb(clipScene, [createTestClip()], resolve(repo, 'web/static/3d/clip-test.glb'));

// 2. Mannequin de référence pour Blender (maillage + squelette, en pose de repos).
const material = new THREE.MeshStandardMaterial({ color: 0xd8d2c8, roughness: 0.9 });
const mannequin = createSkinnedMannequin(material);
const refScene = new THREE.Scene();
refScene.add(mannequin.object);
await exportGlb(refScene, [], resolve(repo, 'assets-3d/avatar/mannequin-reference.glb'));
