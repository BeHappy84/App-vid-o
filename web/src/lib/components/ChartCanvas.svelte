<!--
	Graphique Chart.js, chargé à la demande (import dynamique : les pages sans graphique ne
	téléchargent pas Chart.js). Un résumé texte (`summary`) est lu par les lecteurs d'écran, et
	les données détaillées sont dans le tableau passé en `children`.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Chart, ChartConfiguration } from 'chart.js';
	import { CHART_CHROME, recolorChart } from '#lib/charts.ts';
	import { theme } from '#lib/theme.svelte.ts';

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
		const cfg = $state.snapshot(config) as ChartConfiguration;
		// Mode sombre (B1b) : couleurs éclaircies à l'écran ; toujours claires à l'impression.
		const dark = theme.dark;
		let chart: Chart | null = null;
		let lib: typeof import('chart.js') | null = null;
		let cancelled = false;

		const draw = (darkColors: boolean) => {
			if (!lib) return;
			chart?.destroy();
			const chrome = CHART_CHROME[darkColors ? 'dark' : 'light'];
			lib.Chart.defaults.color = chrome.text;
			lib.Chart.defaults.borderColor = chrome.grid;
			chart = new lib.Chart(canvas, recolorChart(cfg, darkColors));
		};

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
				lib = c;
				draw(dark);
			} catch (err) {
				console.error('Graphique impossible à dessiner', err);
				failed = true;
			}
		})();

		// À l'impression, la page change de largeur (et le papier est blanc) : on redessine à la
		// bonne taille, en couleurs claires, puis on revient au thème de l'écran.
		const beforePrint = () => {
			if (dark) draw(false);
			else chart?.resize();
		};
		const afterPrint = () => {
			if (dark) draw(true);
			else chart?.resize();
		};
		window.addEventListener('beforeprint', beforePrint);
		window.addEventListener('afterprint', afterPrint);
		return () => {
			cancelled = true;
			window.removeEventListener('beforeprint', beforePrint);
			window.removeEventListener('afterprint', afterPrint);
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
			<!-- Tableau large sur téléphone : il défile dans son cadre, la page ne bouge pas. -->
			<div class="table-wrap">{@render children()}</div>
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
