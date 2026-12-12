/// <reference path="../pb_data/types.d.ts" />
/**
 * Champs réservés aux kinés (masqués dans les réponses de l'API pour tous les autres).
 *
 * Les règles d'accès PocketBase portent sur un enregistrement entier : un patient qui a le
 * droit de lire un exercice de son programme recevait aussi `dosage_reference` (repères de
 * dosage de la littérature, information destinée au kiné seul — règle 3 : le kiné décide).
 *
 * Deux protections :
 * 1. `onRecordEnrich` retire le champ de chaque réponse (liste, fiche, relation dépliée par
 *    `expand`, temps réel) quand l'utilisateur connecté n'est ni kiné ni admin ;
 * 2. une liste filtrée ou triée sur ce champ est refusée pour ces mêmes utilisateurs, sinon
 *    un filtre comme `dosage_reference ~ "3 séries"` permettrait d'en deviner le contenu.
 *
 * Rappel : chaque gestionnaire s'exécute isolé, d'où les valeurs répétées à l'intérieur.
 * Testé par web/tests/rules/rules.test.ts.
 */

onRecordEnrich((e) => {
	const auth = e.requestInfo.auth;
	const allowed =
		auth &&
		(auth.isSuperuser() ||
			(auth.collection().name === 'users' && auth.getString('role') === 'kine'));
	if (!allowed) {
		e.record.hide('dosage_reference');
	}
	e.next();
}, 'exercises');

onRecordsListRequest((e) => {
	const auth = e.auth;
	const allowed =
		auth &&
		(auth.isSuperuser() ||
			(auth.collection().name === 'users' && auth.getString('role') === 'kine'));
	if (!allowed) {
		const query = e.requestInfo().query;
		const text = `${query.filter ?? ''} ${query.sort ?? ''}`;
		if (text.includes('dosage_reference')) {
			throw new BadRequestError('Ce champ ne peut pas servir de filtre ni de tri.');
		}
	}
	e.next();
}, 'exercises');
