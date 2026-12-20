/// <reference path="../pb_data/types.d.ts" />
/**
 * Contenu de référence à chaque mise en ligne (demande de Nathan du 19/12/2026) : fiches
 * d'exercices de la bibliothèque (texte, clip .glb, vignette), repères de dosage et programmes
 * modèles arrivent en base sans lancer le seed. Logique : lib/reference-sync.js.
 *
 * Le paquet `pb_content/` (à côté de pb_hooks/) est fabriqué par deploy/pack-release.sh avec
 * scripts/make-reference-content.js. Sans paquet (développement, tests) : rien ne se passe.
 *
 * APRÈS le démarrage, jamais pendant (correctif du 19/12/2026) : la première version faisait la
 * synchronisation dans onBootstrap, avant que le serveur réponde ; sur le VPS (CPU lent), la
 * première synchro (30 modèles, 148 fiches, 296 fichiers) dépassait l'attente d'apply-release.sh
 * et chaque nouvelle version repartait en arrière. Maintenant :
 *  - les migrations sont lancées par PocketBase comme d'habitude, /api/health répond tout de suite ;
 *  - une tâche planifiée (chaque minute) synchronise si le paquet n'a pas encore été traité dans
 *    ce processus : la première fois au plus tard une minute après le démarrage, ensuite une
 *    lecture de la date du manifeste ; une seule synchro à la fois ;
 *  - un échec est journalisé et retenté (15 min plus tard, ou au redémarrage) ; il ne touche
 *    JAMAIS au serveur ni à la version en ligne ;
 *  - POST /api/kinesuivi/reference-sync (administrateur seulement) lance la synchro tout de suite
 *    (ou attend celle en cours) et renvoie le résumé : tests, vérification après une mise en ligne.
 *
 * KINESUIVI_REFERENCE_SYNC_SCHEDULE : expression cron de la tâche (défaut « chaque minute »),
 * « off » pour la couper (tests qui déclenchent la synchro eux-mêmes).
 */
onBootstrap((e) => {
	e.next();
	if (!$os.args.includes('serve')) return;
	const sync = require(`${__hooks}/lib/reference-sync.js`);
	if (sync.hasPackage(`${__hooks}/../pb_content`)) {
		console.log('[contenu de référence] paquet présent : synchronisation après le démarrage');
	}
});

(() => {
	const schedule = $os.getenv('KINESUIVI_REFERENCE_SYNC_SCHEDULE') || '* * * * *';
	if (schedule === 'off') return;
	cronAdd('kinesuivi_reference_content', schedule, () => {
		const sync = require(`${__hooks}/lib/reference-sync.js`);
		sync.runReferenceSync($app, `${__hooks}/../pb_content`, 'tâche planifiée');
	});
})();

routerAdd(
	'POST',
	'/api/kinesuivi/reference-sync',
	(e) => {
		const sync = require(`${__hooks}/lib/reference-sync.js`);
		const contentDir = `${__hooks}/../pb_content`;
		// Une synchro déjà en cours (tâche planifiée) : on attend sa fin (10 min au plus).
		let result = sync.runReferenceSync(e.app, contentDir, 'demande');
		for (let i = 0; result.decision === 'busy' && i < 1200; i++) {
			sleep(500);
			result = sync.runReferenceSync(e.app, contentDir, 'demande');
		}
		return e.json(200, result);
	},
	$apis.requireSuperuserAuth()
);
