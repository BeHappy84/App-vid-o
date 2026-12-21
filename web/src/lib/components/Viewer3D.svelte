<!--
	Lecteur 3D d'un exercice (section 8 du cahier des charges).

	- `clipUrl` : fichier .glb de l'animation (`null` = pas encore d'animation → mannequin
	  immobile et « Animation à venir »).
	- Three.js est chargé seulement quand un lecteur apparaît (import dynamique) : les autres
	  pages de l'app restent légères.
	- Tout le travail 3D est dans `#lib/viewer/engine.ts` ; ce composant gère les boutons et
	  les messages.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { asset } from '$app/paths';
	import type { CameraView, LoadResult, Speed, ViewerEngine } from '#lib/viewer/engine.ts';
	import { VIEW_LABELS, type ViewName } from '#lib/viewer/views.ts';
	import { theme } from '#lib/theme.svelte.ts';
	import { AVATAR_FILES, VIEWER_SCENE } from '#lib/viewer/style.ts';

	interface Props {
		clipUrl: string | null;
		/** Nom de l'exercice, lu par les lecteurs d'écran. */
		label: string;
		/** Affiche les détails techniques utiles au kiné (os non reconnus). */
		showDiagnostics?: boolean;
		/** Miroir au démarrage (ex. exercice prescrit côté droit, animation faite à gauche). */
		initialMirrored?: boolean;
		/** Bouton « Miroir » visible (le patient n'en a pas besoin : le côté est déjà choisi). */
		showMirror?: boolean;
		/** Mention « mannequin provisoire » (utile au kiné, inutile au patient). */
		showAvatarNote?: boolean;
		/**
		 * Description textuelle du mouvement (movement-description.ts), reliée à l'image par
		 * aria-describedby : lue par les lecteurs d'écran (WCAG 1.1.1, RGAA thème 1).
		 */
		description?: string[];
		/** Vue de départ choisie par le kiné pour cet exercice (trois-quarts par défaut). */
		initialView?: ViewName;
	}

	let {
		clipUrl,
		label,
		showDiagnostics = false,
		initialMirrored = false,
		showMirror = true,
		showAvatarNote = true,
		description = [],
		initialView = 'three_quarter'
	}: Props = $props();
	const uid = $props.id();
	const descriptionId = `viewer-desc-${uid}`;

	// L'avatar définitif n'existe pas encore : `asset()` ne connaît que les fichiers présents,
	// d'où la conversion de type. Absent → mannequin provisoire (géré par le moteur).
	const AVATAR_URL = asset(AVATAR_FILES[VIEWER_SCENE] as Parameters<typeof asset>[0]);
	const VIEWS: ViewName[] = ['front', 'side', 'three_quarter'];
	const SPEEDS: { value: Speed; label: string }[] = [
		{ value: 0.5, label: '×0,5' },
		{ value: 1, label: '×1' }
	];

	const CLIP_ERRORS = {
		not_found: "Le fichier d'animation est introuvable.",
		invalid: "Ce fichier n'est pas une animation .glb lisible.",
		network: "Impossible de télécharger l'animation. Vérifie ta connexion.",
		too_large: "Le fichier d'animation est trop lourd.",
		no_animation: 'Ce fichier ne contient aucune animation (est-ce un avatar ?).',
		bones: "Cette animation n'utilise pas le squelette de KinéSuivi : elle ne peut pas être jouée."
	} as const;

	let host: HTMLDivElement;
	let engine: ViewerEngine | null = null;
	let status = $state<'loading' | 'ready' | 'no_webgl' | 'failed'>('loading');
	let result = $state<LoadResult | null>(null);
	let playing = $state(false);
	let speed = $state<Speed>(1);
	let view = $state<CameraView>(untrack(() => initialView));
	// Le kiné change la vue de départ dans le formulaire : l'aperçu suit.
	$effect(() => {
		const next = initialView;
		untrack(() => {
			view = next;
			engine?.setView(next);
		});
	});
	let mirrored = $state(untrack(() => initialMirrored));
	let reloadCount = $state(0);

	const clipReady = $derived(result?.clip.kind === 'ready');

	// Un lecteur neuf à chaque changement de clip ; libéré (dispose) en quittant la page.
	$effect(() => {
		const url = clipUrl;
		void reloadCount; // « Réessayer »
		let cancelled = false;
		let current: ViewerEngine | null = null;
		status = 'loading';
		result = null;

		(async () => {
			const { ViewerEngine } = await import('#lib/viewer/engine.ts');
			if (cancelled) return;
			try {
				current = new ViewerEngine(host, {
					onViewChange: (v) => (view = v),
					dark: untrack(() => theme.dark)
				});
			} catch (err) {
				console.error(err);
				status = 'no_webgl';
				return;
			}
			engine = current;
			untrack(() => {
				current!.setMirror(mirrored);
				if (view !== 'free') current!.setView(view, false);
			});
			const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			const loaded = await current.load(AVATAR_URL, url, !reducedMotion);
			if (cancelled) return;
			current.setSpeed(untrack(() => speed));
			result = loaded;
			playing = current.isPlaying;
			status = 'ready';
		})().catch((err: unknown) => {
			if (cancelled) return;
			console.error(err);
			status = 'failed';
		});

		return () => {
			cancelled = true;
			current?.dispose();
			engine = null;
		};
	});

	// Mode sombre (B1b) : le décor suit le thème sans recharger l'animation.
	$effect(() => {
		engine?.setDarkStage(theme.dark);
	});

	function togglePlay() {
		if (!engine) return;
		if (engine.isPlaying) engine.pause();
		else engine.play();
		playing = engine.isPlaying;
	}

	function chooseSpeed(value: Speed) {
		speed = value;
		engine?.setSpeed(value);
	}

	function chooseView(value: ViewName) {
		view = value;
		engine?.setView(value);
	}

	function toggleMirror() {
		mirrored = !mirrored;
		engine?.setMirror(mirrored);
	}
</script>

<div class="viewer">
	<div
		class="stage"
		bind:this={host}
		role="img"
		aria-label={`Animation 3D : ${label}`}
		aria-describedby={description.length > 0 ? descriptionId : undefined}
	>
		{#if status === 'loading'}
			<p class="overlay" aria-live="polite">
				<span class="spinner" aria-hidden="true"></span> Chargement de la 3D…
			</p>
		{:else if status === 'no_webgl'}
			<p class="overlay">Ton appareil ou ton navigateur ne peut pas afficher la 3D.</p>
		{:else if status === 'failed'}
			<div class="overlay">
				<p>Le lecteur 3D n'a pas pu démarrer.</p>
				<button class="btn btn-secondary" type="button" onclick={() => reloadCount++}>
					Réessayer
				</button>
			</div>
		{:else if result?.clip.kind === 'none'}
			<p class="tag">Animation à venir</p>
		{/if}
	</div>
	{#if description.length > 0}
		<!-- Caché à l’écran et dans la lecture linéaire : lu une fois, comme description de l’image. -->
		<div id={descriptionId} hidden>
			{#each description as line, i (i)}<p>{line}</p>{/each}
		</div>
	{/if}

	{#if status === 'ready' && result}
		{#if result.clip.kind === 'error'}
			<div class="notice notice-warn" role="alert">
				<p>{CLIP_ERRORS[result.clip.code]}</p>
				{#if result.clip.code === 'network'}
					<button class="btn btn-secondary btn-small" type="button" onclick={() => reloadCount++}>
						Réessayer
					</button>
				{/if}
			</div>
		{:else if showDiagnostics && result.clip.kind === 'ready' && result.clip.unknownBones.length > 0}
			<p class="notice notice-info small">
				Os du clip absents de l'avatar (ignorés) : {result.clip.unknownBones.join(', ')}
			</p>
		{/if}
	{/if}

	<!-- Commandes affichées dès le chargement (lecture et vitesse grisées jusqu'au clip) : leur
	     place est réservée, l'exercice en dessous ne saute pas quand l'animation arrive (C16). -->
	{#if status === 'loading' || status === 'ready'}
		<div class="controls">
			<button
				class="btn control play"
				type="button"
				onclick={togglePlay}
				disabled={!clipReady}
				aria-label={playing ? 'Pause de l’animation' : 'Lecture de l’animation'}
			>
				<span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
				{playing ? 'Pause' : 'Lecture'}
			</button>

			<div class="group" role="group" aria-label="Vitesse">
				<span class="group-label">Vitesse</span>
				{#each SPEEDS as s (s.value)}
					<button
						class="control toggle"
						type="button"
						aria-pressed={speed === s.value}
						disabled={!clipReady}
						onclick={() => chooseSpeed(s.value)}
					>
						{s.label}
					</button>
				{/each}
			</div>

			<div class="group" role="group" aria-label="Vue">
				<span class="group-label">Vue</span>
				{#each VIEWS as v (v)}
					<button
						class="control toggle"
						type="button"
						aria-pressed={view === v}
						onclick={() => chooseView(v)}
					>
						{VIEW_LABELS[v]}
					</button>
				{/each}
			</div>

			{#if showMirror}
				<button
					class="control toggle"
					type="button"
					aria-pressed={mirrored}
					onclick={toggleMirror}
					title="Inverser la gauche et la droite"
				>
					<span aria-hidden="true">⇆</span> Miroir
				</button>
			{/if}
		</div>
		<p class="muted small hint">
			Fais glisser sur l'image pour tourner autour du mannequin.
			{#if showMirror && mirrored}<strong>
					Miroir activé : gauche et droite sont inversées.
				</strong>{/if}
			{#if showAvatarNote && result?.avatar === 'mannequin'}Mannequin provisoire, en attendant
				l'avatar définitif.{/if}
		</p>
	{/if}
</div>

<style>
	.viewer {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.stage {
		position: relative;
		width: 100%;
		aspect-ratio: 4 / 5;
		max-height: min(70vh, 560px);
		border-radius: var(--radius);
		overflow: hidden;
		background: var(--color-viewer-bg);
		border: 1px solid var(--color-border);
		color: var(--color-on-primary); /* texte posé sur le fond clair */
	}

	.overlay {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		margin: 0;
		padding: 1rem;
		text-align: center;
		color: var(--color-on-primary);
	}

	.overlay p {
		margin: 0;
	}

	.tag {
		position: absolute;
		top: 0.75rem;
		left: 50%;
		transform: translateX(-50%);
		margin: 0;
		padding: 0.35rem 0.9rem;
		border-radius: var(--radius);
		background: var(--color-surface);
		color: var(--color-text);
		border: 1px solid var(--color-border);
		font-weight: 600;
		white-space: nowrap;
	}

	.spinner {
		width: 1.75rem;
		height: 1.75rem;
		border: 3px solid var(--color-border);
		border-top-color: var(--color-primary);
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.spinner {
			animation-duration: 2.5s;
		}
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		align-items: center;
	}

	.group {
		display: flex;
		flex-wrap: wrap; /* grande police : les boutons passent à la ligne au lieu de déborder */
		align-items: center;
		gap: 0.25rem;
	}

	.group-label {
		font-size: 0.875rem;
		color: var(--color-text-muted);
		margin-right: 0.25rem;
	}

	.control {
		min-height: var(--tap-min);
		min-width: var(--tap-min);
	}

	.play {
		min-width: 8rem;
	}

	.toggle {
		padding: 0 0.85rem;
		border: var(--border-width) solid var(--color-border-input);
		border-radius: var(--radius);
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	/* État actif : couleur ET contour épais + coche, jamais la couleur seule. */
	.toggle[aria-pressed='true'] {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-on-primary);
	}

	.toggle[aria-pressed='true']::before {
		content: '✓ ';
	}

	.toggle:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.toggle:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 2px;
	}

	.hint {
		margin: 0;
	}

	.notice p {
		margin: 0 0 0.5rem;
	}

	.notice p:last-child {
		margin-bottom: 0;
	}
</style>
