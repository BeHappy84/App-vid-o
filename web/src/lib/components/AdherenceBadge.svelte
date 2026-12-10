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
		border-radius: 999px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		border: 1px solid;
		white-space: nowrap;
	}

	.good {
		background: #e6f4ea;
		color: #14622f;
		border-color: #9fd1af;
	}

	.medium {
		background: #fff1d6;
		color: #774600;
		border-color: #e9c27a;
	}

	.low {
		background: #fbeceb;
		color: #8c1d16;
		border-color: #eba7a2;
	}
</style>
