/// <reference path="../pb_data/types.d.ts" />
/**
 * Tests de terrain (20/12/2026, demande de Nathan) : conditions de passation des mesures de
 * suivi (A8), pour que deux mesures soient comparables d'une fois à l'autre.
 *
 * - `aid` : aide technique habituelle pendant le test (TUG, marche de 6 min) — Podsiadlo 1991
 *   (« usual walking aid ») ; ATS 2002 (« usual walking aids »). Vide = non précisé.
 * - `stops` : nombre d'arrêts pendant la marche de 6 min (ATS 2002 : arrêts permis, notés).
 *   Select "0"…"10" (vide = non noté), car un `number` PocketBase vaut 0 par défaut.
 * - `track_m` : longueur du couloir (ATS 2002 : 30 m ; un couloir plus court change la
 *   distance). 0 = non noté.
 * - `oxygen_lpm` : oxygène pendant le test, en l/min (ATS 2002 : même débit à chaque test, à
 *   noter). 0 = sans oxygène.
 * - `spo2` : saturation en fin de test (%), 0 = non mesurée ; `dyspnea` : essoufflement en fin
 *   de test (Borg 0 à 10, comme `sessions.dyspnea`), vide = non noté.
 *
 * L'app n'interprète aucune de ces valeurs (règle 3). Aucune règle d'accès ne change : mêmes
 * droits que les autres champs de la mesure (kiné du patient en écriture, patient en lecture).
 */

const AIDS = ['aucune', 'canne', 'deux_cannes', 'deambulateur', 'autre'];
const ZERO_TO_TEN = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
const NEW_FIELDS = ['aid', 'stops', 'track_m', 'oxygen_lpm', 'spo2', 'dyspnea'];

migrate(
	(app) => {
		const assessments = app.findCollectionByNameOrId('assessments');
		assessments.fields.add(new SelectField({ name: 'aid', values: AIDS, maxSelect: 1 }));
		assessments.fields.add(new SelectField({ name: 'stops', values: ZERO_TO_TEN, maxSelect: 1 }));
		assessments.fields.add(new NumberField({ name: 'track_m', onlyInt: true, min: 0, max: 100 }));
		assessments.fields.add(new NumberField({ name: 'oxygen_lpm', min: 0, max: 15 }));
		assessments.fields.add(new NumberField({ name: 'spo2', onlyInt: true, min: 0, max: 100 }));
		assessments.fields.add(new SelectField({ name: 'dyspnea', values: ZERO_TO_TEN, maxSelect: 1 }));
		app.save(assessments);
	},
	(app) => {
		const assessments = app.findCollectionByNameOrId('assessments');
		for (const name of NEW_FIELDS) assessments.fields.removeByName(name);
		app.save(assessments);
	}
);
