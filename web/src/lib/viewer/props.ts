/**
 * Accessoires des clips (chaise, tapis, serviette roulée, élastique, mur, marche, haltère,
 * bâton).
 *
 * Dans le fichier .glb d'un clip, un accessoire est un simple nœud vide nommé `prop_<type>`,
 * avec ses réglages dans `extras` (userData) : position et orientation viennent du nœud.
 * Le lecteur le remplace par une forme simple, dans la couleur d'accent de la charte
 * (section 9 : « couleur d'accent unique pour le matériel »). Ainsi un clip fait dans Blender
 * peut aussi poser ses accessoires : il suffit d'un « Empty » bien nommé.
 */
import * as THREE from 'three';
import type { PropKind, PropSpec } from './clip-builder.ts';

export const PROP_KINDS: readonly PropKind[] = [
	'chair',
	'mat',
	'towel',
	'band',
	'wall',
	'step',
	'dumbbell',
	'stick',
	'table',
	'incline',
	'bike'
];

/**
 * Accessoires tenus en main : le lecteur les accroche à l'os de la main (`attach`) au lieu de
 * les laisser à leur place. Le bâton va d'une main à l'autre (recalculé à chaque image).
 */
export const HELD_PROPS: readonly PropKind[] = ['dumbbell'];

export interface PropData {
	kind: PropKind;
	height?: number;
	attach?: string;
	from?: string;
}

/** Nœud à exporter dans le .glb d'un clip. */
export function propNode(spec: PropSpec): THREE.Object3D {
	const node = new THREE.Object3D();
	node.name = `prop_${spec.kind}`;
	node.position.set(...spec.position);
	node.rotation.y = THREE.MathUtils.degToRad(spec.yaw ?? 0);
	const data: PropData = { kind: spec.kind };
	if (spec.height !== undefined) data.height = spec.height;
	if (spec.attach) data.attach = spec.attach;
	if (spec.from) data.from = spec.from;
	node.userData = { kinesuivi_prop: data };
	return node;
}

/**
 * Lit les réglages d'un nœud chargé (null si ce n'est pas un accessoire connu).
 * Un simple « Empty » Blender nommé `prop_chair` (ou `prop_chair.001`) suffit : sans réglages,
 * les valeurs par défaut s'appliquent (chaise de 45 cm…).
 */
export function readPropData(node: THREE.Object3D): PropData | null {
	const raw = (node.userData as { kinesuivi_prop?: unknown }).kinesuivi_prop;
	if (!raw || typeof raw !== 'object') {
		const fromName = /^prop_([a-z]+)(?:[._]\d+)?$/.exec(node.name)?.[1];
		return PROP_KINDS.includes(fromName as PropKind) ? { kind: fromName as PropKind } : null;
	}
	const data = raw as Record<string, unknown>;
	if (!PROP_KINDS.includes(data.kind as PropKind)) return null;
	const height =
		typeof data.height === 'number' && Number.isFinite(data.height) ? data.height : undefined;
	const attach = typeof data.attach === 'string' ? data.attach : undefined;
	const from = typeof data.from === 'string' ? data.from : undefined;
	return { kind: data.kind as PropKind, height, attach, from };
}

/** Planche inclinée : pente (degrés), longueur, épaisseur, largeur (mètres). */
export const INCLINE = { angle: 25, length: 0.6, thickness: 0.025, width: 0.5 } as const;

/**
 * Hauteur du DESSUS de la planche inclinée à la distance `z` (m, vers l'avant) de son centre.
 */
export function inclineTop(z: number): number {
	const t = THREE.MathUtils.degToRad(INCLINE.angle);
	const center = (INCLINE.length / 2) * Math.sin(t) + (INCLINE.thickness / 2) * Math.cos(t);
	return center + INCLINE.thickness / 2 / Math.cos(t) - z * Math.tan(t);
}

/**
 * Vélo d'appartement (D3) : repères depuis le DESSUS DE LA SELLE (mètres, monde). Le nœud du
 * clip est posé au sol sous l'axe du pédalier ; `height` = hauteur du dessus de la selle.
 * Les pédales ne sont pas dessinées (un accessoire ne s'anime pas) : le pied tourne autour de
 * l'axe, sur un cercle de rayon `crank`.
 */
export const BIKE = {
	/** Selle → axe du pédalier : vers le bas, et vers l'avant. */
	crankBelow: 0.5,
	crankAhead: 0.17,
	/** Longueur de manivelle (cercle décrit par la pédale). */
	crank: 0.15,
	/** Guidon (milieu) : au-dessus et en avant de la selle. */
	barAbove: 0.17,
	barAhead: 0.45
} as const;

export interface PropMaterials {
	/** Matériel : couleur d'accent. */
	accent: THREE.Material;
	/** Tapis : accent adouci (une grande surface orange écraserait l'image). */
	soft: THREE.Material;
	/** Mur : translucide, pour ne pas cacher le patient vu de face. */
	glass: THREE.Material;
}

function box(w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) {
	const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
	mesh.position.set(x, y, z);
	return mesh;
}

function post(height: number, x: number, z: number, radius: number, m: THREE.Material) {
	const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 10), m);
	mesh.position.set(x, height / 2, z);
	return mesh;
}

/** Chaise simple : assise à `seat` m, dossier du côté −Z (derrière la personne assise). */
function chair(seat: number, m: THREE.Material): THREE.Group {
	const g = new THREE.Group();
	const half = 0.2;
	g.add(box(0.44, 0.035, 0.42, 0, seat - 0.0175, 0, m));
	for (const x of [-half, half]) {
		for (const z of [-half + 0.01, half - 0.01]) g.add(post(seat - 0.035, x, z, 0.014, m));
		g.add(post(seat + 0.42, x, -half + 0.01, 0.014, m)); // montants du dossier
	}
	g.add(box(0.44, 0.07, 0.025, 0, seat + 0.37, -half + 0.01, m));
	return g;
}

/**
 * Forme d'un accessoire (repère du nœud). L'élastique est un cas à part : seule son
 * attache fixe est créée ici, le brin est recalculé à chaque image (voir `BandUpdater`).
 */
export function createPropMesh(data: PropData, mats: PropMaterials): THREE.Object3D {
	let object: THREE.Object3D;
	switch (data.kind) {
		case 'chair':
			object = chair(THREE.MathUtils.clamp(data.height ?? 0.45, 0.3, 0.7), mats.accent);
			break;
		case 'mat':
			object = box(1.9, 0.012, 0.62, 0, 0.006, 0, mats.soft);
			break;
		case 'towel': {
			const d = THREE.MathUtils.clamp(data.height ?? 0.09, 0.03, 0.2);
			const mesh = new THREE.Mesh(new THREE.CylinderGeometry(d / 2, d / 2, 0.36, 16), mats.accent);
			mesh.rotation.x = Math.PI / 2; // axe horizontal, en travers de la jambe
			mesh.position.y = d / 2;
			object = mesh;
			break;
		}
		case 'wall':
			object = box(0.9, 1.8, 0.04, 0, 0.9, 0.02, mats.glass);
			object.userData.noFraming = true;
			break;
		case 'band': {
			const hook = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), mats.accent);
			object = hook;
			break;
		}
		case 'step': {
			// Marche d'escalier (ou step) : la hauteur est celle du dessus.
			const h = THREE.MathUtils.clamp(data.height ?? 0.17, 0.08, 0.3);
			object = box(0.7, h, 0.36, 0, h / 2, 0, mats.accent);
			break;
		}
		case 'dumbbell': {
			// Haltère court tenu dans la main : barre en travers de la paume (axe X de la main,
			// la paume du mannequin étant plate dans ce plan).
			const g = new THREE.Group();
			const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 10), mats.accent);
			bar.rotation.z = Math.PI / 2;
			g.add(bar);
			for (const x of [-0.075, 0.075]) {
				const weight = new THREE.Mesh(
					new THREE.CylinderGeometry(0.035, 0.035, 0.04, 14),
					mats.accent
				);
				weight.rotation.z = Math.PI / 2;
				weight.position.x = x;
				g.add(weight);
			}
			object = g;
			break;
		}
		case 'table': {
			// Table (avant-bras posé dessus) : plateau 0,8 × 0,6 m, hauteur = dessus du plateau.
			const h = THREE.MathUtils.clamp(data.height ?? 0.72, 0.5, 0.95);
			const g = new THREE.Group();
			g.add(box(0.8, 0.03, 0.6, 0, h - 0.015, 0, mats.accent));
			for (const x of [-0.37, 0.37])
				for (const z of [-0.27, 0.27])
					g.add(box(0.04, h - 0.03, 0.04, x, (h - 0.03) / 2, z, mats.accent));
			object = g;
			break;
		}
		case 'incline': {
			// Planche inclinée (squat sur plan incliné, D3) : planche de 60 × 50 cm à 25°, bord
			// bas au sol vers l'avant (+Z), bord haut vers l'arrière posé sur une cale.
			const g = new THREE.Group();
			const { angle, length, thickness, width } = INCLINE;
			const t = THREE.MathUtils.degToRad(angle);
			const board = box(width, thickness, length, 0, 0, 0, mats.accent);
			board.rotation.x = t; // le bout +Z descend
			board.position.y = (length / 2) * Math.sin(t) + (thickness / 2) * Math.cos(t);
			g.add(board);
			// Cale sous le bord haut (ne dépasse pas sous la planche).
			const rise = length * Math.sin(t);
			g.add(box(width, rise, 0.05, 0, rise / 2, -(length / 2) * Math.cos(t) + 0.03, mats.accent));
			object = g;
			break;
		}
		case 'bike': {
			object = bike(THREE.MathUtils.clamp(data.height ?? 0.86, 0.7, 1.05), mats);
			break;
		}
		case 'stick': {
			// Le bâton est dessiné par un `BandUpdater` épais d'une main à l'autre : ici, rien.
			object = new THREE.Group();
			break;
		}
	}
	object.traverse((o) => {
		if (o instanceof THREE.Mesh) {
			o.castShadow = data.kind !== 'wall' && data.kind !== 'mat';
			o.receiveShadow = true;
		}
	});
	return object;
}

/**
 * Vélo d'appartement vu simplement : pied au sol, cadre, selle, guidon, volant d'inertie à
 * l'avant et disque du pédalier. Origine = sol sous l'axe du pédalier, l'avant vers +Z.
 */
function bike(seatTop: number, mats: PropMaterials): THREE.Group {
	const g = new THREE.Group();
	const m = mats.accent;
	const crankY = seatTop - BIKE.crankBelow;
	const seatZ = -BIKE.crankAhead;
	// Pieds au sol (deux barres en travers) et poutre qui les relie.
	g.add(box(0.5, 0.04, 0.06, 0, 0.02, seatZ - 0.15, m));
	g.add(box(0.5, 0.04, 0.06, 0, 0.02, 0.45, m));
	g.add(box(0.06, 0.04, 0.66, 0, 0.02, 0.15, m));
	// Tube de selle (incliné de la poutre à la selle) et selle.
	const tubeLen = Math.hypot(seatTop - 0.07, 0.15);
	const tube = box(0.045, tubeLen, 0.045, 0, (seatTop - 0.03) / 2, seatZ - 0.075, m);
	tube.rotation.x = Math.atan2(0.15, seatTop - 0.07);
	g.add(tube);
	g.add(box(0.08, 0.05, 0.18, 0, seatTop - 0.025, seatZ - 0.04, m));
	// Colonne avant jusqu'au guidon, guidon en travers.
	const barY = seatTop + BIKE.barAbove;
	const barZ = seatZ + BIKE.barAhead;
	const column = box(0.05, barY - 0.04, 0.05, 0, (barY - 0.04) / 2 + 0.02, barZ - 0.04, m);
	g.add(column);
	const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.54, 10), m);
	bar.rotation.z = Math.PI / 2;
	bar.position.set(0, barY, barZ);
	g.add(bar);
	// Volant d'inertie (disque vertical) entre le pédalier et la colonne.
	const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 28), mats.soft);
	wheel.rotation.z = Math.PI / 2;
	wheel.position.set(0, 0.24, 0.3);
	g.add(wheel);
	// Carter du pédalier : disque plat, au milieu entre les pieds.
	const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 20), m);
	hub.rotation.z = Math.PI / 2;
	hub.position.set(0, crankY, 0);
	g.add(hub);
	return g;
}

/**
 * Place la forme d'un accessoire là où est son nœud dans le clip : un support (`holder`) prend
 * la position et l'orientation du nœud, la forme garde SA propre pose locale (serviette
 * couchée en travers, mur et marche posés sur le sol). Avant le 18/12/2026, le lecteur
 * effaçait cette pose : serviette debout, marche et mur à moitié sous le sol.
 */
export function placeProp(node: THREE.Object3D, shape: THREE.Object3D): THREE.Group {
	node.updateWorldMatrix(true, false);
	const holder = new THREE.Group();
	node.matrixWorld.decompose(holder.position, holder.quaternion, new THREE.Vector3());
	holder.add(shape);
	return holder;
}

/**
 * Brin d'élastique entre une attache fixe et un os (la main), mis à jour à chaque image.
 * Sert aussi au bâton (entre les deux mains, plus épais et dépassant un peu de chaque côté).
 */
export class BandUpdater {
	readonly mesh: THREE.Mesh;
	private readonly from = new THREE.Vector3();
	private readonly to = new THREE.Vector3();
	private readonly up = new THREE.Vector3(0, 1, 0);

	private readonly anchor: THREE.Object3D;
	private readonly hand: THREE.Object3D;
	/** Dépassement à chaque bout (bâton), en mètres. */
	private readonly overhang: number;
	private readonly space: THREE.Object3D;

	/**
	 * @param anchor attache fixe ; @param hand os qui tire ; @param space repère du brin
	 */
	constructor(
		anchor: THREE.Object3D,
		hand: THREE.Object3D,
		space: THREE.Object3D,
		material: THREE.Material,
		radius = 0.009,
		overhang = 0
	) {
		this.overhang = overhang;
		this.anchor = anchor;
		this.hand = hand;
		this.space = space;
		// Cylindre de hauteur 1, étiré à la bonne longueur à chaque mise à jour.
		const geometry = new THREE.CylinderGeometry(radius, radius, 1, 8);
		geometry.translate(0, 0.5, 0);
		this.mesh = new THREE.Mesh(geometry, material);
		this.mesh.castShadow = true;
	}

	update(): void {
		this.anchor.getWorldPosition(this.from);
		this.hand.getWorldPosition(this.to);
		this.space.worldToLocal(this.from);
		this.space.worldToLocal(this.to);
		const dir = this.to.clone().sub(this.from);
		const length = dir.length();
		dir.normalize();
		this.mesh.position.copy(this.from).addScaledVector(dir, -this.overhang);
		this.mesh.quaternion.setFromUnitVectors(this.up, dir);
		this.mesh.scale.set(1, Math.max(length + 2 * this.overhang, 0.001), 1);
	}
}
