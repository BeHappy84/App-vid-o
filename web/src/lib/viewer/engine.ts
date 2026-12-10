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
import { clone as cloneWithSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { platform } from '../platform.ts';
import { createCachedFetch } from './file-cache.ts';
import { fetchGlb, GlbLoadError, type GlbErrorCode } from './glb.ts';
import { createRigidMannequin } from './mannequin.ts';
import { ClipBonesError, prepareClip } from './clip.ts';
import { BONE_NAMES } from './skeleton.ts';
import { CAMERA_FOV, cameraPosition, easeInOut, fitDistance, type ViewName } from './views.ts';
import { VIEWER_COLORS, VIEWER_LIGHTS } from './style.ts';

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

	private mixer: THREE.AnimationMixer | null = null;
	private action: THREE.AnimationAction | null = null;
	private playing = false;
	private view: CameraView = 'three_quarter';
	private target = new THREE.Vector3(0, 0.9, 0);
	private bodySize = { height: 1.75, width: 0.8 };
	private tween: { from: THREE.Vector3; to: THREE.Vector3; start: number } | null = null;
	private dirty = true;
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

	/** Décor commun (charte) : fond uni, sol simple, une lumière principale + ambiance. */
	private buildStage(): void {
		this.scene.background = new THREE.Color(VIEWER_COLORS.background);

		const floorMaterial = new THREE.MeshStandardMaterial({
			color: VIEWER_COLORS.floor,
			roughness: 1
		});
		this.ownedMaterials.push(floorMaterial);
		const floor = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), floorMaterial);
		floor.rotation.x = -Math.PI / 2;
		floor.receiveShadow = true;
		this.scene.add(floor);

		this.scene.add(
			new THREE.HemisphereLight(0xffffff, VIEWER_COLORS.floor, VIEWER_LIGHTS.ambientIntensity)
		);
		const key = new THREE.DirectionalLight(0xffffff, VIEWER_LIGHTS.keyIntensity);
		key.position.set(...VIEWER_LIGHTS.keyPosition);
		key.castShadow = true;
		key.shadow.mapSize.set(1024, 1024);
		const s = key.shadow.camera;
		s.left = s.bottom = -1.4;
		s.right = s.top = 1.4;
		s.near = 0.5;
		s.far = 9;
		key.shadow.radius = 4;
		key.shadow.bias = -0.0005;
		key.shadow.normalBias = 0.02;
		this.scene.add(key);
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
					// Le miroir retourne le modèle : les faces doivent être visibles des deux côtés.
					for (const m of [o.material].flat()) m.side = THREE.DoubleSide;
				}
			});
		} else {
			const material = new THREE.MeshStandardMaterial({
				color: VIEWER_COLORS.body,
				roughness: 0.85,
				side: THREE.DoubleSide
			});
			this.ownedMaterials.push(material);
			const mannequin = createRigidMannequin(material);
			model = mannequin.object;
			for (const [name, bone] of mannequin.bones) bones.set(name, bone);
		}
		this.setModel(model);

		const restPose = new Map(
			[...bones].map(([name, o]) => [name, { position: o.position.clone() }])
		);
		const clip = await this.loadClip(clipUrl, model, restPose);
		if (clip.kind === 'ready' && autoplay) this.play();
		this.dirty = true;
		return { avatar: avatarGltf ? 'file' : 'mannequin', clip };
	}

	private async loadClip(
		url: string | null,
		model: THREE.Object3D,
		restPose: Map<string, { position: THREE.Vector3 }>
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
			return { kind: 'ready', duration: clip.duration, unknownBones: report.unknown };
		} catch (err) {
			if (err instanceof ClipBonesError) return { kind: 'error', code: 'bones' };
			if (err instanceof GlbLoadError) return { kind: 'error', code: err.code };
			console.error(err);
			return { kind: 'error', code: 'invalid' };
		}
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
	}

	setView(view: ViewName, animate = true): void {
		const to = new THREE.Vector3(...cameraPosition(view, this.target.toArray(), this.distance()));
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

	private render(): void {
		this.dirty = false;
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
		this.renderer.dispose();
		// Les navigateurs limitent le nombre de contextes WebGL : on rend celui-ci tout de suite.
		this.renderer.forceContextLoss();
		this.canvas.remove();
	}
}
