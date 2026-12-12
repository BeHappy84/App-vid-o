<!--
	Pastille d'assiduité : couleur (vert / orange / rouge) + symbole + pourcentage.
	L'information n'est jamais portée par la couleur seule (cahier des charges, section 7.4).
-->
<script lang="ts">
	import { adherenceLevel, formatPercent } from '#lib/adherence.ts';

	let { ratio, label = 'Assiduité' }: { ratio: number | null; label?: string } = $props();

	const level = $derived(ratio === null ? null : adherenceLevel(ratio));
	const symbol = $derived(level === 'good' ? '●' : level === 'medium' ? '◐' : '○');
</script>

{#if ratio === null || level === null}
	<span class="muted" title="Pas de programme actif">—</span>
{:else}
	<span class="pill {level}" title="{label} : {formatPercent(ratio)}">
		<span aria-hidden="true">{symbol}</span>
		{formatPercent(ratio)}
	</span>
{/if}

<style>
	.pill {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.1rem 0.6rem;
		border-radius: var(--radius);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		border: 1px solid;
		white-space: nowrap;
	}

	.good {
		background: var(--color-success-surface);
		color: var(--color-success);
		border-color: var(--color-success);
	}

	.medium {
		background: var(--color-warning-surface);
		color: var(--color-warning);
		border-color: var(--color-warning);
	}

	.low {
		background: var(--color-danger-surface);
		color: var(--color-danger);
		border-color: var(--color-danger);
	}
</style>
