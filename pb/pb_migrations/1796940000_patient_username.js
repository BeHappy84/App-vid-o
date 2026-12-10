/// <reference path="../pb_data/types.d.ts" />
/**
 * Connexion des patients SANS e-mail (choix de Nathan, phase 4) : le patient choisit un
 * identifiant au moment d'activer son compte avec le code d'invitation.
 *
 * - `username` : minuscules, chiffres, « . », « - », « _ » ; 3 à 30 caractères ; unique.
 *   Vide pour les kinés (ils se connectent avec leur e-mail).
 * - L'e-mail devient facultatif (les patients n'en ont pas).
 * - Connexion possible avec l'e-mail OU l'identifiant.
 * - Personne ne peut changer son identifiant lui-même : seule la route d'activation
 *   (pb_hooks/patient_accounts.pb.js) le fixe, avec un code donné par le kiné.
 */
migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		users.fields.add(
			new TextField({
				name: 'username',
				min: 0,
				max: 30,
				pattern: '^[a-z0-9][a-z0-9._-]{2,29}$',
				required: false
			})
		);
		users.fields.getByName('email').required = false;
		users.addIndex('idx_users_username', true, 'username', "username != ''");
		users.passwordAuth.identityFields = ['email', 'username'];
		users.updateRule =
			'@request.auth.id != "" && (id = @request.auth.id && ' +
			'@request.body.role:isset = false && @request.body.username:isset = false)';
		app.save(users);
	},
	(app) => {
		const users = app.findCollectionByNameOrId('users');
		users.removeIndex('idx_users_username');
		users.fields.removeByName('username');
		users.fields.getByName('email').required = true;
		users.passwordAuth.identityFields = ['email'];
		users.updateRule =
			'@request.auth.id != "" && (id = @request.auth.id && @request.body.role:isset = false)';
		app.save(users);
	}
);
