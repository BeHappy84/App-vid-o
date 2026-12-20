<!--
	Page de test du lecteur 3D (validation de la phase 3) : le clip de test, joué sur l'avatar
	(ou le mannequin provisoire), avec tous les contrôles.
-->
<script lang="ts">
	import { asset } from '$app/paths';
	import Viewer3D from '#lib/components/Viewer3D.svelte';

	const clipUrl = asset('3d/clip-test.glb');
</script>

<svelte:head><title>Test du lecteur 3D — KinéSuivi</title></svelte:head>

<p class="small"><a href="/kine/library">← Bibliothèque</a></p>

<div class="page-header">
	<h1>Test du lecteur 3D</h1>
</div>

<div class="layout">
	<section class="card">
		<Viewer3D {clipUrl} label="Clip de test : flexion du genou gauche debout" showDiagnostics />
	</section>

	<section class="card stack">
		<h2>Ce qu'il faut vérifier</h2>
		<p>
			Clip de test : <strong>flexion du genou gauche, debout</strong> (talon vers la fesse), une répétition
			toutes les 3 secondes. Ce n'est pas un exercice validé : il sert seulement à tester le lecteur.
		</p>
		<ol class="checklist">
			<li><strong>Lecture / Pause</strong> : l'animation s'arrête et repart au même endroit.</li>
			<li><strong>Vitesse ×0,5</strong> : la répétition dure 6 secondes au lieu de 3.</li>
			<li>
				<strong>Vues</strong> : Face, Profil et Trois-quarts cadrent tout le corps ; un glissement du
				doigt fait tourner autour du mannequin.
			</li>
			<li>
				<strong>Miroir</strong> : c'est le genou <em>droit</em> qui plie (vérifie en vue de face : le
				nez du mannequin indique où est l'avant).
			</li>
			<li>La boucle ne « saute » pas entre deux répétitions.</li>
		</ol>
		<p class="muted small">
			Fichier : <code>web/static/3d/clip-test.glb</code>. Pour envoyer tes propres animations, suis
			le guide <code>docs/PIPELINE_3D.md</code>.
		</p>
	</section>
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(16rem, 2fr);
		gap: 1.5rem;
		align-items: start;
	}

	@media (max-width: 800px) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	.checklist {
		padding-left: 1.25rem;
	}

	.checklist li {
		margin-bottom: 0.5rem;
	}
</style>
