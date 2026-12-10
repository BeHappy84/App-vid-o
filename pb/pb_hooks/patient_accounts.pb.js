/// <reference path="../pb_data/types.d.ts" />
/**
 * Activation d'un compte patient avec le code d'invitation donné par le kiné
 * (cahier des charges, section 6 « invitations » ; aucun e-mail).
 *
 * 1. POST /api/kinesuivi/invitation/check     { code }
 *    → { firstName, hasAccount, username } si le code est valable.
 * 2. POST /api/kinesuivi/invitation/activate  { code, username, password, passwordConfirm }
 *    - patient sans compte : crée le compte (rôle patient), le lie à la fiche ;
 *    - patient qui a déjà un compte (mot de passe oublié) : change le mot de passe, et
 *      l'identifiant s'il en donne un nouveau.
 *    Le code est ensuite marqué « utilisé », et la réponse connecte directement le patient.
 *
 * Routes publiques (on n'est pas encore connecté), protégées par :
 * - le code lui-même (8 caractères, environ 10^12 possibilités, valable 7 jours, usage unique) ;
 * - une limite d'essais ratés par adresse IP (voir lib/accounts.js).
 * Le rôle est TOUJOURS « patient » : impossible de se créer un compte kiné par cette route.
 */

routerAdd('POST', '/api/kinesuivi/invitation/check', (e) => {
	const acc = require(`${__hooks}/lib/accounts.js`);
	if (acc.isBlocked(e)) {
		return acc.fail(e, 429, 'Trop d’essais. Réessaie dans un quart d’heure.');
	}
	const body = e.requestInfo().body;
	const invitation = acc.findValidInvitation(acc.normalizeCode(body.code));
	if (!invitation) {
		acc.recordFailure(e);
		return acc.fail(e, 400, 'Code invalide ou expiré.', {
			code: 'Code invalide ou expiré. Vérifie-le ou demande un nouveau code à ton kiné.'
		});
	}
	const patient = $app.findRecordById('patients', invitation.getString('patient'));
	let username = '';
	if (patient.getString('user')) {
		username = $app.findRecordById('users', patient.getString('user')).getString('username');
	}
	return e.json(200, {
		firstName: patient.getString('first_name'),
		hasAccount: patient.getString('user') !== '',
		username: username
	});
});

routerAdd('POST', '/api/kinesuivi/invitation/activate', (e) => {
	const acc = require(`${__hooks}/lib/accounts.js`);
	if (acc.isBlocked(e)) {
		return acc.fail(e, 429, 'Trop d’essais. Réessaie dans un quart d’heure.');
	}
	const body = e.requestInfo().body;
	const invitation = acc.findValidInvitation(acc.normalizeCode(body.code));
	if (!invitation) {
		acc.recordFailure(e);
		return acc.fail(e, 400, 'Code invalide ou expiré.', {
			code: 'Code invalide ou expiré. Vérifie-le ou demande un nouveau code à ton kiné.'
		});
	}

	const patient = $app.findRecordById('patients', invitation.getString('patient'));
	const existingUserId = patient.getString('user');
	const username = acc.normalizeUsername(body.username);
	const password = String(body.password == null ? '' : body.password);
	const errors = {};

	// Identifiant : obligatoire à la création, facultatif pour un mot de passe oublié.
	if (username !== '' || !existingUserId) {
		if (!acc.USERNAME_RE.test(username)) {
			errors.username =
				'De 3 à 30 caractères : lettres sans accent, chiffres, point, tiret ou tiret bas.';
		} else if (acc.usernameTaken(username, existingUserId)) {
			errors.username = 'Cet identifiant est déjà pris. Choisis-en un autre.';
		}
	}
	if (password.length < acc.PASSWORD_MIN || password.length > acc.PASSWORD_MAX) {
		errors.password = `Entre ${acc.PASSWORD_MIN} et ${acc.PASSWORD_MAX} caractères.`;
	} else if (password !== String(body.passwordConfirm == null ? '' : body.passwordConfirm)) {
		errors.passwordConfirm = 'Les deux mots de passe ne sont pas identiques.';
	}
	if (Object.keys(errors).length > 0) {
		return acc.fail(e, 400, 'Vérifie les champs indiqués.', errors);
	}

	let user;
	try {
		$app.runInTransaction((txApp) => {
			if (existingUserId) {
				user = txApp.findRecordById('users', existingUserId);
				if (username !== '') user.set('username', username);
			} else {
				user = new Record(txApp.findCollectionByNameOrId('users'));
				user.set('username', username);
				user.set(
					'name',
					`${patient.getString('first_name')} ${patient.getString('last_name')}`.trim()
				);
				user.set('role', 'patient');
				user.set('emailVisibility', false);
				user.set('verified', true);
			}
			// Changer le mot de passe déconnecte aussi les anciennes sessions (nouvelle clé de jeton).
			user.setPassword(password);
			txApp.save(user);

			if (!existingUserId) {
				patient.set('user', user.id);
				txApp.save(patient);
			}
			invitation.set('used', true);
			txApp.save(invitation);
		});
	} catch (err) {
		// Ex. identifiant pris entre la vérification et l'enregistrement (index unique).
		$app.logger().warn('Activation patient refusée', 'error', String(err));
		return acc.fail(e, 400, 'Activation impossible. Réessaie ou choisis un autre identifiant.', {
			username: 'Vérifie ton identifiant.'
		});
	}

	return $apis.recordAuthResponse(e, user, 'password', null);
});
