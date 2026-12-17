<!--
	« Ma régularité » : série de semaines tenues et badges (tâche B9). Rien n'est porté par la
	couleur : chaque badge dit en toutes lettres « obtenu » ou sa progression (« 3 sur 10 »).
	Le patient peut masquer ce bloc (bouton en haut à droite).
-->
<script lang="ts">
	import { streakMessage, type RewardSummary } from '#lib/rewards.ts';

	interface Props {
		summary: RewardSummary;
		onhide: () => void;
	}

	let { summary, onhide }: Props = $props();

	const earned = $derived(summary.badges.filter((b) => b.earned));
	const next = $derived(summary.badges.filter((b) => !b.earned));
</script>

<section class="card stack rewards" aria-labelledby="rewards-title">
	<header class="row">
		<h2 id="rewards-title">Ma régularité</h2>
		<span class="spacer"></span>
		<button class="btn btn-secondary btn-small" type="button" onclick={onhide}> Masquer </button>
	</header>

	<p class="streak">
		<span class="streak-num" aria-hidden="true">{summary.streak}</span>
		<span>{streakMessage(summary.streak)}</span>
	</p>

	{#if earned.length > 0}
		<h3>Mes badges ({earned.length})</h3>
		<ul class="badges">
			{#each earned as badge (badge.id)}
				<li class="badge earned">
					<span class="icon" aria-hidden="true">{badge.icon}</span>
					<span>
						<strong>{badge.title}</strong>
						<span class="state">Obtenu <span aria-hidden="true">✓</span></span>
					</span>
				</li>
			{/each}
		</ul>
	{/if}

	{#if next.length > 0}
		<h3>Prochains badges</h3>
		<ul class="badges">
			{#each next as badge (badge.id)}
				<li class="badge">
					<span class="icon dim" aria-hidden="true">{badge.icon}</span>
					<span>
						<strong>{badge.title}</strong>
						<span class="desc">{badge.description}</span>
						{#if badge.goal > 1}
							<span class="state">{badge.current} sur {badge.goal}</span>
						{/if}
					</span>
				</li>
			{/each}
		</ul>
	{/if}

	<details>
		<summary>Comment ça marche ?</summary>
		<ul class="rules">
			<li>Une semaine est « tenue » quand tu fais les séances prévues par ton kiné.</li>
			<li>Les jours de repos font partie du programme : ils ne cassent jamais ta série.</li>
			<li>
				Si tu as eu mal, ta série est gardée cette semaine-là et la suivante. Écoute ton corps.
			</li>
			<li>Faire plus de séances que prévu ne rapporte rien de plus.</li>
			<li>Tes badges restent à toi : tu ne peux pas les perdre.</li>
		</ul>
	</details>
</section>

<style>
	h3 {
		font-size: 1.05rem;
		margin: 0.5rem 0 0;
	}

	.streak {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin: 0;
		font-size: 1.15rem;
		font-weight: 700;
	}

	.streak-num {
		display: grid;
		place-items: center;
		min-width: 3.5rem;
		height: 3.5rem;
		border: 3px solid var(--color-primary-dark);
		border-radius: 50%;
		font-size: 1.6rem;
	}

	.badges {
		display: grid;
		gap: 0.5rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.badge {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.5rem 0.75rem;
		border: 2px dashed var(--color-border);
		border-radius: 12px;
		min-width: 0;
	}

	.badge.earned {
		border: 2px solid var(--color-primary-dark);
		animation: pop 0.4s ease-out;
	}

	.badge > span:last-child {
		display: flex;
		flex-direction: column;
		/* Texte agrandi : les mots longs passent à la ligne au lieu de déborder. */
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.icon {
		font-size: 1.8rem;
	}

	.icon.dim {
		filter: grayscale(1);
		opacity: 0.6;
	}

	.desc,
	.state {
		font-size: 0.95rem;
	}

	.desc {
		color: var(--color-text-muted);
	}

	.state {
		font-weight: 700;
	}

	.rules {
		margin: 0.5rem 0 0;
		padding-left: 1.2rem;
	}

	summary {
		padding: 0.75rem 0;
		cursor: pointer;
		font-weight: 700;
	}

	@keyframes pop {
		from {
			transform: scale(0.95);
		}
		to {
			transform: scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.badge.earned {
			animation: none;
		}
	}
</style>
