/// <reference path="../pb_data/types.d.ts" />
/**
 * Échec de mise à jour visible sans terminal (C12, 20/12/2026) : l'espace kiné affiche un bandeau
 * quand la mise à jour automatique du VPS n'a pas pu installer un commit.
 *
 * GET /api/kinesuivi/update-status (kiné connecté) → { status: null | {…} }.
 * Fichier lu : KINESUIVI_UPDATE_STATUS_FILE, sinon /opt/kine-app/status/update-status.json
 * (écrit par deploy/server/auto-update.sh, hors des versions : il survit au retour arrière).
 * Absent, illisible ou au format inattendu : rien à montrer. Règles : lib/update-status-rules.js.
 */
routerAdd(
	'GET',
	'/api/kinesuivi/update-status',
	(e) => {
		const auth = e.auth;
		if (!auth || auth.collection().name !== 'users' || auth.getString('role') !== 'kine') {
			throw new ForbiddenError('Réservé aux kinés.');
		}
		const rules = require(`${__hooks}/lib/update-status-rules.js`);
		const file =
			$os.getenv('KINESUIVI_UPDATE_STATUS_FILE') || '/opt/kine-app/status/update-status.json';
		let raw = null;
		try {
			raw = JSON.parse(toString($os.readFile(file)));
		} catch (_) {
			raw = null;
		}
		let running = '';
		try {
			running = toString($os.readFile(`${__hooks}/../COMMIT`)).trim();
		} catch (_) {
			running = '';
		}
		return e.json(200, { status: rules.publicUpdateStatus(raw, running) });
	},
	$apis.requireAuth('users')
);
