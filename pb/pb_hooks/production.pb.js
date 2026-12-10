/// <reference path="../pb_data/types.d.ts" />
/**
 * Réglages de production (VPS, phase 6), appliqués à chaque démarrage À PARTIR DES VARIABLES
 * D'ENVIRONNEMENT du service systemd (voir deploy/server/install.sh). Sur le PC de dev, ces
 * variables n'existent pas : rien ne change.
 *
 *   KINESUIVI_ENV=production        active ce fichier
 *   KINESUIVI_APP_URL=https://…     adresse publique de l'app
 *   KINESUIVI_BEHIND_PROXY=1        PocketBase derrière nginx/Caddy : vraie IP du visiteur lue
 *                                   dans X-Forwarded-For (limites d'essais par IP justes)
 *
 * Pourquoi un hook plutôt que des réglages faits à la main dans l'admin ? Pour que le serveur
 * soit toujours dans le même état, même après une restauration de sauvegarde.
 */
onBootstrap((e) => {
	e.next();
	if ($os.getenv('KINESUIVI_ENV') !== 'production') return;

	const settings = e.app.settings();
	settings.meta.appName = 'KinéSuivi (prototype)';
	const appUrl = $os.getenv('KINESUIVI_APP_URL');
	if (appUrl) settings.meta.appURL = appUrl;

	// Sauvegardes intégrées : chaque nuit à 3 h, les 7 dernières sont gardées
	// (copiées ensuite hors du dossier de données par deploy/server/backup-copy.sh).
	settings.backups.cron = '0 3 * * *';
	settings.backups.cronMaxKeep = 7;

	// Limites de requêtes intégrées à PocketBase (contre les robots).
	settings.rateLimits.enabled = true;

	if ($os.getenv('KINESUIVI_BEHIND_PROXY') === '1') {
		settings.trustedProxy.headers = ['X-Forwarded-For'];
		settings.trustedProxy.useLeftmostIP = false;
	}

	// Journaux de requêtes : 7 jours suffisent pour un prototype (moins de données gardées).
	settings.logs.maxDays = 7;

	e.app.save(settings);
});

/** Prototype : aucune indexation par les moteurs de recherche (en plus de robots.txt). */
routerUse((e) => {
	e.response.header().set('X-Robots-Tag', 'noindex, nofollow');
	return e.next();
});
