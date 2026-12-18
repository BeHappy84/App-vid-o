/// <reference path="../pb_data/types.d.ts" />
/**
 * Réponses plus légères et mieux mises en cache (tâche A5), dans tous les environnements :
 * gzip pour l'app et l'API (le gros fichier du lecteur 3D passe de ~670 à ~170 Ko), cache long
 * pour les fichiers à empreinte. Décisions pures dans lib/http-rules.js.
 * Chaque gestionnaire tourne dans un contexte isolé : d'où le `require` à chaque requête.
 */
routerUse((e) => {
	const rules = require(`${__hooks}/lib/http-rules.js`);
	const path = e.request.url.path;
	const cache = rules.cacheControl(path);
	if (cache) e.response.header().set('Cache-Control', cache);
	if (!rules.shouldCompress(path)) return e.next();
	return $apis.gzip().func(e);
});
