/// <reference path="../pb_data/types.d.ts" />
/**
 * Contenu de référence à chaque mise en ligne (demande de Nathan du 19/12/2026) : fiches
 * d'exercices de la bibliothèque (texte, clip .glb, vignette), repères de dosage et programmes
 * modèles arrivent en base sans lancer le seed. Logique : lib/reference-sync.js.
 *
 * Le paquet `pb_content/` (à côté de pb_hooks/) est fabriqué par deploy/pack-release.sh avec
 * scripts/make-reference-content.js. Sans paquet (développement, tests) : rien ne se passe.
 *
 * Au démarrage du serveur, AVANT d'accepter des requêtes : quand /api/health répond, le contenu
 * est à jour. Rien à faire si l'empreinte du paquet n'a pas changé (une lecture de fichier).
 */
onBootstrap((e) => {
	e.next();
	if (!$os.args.includes('serve')) return;
	const sync = require(`${__hooks}/lib/reference-sync.js`);
	const contentDir = `${__hooks}/../pb_content`;
	if (!sync.hasPackage(contentDir)) return;

	// Les migrations de la nouvelle version d'abord (PocketBase ne les lance qu'APRÈS ce hook ;
	// son propre passage ne trouvera ensuite plus rien à faire). Une migration en échec empêche
	// le démarrage, exactement comme sans ce hook : apply-release.sh revient en arrière.
	e.app.runAllMigrations();

	// Une erreur de synchronisation, elle, n'empêche JAMAIS le serveur de démarrer : elle est
	// écrite dans le journal et retentée au démarrage suivant.
	try {
		const summary = sync.syncReferenceContent(e.app, contentDir);
		console.log(`[contenu de référence] ${JSON.stringify(summary)}`);
		if (summary.status === 'partial') {
			e.app
				.logger()
				.error('Contenu de référence : synchronisation incomplète', 'errors', summary.errors);
		} else if (summary.status === 'synced') {
			e.app
				.logger()
				.info(
					'Contenu de référence synchronisé',
					'created',
					summary.created,
					'updated',
					summary.updated,
					'kept',
					summary.kept.length
				);
		}
	} catch (err) {
		console.log(`[contenu de référence] ERREUR ${String(err)}`);
		e.app.logger().error('Contenu de référence : synchronisation impossible', 'error', String(err));
	}
});
