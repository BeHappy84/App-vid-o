<!--
	Version de l'interface (et, dans l'app native, état de la mise à jour automatique, C7).
	Sert surtout au kiné et aux tests : « quelle version tourne sur ce téléphone ? ».
-->
<script lang="ts">
	import { appUpdate } from '#lib/app-updater.svelte.ts';
	import { APP_VERSION } from '#lib/app-version.ts';

	// « 20261218153012-abc1234 » → « 18/12/2026 15:30 (abc1234) » (heure UTC du commit).
	const label = $derived.by(() => {
		const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})\d{2}-([0-9a-f]{7})$/.exec(APP_VERSION);
		return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]} UTC (${m[6]})` : APP_VERSION;
	});
</script>

<p class="version muted small">
	Version de l’app : {label}
	{#if appUpdate.available && appUpdate.message}
		<br /><span role="status">{appUpdate.message}</span>
	{/if}
</p>

<style>
	.version {
		margin: 0;
		overflow-wrap: anywhere;
	}
</style>
