/// <reference path="../pb_data/types.d.ts" />
/**
 * Active l'API « batch » de PocketBase (désactivée par défaut) : plusieurs écritures envoyées en
 * une seule requête, exécutées dans une transaction (tout réussit ou rien n'est enregistré).
 * Utilisée par l'éditeur de programme : le programme et tous ses exercices sont sauvegardés
 * ensemble. Les règles d'accès s'appliquent à chaque opération, comme pour une requête normale.
 */
migrate(
	(app) => {
		const settings = app.settings();
		settings.batch.enabled = true;
		settings.batch.maxRequests = 100; // largement assez pour un programme
		settings.batch.timeout = 10; // secondes
		app.save(settings);
	},
	(app) => {
		const settings = app.settings();
		settings.batch.enabled = false;
		app.save(settings);
	}
);
