/// <reference path="../pb_data/types.d.ts" />
/**
 * Mémoire de la synchronisation du contenu de référence (pb_hooks/reference_content.pb.js,
 * demande de Nathan du 19/12/2026).
 *
 * Une ligne par fiche de référence synchronisée (`key` = « exercises/<slug> »,
 * « exercise_dosages/<slug> », « program_templates/<slug> ») : empreinte des champs de
 * référence tels qu'écrits la dernière fois (`hash`) et fichiers écrits (`files` : empreinte et
 * nom stocké). C'est ce qui permet de savoir qu'un kiné a modifié une fiche depuis : elle n'est
 * alors plus jamais écrasée. Ligne `__package__` : empreinte du dernier paquet appliqué en entier.
 *
 * Accès : aucun depuis l'app (toutes les règles à null = admin et serveur seulement).
 * Vérifié par web/tests/rules/coverage.test.ts (« reference_sync »).
 */
migrate(
	(app) => {
		const collection = new Collection({
			type: 'base',
			name: 'reference_sync',
			fields: [
				{ name: 'key', type: 'text', max: 200, required: true },
				{ name: 'hash', type: 'text', max: 64 },
				{ name: 'files', type: 'json', maxSize: 5000 },
				{ name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
				{ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true }
			],
			indexes: ['CREATE UNIQUE INDEX idx_reference_sync_key ON reference_sync (key)'],
			listRule: null,
			viewRule: null,
			createRule: null,
			updateRule: null,
			deleteRule: null
		});
		app.save(collection);
	},
	(app) => {
		app.delete(app.findCollectionByNameOrId('reference_sync'));
	}
);
