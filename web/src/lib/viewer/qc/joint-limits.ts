/**
 * Bornes articulaires utilisées par le contrôle qualité des clips (`clip-qc.ts`).
 *
 * Ce ne sont PAS des consignes : ce sont les amplitudes actives « normales » d'un adulte,
 * au-delà desquelles une animation montrerait un geste qu'un patient ne fait pas. Une animation
 * de rééducation doit rester DANS ces bornes, souvent bien en deçà.
 *
 * Valeurs : American Academy of Orthopaedic Surgeons (AAOS), reprises dans l'annexe des valeurs
 * normatives de Norkin & White (SOURCE.norkin). Les valeurs n'ont pas pu être relues en ligne le
 * 18/12/2026 (ouvrage papier) : elles sont « à valider » par Nathan sur l'ouvrage. Soucie 2011
 * (SOURCE.soucie) confirme que de nombreux adultes sains ont quelques degrés d'hyperextension du
 * genou et du coude : d'où la tolérance d'hyperextension ci-dessous, et non une borne à 0.
 * Marge de mesure : ±5° (fiabilité habituelle d'un goniomètre, SOURCE.gajdosik) ; au-delà de la
 * borne + 5°, le défaut est « grave ».
 *
 * Toutes les bornes sont en degrés, positives, dans le sens anatomique indiqué.
 */

export const SOURCE = {
	norkin:
		'Norkin CC, White DJ. Measurement of Joint Motion: A Guide to Goniometry. 5e éd. F.A. Davis ; 2016. Annexe A (valeurs normatives AAOS).',
	aaos: 'American Academy of Orthopaedic Surgeons. Joint Motion: Method of Measuring and Recording. Chicago : AAOS ; 1965.',
	soucie:
		'Soucie JM et al. Range of motion measurements: reference values and a database for comparison studies. Haemophilia. 2011;17(3):500-7. https://pubmed.ncbi.nlm.nih.gov/21070485/',
	gajdosik:
		'Gajdosik RL, Bohannon RW. Clinical measurement of range of motion. Review of goniometry emphasizing reliability and validity. Phys Ther. 1987;67(12):1867-72. doi:10.1093/ptj/67.12.1867',
	bennell:
		'Bennell KL et al. Intra-rater and inter-rater reliability of a weight-bearing lunge measure of ankle dorsiflexion. Aust J Physiother. 1998;44(3):175-80. https://pubmed.ncbi.nlm.nih.gov/11676731/',
	wu2005:
		'Wu G et al. ISB recommendation on definitions of joint coordinate systems of various joints for the reporting of human joint motion — Part II: shoulder, elbow, wrist and hand. J Biomech. 2005;38(5):981-92. https://pubmed.ncbi.nlm.nih.gov/15844264/',
	mullerpatan2019:
		'Mullerpatan RP, Agarwal BM, Shetty T, Nehete GR, Narasipura OS. Kinematics of Suryanamaskar using three-dimensional motion capture. Int J Yoga. 2019;12(2):124-31. doi:10.4103/ijoy.IJOY_26_18. PMID 31143020, PMC6521759 (texte intégral libre, tableau 1 : poignet 85,4° ± 13,4° d’extension en appui « huit points », paumes à plat au sol).',
	kovar:
		'Kovar L, Schreiner J, Gleicher M. Footskate cleanup for motion capture editing. ACM SIGGRAPH/Eurographics Symposium on Computer Animation (SCA) 2002. https://research.cs.wisc.edu/graphics/Gallery/kovar.vol/Cleanup/'
} as const;

/** Une borne : le mouvement (sens positif) ne doit pas dépasser `max` degrés. */
export interface JointLimit {
	/** Identifiant stable (ex. « hip.flexion »). */
	id: string;
	/** Libellé lisible dans le rapport. */
	label: string;
	max: number;
	source: keyof typeof SOURCE;
}

const L = (id: string, label: string, max: number, source: keyof typeof SOURCE = 'norkin') => ({
	id,
	label,
	max,
	source
});

/** Bornes par mouvement (même valeur à gauche et à droite). */
export const JOINT_LIMITS: Readonly<Record<string, JointLimit>> = Object.fromEntries(
	[
		// Hanche (AAOS) : flexion 120, extension 30, abduction 45, adduction 30, rotations 45.
		L('hip.flexion', 'Hanche — flexion', 120),
		L('hip.extension', 'Hanche — extension', 30),
		L('hip.abduction', 'Hanche — abduction', 45),
		L('hip.adduction', 'Hanche — adduction', 30),
		L('hip.internal', 'Hanche — rotation interne', 45),
		L('hip.external', 'Hanche — rotation externe', 45),
		// Genou : flexion 135 ; hyperextension tolérée 5° (Soucie 2011 : quelques degrés chez
		// beaucoup d'adultes sains). Plan frontal et rotation : articulation en charnière dans le
		// mannequin, tout écart est un défaut de pose (5° = marge de mesure).
		L('knee.flexion', 'Genou — flexion', 135),
		L('knee.hyperextension', 'Genou — hyperextension', 5, 'soucie'),
		L('knee.varusValgus', 'Genou — varus/valgus', 5, 'gajdosik'),
		L('knee.rotation', 'Genou — rotation axiale', 5, 'gajdosik'),
		// Cheville (AAOS) : flexion dorsale 20, plantaire 50 ; arrière-pied : inversion 35, éversion 15.
		L('ankle.dorsiflexion', 'Cheville — flexion dorsale', 20),
		L('ankle.plantarflexion', 'Cheville — flexion plantaire', 50),
		L('ankle.inversion', 'Pied — inversion', 35),
		L('ankle.eversion', 'Pied — éversion', 15),
		// Épaule (AAOS, mesure humérus / thorax) : élévation 180, extension 60, rotations 70 / 90.
		L('shoulder.elevation', 'Épaule — élévation (flexion/abduction)', 180),
		L('shoulder.extension', 'Épaule — extension', 60),
		L('shoulder.internal', 'Épaule — rotation interne', 70),
		L('shoulder.external', 'Épaule — rotation externe', 90),
		// Coude : flexion 150, hyperextension tolérée 5° (Soucie 2011) ; pronation et supination 80.
		L('elbow.flexion', 'Coude — flexion', 150),
		L('elbow.hyperextension', 'Coude — hyperextension', 5, 'soucie'),
		// Poignet (AAOS) : flexion 80, extension 70, inclinaisons radiale 20, ulnaire 30.
		L('wrist.flexion', 'Poignet — flexion', 80),
		L('wrist.extension', 'Poignet — extension', 70),
		L('wrist.radial', 'Poignet — inclinaison radiale', 20),
		L('wrist.ulnar', 'Poignet — inclinaison ulnaire', 30),
		// Rachis thoraco-lombaire (AAOS) : flexion 80, extension 25, inclinaison 35, rotation 45.
		L('trunk.flexion', 'Tronc — flexion', 80),
		L('trunk.extension', 'Tronc — extension', 25),
		L('trunk.lateral', 'Tronc — inclinaison latérale', 35),
		L('trunk.rotation', 'Tronc — rotation', 45),
		// Rachis cervical (AAOS) : flexion 45, extension 45, inclinaison 45, rotation 60.
		L('neck.flexion', 'Cou — flexion', 45),
		L('neck.extension', 'Cou — extension', 45),
		L('neck.lateral', 'Cou — inclinaison latérale', 45),
		L('neck.rotation', 'Cou — rotation', 60)
	].map((l) => [l.id, l])
);

/** Marge de mesure (degrés) avant de qualifier un dépassement de « grave ». */
export const ROM_MARGIN = 5;

/**
 * Amplitude PASSIVE (étirement) ou EN CHARGE (le poids du corps porte l'articulation : main à plat
 * au sol en quadrupédie, cheville d'un pied d'appui en fente…) : l'articulation dépasse l'amplitude
 * active mesurée par l'AAOS. Seule la flexion dorsale de cheville en charge a une référence
 * mesurée (test de fente en charge, SOURCE.bennell : de l'ordre de 40° chez l'adulte sain, valeur
 * à relire sur le texte intégral) ; l'extension du poignet paume au sol aussi (85°,
 * SOURCE.mullerpatan2019, voir WEIGHT_BEARING_WRIST_EXTENSION). Pour les autres, AUCUNE norme passive n'a été retrouvée en ligne
 * le 18/12/2026 : borne provisoire = borne active + 20°, choix technique à valider par Nathan.
 */
export const PASSIVE_EXTRA = 20;
export const WEIGHT_BEARING_DORSIFLEXION = 40;
/**
 * Extension du poignet EN CHARGE, paume à plat au sol (décision de Nathan du 19/12/2026 :
 * « borne en charge », mains non avancées). Valeur mesurée : 85,4° ± 13,4° (min. 61,6°,
 * max. 105°) en appui sur les paumes, capture du mouvement 3D chez 10 pratiquants de yoga
 * entraînés (SOURCE.mullerpatan2019, texte intégral relu le 19/12/2026). Borne = la moyenne
 * mesurée ; avec la marge de mesure (ROM_MARGIN), un défaut n'est « grave » qu'au-delà de 90°.
 * Limite : sujets entraînés et souples, petit effectif — valeur à relire par Nathan.
 */
export const WEIGHT_BEARING_WRIST_EXTENSION = 85;

/** Os dont l'appui met une articulation « en charge » (chaîne fermée). */
const LOADED_BY: Record<string, string[]> = {
	hip: ['foot', 'ball', 'calf'],
	knee: ['foot', 'ball', 'calf'],
	ankle: ['foot', 'ball'],
	shoulder: ['hand', 'lowerarm'],
	elbow: ['hand', 'lowerarm'],
	wrist: ['hand']
};

/** Mouvements jamais assouplis : hyperextensions et torsions du genou restent des défauts de pose. */
const STRICT = new Set([
	'knee.hyperextension',
	'elbow.hyperextension',
	'knee.varusValgus',
	'knee.rotation'
]);

/**
 * Délai (secondes) pour revenir de l'amplitude « en charge » à l'amplitude active quand le
 * segment quitte son appui : une articulation ne passe pas d'une borne à l'autre en une image
 * (à 150 °/s, 20° de retour prennent 0,13 s ; marge × 2). Choix technique, voir le journal.
 */
export const UNLOAD_TIME = 0.25;

/**
 * Borne applicable à un mouvement, selon le contexte de l'image (étirement, os en appui).
 * `sinceContact` : secondes depuis le dernier appui de chaque os (0 = en appui à cette image,
 * absent = jamais). `null` si le mouvement n'a pas de borne.
 */
export function limitFor(
	motion: string,
	side: 'l' | 'r' | null,
	ctx: { stretch: boolean; sinceContact: ReadonlyMap<string, number> }
): { max: number; context: string } | null {
	const limit = JOINT_LIMITS[motion];
	if (!limit) return null;
	if (STRICT.has(motion)) return { max: limit.max, context: '' };
	const joint = motion.split('.')[0];
	const active = ctx.stretch ? limit.max + PASSIVE_EXTRA : limit.max;
	const activeContext = ctx.stretch ? 'passive' : '';
	if (side === null) return { max: active, context: activeContext };
	// Part « en charge » : 1 en appui, puis décroît jusqu'à 0 en UNLOAD_TIME secondes.
	let load = 0;
	for (const b of LOADED_BY[joint] ?? []) {
		const since = ctx.sinceContact.get(`${b}_${side}`);
		if (since !== undefined) load = Math.max(load, 1 - since / UNLOAD_TIME);
	}
	if (load <= 0) return { max: active, context: activeContext };
	const loaded =
		motion === 'ankle.dorsiflexion'
			? WEIGHT_BEARING_DORSIFLEXION
			: motion === 'wrist.extension'
				? WEIGHT_BEARING_WRIST_EXTENSION
				: limit.max + PASSIVE_EXTRA;
	const max = active + (Math.max(loaded, active) - active) * load;
	return { max: Math.round(max * 10) / 10, context: load >= 1 ? 'en charge' : 'après appui' };
}
