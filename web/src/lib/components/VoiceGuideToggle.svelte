<!--
	Interrupteur « Guide vocal » de la séance (B3). L'état est écrit (activé / désactivé), pas
	seulement montré par la couleur. Absent si l'appareil n'a pas de voix de synthèse.
-->
<script lang="ts">
	import { setVoiceGuide, voiceGuide } from '#lib/display-prefs.svelte.ts';
	import { platform } from '#lib/platform.ts';

	interface Props {
		userId: string;
	}

	let { userId }: Props = $props();
</script>

{#if platform.canSpeak}
	<button
		class="voice-toggle"
		type="button"
		aria-pressed={voiceGuide.on}
		aria-describedby="voice-guide-help"
		onclick={() => setVoiceGuide(userId, !voiceGuide.on)}
	>
		<span aria-hidden="true">{voiceGuide.on ? '🔊' : '🔇'}</span>
		Guide vocal
		<span class="state">{voiceGuide.on ? 'activé' : 'désactivé'}</span>
	</button>
	<p id="voice-guide-help" class="muted small help">
		Une voix annonce chaque exercice, les séries et la fin du repos : tu peux poser ton téléphone.
	</p>
{/if}

<style>
	.voice-toggle {
		display: inline-flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4rem;
		min-height: var(--tap-min);
		padding: 0.25rem 0.8rem;
		border: 2px solid var(--color-primary);
		border-radius: 10px;
		background: var(--color-surface);
		color: var(--color-primary-dark);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.voice-toggle[aria-pressed='true'] {
		background: var(--color-primary);
		color: var(--color-on-primary);
	}

	.state {
		font-weight: 400;
	}

	.help {
		margin: 0.25rem 0 0;
	}
</style>
