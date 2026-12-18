<!-- Vignette d'un exercice, ou un pictogramme neutre si aucune image n'a été envoyée. -->
<script lang="ts">
	import { pb } from '#lib/pocketbase.ts';
	import type { Exercise } from '#lib/types.ts';

	let {
		exercise,
		size = 64,
		lazy = true
	}: {
		exercise: Exercise;
		size?: number;
		/** `false` sur une page à imprimer : une image différée peut manquer sur le papier. */
		lazy?: boolean;
	} = $props();

	const src = $derived(
		exercise.thumbnail ? pb.files.getURL(exercise, exercise.thumbnail, { thumb: '200x200' }) : null
	);
</script>

{#if src}
	<img
		{src}
		alt=""
		width={size}
		height={size}
		loading={lazy ? 'lazy' : 'eager'}
		style:--size="{size}px"
	/>
{:else}
	<span class="placeholder" style:--size="{size}px" aria-hidden="true">🧍</span>
{/if}

<style>
	img,
	.placeholder {
		width: var(--size);
		height: var(--size);
		border-radius: var(--radius);
		flex-shrink: 0;
	}

	img {
		object-fit: cover;
		background: var(--color-stage); /* vignette prise sur le fond 3D clair */
	}

	.placeholder {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--color-stage); /* vignette prise sur le fond 3D clair */
		font-size: calc(var(--size) * 0.5);
	}
</style>
