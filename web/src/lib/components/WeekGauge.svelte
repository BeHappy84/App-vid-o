<!--
	Jauge de la semaine : une case par séance prévue par le kiné. Une case faite porte une coche
	ET un fond plein ; le nombre est écrit en toutes lettres : rien n'est porté par la couleur.
-->
<script lang="ts">
	import { weekMessage, type RewardWeek } from '#lib/rewards.ts';

	interface Props {
		week: RewardWeek | null;
	}

	let { week }: Props = $props();

	const shown = $derived(week ? Math.min(week.done, week.target) : 0);
	const slots = $derived(week ? Array.from({ length: week.target }, (_, i) => i < week.done) : []);
</script>

<section class="card week" aria-labelledby="week-title">
	<h2 id="week-title">Cette semaine</h2>
	{#if week}
		<p class="count">
			<strong>{shown}</strong> séance{shown > 1 ? 's' : ''} faite{shown > 1 ? 's' : ''} sur
			{week.target} prévue{week.target > 1 ? 's' : ''}
			{#if week.done > week.target}
				<span class="extra">(tu en as fait {week.done})</span>
			{/if}
		</p>
		<ol class="slots" aria-hidden="true">
			{#each slots as done, i (i)}
				<li class:done>{done ? '✓' : ''}</li>
			{/each}
		</ol>
		<p class="message">{weekMessage(week)}</p>
	{:else}
		<p class="message">{weekMessage(null)}</p>
	{/if}
</section>

<style>
	.count {
		font-size: 1.2rem;
		margin: 0.25rem 0 0.5rem;
	}

	.count strong {
		font-size: 2rem;
	}

	.extra {
		font-size: 1rem;
		color: var(--color-text-muted);
	}

	.slots {
		display: flex;
		gap: 0.4rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.slots li {
		flex: 1;
		max-width: 64px;
		height: 40px;
		display: grid;
		place-items: center;
		border: 2px dashed var(--color-text-muted);
		border-radius: 10px;
		font-size: 1.4rem;
		font-weight: 700;
	}

	.slots li.done {
		border: 2px solid var(--color-primary-dark);
		background: var(--color-primary-dark);
		color: var(--color-on-primary);
	}

	.message {
		margin: 0.75rem 0 0;
	}
</style>
