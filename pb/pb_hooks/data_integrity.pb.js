/// <reference path="../pb_data/types.d.ts" />
/**
 * Intégrité des données : règles que le client ne peut pas contourner.
 *
 * Fichier chargé par PocketBase au démarrage (tout fichier `*.pb.js` de pb_hooks/).
 * Attention : chaque gestionnaire s'exécute dans un environnement JS isolé ; les variables
 * déclarées en dehors du gestionnaire n'y sont PAS accessibles (limite de PocketBase).
 * D'où les valeurs écrites directement à l'intérieur.
 */

/**
 * Séances : la date de réalisation est celle du serveur, au moment de l'envoi.
 * Seul l'admin (superuser, ex. scripts/seed.js) peut fournir une date passée.
 */
onRecordCreateRequest((e) => {
	if (!e.hasSuperuserAuth()) {
		e.record.set('performed_at', new DateTime());
	}
	e.next();
}, 'sessions');

/**
 * Programmes : valeurs par défaut des réglages de sécurité (cahier des charges, section 6),
 * appliquées seulement si le kiné ne les a pas envoyées. Le kiné reste libre de les changer.
 */
onRecordCreateRequest((e) => {
	const body = e.requestInfo().body;
	const defaults = {
		pain_threshold: 6,
		auto_pause_on_pain: true,
		inactivity_days_alert: 4
	};
	for (const [field, value] of Object.entries(defaults)) {
		if (body[field] === undefined) {
			e.record.set(field, value);
		}
	}
	e.next();
}, 'programs');
