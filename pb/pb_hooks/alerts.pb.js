/// <reference path="../pb_data/types.d.ts" />
/**
 * Alertes pour le kiné (cahier des charges, section 7.3). Règles dans lib/alert-rules.js.
 *
 * - Après chaque séance enregistrée : douleur élevée (+ pause automatique si activée),
 *   douleur en hausse, effort ressenti au seuil du kiné (s'il en a fixé un).
 * - Inactivité : chaque jour à 6 h (heure du serveur), et au démarrage de PocketBase (un PC
 *   n'est pas forcément allumé à 6 h). Une seule alerte tant qu'il n'y a pas de nouvelle séance.
 *
 * Une erreur ici n'annule JAMAIS la séance du patient : elle est seulement écrite dans le
 * journal de PocketBase.
 */

// « AfterCreateSuccess » : déclenché une fois la transaction validée. La séance et ses
// exercices partent dans le même lot (batch) : ils sont donc tous en base à ce moment-là.
onRecordAfterCreateSuccess((e) => {
	try {
		require(`${__hooks}/lib/alerts.js`).processSession(e.app, e.record.id);
	} catch (err) {
		e.app
			.logger()
			.error(
				'Alertes : évaluation de la séance impossible',
				'session',
				e.record.id,
				'error',
				String(err)
			);
	}
	e.next();
}, 'sessions');

cronAdd('kinesuivi_inactivite', '0 6 * * *', () => {
	try {
		require(`${__hooks}/lib/alerts.js`).checkInactivity($app, new Date());
	} catch (err) {
		$app.logger().error('Alertes : contrôle d’inactivité impossible', 'error', String(err));
	}
});

// Au démarrage du serveur seulement (pas pour les commandes comme `superuser upsert`).
onBootstrap((e) => {
	e.next();
	if (!$os.args.includes('serve')) return;
	try {
		require(`${__hooks}/lib/alerts.js`).checkInactivity(e.app, new Date());
	} catch (err) {
		e.app.logger().error('Alertes : contrôle d’inactivité impossible', 'error', String(err));
	}
});

/** Lancer le contrôle d'inactivité à la demande (admin seulement : seed, tests). */
routerAdd(
	'POST',
	'/api/kinesuivi/inactivity/check',
	(e) => {
		const created = require(`${__hooks}/lib/alerts.js`).checkInactivity(e.app, new Date());
		return e.json(200, { created });
	},
	$apis.requireSuperuserAuth()
);
