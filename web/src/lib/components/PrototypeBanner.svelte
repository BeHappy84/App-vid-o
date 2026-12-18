<!--
	Bandeau permanent, obligatoire sur toutes les pages (cahier des charges, section 2) :
	le VPS n'est pas certifié HDS, aucune vraie donnée de santé ne doit y être saisie.
-->
<aside class="banner" aria-label="Avertissement">
	<strong>Prototype</strong> — données fictives uniquement
</aside>

<style>
	.banner {
		position: sticky;
		print-color-adjust: exact;
		top: 0;
		z-index: 100;
		padding: calc(0.4rem + var(--safe-top)) calc(1rem + var(--safe-right)) 0.4rem
			calc(1rem + var(--safe-left));
		background: var(--color-banner-bg);
		color: var(--color-banner-text);
		border-bottom: 1px solid var(--color-banner-line);
		text-align: center;
		font-size: 0.95rem;
	}

	/* Imprimé aussi : chaque page papier rappelle que les données sont fictives. */
	@media print {
		.banner {
			position: static;
			border: 1px solid var(--color-warn-line);
		}
	}
</style>
