// @ts-check
/**
 * « Pour qui » des programmes modèles (demande de Nathan du 20/12/2026 : plus clair et plus
 * utile au kiné). Pour chaque modèle : le profil de patient pour lequel il a été ÉCRIT, la phase
 * visée, les critères à vérifier avant de le copier, et ce qu'il ne couvre pas. Les précautions
 * et contre-indications sont celles du champ `red_flags` du modèle (affichées dans le même
 * bloc).
 *
 * Règles (testées par web/src/lib/program-templates.test.ts) :
 * - chaque texte reprend ce que disent les sources DU MODÈLE (`refs` = numéros dans sa liste
 *   `sources`, qui viennent de scripts/exercises/refs.js) ; contenu « à valider » par Nathan ;
 * - c'est une description du modèle, jamais une suggestion : l'app ne propose aucun modèle à
 *   partir d'un diagnostic, c'est le kiné qui choisit (règle 3) ;
 * - aucun seuil (effort, FC, saturation) : ils restent fixés par le kiné dans le programme.
 */

/**
 * @typedef {{ profile: string, phase: string, entry: string[], not_covered: string[],
 *   refs: number[] }} ForWhom
 */

/** @type {Record<string, ForWhom>} */
export const FOR_WHOM = {
	'lombalgie-commune': {
		profile: 'Adulte avec une lombalgie commune, sans drapeau rouge, qui peut marcher seul.',
		phase: 'Aiguë qui traîne, subaiguë ou chronique : reprise du mouvement sur 6 semaines.',
		entry: [
			'Drapeaux rouges recherchés et absents (liste HAS 2019 ci-dessous).',
			'Patient informé que bouger est sans danger (éducation, HAS 2019).'
		],
		not_covered: [
			'Lombalgie avec déficit neurologique ou radiculalgie qui s’aggrave.',
			'Renforcement plus soutenu de la lombalgie chronique (modèle « Lombalgie chronique »).'
		],
		refs: [1, 2]
	},
	gonarthrose: {
		profile: 'Adulte avec une arthrose du genou symptomatique, qui marche.',
		phase: 'Hors poussée inflammatoire : programme de fond sur 12 semaines.',
		entry: [
			'Douleur pendant l’exercice acceptable et qui ne dure pas le lendemain (règle de tolérance expliquée).',
			'Pas de genou chaud, rouge et gonflé avec fièvre.'
		],
		not_covered: [
			'Poussée inflammatoire (programme à alléger).',
			'Perte de poids et activité au quotidien : à régler à part (ACR 2019).'
		],
		refs: [1, 2]
	},
	'prothese-totale-genou': {
		profile: 'Adulte opéré d’une prothèse totale de genou, rentré à domicile.',
		phase: 'Retour à domicile, environ 2 à 8 semaines après l’opération.',
		entry: [
			'Consignes du chirurgien connues (appui, amplitudes).',
			'Appui complet autorisé pour les exercices d’équilibre (sinon les retirer).',
			'Cicatrice sans signe d’infection.'
		],
		not_covered: [
			'Les tout premiers jours en hospitalisation.',
			'Reprise du sport et travail en charge lourde.'
		],
		refs: [1, 2]
	},
	'entorse-cheville': {
		profile: 'Adulte ou adolescent après une entorse du ligament latéral externe de cheville.',
		phase: 'Après la phase aiguë, appui possible : 6 semaines.',
		entry: [
			'Critères d’Ottawa vérifiés (radiographie demandée si besoin).',
			'Pas de douleur haute entre tibia et fibula (syndesmose).'
		],
		not_covered: [
			'Fracture, atteinte de la syndesmose, instabilité chronique.',
			'Retour au sport (sauts, changements de direction) : à ajouter par le kiné.'
		],
		refs: [1, 2]
	},
	'prevention-chutes': {
		profile: 'Personne âgée vivant à domicile, à risque de chute, qui marche seule.',
		phase: 'Programme de fond, au moins 12 semaines (effet si prolongé et assez difficile).',
		entry: [
			'Marche seule, avec ou sans aide technique.',
			'Pas de malaise, perte de connaissance ni vertiges en se levant non explorés.',
			'Un appui stable disponible pour les exercices debout.'
		],
		not_covered: [
			'Personne qui ne marche pas seule ou en institution.',
			'Bilan médical des causes de chute (médicaments, vue, tension).'
		],
		refs: [1, 2]
	},
	'lombalgie-chronique': {
		profile: 'Adulte avec une lombalgie commune depuis plus de 3 mois, sans drapeau rouge.',
		phase: 'Chronique : renforcement progressif sur 8 semaines, puis activité durable.',
		entry: [
			'Drapeaux rouges recherchés et absents (HAS 2019).',
			'Drapeaux jaunes (peur du mouvement, catastrophisme) repérés pour l’éducation.'
		],
		not_covered: [
			'Prise en charge pluridisciplinaire (travail, psychologie) : à organiser à part.',
			'Radiculalgie avec déficit.'
		],
		refs: [1, 2, 3]
	},
	cervicalgie: {
		profile: 'Adulte avec une douleur cervicale commune, sans drapeau rouge.',
		phase: 'Subaiguë ou chronique : 6 semaines.',
		entry: [
			'Pas de signe de myélopathie ni d’atteinte artérielle cervicale.',
			'Pas de traumatisme récent non exploré.'
		],
		not_covered: [
			'Névralgie cervico-brachiale avec déficit.',
			'Conseils de poste de travail (en séance).'
		],
		refs: [1, 2]
	},
	coxarthrose: {
		profile: 'Adulte avec une arthrose de hanche symptomatique, qui marche.',
		phase: 'Programme de fond sur 12 semaines.',
		entry: [
			'Douleur de l’aine non brutale, non nocturne au repos (sinon avis médical).',
			'Règle de tolérance de la douleur expliquée.'
		],
		not_covered: [
			'Après prothèse (modèle « Prothèse totale de hanche »).',
			'Aide technique et adaptation du domicile.'
		],
		refs: [1, 2, 3]
	},
	'prothese-totale-hanche': {
		profile: 'Adulte opéré d’une prothèse totale de hanche, rentré à domicile.',
		phase: 'Retour à domicile après l’opération : 8 semaines.',
		entry: [
			'Appui autorisé et amplitudes interdites connus (selon la voie d’abord).',
			'Appui complet pour les exercices d’équilibre.'
		],
		not_covered: ['Reprise du sport.', 'Révision ou reprise de prothèse.'],
		refs: [1]
	},
	'epaule-douloureuse': {
		profile:
			'Adulte avec une douleur d’épaule sous-acromiale ou de la coiffe, non opérée, sans rupture traumatique.',
		phase: 'Traitement non chirurgical de première intention : 12 semaines (point à 6 et 12).',
		entry: [
			'Pas de perte brutale de force après un traumatisme.',
			'Épaule non bloquée en rotation externe (sinon penser capsulite).'
		],
		not_covered: [
			'Après chirurgie (modèle « Coiffe opérée »).',
			'Capsulite rétractile (autre modèle).'
		],
		refs: [1]
	},
	'syndrome-femoro-patellaire': {
		profile: 'Adolescent ou adulte avec une douleur à l’avant du genou, souvent sportif.',
		phase: '8 semaines : hanche et genou, puis exercices en charge.',
		entry: [
			'Pas de blocage, de dérobement ni d’épanchement rapide après traumatisme.',
			'Chez l’enfant ou l’adolescent, hanche examinée.'
		],
		not_covered: [
			'Reprise de la course (conseils en séance, APTA 2019).',
			'Instabilité de la rotule.'
		],
		refs: [1]
	},
	'tendinopathie-achille': {
		profile: 'Adulte avec une tendinopathie de la portion moyenne du tendon d’Achille.',
		phase: '12 semaines de mise en charge progressive (Alfredson).',
		entry: [
			'Pas de signe de rupture (pointe du pied possible).',
			'Douleur modérée acceptée pendant l’exercice, expliquée au patient.'
		],
		not_covered: [
			'Tendinopathie d’insertion (au talon) : protocole à adapter.',
			'La deuxième séance du jour du protocole (à régler avec le patient).'
		],
		refs: [1, 2]
	},
	'fasciite-plantaire': {
		profile: 'Adulte avec une douleur de talon d’origine plantaire.',
		phase: '8 semaines : étirements quotidiens et renforcement.',
		entry: [
			'Pas de fourmillements de la plante ni de douleur à la pression du calcanéum après surcharge.',
			'Chaussage et station debout abordés en séance.'
		],
		not_covered: [
			'Orthèses plantaires et chaussage (conseils du kiné).',
			'Atteinte des deux talons avec raideur du dos.'
		],
		refs: [1]
	},
	'ligamentoplastie-lca': {
		profile: 'Adolescent ou adulte opéré d’une reconstruction du ligament croisé antérieur.',
		phase: 'Semaines 2 à 12, en complément des séances au cabinet ; passage de phase sur critères.',
		entry: [
			'Consignes du chirurgien connues (appui, attelle, greffe, suture méniscale associée).',
			'Épanchement et amplitude suivis en séance.'
		],
		not_covered: [
			'Course, sauts et changements de direction (phase suivante).',
			'Tests de retour au sport.'
		],
		refs: [1, 2]
	},
	'epicondylalgie-laterale': {
		profile: 'Adulte avec une douleur latérale du coude d’origine tendineuse.',
		phase: '8 semaines de renforcement progressif.',
		entry: ['Pas de traumatisme récent, de blocage ni de signe nerveux dans la main.'],
		not_covered: ['Adaptation des gestes au travail (en séance).', 'Douleur venant du cou.'],
		refs: [1, 2]
	},
	'capsulite-retractile': {
		profile: 'Adulte avec une capsulite rétractile (épaule gelée).',
		phase: 'Phase douloureuse ou raide : intensité réglée sur l’irritabilité (12 semaines).',
		entry: [
			'Pas de traumatisme ni de perte brutale de force.',
			'Niveau d’irritabilité évalué par le kiné (il règle séries et maintien).'
		],
		not_covered: [
			'Dépistage du diabète et de la thyroïde (médecin).',
			'Phase de récupération tardive.'
		],
		refs: [1]
	},
	'coiffe-operee': {
		profile: 'Adulte opéré d’une réparation de la coiffe des rotateurs.',
		phase: 'À la levée de l’immobilisation, selon le chirurgien : 8 semaines.',
		entry: [
			'Protocole du chirurgien connu (délais, amplitudes autorisées).',
			'Pas de renforcement contre résistance sans son accord.'
		],
		not_covered: [
			'Renforcement (souvent vers 12 semaines, après accord).',
			'Port de charge avec le bras opéré.'
		],
		refs: [1, 2]
	},
	meniscectomie: {
		profile: 'Adulte opéré d’une méniscectomie partielle sous arthroscopie.',
		phase: 'Après l’opération : 6 semaines.',
		entry: ['Pas d’épanchement qui augmente après les exercices.', 'Pas de blocage du genou.'],
		not_covered: [
			'Suture méniscale (appui et flexion limités : autre programme).',
			'Arthrose associée (voir « Gonarthrose »).'
		],
		refs: [1]
	},
	'canal-carpien': {
		profile: 'Adulte avec un syndrome du canal carpien léger à modéré, non opéré.',
		phase: '6 semaines, avec l’orthèse de nuit ; réévaluation ensuite.',
		entry: [
			'Pas de faiblesse de la pince ni de fonte musculaire (atteinte sévère).',
			'Le glissement nerveux ne réveille pas durablement les fourmillements.'
		],
		not_covered: [
			'Atteinte sévère (avis chirurgical).',
			'Orthèse et gestes au travail (en séance).'
		],
		refs: [1, 2]
	},
	'fracture-poignet': {
		profile: 'Adulte après une fracture de l’extrémité distale du radius.',
		phase: 'Après le plâtre ou l’ostéosynthèse, selon le chirurgien : 8 semaines.',
		entry: [
			'Consolidation confirmée avant le renforcement du poignet.',
			'Pas de signe de syndrome douloureux régional complexe.'
		],
		not_covered: ['Dépistage de l’ostéoporose (médecin).', 'Prévention des chutes (autre modèle).'],
		refs: [1]
	},
	'bpco-domicile': {
		profile: 'Adulte avec une BPCO stable, suivi par un pneumologue.',
		phase: 'Après un bilan avec épreuve d’effort : réentraînement à domicile sur 8 semaines.',
		entry: [
			'Épreuve d’effort faite ; oxygène pendant l’effort selon la prescription.',
			'Pas d’exacerbation en cours.',
			'Seuils d’alerte fixés par le kiné ou l’équipe (aucun dans le modèle).'
		],
		not_covered: ['Exacerbation.', 'Réentraînement des muscles inspiratoires (matériel).'],
		refs: [1, 2, 3]
	},
	'readaptation-cardiaque-entretien': {
		profile: 'Adulte avec une maladie coronaire stable (après infarctus, angioplastie ou pontage).',
		phase: 'À la sortie d’un programme de réadaptation cardiaque : entretien sur 12 semaines.',
		entry: [
			'Épreuve d’effort récente ; intensité donnée par le cardiologue.',
			'Seuils d’alerte fixés par le kiné ou l’équipe (aucun dans le modèle).'
		],
		not_covered: [
			'Phase aiguë et réadaptation encadrée (phase 2).',
			'Angor instable ou symptômes récents.'
		],
		refs: [1, 2]
	},
	'insuffisance-cardiaque-stable': {
		profile: 'Adulte avec une insuffisance cardiaque chronique stable.',
		phase:
			'Phase stable, avec l’accord du cardiologue, le plus souvent après une réadaptation encadrée : 12 semaines.',
		entry: [
			'Pas de signe de décompensation (poids, œdèmes, essoufflement couché).',
			'Défibrillateur : fréquence de déclenchement connue.',
			'Seuils d’alerte fixés par le kiné ou l’équipe (aucun dans le modèle).'
		],
		not_covered: [
			'Insuffisance cardiaque instable ou décompensée.',
			'Suivi du poids et des traitements (médecin).'
		],
		refs: [1]
	},
	'avc-phase-chronique': {
		profile: 'Adulte avec une hémiparésie après un AVC, qui marche.',
		phase: 'Phase chronique, au-delà de 6 mois : 12 semaines.',
		entry: [
			'Exercices debout près d’un appui stable, avec un aidant si l’équilibre est précaire.',
			'Spasticité, orthèse et aide technique réglées en séance.'
		],
		not_covered: [
			'Phase aiguë ou subaiguë.',
			'Membre supérieur atteint (travail spécifique en séance).'
		],
		refs: [1]
	},
	parkinson: {
		profile:
			'Adulte avec une maladie de Parkinson idiopathique, stade léger à modéré, qui marche seul.',
		phase: 'Programme de fond sur 12 semaines, séances pendant les périodes « on ».',
		entry: [
			'Marche autonome ; exercices debout près d’un appui.',
			'Repères externes (rythme, lignes) montrés en séance.'
		],
		not_covered: [
			'Stades avancés, chutes répétées ou freezing fréquent (réévaluation).',
			'Déglutition et parole.'
		],
		refs: [1]
	},
	'cephalee-cervicogene': {
		profile: 'Adulte avec une céphalée cervicogène, diagnostic médical posé.',
		phase: '6 semaines au moins.',
		entry: [
			'Aucun signe d’alerte des céphalées (coup de tonnerre, fièvre, signes neurologiques).',
			'Geste du hochement de tête vérifié en séance.'
		],
		not_covered: ['Migraine, céphalée de tension sans origine cervicale.'],
		refs: [1, 2]
	},
	'tendinopathie-patellaire': {
		profile: 'Adolescent ou adulte sportif avec une tendinopathie du tendon rotulien.',
		phase: '12 semaines : isométriques, puis renforcement lent et lourd.',
		entry: [
			'Pas de signe de rupture.',
			'Chez l’adolescent en croissance : pas de douleur de la pointe de la rotule ou de la tubérosité tibiale.'
		],
		not_covered: ['Course et sauts (repris en séance, puis ajoutés par le kiné).'],
		refs: [1, 2]
	},
	'douleur-laterale-hanche': {
		profile: 'Adulte avec une douleur de la face externe de la hanche (tendinopathie glutéale).',
		phase: '8 semaines d’éducation et de charge progressive.',
		entry: [
			'Douleur du côté de la hanche, pas de l’aine.',
			'Positions qui compriment le tendon expliquées en séance.'
		],
		not_covered: ['Arthrose de hanche (modèle « Coxarthrose »).', 'Douleur d’origine lombaire.'],
		refs: [1]
	},
	rhizarthrose: {
		profile: 'Adulte avec une arthrose de la main, surtout de la base du pouce.',
		phase: '8 semaines, avec l’orthèse de pouce et l’économie articulaire.',
		entry: ['Pas de signe de rhumatisme inflammatoire (doigts gonflés, raideur matinale longue).'],
		not_covered: ['Orthèse et aides techniques (en séance).', 'Après chirurgie du pouce.'],
		refs: [1]
	},
	'sarcopenie-fragilite': {
		profile: 'Personne âgée fragile ou pré-fragile, ou avec une sarcopénie, qui marche seule.',
		phase: 'Programme multicomposante sur 12 semaines, puis durable.',
		entry: [
			'Exercices debout près d’un appui stable.',
			'Pas de perte de poids involontaire ni de chutes répétées non explorées.'
		],
		not_covered: ['Nutrition et protéines (médecin).', 'Personne qui ne marche pas seule.'],
		refs: [1, 2]
	}
};
