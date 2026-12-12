<!--
	Graphique Chart.js, chargé à la demande (import dynamique : les pages sans graphique ne
	téléchargent pas Chart.js). Un résumé texte (`summary`) est lu par les lecteurs d'écran, et
	les données détaillées sont dans le tableau passé en `children`.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Chart, ChartConfiguration } from 'chart.js';
	import { resolveThemeColors } from '#lib/charts.ts';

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
		/**
		 * (Re)dessine avec les couleurs de l'écran (thème sombre) ou du papier (fond blanc).
		 * Les couleurs viennent des variables CSS `--chart-*` (et `--chart-*-print`).
		 */
		let lib: typeof import('chart.js') | null = null;
		function draw(printing: boolean) {
			if (!lib || cancelled) return;
			const style = getComputedStyle(document.documentElement);
			const read = (token: string) =>
				(printing && style.getPropertyValue(`${token}-print`).trim()) ||
				style.getPropertyValue(token).trim() ||
				'#777';
			lib.Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
			lib.Chart.defaults.color = read('--chart-text');
			lib.Chart.defaults.borderColor = read('--chart-grid');
			chart?.destroy();
			chart = new lib.Chart(
				canvas,
				resolveThemeColors($state.snapshot(cfg), read) as ChartConfiguration
			);
			// La page change de largeur à l'impression : taille recalculée tout de suite.
			chart.resize();
		}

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
				lib = c;
				draw(false);
			} catch (err) {
				console.error('Graphique impossible à dessiner', err);
				failed = true;
			}
		})();

		// À l'impression : couleurs du papier et largeur de la page ; puis retour à l'écran.
		const toPrint = () => draw(true);
		const toScreen = () => draw(false);
		window.addEventListener('beforeprint', toPrint);
		window.addEventListener('afterprint', toScreen);
		return () => {
			cancelled = true;
			window.removeEventListener('beforeprint', toPrint);
			window.removeEventListener('afterprint', toScreen);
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
