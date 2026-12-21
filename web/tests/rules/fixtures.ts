/** Identifiants fixes du seed (scripts/seed.js) et comptes utilisés par les tests de règles. */

export const SUPERUSER = { email: 'admin@tests.test', password: 'tests-superuser-123' };
export const DEMO_PASSWORD = 'demo-tests-123';

const sid = (prefix: string, n: number) =>
	(prefix + String(n).padStart(15 - prefix.length, '0')).slice(0, 15);

export const ID = {
	kine1: sid('seedkine', 1), // Camille Exemple : patients 1 et 2
	kine2: sid('seedkine', 2), // Dominique Fictif : patients 3 et 4
	userLeo: sid('seedpatu', 1),
	userRose: sid('seedpatu', 2),
	userHugo: sid('seedpatu', 3),
	patientLeo: sid('seedpati', 1),
	patientRose: sid('seedpati', 2),
	patientHugo: sid('seedpati', 3),
	patientJade: sid('seedpati', 4), // pas de compte, invitation en attente
	programLeo: sid('seedprog', 1),
	programRose: sid('seedprog', 2),
	programHugo: sid('seedprog', 3),
	programJade: sid('seedprog', 4),
	itemLeo1: sid('seeditem', 1), // items 1-3 : Léo, 4-6 : Rose, 7-8 : Hugo, 9-11 : Jade
	itemRose1: sid('seeditem', 4),
	itemHugo1: sid('seeditem', 7),
	itemLeoInterval: 'seeditemfrac001', // vélo en fractionné de Léo (D13), exercice 157
	stageLeoInterval: 'seedstagfrac001', // palier de ce fractionné (D15), non appliqué
	noteLeo: sid('seednote', 1),
	invitationJade: sid('seedinvi', 1),
	exercise: (n: number) => sid('seedexer', n), // 1 pont fessier … 15 étirement mollet, puis 16 et suivants (scripts/exercise-library.js)
	assessment: (n: number) => sid('seedasse', n), // mesures de suivi (A8) : 1-5 Léo, 6-7 Rose, 8 Hugo
	dosage: (n: number) => sid('seeddosa', n), // repère de dosage de l'exercice n (kinés seulement)
	stage: (n: number) => sid('seedstag', n), // paliers (B7) : 1 Léo prêt (item 1), 2 Léo prévu, 3 Léo appliqué
	template: (n: number) => sid('seedtmpl', n) // programmes modèles (kinés seulement)
};

export const EMAIL = {
	kine1: 'camille.kine@exemple.test',
	kine2: 'dominique.kine@exemple.test',
	leo: 'leo.patient@exemple.test',
	rose: 'rose.patient@exemple.test',
	hugo: 'hugo.patient@exemple.test'
};
