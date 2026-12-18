/**
 * Fabrique l'avatar définitif (`static/3d/avatar.glb`) à partir des données libres de
 * MakeHuman (licence CC0 : corps de base, morphologies, squelette et poids — le logiciel
 * MakeHuman lui-même, sous AGPL, n'est ni utilisé ni livré).
 *
 * Lancement (outil ponctuel, le fichier produit est commité) :
 *   git clone --depth 1 https://github.com/makehumancommunity/makehuman <dossier>
 *   cd web && node scripts/make-avatar.ts <dossier>
 * Version des données utilisée : commit a8bc2d54ff0ac92e78ff71431b1023eda42bf482.
 *
 * Étapes :
 * 1. corps MakeHuman calé sur notre squelette (`avatar-makehuman.ts`), morphologie
 *    « mannequin » : androgyne (50 % / 50 %), jeune adulte, très musclé, peu de graisse ;
 * 2. relief musculaire accentué, visage et poitrine lissés ;
 * 3. fibres musculaires (carte de normales, `avatar-fibers.ts`), matière ivoire, export
 *    glTF binaire.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { addNormalTexture, bakeFiberNormalMap, encodePng } from './avatar-fibers.ts';
import {
	buildBody,
	enhanceRelief,
	exportSkinned,
	neighbourLists,
	splitSeams,
	taubinSmooth,
	vertexNormals
} from './avatar-makehuman.ts';

// ---------------------------------------------------------------------------------------------
// Réglages
// ---------------------------------------------------------------------------------------------

/** Morphologie (0 → 1, 0,5 = moyenne) : androgyne, musclé, sec. */
const MORPH = { gender: 0.5, muscle: 1, weight: 0.1 };
/**
 * Retouches locales (cibles MakeHuman, poids 0 → 1) : musculature dessinée (pectoraux, dos,
 * épaules, bras, jambes, abdominaux) et poitrine effacée, pour un corps « écorché lisse »
 * de mannequin plutôt qu'une personne. `{s}` = l puis r.
 */
const DETAILS: [string, number][] = [
	['torso/torso-muscle-pectoral-incr', 0.9],
	['torso/torso-muscle-dorsi-incr', 1],
	['torso/torso-vshape-incr', 0.5],
	['stomach/stomach-tone-incr', 1],
	['armslegs/{s}-upperarm-shoulder-muscle-incr', 0.5],
	['armslegs/{s}-upperarm-muscle-incr', 0.8],
	['armslegs/{s}-lowerarm-muscle-incr', 0.7],
	['armslegs/{s}-upperleg-muscle-incr', 0.8],
	['armslegs/{s}-lowerleg-muscle-incr', 0.4],
	['armslegs/{s}-upperarm-fat-decr', 0.6],
	['armslegs/{s}-lowerarm-fat-decr', 0.6],
	['armslegs/{s}-upperleg-fat-decr', 0.6],
	['armslegs/{s}-lowerleg-fat-decr', 0.4],
	['breast/breast-point-decr', 1]
];
/**
 * Relief musculaire accentué (0 = tel quel) : les reliefs de taille moyenne (séparations entre
 * muscles) sont exagérés, comme sur un écorché ou un mannequin d'anatomie. Pas sur le visage,
 * les mains et les pieds.
 */
const RELIEF = 0.5;
/** Fibres musculaires (carte de normales) : taille de la texture et profondeur des stries. */
const FIBER_MAP_SIZE = 1024;
const FIBER_DEPTH = 0.45;
/** Couleur de la matière : blanc ivoire (style « écorché » en porcelaine). */
const BODY_COLOR = 0xe6e1d8;
/** Groupes de l'OBJ gardés : le corps et les yeux (globes lisses, sans iris : mannequin). */
const KEPT_GROUPS = new Set(['body', 'helper-l-eye', 'helper-r-eye']);

// ---------------------------------------------------------------------------------------------
// Construction
// ---------------------------------------------------------------------------------------------

const here = dirname(fileURLToPath(import.meta.url));
const mhRoot = process.argv[2];
if (!mhRoot) {
	console.error('Usage : node scripts/make-avatar.ts <dossier du dépôt makehuman>');
	process.exit(1);
}
const body = buildBody({ mhRoot, morph: MORPH, details: DETAILS, keptGroups: KEPT_GROUPS });
const { position, triangles, ours, scale: SCALE } = body;
const count = position.length / 3;

/** Os où le relief n'est pas accentué : visage, cou, poitrine, mains, pieds. */
const NO_RELIEF =
	/^(neck|breast|wrist|metacarpal|finger|foot|toe)|^(head|jaw|levator|oris|orbicularis|risorius|special|temporalis|oculi|eye|tongue)/;
/** Os du visage (pas le crâne ni le cou) : zone lissée pour un visage de mannequin. */
const FACE = /^(head|jaw|levator|oris|orbicularis|risorius|special0[1-5]|temporalis|oculi|eye)/;
/** Os dont les fibres suivent l'axe du membre (vertical au repos) ; le cou aussi. */
const LIMB = /^(shoulder01|upperarm|lowerarm|upperleg|lowerleg|neck)/;
/** Intensité de l'accentuation du relief par sommet (0 → 1). */
const relief = body.share(NO_RELIEF).map((s) => 1 - s);
/** Part des os des membres (fibres le long du membre) et du visage, par sommet. */
const limbShare = body.share(LIMB);
const faceShare = body.share(FACE);
/** Intensité du lissage par sommet (0 → 1) : visage et poitrine. */
const breastShare = body.share(/^breast/);
const smoothing = faceShare.map((f, i) => f + 4 * breastShare[i]);
/** Intensité des fibres musculaires par sommet (0 → 1) ; rien sur les yeux (sans poids). */
const handFootEye = body.share(/^(wrist|metacarpal|finger|foot|toe|eye)/);
const neckShare = body.share(/^neck/);
const fiberAmount = new Float32Array(count).map((_, i) =>
	body.unweighted(i) ? 0 : Math.max(0, 1 - handFootEye[i] - faceShare[i] - neckShare[i])
);

const neighbours = neighbourLists(count, triangles);
enhanceRelief(position, triangles, neighbours, relief, RELIEF);
taubinSmooth(position, neighbours, smoothing, 25);

// Normales lisses calculées sur le maillage soudé (avant de couper les coutures de texture).
const normal = vertexNormals(position, triangles);

/*
 * Direction des fibres musculaires, sommet par sommet (pose de repos, bras le long du corps) :
 * - membres et cou : le long du membre (vertical) ;
 * - haut du tronc (pectoraux, trapèzes) et dos (grand dorsal) : en éventail vers l'épaule ;
 * - ventre : vertical au milieu (grand droit), en oblique sur les côtés (obliques) ;
 * - fesses : vers le haut de la cuisse (grand trochanter) ;
 * - visage : en étoile autour de la bouche.
 */
const shoulderJoint = (x: number) => ours.get(x >= 0 ? 'upperarm_l' : 'upperarm_r')!;
const mouth = body.neckBase.clone().add(new THREE.Vector3(0, 0.03, 0.09).multiplyScalar(SCALE));
const fibers = new Float32Array(count * 3);
for (let i = 0; i < count; i++) {
	const p = new THREE.Vector3(position[i * 3], position[i * 3 + 1], position[i * 3 + 2]);
	const front = normal[i * 3 + 2] > 0.2;
	let torso: THREE.Vector3;
	if (p.y > 1.25 || (!front && p.y > 0.98)) torso = shoulderJoint(p.x).clone().sub(p);
	else if (front) torso = new THREE.Vector3(Math.abs(p.x) < 0.07 ? 0 : Math.sign(p.x) * 0.7, 1, 0);
	else torso = new THREE.Vector3(Math.sign(p.x) * 0.17, 0.86, 0).sub(p);
	torso.normalize();
	const face = p.clone().sub(mouth).normalize();
	const f = new THREE.Vector3(0, 1, 0)
		.multiplyScalar(limbShare[i])
		.addScaledVector(torso, Math.max(0, 1 - limbShare[i] - faceShare[i]))
		.addScaledVector(face, faceShare[i]);
	fibers.set([f.x, f.y, f.z], i * 3);
}

const seams = splitSeams(body);
const skin = seams.splitSkin();
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.BufferAttribute(seams.split3(position), 3));
geometry.setAttribute('normal', new THREE.BufferAttribute(seams.split3(normal), 3));
geometry.setAttribute('uv', new THREE.BufferAttribute(seams.uv, 2));
geometry.setAttribute('skinIndex', new THREE.BufferAttribute(skin.index, 4));
geometry.setAttribute('skinWeight', new THREE.BufferAttribute(skin.weight, 4));
geometry.setIndex(seams.index);

const material = new THREE.MeshStandardMaterial({
	name: 'mannequin',
	color: BODY_COLOR,
	roughness: 0.42,
	metalness: 0
});
const mesh = new THREE.SkinnedMesh(geometry, material);
mesh.name = 'avatar';

const box = new THREE.Box3().setFromBufferAttribute(
	geometry.getAttribute('position') as THREE.BufferAttribute
);
console.log(
	`Sommets ${seams.from.length}, triangles ${triangles.length / 3}, ` +
		`hauteur ${(box.max.y - box.min.y).toFixed(3)} m (pieds à ${box.min.y.toFixed(3)} m)`
);

// --- Export ---
const result = await exportSkinned([mesh]);
const fiberMap = bakeFiberNormalMap({
	positions: geometry.getAttribute('position').array as Float32Array,
	uvs: seams.uv,
	fibers: seams.split3(fibers),
	strength: seams.split1(fiberAmount),
	indices: seams.index,
	size: FIBER_MAP_SIZE
});
const png = encodePng(fiberMap, FIBER_MAP_SIZE, FIBER_MAP_SIZE);
const glb = addNormalTexture(result, png, FIBER_DEPTH);
const outDir = resolve(here, '../static/3d');
mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, 'avatar.glb'), glb);
console.log(
	`✔ static/3d/avatar.glb (${(glb.length / 1024).toFixed(0)} Ko, dont fibres ${(png.length / 1024).toFixed(0)} Ko)`
);
