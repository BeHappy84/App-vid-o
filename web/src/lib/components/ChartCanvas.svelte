<!--
	Graphique Chart.js, chargé à la demande (import dynamique : les pages sans graphique ne
	téléchargent pas Chart.js). Un résumé texte (`summary`) est lu par les lecteurs d'écran, et
	les données détaillées sont dans le tableau passé en `children`.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Chart, ChartConfiguration } from 'chart.js';

	interface Props {
		config: ChartConfiguration;
		title: string;
		/** Phrase qui résume le graphique (lecteurs d'écran, et texte si le dessin échoue). */
		summary: string;
		height?: number;
		/** Tableau des données (affiché dans « Voir les données »). */
		children?: Snippet;
	}

	let { config, title, summary, height = 260, children }: Props = $props();

	let canvas: HTMLCanvasElement;
	let failed = $state(false);

	$effect(() => {
		const cfg = config;
		let chart: Chart | null = null;
		let cancelled = false;
		(async () => {
			try {
				const c = await import('chart.js');
				c.Chart.register(
					c.LineController,
					c.BarController,
					c.LineElement,
					c.PointElement,
					c.BarElement,
					c.LinearScale,
					c.CategoryScale,
					c.Legend,
					c.Tooltip
				);
				if (cancelled) return;
				c.Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
				chart = new c.Chart(canvas, $state.snapshot(cfg) as ChartConfiguration);
			} catch (err) {
				console.error('Graphique impossible à dessiner', err);
				failed = true;
			}
		})();

		// À l'impression, la page change de largeur : on redessine à la bonne taille.
		const resize = () => chart?.resize();
		window.addEventListener('beforeprint', resize);
		window.addEventListener('afterprint', resize);
		return () => {
			cancelled = true;
			window.removeEventListener('beforeprint', resize);
			window.removeEventListener('afterprint', resize);
			chart?.destroy();
		};
	});
</script>

<figure class="chart">
	<figcaption>{title}</figcaption>
	<div class="box" style:height={`${height}px`} role="img" aria-label={`${title}. ${summary}`}>
		<canvas bind:this={canvas} aria-hidden="true"></canvas>
	</div>
	{#if failed}<p class="muted small">{summary}</p>{/if}
	{#if children}
		<details class="data no-print">
			<summary>Voir les données</summary>
			{@render children()}
		</details>
	{/if}
</figure>

<style>
	.chart {
		margin: 0;
	}

	figcaption {
		font-weight: 700;
		margin-bottom: 0.5rem;
	}

	.box {
		position: relative;
		width: 100%;
	}

	.data {
		margin-top: 0.5rem;
	}

	.data summary {
		cursor: pointer;
		min-height: var(--tap-min);
		display: flex;
		align-items: center;
	}
</style>
