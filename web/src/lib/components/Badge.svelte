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
		border-radius: 999px;
		font-size: 0.85rem;
		font-weight: 600;
		border: 1px solid;
		white-space: nowrap;
	}

	.neutral {
		background: #eef0f2;
		color: #3a4148;
		border-color: #c9cfd4;
	}

	.ok {
		background: #e6f4ea;
		color: #14622f;
		border-color: #9fd1af;
	}

	.warn {
		background: #fff1d6;
		color: #774600;
		border-color: #e9c27a;
	}

	.danger {
		background: #fbeceb;
		color: #8c1d16;
		border-color: #eba7a2;
	}

	.info {
		background: #e8f2f5;
		color: var(--color-primary-dark);
		border-color: #9cc4d2;
	}
</style>
