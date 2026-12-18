/**
 * Sol de salle de sport : dalles de caoutchouc gris mouchetées (granulés), joints
 * discrets tous les mètres. Dessiné par le code dans un canvas : aucun fichier à télécharger,
 * marche hors ligne et en app native.
 *
 * Charte : sol gris moyen et neutre (chaussures blanches, legging sombre et matériel orange
 * s'en détachent),
 * aucune autre couleur que des gris ; il se fond dans le fond au loin (brouillard du lecteur).
 */
import * as THREE from 'three';
import { GYM_ROOM_COLORS, VIEWER_COLORS } from './style.ts';

/** Couleurs d'un sol : fond, joints, granulés (clairs, moyens, sombres). */
export interface FloorPalette {
	base: number;
	seam: number;
	flecks: readonly [string, string, string];
}

/** Sol gris clair (style `studio`). */
export const STUDIO_FLOOR: FloorPalette = {
	base: VIEWER_COLORS.gymFloor,
	seam: VIEWER_COLORS.gymFloorSeam,
	flecks: ['#e9ebee', '#8b9096', '#55595f']
};

/** Sol de caoutchouc foncé (style `salle`). */
export const DARK_FLOOR: FloorPalette = {
	base: GYM_ROOM_COLORS.floor,
	seam: GYM_ROOM_COLORS.floorSeam,
	flecks: GYM_ROOM_COLORS.floorFlecks
};

/** Taille d'une dalle (mètres) et résolution de son dessin (pixels). */
export const FLOOR_TILE_METERS = 1;
const TILE_PIXELS = 512;

/** Générateur pseudo-aléatoire à graine : le même sol à chaque ouverture (vignettes stables). */
function seeded(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

/** Dessine une dalle (bords = joints) ; répétée par la texture. */
function drawTile(ctx: CanvasRenderingContext2D, palette: FloorPalette): void {
	const n = TILE_PIXELS;
	ctx.fillStyle = hex(palette.base);
	ctx.fillRect(0, 0, n, n);
	const rand = seeded(20261212);
	// Granulés : clairs, moyens, sombres (proportions d'un sol EPDM gris).
	const flecks: [string, number][] = [
		[palette.flecks[0], 0.45],
		[palette.flecks[1], 0.3],
		[palette.flecks[2], 0.25]
	];
	const count = 14000;
	for (let i = 0; i < count; i++) {
		const r = rand();
		let acc = 0;
		let color = flecks[0][0];
		for (const [c, share] of flecks) {
			acc += share;
			if (r <= acc) {
				color = c;
				break;
			}
		}
		ctx.fillStyle = color;
		ctx.globalAlpha = 0.35 + 0.45 * rand();
		const size = 1 + rand() * 2.2;
		ctx.fillRect(rand() * n, rand() * n, size, size * (0.6 + rand() * 0.8));
	}
	ctx.globalAlpha = 1;
	// Joint entre dalles : une ligne fine, un peu plus sombre, sur deux bords (la répétition
	// complète le carré).
	ctx.fillStyle = hex(palette.seam);
	ctx.fillRect(0, 0, n, 4);
	ctx.fillRect(0, 0, 4, n);
}

/**
 * Matériau du sol, pour un disque de `radius` mètres (UV 0 → 1 sur le diamètre, comme
 * `CircleGeometry`). Le relief est seulement dessiné : la surface reste plane.
 */
export function createGymFloorMaterial(
	renderer: THREE.WebGLRenderer,
	radius: number,
	palette: FloorPalette = STUDIO_FLOOR
): THREE.MeshStandardMaterial {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = TILE_PIXELS;
	const ctx = canvas.getContext('2d');
	const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
	if (!ctx) {
		// Canvas 2D indisponible (très rare) : sol uni, comme avant.
		material.color.setHex(palette.base);
		return material;
	}
	drawTile(ctx, palette);
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
	const tiles = (2 * radius) / FLOOR_TILE_METERS;
	texture.repeat.set(tiles, tiles);
	// Une dalle commence sous le personnage (joints de part et d'autre, pas sous ses pieds).
	texture.offset.set(0.5, 0.5);
	// Netteté du sol vu en biais (coût négligeable, plafonné par l'appareil).
	texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
	material.map = texture;
	return material;
}

/**
 * Fait défiler le dessin du sol de `meters` le long de l'axe Z du monde (marche sur tapis
 * roulant, voir belt.ts). Le disque est couché (rotation X de −90°) : son axe V va vers −Z, et
 * une dalle de texture fait FLOOR_TILE_METERS.
 */
export function scrollFloor(material: THREE.MeshStandardMaterial, meters: number): void {
	const map = material.map;
	if (!map || !meters) return;
	map.offset.y = (((map.offset.y + meters / FLOOR_TILE_METERS) % 1) + 1) % 1;
}
