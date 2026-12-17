/// <reference path="../pb_data/types.d.ts" />
/**
 * Activité au quotidien (tâche B6) : le jour noté doit être plausible (pas dans le futur, pas
 * plus de 30 jours en arrière). Règles pures dans lib/activity-rules.js. L'admin (seed) n'est
 * pas limité, pour pouvoir créer un historique de démonstration.
 *
 * Rappel : chaque gestionnaire est isolé (pas de fonction partagée hors gestionnaire), d'où
 * le `require` répété.
 */
onRecordCreateRequest((e) => {
	if (!e.hasSuperuserAuth()) {
		const rules = require(`${__hooks}/lib/activity-rules.js`);
		const error = rules.checkDay(e.record.getString('day'), new Date());
		if (error) throw new BadRequestError(error);
	}
	e.next();
}, 'daily_activities');

onRecordUpdateRequest((e) => {
	if (!e.hasSuperuserAuth()) {
		const rules = require(`${__hooks}/lib/activity-rules.js`);
		const error = rules.checkDay(e.record.getString('day'), new Date());
		if (error) throw new BadRequestError(error);
	}
	e.next();
}, 'daily_activities');
