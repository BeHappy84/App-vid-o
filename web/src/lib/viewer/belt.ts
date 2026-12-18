/**
 * Marche « sur tapis roulant » : les clips de marche gardent le corps sur place (la boucle ne
 * peut pas avancer sans saut) ; le pied d'appui recule donc sous le corps. Pour qu'il ne
 * glisse pas sur un sol immobile, le lecteur fait défiler le sol à la même vitesse : le pied
 * reste posé sur le sol qui passe, comme sur un tapis roulant.
 *
 * La vitesse est écrite dans le .glb du clip : nœud vide `belt` avec
 * `userData.kinesuivi_belt = { speed }` (mètres par seconde le long de l'axe Z, négatif = le sol
 * recule sous une marche en avant). Un clip fait dans Blender peut porter le même nœud
 * (propriété personnalisée `kinesuivi_belt`).
 */
import * as THREE from 'three';

export const BELT_NODE = 'belt';

/** Nœud à exporter dans le .glb d'un clip de marche. */
export function beltNode(speed: number): THREE.Object3D {
	const node = new THREE.Object3D();
	node.name = BELT_NODE;
	node.userData = { kinesuivi_belt: { speed } };
	return node;
}

/** Vitesse du sol d'un clip chargé (0 s'il n'y en a pas). */
export function readBelt(scene: THREE.Object3D): number {
	let speed = 0;
	scene.traverse((node) => {
		const raw = (node.userData as { kinesuivi_belt?: { speed?: unknown } }).kinesuivi_belt;
		if (raw && typeof raw.speed === 'number' && Number.isFinite(raw.speed)) speed = raw.speed;
	});
	return speed;
}

/**
 * Distance parcourue par le sol entre deux instants du clip (secondes), boucle comprise :
 * quand le clip reboucle (`next` < `previous`), le sol continue d'avancer, sans retour en
 * arrière.
 */
export function beltTravel(
	speed: number,
	previous: number,
	next: number,
	duration: number
): number {
	if (!speed || duration <= 0) return 0;
	let dt = next - previous;
	if (dt < 0) dt += duration;
	return speed * dt;
}
