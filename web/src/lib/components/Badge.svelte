<!--
	Petite étiquette (statut, type d'alerte…). Le texte porte toujours l'information ;
	la couleur ne fait que la renforcer.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	type Tone = 'neutral' | 'ok' | 'warn' | 'danger' | 'info';
	let { tone = 'neutral', children }: { tone?: Tone; children: Snippet } = $props();
</script>

<span class="badge {tone}">{@render children()}</span>

<style>
	.badge {
		display: inline-block;
		padding: 0.1rem 0.6rem;
		border-radius: var(--radius);
		font-size: 0.85rem;
		font-weight: 600;
		border: 1px solid;
		white-space: nowrap;
	}

	.neutral {
		background: var(--color-surface-alt);
		color: var(--color-neutral-text);
		border-color: var(--color-neutral-line);
	}

	.ok {
		background: var(--color-ok-soft);
		color: var(--color-ok-text);
		border-color: var(--color-ok-line);
	}

	.warn {
		background: var(--color-warn-soft);
		color: var(--color-warn-text);
		border-color: var(--color-warn-line);
	}

	.danger {
		background: var(--color-danger-soft);
		color: var(--color-danger-text);
		border-color: var(--color-danger-line);
	}

	.info {
		background: var(--color-primary-soft);
		color: var(--color-primary-dark);
		border-color: var(--color-primary-line);
	}
</style>
