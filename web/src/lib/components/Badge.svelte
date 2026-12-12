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
		color: var(--color-text);
		border-color: var(--color-border-input);
	}

	.ok {
		background: var(--color-success-surface);
		color: var(--color-success);
		border-color: var(--color-success);
	}

	.warn {
		background: var(--color-warning-surface);
		color: var(--color-warning);
		border-color: var(--color-warning);
	}

	.danger {
		background: var(--color-danger-surface);
		color: var(--color-danger);
		border-color: var(--color-danger);
	}

	.info {
		background: var(--color-surface-alt);
		color: var(--color-primary);
		border-color: var(--color-primary);
	}
</style>
