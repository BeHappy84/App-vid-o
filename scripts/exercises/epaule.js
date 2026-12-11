// @ts-check
/** Fiches « épaule » (rédigées le 11/12/2026, à valider par un kiné diplômé). */
import { MOBILITY_DOSAGE, REF, STRENGTH_DOSAGE, STRETCH_DOSAGE } from './refs.js';
import { p, sheet } from './sheet.js';

/** Repère commun : mobilité de l'épaule raide (guide APTA capsulite). */
const STIFF_SHOULDER =
	'Le guide APTA sur la capsulite rétractile (Kelley 2013) recommande des exercices de mobilité et d’étirement dont l’intensité suit l’irritabilité de l’épaule (détails dans la recommandation).';

const SHOULDER_PRECAUTIONS =
	'Reste sous le seuil de la douleur vive. Si une douleur persiste plus d’une heure après la séance ou réveille la nuit, parles-en à ton kiné.';

export const EPAULE = [
	sheet({
		slug: 'rotation-externe-couche-cote',
		title: 'Rotation externe couché sur le côté',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis', 'poids'],
		start_position:
			'Allongé sur le côté opposé à l’épaule à travailler, une serviette roulée entre le coude et le flanc, coude plié à 90°, avant-bras devant le ventre, un petit poids (ou une bouteille d’eau) dans la main.',
		instructions: p(
			'Garde le coude collé à la serviette et tourne l’avant-bras vers le plafond.',
			'Redescends lentement.'
		),
		common_errors: 'Décoller le coude ; rouler le buste vers l’arrière ; poids trop lourd.',
		muscles: 'Infra-épineux, petit rond ; deltoïde postérieur.',
		dosage_reference: `${STRENGTH_DOSAGE}\nReinold 2004 (EMG) : la rotation externe couché sur le côté a donné la plus forte activité de l’infra-épineux (62 % de la contraction maximale) et du petit rond (67 %) parmi les exercices étudiés. Cools 2007 la retient aussi pour l’équilibre des trapèzes.`,
		sources: [REF.reinold2004, REF.cools2007, REF.acsm2009],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'rotation-interne-elastique',
		title: 'Rotation interne avec élastique',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 1,
		equipment: ['elastique'],
		start_position:
			'Debout de profil près d’une porte, l’élastique attaché à hauteur du coude du côté de l’épaule à travailler ; coude plié à 90° contre le flanc (serviette roulée), main tenant l’élastique.',
		instructions: p(
			'Ramène la main vers le ventre en gardant le coude collé au corps.',
			'Reviens lentement en freinant l’élastique.'
		),
		common_errors: 'Décoller le coude ; tourner le buste ; retour brutal.',
		muscles: 'Subscapulaire, grand pectoral, grand dorsal, grand rond.',
		dosage_reference: `${STRENGTH_DOSAGE}\nVoir Escamilla 2009 (revue de l’activité des muscles de l’épaule dans les exercices de rééducation courants).`,
		sources: [REF.escamilla2009, REF.acsm2009],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'abduction-horizontale-ventre-rotation-externe',
		title: 'Ouverture des bras sur le ventre, pouce vers le haut',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis', 'poids'],
		start_position:
			'Allongé sur le ventre au bord d’un lit, le bras à travailler pendant dans le vide, pouce vers l’avant ; front posé sur l’autre bras.',
		instructions: p(
			'Monte le bras tendu sur le côté jusqu’à l’horizontale, pouce tourné vers le plafond, en rapprochant l’omoplate de la colonne.',
			'Redescends lentement.'
		),
		common_errors: 'Hausser l’épaule ; monter au-dessus de l’horizontale ; balancer le bras.',
		muscles: 'Trapèze moyen et inférieur, deltoïde postérieur, infra-épineux.',
		dosage_reference: `${STRENGTH_DOSAGE}\nCools 2007 : l’abduction horizontale à plat ventre avec rotation externe fait partie des exercices retenus pour l’équilibre des trapèzes (forte activité des trapèzes moyen et inférieur, faible du trapèze supérieur). Ekstrom 2003 trouve une forte activité du trapèze moyen dans cet exercice.`,
		sources: [REF.cools2007, REF.ekstrom2003, REF.reinold2004],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'elevation-bras-ventre-en-y',
		title: 'Bras en Y sur le ventre',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le ventre, front sur une serviette pliée, bras tendus au-dessus de la tête en forme de Y, pouces vers le haut.',
		instructions: p(
			'Décolle les bras de quelques centimètres en glissant les omoplates vers le bas, sans lever la tête.',
			'Tiens 2 secondes puis repose.'
		),
		common_errors: 'Hausser les épaules ; cambrer le dos ; lever la tête.',
		muscles: 'Trapèze inférieur et moyen, deltoïde.',
		dosage_reference: `${STRENGTH_DOSAGE}\nEkstrom 2003 : l’élévation du bras au-dessus de la tête à plat ventre, dans l’axe des fibres du trapèze inférieur, a donné la plus forte activité de ce muscle.`,
		sources: [REF.ekstrom2003, REF.acsm2009],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'extension-bras-sur-le-ventre',
		title: 'Bras vers l’arrière sur le ventre',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le ventre au bord d’un lit, le bras à travailler pendant vers le sol, paume vers l’arrière.',
		instructions: p(
			'Monte le bras tendu vers l’arrière jusqu’au niveau du corps, en serrant l’omoplate vers la colonne.',
			'Redescends lentement.'
		),
		common_errors: 'Plier le coude ; hausser l’épaule ; monter au-delà du corps.',
		muscles: 'Trapèze inférieur et moyen, deltoïde postérieur, grand dorsal.',
		dosage_reference: `${STRENGTH_DOSAGE}\nCools 2007 : l’extension à plat ventre fait partie des 4 exercices retenus pour l’équilibre des trapèzes.`,
		sources: [REF.cools2007, REF.acsm2009],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'flexion-bras-couche-cote',
		title: 'Bras vers l’avant couché sur le côté',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 2,
		equipment: ['tapis', 'poids'],
		start_position:
			'Allongé sur le côté opposé à l’épaule à travailler, bras du dessus tendu le long du corps, petit poids dans la main.',
		instructions: p(
			'Monte le bras tendu vers l’avant puis au-dessus de la tête, dans l’amplitude confortable.',
			'Reviens lentement le long du corps.'
		),
		common_errors: 'Plier le coude ; rouler le buste ; aller dans la douleur.',
		muscles: 'Deltoïde antérieur, trapèzes inférieur et moyen, dentelé antérieur.',
		dosage_reference: `${STRENGTH_DOSAGE}\nCools 2007 : la flexion avant couché sur le côté fait partie des exercices retenus pour l’équilibre des trapèzes.`,
		sources: [REF.cools2007, REF.acsm2009],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'elevation-plan-omoplate-pouce-haut',
		title: 'Élévation du bras dans le plan de l’omoplate, pouce vers le haut',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 2,
		equipment: ['poids'],
		start_position:
			'Debout, bras le long du corps, petit poids dans la main, pouce vers l’avant ; le bras va partir à environ 30° en avant du plan du corps.',
		instructions: p(
			'Monte le bras tendu, pouce vers le haut, jusqu’à hauteur d’épaule (ou moins si douloureux), en diagonale entre l’avant et le côté.',
			'Redescends lentement.'
		),
		common_errors:
			'Hausser l’épaule ; pouce vers le bas ; monter au-dessus de l’épaule ; balancer.',
		muscles: 'Supra-épineux, deltoïde.',
		dosage_reference: `${STRENGTH_DOSAGE}\nEscamilla 2009 : activité du supra-épineux comparable entre « canette pleine » (pouce en haut) et « canette vide » (pouce en bas), avec moins de risque de conflit sous-acromial pour la canette pleine.`,
		sources: [REF.escamilla2009, REF.acsm2009],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'tirage-elastique-rowing',
		title: 'Tirage avec élastique (rowing)',
		body_areas: ['epaule', 'rachis_cervical'],
		type: 'renforcement',
		level: 1,
		equipment: ['elastique'],
		start_position:
			'Debout ou assis face à une porte, l’élastique attaché à hauteur de poitrine, une extrémité dans chaque main, bras tendus.',
		instructions: p(
			'Tire les coudes vers l’arrière le long du corps en serrant les omoplates.',
			'Reviens lentement bras tendus.'
		),
		common_errors: 'Hausser les épaules ; se pencher en arrière ; avancer la tête.',
		muscles: 'Rhomboïdes, trapèze moyen, grand dorsal, deltoïde postérieur, biceps.',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.escamilla2009, REF.blanpied2017, REF.acsm2009]
	}),
	sheet({
		slug: 'pompes-mur-plus',
		title: 'Pompes contre le mur avec poussée finale',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 1,
		equipment: ['aucun'],
		start_position:
			'Debout face à un mur, à un grand pas, mains à plat sur le mur à hauteur et largeur d’épaules.',
		instructions: p(
			'Plie les coudes pour approcher la poitrine du mur, corps gainé, puis pousse pour revenir bras tendus.',
			'En fin de poussée, pousse encore un peu pour écarter les omoplates (le dos s’arrondit légèrement).'
		),
		common_errors: 'Creuser le dos ; avancer la tête ; hausser les épaules.',
		muscles: 'Dentelé antérieur (poussée finale), grand pectoral, triceps.',
		dosage_reference: `${STRENGTH_DOSAGE}\nLa « pompe plus » est décrite comme un exercice du dentelé antérieur dans la revue d’Escamilla 2009.`,
		sources: [REF.escamilla2009, REF.acsm2009],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'coup-de-poing-plafond-couche',
		title: 'Coup de poing vers le plafond (couché)',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis', 'poids'],
		start_position:
			'Allongé sur le dos, genoux pliés, bras tendu vers le plafond, petit poids dans la main.',
		instructions: p(
			'Pousse le poing vers le plafond en décollant l’omoplate du sol, bras toujours tendu.',
			'Laisse redescendre l’omoplate lentement.'
		),
		common_errors: 'Plier le coude ; tourner le buste ; hausser l’épaule vers l’oreille.',
		muscles: 'Dentelé antérieur.',
		dosage_reference: `${STRENGTH_DOSAGE}\nExercice de protraction de l’omoplate (dentelé antérieur), voir Escamilla 2009.`,
		sources: [REF.escamilla2009, REF.acsm2009]
	}),
	sheet({
		slug: 'elevation-laterale-bras',
		title: 'Élévation des bras sur le côté',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 2,
		equipment: ['poids'],
		start_position:
			'Debout, bras le long du corps, un petit poids dans chaque main, paumes vers les cuisses.',
		instructions: p(
			'Monte les bras sur les côtés, coudes très légèrement fléchis, jusqu’à hauteur d’épaule au maximum.',
			'Redescends lentement.'
		),
		common_errors: 'Hausser les épaules ; balancer le buste ; monter au-dessus des épaules.',
		muscles: 'Deltoïde moyen, supra-épineux, trapèze.',
		dosage_reference: `${STRENGTH_DOSAGE}\nVoir Escamilla 2009 (activité des muscles de l’épaule pendant l’élévation).`,
		sources: [REF.escamilla2009, REF.acsm2009],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'elevation-frontale-bras',
		title: 'Élévation des bras vers l’avant',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 2,
		equipment: ['poids'],
		start_position:
			'Debout, bras le long du corps, petit poids dans la main, paume vers la cuisse.',
		instructions: p(
			'Monte le bras tendu devant toi jusqu’à hauteur d’épaule.',
			'Redescends lentement.'
		),
		common_errors: 'Se pencher en arrière ; hausser l’épaule ; balancer.',
		muscles: 'Deltoïde antérieur, faisceau claviculaire du grand pectoral, dentelé antérieur.',
		dosage_reference: STRENGTH_DOSAGE,
		sources: [REF.escamilla2009, REF.acsm2009],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'haussement-epaules-poids',
		title: 'Haussement d’épaules',
		body_areas: ['epaule', 'rachis_cervical'],
		type: 'renforcement',
		level: 1,
		equipment: ['poids'],
		start_position: 'Debout, bras le long du corps, un poids dans chaque main.',
		instructions: p(
			'Monte les épaules vers les oreilles, bras tendus.',
			'Tiens 1 seconde puis redescends lentement.'
		),
		common_errors: 'Faire rouler les épaules ; plier les coudes ; avancer la tête.',
		muscles: 'Trapèze supérieur, élévateur de la scapula.',
		dosage_reference: `${STRENGTH_DOSAGE}\nEkstrom 2003 : le haussement d’épaule unilatéral a donné la plus forte activité du trapèze supérieur. Attention : la plupart des programmes cherchent au contraire à limiter le trapèze supérieur (Cools 2007) ; indication à poser par le kiné.`,
		sources: [REF.ekstrom2003, REF.cools2007]
	}),
	sheet({
		slug: 'rotation-externe-90-elastique',
		title: 'Rotation externe bras à l’horizontale avec élastique',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 3,
		equipment: ['elastique'],
		start_position:
			'Debout face à une porte, l’élastique attaché à hauteur d’épaule ; bras écarté à l’horizontale, coude plié à 90°, avant-bras vers l’avant.',
		instructions: p(
			'Fais pivoter l’avant-bras vers le haut jusqu’à la verticale, le coude restant à hauteur d’épaule.',
			'Reviens lentement en freinant.'
		),
		common_errors: 'Laisser descendre le coude ; cambrer le dos ; mouvement brusque.',
		muscles: 'Infra-épineux, petit rond, deltoïde postérieur.',
		dosage_reference: `${STRENGTH_DOSAGE}\nReinold 2004 a étudié la rotation externe à 90° d’abduction ; position plus exigeante, souvent réservée aux phases tardives (sportifs lanceurs) : indication à poser par le kiné.`,
		sources: [REF.reinold2004, REF.escamilla2009],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'marche-des-doigts-mur',
		title: 'Montée des doigts sur le mur',
		body_areas: ['epaule'],
		type: 'mobilite',
		level: 1,
		equipment: ['aucun'],
		start_position:
			'Debout face à un mur, à une longueur d’avant-bras, le bout des doigts posé sur le mur à hauteur de poitrine.',
		instructions: p(
			'Fais monter les doigts sur le mur, comme une petite araignée, aussi haut que possible sans douleur ; rapproche-toi du mur si besoin.',
			'Tiens quelques secondes en haut, puis redescends en marchant avec les doigts. Tu peux aussi le faire de profil.'
		),
		common_errors: 'Hausser l’épaule ; cambrer le dos ; se mettre sur la pointe des pieds.',
		muscles: 'Mobilité de l’épaule en élévation ; deltoïde, coiffe des rotateurs.',
		dosage_reference: `${MOBILITY_DOSAGE}\n${STIFF_SHOULDER}`,
		sources: [REF.kelley2013],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'flexion-epaule-baton-couche',
		title: 'Élévation des bras avec bâton (couché)',
		body_areas: ['epaule'],
		type: 'mobilite',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos, genoux pliés, un bâton (manche à balai) tenu à deux mains, bras tendus devant toi, mains écartées de la largeur des épaules.',
		instructions: p(
			'Monte le bâton au-dessus de la tête vers le sol derrière toi ; le bras sain aide le bras raide.',
			'Reviens lentement au-dessus de la poitrine.'
		),
		common_errors: 'Cambrer le dos ; plier les coudes ; forcer en fin d’amplitude.',
		muscles: 'Mobilité de l’épaule en flexion (aidée par l’autre bras).',
		dosage_reference: `${MOBILITY_DOSAGE}\n${STIFF_SHOULDER}`,
		sources: [REF.kelley2013],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'rotation-externe-baton',
		title: 'Rotation externe avec bâton',
		body_areas: ['epaule'],
		type: 'mobilite',
		level: 1,
		equipment: ['aucun'],
		start_position:
			'Debout ou couché sur le dos, coudes pliés à 90° et collés au corps, un bâton tenu à deux mains devant toi.',
		instructions: p(
			'Avec la main du bras sain, pousse le bâton pour faire tourner l’avant-bras raide vers l’extérieur, coude toujours collé.',
			'Reviens lentement au centre.'
		),
		common_errors: 'Décoller le coude ; tourner le buste ; forcer.',
		muscles: 'Mobilité de l’épaule en rotation externe (aidée).',
		dosage_reference: `${MOBILITY_DOSAGE}\n${STIFF_SHOULDER}`,
		sources: [REF.kelley2013],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'glissement-table-epaule',
		title: 'Glissement du bras sur la table',
		body_areas: ['epaule'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis à côté d’une table, l’avant-bras à travailler posé dessus sur une serviette, paume vers le bas.',
		instructions: p(
			'Fais glisser la main vers l’avant en penchant le buste, pour monter le bras sans effort.',
			'Reviens en redressant le buste.'
		),
		common_errors: 'Hausser l’épaule ; pousser avec force ; aller dans la douleur.',
		muscles: 'Mobilité de l’épaule en élévation (sans effort musculaire important).',
		dosage_reference: `${MOBILITY_DOSAGE}\n${STIFF_SHOULDER}`,
		sources: [REF.kelley2013]
	}),
	sheet({
		slug: 'etirement-bras-croise',
		title: 'Étirement de l’arrière de l’épaule (bras croisé)',
		body_areas: ['epaule'],
		type: 'etirement',
		level: 1,
		equipment: ['aucun'],
		start_position: 'Debout ou assis, le bras à étirer tendu devant toi à hauteur d’épaule.',
		instructions: p(
			'Avec l’autre main, ramène doucement le bras vers l’épaule opposée, en tenant au-dessus du coude.',
			'Garde l’épaule basse, tiens, puis relâche.'
		),
		common_errors: 'Tourner le buste ; hausser l’épaule ; tirer sur le coude.',
		muscles: 'Deltoïde postérieur, capsule et rotateurs externes de l’épaule.',
		dosage_reference: `${STRETCH_DOSAGE}\n${STIFF_SHOULDER}`,
		sources: [REF.kelley2013, REF.garber2011],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'rotation-interne-serviette-dos',
		title: 'Main dans le dos avec serviette',
		body_areas: ['epaule'],
		type: 'etirement',
		level: 1,
		equipment: ['aucun'],
		start_position:
			'Debout, une serviette tenue derrière le dos : la main du bras raide en bas, l’autre main au-dessus de l’épaule opposée.',
		instructions: p(
			'Avec la main du haut, tire doucement la serviette vers le haut pour faire remonter la main raide dans le dos.',
			'Tiens, puis relâche lentement.'
		),
		common_errors: 'Tirer brusquement ; pencher le buste ; aller dans la douleur.',
		muscles: 'Étirement des rotateurs externes et de la capsule de l’épaule (rotation interne).',
		dosage_reference: `${STRETCH_DOSAGE}\n${STIFF_SHOULDER}`,
		sources: [REF.kelley2013, REF.garber2011],
		precautions: SHOULDER_PRECAUTIONS
	}),
	sheet({
		slug: 'etirement-pectoraux-porte',
		title: 'Étirement des pectoraux dans l’encadrement d’une porte',
		body_areas: ['epaule', 'rachis_cervical'],
		type: 'etirement',
		level: 1,
		equipment: ['aucun'],
		start_position:
			'Debout dans l’encadrement d’une porte, avant-bras posés de chaque côté, coudes à hauteur d’épaule.',
		instructions: p(
			'Avance doucement un pied et le buste jusqu’à sentir l’étirement à l’avant des épaules et de la poitrine.',
			'Tiens, puis recule.'
		),
		common_errors: 'Cambrer le dos ; avancer la tête ; coudes trop hauts (tension dans l’épaule).',
		muscles: 'Grand et petit pectoraux.',
		dosage_reference: STRETCH_DOSAGE,
		sources: [REF.garber2011],
		precautions: SHOULDER_PRECAUTIONS
	})
];
