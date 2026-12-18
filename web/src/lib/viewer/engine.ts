/**
 * Moteur du lecteur 3D (Three.js), séparé du composant Svelte pour rester lisible.
 *
 * Fonctionnement :
 * 1. On charge l'avatar unique (`avatar.glb`), une seule fois pour toute l'app (cache).
 *    S'il n'existe pas encore, on utilise le mannequin provisoire fait de formes simples.
 * 2. On charge le clip de l'exercice (squelette + animation, sans maillage) et on l'applique
 *    à l'avatar avec un `AnimationMixer`, en associant les os par leur NOM.
 * 3. Boucle continue : une boucle = une répétition.
 *
 * Économie de batterie : on ne dessine que si quelque chose bouge (animation en cours,
 * rotation au doigt, changement de vue), et plus du tout quand le lecteur sort de l'écran.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clone as cloneWithSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { platform } from '../platform.ts';
import { createCachedFetch } from './file-cache.ts';
import { fetchGlb, GlbLoadError, type GlbErrorCode } from './glb.ts';
import { createRigidMannequin } from './mannequin.ts';
import { ClipBonesError, prepareClip } from './clip.ts';
import {
	BandUpdater,
	createPropMesh,
	HELD_PROPS,
	readPropData,
	type PropMaterials
} from './props.ts';
import { BONE_NAMES } from './skeleton.ts';
import {
	bodyYaw,
	CAMERA_FOV,
	cameraPosition,
	easeInOut,
	fitDistance,
	type ViewName
} from './views.ts';
import { contactEllipse } from './contact-shadow.ts';
import {
	CONTACT_OPACITY,
	GYM_ROOM_COLORS,
	VIEWER_COLORS,
	VIEWER_LIGHTS,
	VIEWER_SCENE,
	VIEWER_STAGE
} from './style.ts';
import { beltTravel, readBelt } from './belt.ts';
import { createGymFloorMaterial, DARK_FLOOR, scrollFloor, STUDIO_FLOOR } from './floor.ts';
import { createGymRoom, updateGymRoom, type GymRoom } from './gym-room.ts';

export type Speed = 0.5 | 1;
export type CameraView = ViewName | 'free';

export type ClipState =
	| { kind: 'none' }
	| { kind: 'ready'; duration: number; unknownBones: string[] }
	| { kind: 'error'; code: GlbErrorCode | 'bones' | 'no_animation' };

export interface LoadResult {
	/** `mannequin` = mannequin provisoire (pas encore d'avatar.glb). */
	avatar: 'file' | 'mannequin';
	clip: ClipState;
}

export interface EngineOptions {
	/** Appelé quand l'utilisateur fait tourner la vue au doigt (plus aucune vue prédéfinie). */
	onViewChange?: (view: CameraView) => void;
	/** Décor sombre au démarrage (mode sombre de l'app, B1b). */
	dark?: boolean;
}

// ---------------------------------------------------------------------------------------------
// Caches partagés par tous les lecteurs de l'app
// ---------------------------------------------------------------------------------------------

/** Avatar : `null` = fichier absent → mannequin provisoire. */
const avatarCache = new Map<string, Promise<GLTF | null>>();
/** Clips déjà téléchargés (adresses http seulement : un fichier local `blob:` change à chaque fois). */
const clipCache = new Map<string, Promise<GLTF>>();
const CLIP_CACHE_SIZE = 20;
/**
 * Téléchargement des clips : dans l'app native, gardés sur le téléphone (file-cache.ts) ;
 * dans la PWA, `platform.fileCache` est vide et c'est le service worker qui s'en occupe.
 */
const clipFetch = createCachedFetch(platform.fileCache, (url, init) => fetch(url, init));

async function parseGlb(buffer: ArrayBuffer, url: string): Promise<GLTF> {
	try {
		return await new GLTFLoader().parseAsync(buffer, '');
	} catch {
		throw new GlbLoadError('invalid', url);
	}
}

function loadAvatar(url: string): Promise<GLTF | null> {
	let promise = avatarCache.get(url);
	if (!promise) {
		promise = fetchGlb(url)
			.then((buffer) => parseGlb(buffer, url))
			.catch((err: unknown) => {
				if (err instanceof GlbLoadError && err.code === 'not_found') return null;
				avatarCache.delete(url); // erreur réseau : on réessaiera la prochaine fois
				throw err;
			});
		avatarCache.set(url, promise);
	}
	return promise;
}

function loadClip(url: string): Promise<GLTF> {
	const cacheable = /^https?:/i.test(url) || url.startsWith('/');
	const cached = cacheable ? clipCache.get(url) : undefined;
	if (cached) return cached;
	const promise = fetchGlb(url, clipFetch).then((buffer) => parseGlb(buffer, url));
	if (cacheable) {
		clipCache.set(url, promise);
		promise.catch(() => clipCache.delete(url));
		if (clipCache.size > CLIP_CACHE_SIZE) clipCache.delete(clipCache.keys().next().value!);
	}
	return promise;
}

// ---------------------------------------------------------------------------------------------

export class ViewerEngine {
	readonly canvas: HTMLCanvasElement;
	private readonly container: HTMLElement;
	private readonly options: EngineOptions;
	private readonly renderer: THREE.WebGLRenderer;
	private readonly scene = new THREE.Scene();
	private readonly camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.05, 50);
	private readonly controls: OrbitControls;
	private readonly timer = new THREE.Timer();
	/** Groupe retourné (échelle X = -1) pour le miroir gauche/droite. */
	private readonly pivot = new THREE.Group();
	private readonly ownedMaterials: THREE.Material[] = [];
	private environment: THREE.Texture | null = null;
	/** Salle de sport (style `salle`), murs cachés selon la caméra. */
	private gymRoom: GymRoom | null = null;

	private mixer: THREE.AnimationMixer | null = null;
	/** Accessoires du clip (chaise, tapis…) et brins d'élastique à suivre. */
	private readonly props = new THREE.Group();
	private bands: BandUpdater[] = [];
	private propMaterials: PropMaterials | null = null;
	private action: THREE.AnimationAction | null = null;
	/** Marche sur place : vitesse du sol qui défile (m/s, voir belt.ts) et dernier instant lu. */
	private beltSpeed = 0;
	private beltClipTime = 0;
	private playing = false;
	private view: CameraView = 'three_quarter';
	private target = new THREE.Vector3(0, 0.9, 0);
	private bodySize = { height: 1.75, width: 0.8 };
	/** Exercice près du sol : vue un peu plus plongeante pour bien voir le corps. */
	private lowPose = false;
	/** Orientation du corps au début du clip (allongé : vues tournées, voir bodyYaw). */
	private yaw = 0;
	private tween: { from: THREE.Vector3; to: THREE.Vector3; start: number } | null = null;
	private dirty = true;
	private floorMaterial: THREE.MeshStandardMaterial | null = null;
	/** Ombre de contact (B2) et os qui la déterminent. */
	private contactShadow: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null = null;
	private contactBones: THREE.Object3D[] = [];
	private contactOpacity: number = CONTACT_OPACITY.light;
	private visible = true;
	private disposed = false;
	private readonly resizeObserver: ResizeObserver;
	private readonly intersectionObserver: IntersectionObserver;

	/** @throws si WebGL n'est pas disponible sur l'appareil */
	constructor(container: HTMLElement, options: EngineOptions = {}) {
		this.container = container;
		this.options = options;
		const dpr = window.devicePixelRatio || 1;
		this.renderer = new THREE.WebGLRenderer({
			// Sur un écran très dense, l'anticrénelage coûte cher et se voit peu.
			antialias: dpr < 2,
			powerPreference: 'low-power'
		});
		// Section 8 : résolution limitée pour tenir 30 images/s sur un téléphone d'entrée de gamme.
		this.renderer.setPixelRatio(Math.min(dpr, 2));
		// Rendu « studio » : mappage de tons neutre (couleurs de la charte respectées).
		this.renderer.toneMapping = THREE.NeutralToneMapping;
		this.renderer.toneMappingExposure = VIEWER_LIGHTS.exposure;
		this.renderer.shadowMap.enabled = true;
		this.renderer.shadowMap.type = THREE.PCFShadowMap; // ombre douce via `shadow.radius`
		this.canvas = this.renderer.domElement;
		this.canvas.style.display = 'block';
		this.canvas.style.width = '100%';
		this.canvas.style.height = '100%';
		this.canvas.style.touchAction = 'none'; // le doigt fait tourner la vue, pas la page
		container.appendChild(this.canvas);

		this.buildStage();
		this.scene.add(this.pivot);
		this.pivot.add(this.props);

		this.controls = new OrbitControls(this.camera, this.canvas);
		this.controls.enablePan = false;
		this.controls.enableDamping = true;
		this.controls.dampingFactor = 0.12;
		this.controls.minPolarAngle = 0.15;
		this.controls.maxPolarAngle = Math.PI / 2 - 0.02; // jamais sous le sol
		this.controls.addEventListener('start', () => {
			this.tween = null;
			if (this.view !== 'free') {
				this.view = 'free';
				this.options.onViewChange?.('free');
			}
		});
		this.controls.addEventListener('change', () => (this.dirty = true));

		this.resizeObserver = new ResizeObserver(() => this.resize());
		this.resizeObserver.observe(container);
		this.intersectionObserver = new IntersectionObserver(([entry]) => {
			this.visible = entry.isIntersecting;
			this.updateLoop();
		});
		this.intersectionObserver.observe(container);
		this.timer.connect(document); // ne compte pas le temps passé dans un autre onglet
		this.resize();
		this.updateLoop();
	}

	/**
	 * Décor commun (charte) : fond uni, sol simple qui se fond dans le fond (brouillard),
	 * éclairage de studio : ambiance d'une pièce (reflets doux, sans fichier à télécharger),
	 * une lumière principale avec ombre douce et un contre-jour qui détache la silhouette.
	 */
	private buildStage(): void {
		// Style `salle` : pièce sombre fixe, quel que soit le thème de l'app. Style `studio` :
		// décor clair, ou foncé en mode sombre (B1b, voir setDarkStage).
		const salle = VIEWER_SCENE === 'salle';
		const stage = VIEWER_STAGE[this.options.dark ? 'dark' : 'light'];
		const background = salle ? GYM_ROOM_COLORS.background : stage.background;
		this.scene.background = new THREE.Color(background);
		this.scene.fog = new THREE.Fog(background, 4, 9);

		const pmrem = new THREE.PMREMGenerator(this.renderer);
		const room = new RoomEnvironment();
		this.environment = pmrem.fromScene(room, 0.04).texture;
		room.dispose();
		pmrem.dispose();
		this.scene.environment = this.environment;
		this.scene.environmentIntensity = VIEWER_LIGHTS.environmentIntensity;

		// Sol de salle de sport (dalles mouchetées), qui se fond dans le fond au loin.
		const FLOOR_RADIUS = 8;
		const floorMaterial = createGymFloorMaterial(
			this.renderer,
			FLOOR_RADIUS,
			salle ? DARK_FLOOR : STUDIO_FLOOR
		);
		if (!salle) floorMaterial.color.setHex(stage.floorTint);
		this.ownedMaterials.push(floorMaterial);
		this.floorMaterial = floorMaterial;
		const floor = new THREE.Mesh(new THREE.CircleGeometry(FLOOR_RADIUS, 64), floorMaterial);
		floor.rotation.x = -Math.PI / 2;
		floor.receiveShadow = true;
		this.scene.add(floor);
		if (salle) {
			this.gymRoom = createGymRoom();
			this.scene.add(this.gymRoom.object);
		}
		this.buildContactShadow();

		this.scene.add(
			new THREE.HemisphereLight(0xffffff, VIEWER_COLORS.floor, VIEWER_LIGHTS.ambientIntensity)
		);
		const key = new THREE.DirectionalLight(0xffffff, VIEWER_LIGHTS.keyIntensity);
		key.position.set(...VIEWER_LIGHTS.keyPosition);
		key.castShadow = true;
		// 2048 : ombre plus nette sous les pieds et les mains (coût faible : une seule lumière).
		key.shadow.mapSize.set(2048, 2048);
		const s = key.shadow.camera;
		s.left = s.bottom = -1.6;
		s.right = s.top = 1.6;
		s.near = 0.5;
		s.far = 10;
		key.shadow.radius = 5;
		key.shadow.bias = -0.0005;
		key.shadow.normalBias = 0.02;
		this.scene.add(key);

		const rim = new THREE.DirectionalLight(0xffffff, VIEWER_LIGHTS.rimIntensity);
		rim.position.set(...VIEWER_LIGHTS.rimPosition);
		this.scene.add(rim);
	}

	/**
	 * Ombre de contact (B2) : tache douce dessinée ici (dégradé radial, aucun fichier), posée
	 * juste au-dessus du tapis (1,2 cm) pour rester visible sous un exercice au sol.
	 */
	private buildContactShadow(): void {
		const size = 128;
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = size;
		const ctx = canvas.getContext('2d');
		if (!ctx) return; // très vieux navigateur : pas d'ombre de contact, rien de grave
		const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
		g.addColorStop(0, 'rgba(0,0,0,1)');
		g.addColorStop(0.45, 'rgba(0,0,0,0.55)');
		g.addColorStop(1, 'rgba(0,0,0,0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, size, size);
		const texture = new THREE.CanvasTexture(canvas);
		const material = new THREE.MeshBasicMaterial({
			map: texture,
			color: 0x000000,
			transparent: true,
			depthWrite: false,
			opacity: 0
		});
		this.ownedMaterials.push(material);
		const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
		const mesh = new THREE.Mesh(geometry, material);
		mesh.position.y = 0.014;
		mesh.renderOrder = 1;
		mesh.visible = false;
		this.contactShadow = mesh;
		this.contactOpacity =
			CONTACT_OPACITY[VIEWER_SCENE === 'salle' || this.options.dark ? 'dark' : 'light'];
		this.scene.add(mesh);
	}

	/** Recalcule l'ombre de contact d'après la pose courante (à chaque image animée). */
	private updateContactShadow(): void {
		const mesh = this.contactShadow;
		if (!mesh || this.contactBones.length === 0) return;
		this.pivot.updateMatrixWorld(true);
		const v = new THREE.Vector3();
		const points = this.contactBones.map((b) => b.getWorldPosition(v).toArray());
		const e = contactEllipse(points);
		mesh.visible = e !== null;
		if (!e) return;
		mesh.position.x = e.x;
		mesh.position.z = e.z;
		mesh.rotation.y = -e.angle;
		mesh.scale.set(e.length * 2, 1, e.width * 2);
		mesh.material.opacity = this.contactOpacity * e.strength;
	}

	/**
	 * Mode sombre de l'app (B1b) : fond, brouillard et sol foncés. La lumière du sol renvoyée
	 * sur le corps reste celle du décor clair, pour que le mannequin garde le même rendu.
	 */
	setDarkStage(dark: boolean): void {
		// Style `salle` : la pièce est toujours sombre, rien ne change avec le thème de l'app.
		if (VIEWER_SCENE === 'salle') return;
		const stage = VIEWER_STAGE[dark ? 'dark' : 'light'];
		if (this.scene.background instanceof THREE.Color)
			this.scene.background.setHex(stage.background);
		if (this.scene.fog instanceof THREE.Fog) this.scene.fog.color.setHex(stage.background);
		// Le sol est une texture (floor.ts) : sa couleur la teinte (blanc = telle quelle).
		this.floorMaterial?.color.setHex(stage.floorTint);
		this.contactOpacity = CONTACT_OPACITY[dark ? 'dark' : 'light'];
		this.updateContactShadow();
		this.dirty = true;
	}

	/**
	 * Charge l'avatar puis le clip. Une erreur sur le clip n'empêche pas d'afficher l'avatar
	 * immobile : le composant affiche alors un message.
	 */
	async load(avatarUrl: string, clipUrl: string | null, autoplay: boolean): Promise<LoadResult> {
		const avatarGltf = await loadAvatar(avatarUrl).catch(() => null);
		if (this.disposed) return { avatar: 'mannequin', clip: { kind: 'none' } };

		let model: THREE.Object3D;
		const bones = new Map<string, THREE.Object3D>();
		if (avatarGltf) {
			model = cloneWithSkeleton(avatarGltf.scene);
			model.traverse((o) => {
				if (BONE_NAMES.includes(o.name)) bones.set(o.name, o);
				if (o instanceof THREE.Mesh) {
					o.castShadow = true;
					// Un maillage skinné est masqué d'après sa sphère englobante de REPOS : assise
					// au sol, la tête est bien plus bas que debout, et les cheveux (maillage séparé)
					// disparaissaient quand la caméra cadre la pose basse. L'avatar est toujours à
					// l'écran : on ne le masque jamais.
					if ((o as THREE.SkinnedMesh).isSkinnedMesh) o.frustumCulled = false;
					for (const m of [o.material].flat()) {
						// Le miroir retourne le modèle : les faces doivent être visibles des deux côtés.
						m.side = THREE.DoubleSide;
						// Cheveux, cils (découpe alpha) : bords adoucis par l'anticrénelage, sans
						// le coût ni les erreurs d'ordre de la vraie transparence.
						if (m.alphaTest > 0) m.alphaToCoverage = true;
					}
				}
			});
		} else {
			const material = new THREE.MeshStandardMaterial({
				color: VIEWER_COLORS.body,
				roughness: 0.62,
				side: THREE.DoubleSide
			});
			this.ownedMaterials.push(material);
			const mannequin = createRigidMannequin(material);
			model = mannequin.object;
			for (const [name, bone] of mannequin.bones) bones.set(name, bone);
		}
		this.setModel(model);
		this.contactBones = [...bones.values()];

		const restPose = new Map(
			[...bones].map(([name, o]) => [name, { position: o.position.clone() }])
		);
		const clip = await this.loadClip(clipUrl, model, restPose, bones);
		if (clip.kind === 'ready') this.frameContent(model, clip.duration);
		if (clip.kind === 'ready' && autoplay) this.play();
		this.updateContactShadow();
		this.dirty = true;
		return { avatar: avatarGltf ? 'file' : 'mannequin', clip };
	}

	private async loadClip(
		url: string | null,
		model: THREE.Object3D,
		restPose: Map<string, { position: THREE.Vector3 }>,
		bones: Map<string, THREE.Object3D>
	): Promise<ClipState> {
		if (!url) return { kind: 'none' };
		try {
			const gltf = await loadClip(url);
			if (this.disposed) return { kind: 'none' };
			if (gltf.animations.length === 0) return { kind: 'error', code: 'no_animation' };
			const { clip, report } = prepareClip(gltf.animations, gltf.scene, restPose);
			this.mixer = new THREE.AnimationMixer(model);
			this.action = this.mixer.clipAction(clip);
			this.action.setLoop(THREE.LoopRepeat, Infinity);
			this.action.play();
			this.mixer.update(0); // première pose du clip, même en pause
			this.addProps(gltf.scene, bones);
			this.beltSpeed = readBelt(gltf.scene);
			this.beltClipTime = 0;
			return { kind: 'ready', duration: clip.duration, unknownBones: report.unknown };
		} catch (err) {
			if (err instanceof ClipBonesError) return { kind: 'error', code: 'bones' };
			if (err instanceof GlbLoadError) return { kind: 'error', code: err.code };
			console.error(err);
			return { kind: 'error', code: 'invalid' };
		}
	}

	private materials(): PropMaterials {
		if (!this.propMaterials) {
			const accent = new THREE.MeshStandardMaterial({
				color: VIEWER_COLORS.accent,
				roughness: 0.6
			});
			const soft = new THREE.MeshStandardMaterial({
				color: VIEWER_COLORS.accentSoft,
				roughness: 1
			});
			const glass = new THREE.MeshStandardMaterial({
				color: VIEWER_COLORS.wall,
				roughness: 1,
				transparent: true,
				opacity: 0.22,
				depthWrite: false
			});
			this.ownedMaterials.push(accent, soft, glass);
			this.propMaterials = { accent, soft, glass };
		}
		return this.propMaterials;
	}

	/** Remplace les nœuds `prop_*` du clip par des formes simples (voir props.ts). */
	private addProps(clipScene: THREE.Object3D, bones: Map<string, THREE.Object3D>): void {
		clipScene.updateMatrixWorld(true);
		clipScene.traverse((node) => {
			const data = readPropData(node);
			if (!data) return;
			const mats = this.materials();
			const mesh = createPropMesh(data, mats);
			node.matrixWorld.decompose(mesh.position, mesh.quaternion, new THREE.Vector3());
			// Les formes posées par createPropMesh gardent leur propre décalage local.
			const holder = new THREE.Group();
			holder.position.copy(mesh.position);
			holder.quaternion.copy(mesh.quaternion);
			mesh.position.set(0, 0, 0);
			mesh.quaternion.identity();
			holder.add(mesh);
			const hand = data.attach ? bones.get(data.attach) : undefined;
			if (HELD_PROPS.includes(data.kind) && hand) {
				// Tenu en main : suit l'os de la main (au creux de la paume).
				holder.position.set(0, -0.07, 0);
				holder.quaternion.identity();
				hand.add(holder);
				return;
			}
			this.props.add(holder);
			const from = data.from ? bones.get(data.from) : undefined;
			if (data.kind === 'band' && hand) {
				// Boucle entre deux os (chevilles, genoux) ou attache fixe.
				let anchor: THREE.Object3D = holder;
				if (from) {
					holder.visible = false;
					anchor = new THREE.Object3D();
					from.add(anchor);
				}
				const band = new BandUpdater(anchor, hand, this.pivot, mats.accent);
				this.props.add(band.mesh);
				this.bands.push(band);
			}
			const left = bones.get('hand_l');
			const right = bones.get('hand_r');
			if (data.kind === 'stick' && left && right) {
				// Bâton tenu à deux mains (dépasse de 12 cm de chaque côté).
				const anchor = new THREE.Object3D();
				anchor.position.set(0, -0.07, 0);
				right.add(anchor);
				const target = new THREE.Object3D();
				target.position.set(0, -0.07, 0);
				left.add(target);
				const stick = new BandUpdater(anchor, target, this.pivot, mats.accent, 0.014, 0.12);
				this.props.add(stick.mesh);
				this.bands.push(stick);
			}
		});
		this.updateBands();
	}

	private updateBands(): void {
		if (this.bands.length === 0) return;
		this.pivot.updateMatrixWorld(true);
		for (const band of this.bands) band.update();
	}

	/**
	 * Recadre la caméra sur tout ce que montre le clip (corps en mouvement + accessoires) :
	 * un exercice allongé ou à quatre pattes n'a pas la taille d'un corps debout.
	 */
	private frameContent(model: THREE.Object3D, duration: number): void {
		if (!this.mixer || !this.action) return;
		const box = new THREE.Box3();
		const steps = 8;
		for (let i = 0; i < steps; i++) {
			this.action.time = (duration * i) / steps;
			this.mixer.update(0);
			model.updateMatrixWorld(true);
			// Un maillage skinné garde en cache sa boîte englobante, calculée une seule fois
			// (première image) : on la recalcule pour la pose courante, sinon une fente ou un
			// exercice à genoux serait cadré sur la pose de départ et coupé en bas.
			model.traverse((o) => {
				if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).computeBoundingBox();
			});
			box.expandByObject(model);
		}
		this.action.time = 0;
		this.mixer.update(0);
		model.updateMatrixWorld(true);
		// Orientation du corps à la pose de départ, dans le repère du pivot (avant miroir).
		const pelvis = model.getObjectByName('pelvis');
		const head = model.getObjectByName('head');
		if (pelvis && head) {
			const p = this.pivot.worldToLocal(pelvis.getWorldPosition(new THREE.Vector3()));
			const h = this.pivot.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
			this.yaw = bodyYaw(p.toArray(), h.toArray());
		}
		this.props.updateMatrixWorld(true);
		for (const child of this.props.children) {
			// Le mur est immense et translucide : il ne compte pas pour le cadrage.
			if (child.children[0]?.userData.noFraming) continue;
			box.expandByObject(child);
		}
		this.updateBands();
		if (box.isEmpty()) return;
		const size = box.getSize(new THREE.Vector3());
		const center = box.getCenter(new THREE.Vector3());
		this.bodySize = { height: Math.max(size.y, 0.5), width: Math.max(size.x, size.z, 0.4) };
		this.lowPose = size.y < 1.05; // allongé, à quatre pattes…
		this.target.set(center.x, center.y, center.z);
		this.controls.target.copy(this.target);
		this.setView(this.view === 'free' ? 'three_quarter' : this.view, false);
	}

	private setModel(model: THREE.Object3D): void {
		this.pivot.add(model);
		// Cadrage sur le corps entier en pose de repos.
		const box = new THREE.Box3().setFromObject(model);
		const size = box.getSize(new THREE.Vector3());
		this.bodySize = { height: Math.max(size.y, 0.5), width: Math.max(size.x, size.z, 0.4) };
		this.target.set(0, box.min.y + size.y / 2, 0);
		this.controls.target.copy(this.target);
		this.setView(this.view === 'free' ? 'three_quarter' : this.view, false);
	}

	private distance(): number {
		const { height, width } = this.bodySize;
		return fitDistance(height, width, CAMERA_FOV, this.camera.aspect);
	}

	// --- Commandes ----------------------------------------------------------------------------

	play(): void {
		if (!this.action) return;
		this.playing = true;
		this.updateLoop();
	}

	pause(): void {
		this.playing = false;
		this.dirty = true;
	}

	get isPlaying(): boolean {
		return this.playing;
	}

	setSpeed(speed: Speed): void {
		if (this.mixer) this.mixer.timeScale = speed;
	}

	setMirror(mirrored: boolean): void {
		this.pivot.scale.x = mirrored ? -1 : 1;
		this.dirty = true;
		// La vue suit le miroir (voir cameraPosition) ; une vue libre reste où l'utilisateur l'a mise.
		if (this.view !== 'free') this.setView(this.view, false);
	}

	setView(view: ViewName, animate = true): void {
		// Le sol se fond dans le fond au-delà du personnage, quelle que soit la distance.
		if (this.scene.fog instanceof THREE.Fog) {
			const d = this.distance();
			this.scene.fog.near = d + 1.2;
			this.scene.fog.far = d + 5;
		}
		const to = new THREE.Vector3(
			...cameraPosition(
				view,
				this.target.toArray(),
				this.distance(),
				this.lowPose ? 18 : 0,
				this.pivot.scale.x < 0,
				this.yaw
			)
		);
		this.view = view;
		this.controls.target.copy(this.target);
		if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			this.tween = { from: this.camera.position.clone(), to, start: performance.now() };
		} else {
			this.tween = null;
			this.camera.position.copy(to);
			this.controls.update();
		}
		this.dirty = true;
		this.updateLoop();
	}

	// --- Boucle de rendu ------------------------------------------------------------------------

	private resize(): void {
		const { clientWidth: w, clientHeight: h } = this.container;
		if (w === 0 || h === 0) return;
		this.renderer.setSize(w, h, false);
		const previousDistance = this.camera.position.distanceTo(this.target);
		this.camera.aspect = w / h;
		this.camera.updateProjectionMatrix();
		if (this.view !== 'free') {
			this.setView(this.view, false);
		} else if (previousDistance > 0) {
			// Vue libre : même direction, distance adaptée au nouveau format.
			const dir = this.camera.position.clone().sub(this.target).normalize();
			this.camera.position.copy(this.target).addScaledVector(dir, this.distance());
		}
		this.dirty = true;
		this.render();
	}

	private updateLoop(): void {
		const run = this.visible && !this.disposed;
		this.renderer.setAnimationLoop(run ? (time) => this.tick(time) : null);
	}

	private tick(time: number): void {
		this.timer.update(time);
		const dt = Math.min(this.timer.getDelta(), 0.1); // pas de saut après une pause du navigateur
		if (this.playing && this.mixer) {
			this.mixer.update(dt);
			this.scrollBelt();
			this.updateBands();
			this.updateContactShadow();
			this.dirty = true;
		}
		if (this.tween) {
			const t = (performance.now() - this.tween.start) / 450;
			this.camera.position.lerpVectors(this.tween.from, this.tween.to, easeInOut(t));
			if (t >= 1) this.tween = null;
			this.dirty = true;
		}
		this.controls.update(dt); // inertie de la rotation au doigt
		if (this.dirty) this.render();
	}

	/** Fait avancer le sol d'un clip de marche au rythme du clip (pause, vitesse comprises). */
	private scrollBelt(): void {
		if (!this.beltSpeed || !this.action || !this.floorMaterial) return;
		const now = this.action.time;
		const duration = this.action.getClip().duration;
		scrollFloor(this.floorMaterial, beltTravel(this.beltSpeed, this.beltClipTime, now, duration));
		this.beltClipTime = now;
	}

	private render(): void {
		this.dirty = false;
		if (this.gymRoom) updateGymRoom(this.gymRoom, this.camera);
		this.renderer.render(this.scene, this.camera);
	}

	/** Libère la mémoire de la carte graphique (à appeler en quittant la page). */
	dispose(): void {
		if (this.disposed) return;
		this.disposed = true;
		this.renderer.setAnimationLoop(null);
		this.resizeObserver.disconnect();
		this.intersectionObserver.disconnect();
		this.timer.dispose();
		this.controls.dispose();
		if (this.mixer) {
			this.mixer.stopAllAction();
			this.mixer.uncacheRoot(this.mixer.getRoot());
		}
		this.scene.traverse((o) => {
			if (o instanceof THREE.Mesh) {
				o.geometry.dispose();
				for (const m of [o.material].flat()) {
					for (const value of Object.values(m)) {
						if (value instanceof THREE.Texture) value.dispose();
					}
					m.dispose();
				}
			}
		});
		this.ownedMaterials.forEach((m) => m.dispose());
		this.environment?.dispose();
		this.renderer.dispose();
		// Les navigateurs limitent le nombre de contextes WebGL : on rend celui-ci tout de suite.
		this.renderer.forceContextLoss();
		this.canvas.remove();
	}
}
