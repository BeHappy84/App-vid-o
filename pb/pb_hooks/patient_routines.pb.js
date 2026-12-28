/// <reference path="../pb_data/types.d.ts" />
/**
 * Routines d'étirement d'un patient (tâche D17) : le serveur vérifie la liste d'exercices
 * (lib/routine-rules.js) et écrit LUI-MÊME le champ `exercises` à partir de cette liste. C'est
 * ce champ qui permet au patient de lire les fiches de sa routine (règle d'accès de
 * `exercises`) : il ne peut pas contenir autre chose que les exercices de la routine.
 *
 * Rappel : chaque gestionnaire est isolé (pas de fonction partagée hors gestionnaire), d'où
 * le `require` répété.
 */
onRecordCreateRequest((e) => {
	const rules = require(`${__hooks}/lib/routine-rules.js`);
	let items = null;
	try {
		items = JSON.parse(e.record.getString('items') || 'null');
	} catch (_) {
		items = null;
	}
	const result = rules.checkRoutineItems(items);
	if (result.error) throw new BadRequestError(result.error);
	e.record.set('exercises', result.exercises);
	e.next();
}, 'patient_routines');

onRecordUpdateRequest((e) => {
	const rules = require(`${__hooks}/lib/routine-rules.js`);
	let items = null;
	try {
		items = JSON.parse(e.record.getString('items') || 'null');
	} catch (_) {
		items = null;
	}
	const result = rules.checkRoutineItems(items);
	if (result.error) throw new BadRequestError(result.error);
	e.record.set('exercises', result.exercises);
	e.next();
}, 'patient_routines');
