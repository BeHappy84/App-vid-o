/**
 * Synchronisation du contenu de référence (demande de Nathan du 19/12/2026) — logique PURE,
 * sans accès à la base. Utilisée par lib/reference-sync.js (dans PocketBase) et testée avec
 * Vitest (web/src/lib/reference-sync-rules.test.ts).
 *
 * Contenu de référence = ce que le dépôt fournit à tous les kinés : fiches d'exercices de la
 * bibliothèque (texte, clip .glb, vignette), repères de dosage, programmes modèles. Tout le
 * reste (comptes, patients, programmes, séances, exercices créés par un kiné…) n'est jamais lu
 * ni écrit par la synchronisation.
 *
 * Règle centrale : un enregistrement de référence qu'un kiné (ou Nathan dans l'admin) a modifié
 * ou validé lui appartient désormais : la synchronisation ne le touche plus.
 */

/** Version de la logique : la changer force une nouvelle synchronisation complète. */
const SYNC_FORMAT = 1;

/**
 * Champs « de référence » de chaque collection, avec leur forme. Seuls ces champs sont écrits
 * par la synchronisation et comparés pour savoir si quelqu'un a modifié la fiche.
 * Pas dedans, volontairement (choix du kiné) : status, validated_by, default_view, easier,
 * harder, author.
 */
const FIELDS = {
	exercises: {
		slug: 'text',
		title: 'text',
		body_areas: 'list',
		type: 'text',
		level: 'int',
		equipment: 'list',
		start_position: 'text',
		instructions: 'text',
		breathing: 'text',
		common_errors: 'text',
		precautions: 'text',
		muscles: 'text',
		sources: 'text'
	},
	exercise_dosages: {
		dosage_reference: 'text'
	},
	program_templates: {
		slug: 'text',
		title: 'text',
		condition: 'text',
		category: 'text',
		summary: 'text',
		goal: 'text',
		sessions_per_week: 'int',
		duration_weeks: 'int',
		items: 'json',
		red_flags: 'text',
		kine_notes: 'text',
		for_whom: 'json',
		missing: 'text',
		sources: 'text'
	}
};

/** Préfixes des identifiants écrits par le seed (scripts/seed.js, fonction sid). */
const SEED_PREFIX = {
	exercises: 'seedexer',
	exercise_dosages: 'seeddosa',
	program_templates: 'seedtmpl'
};

/** Fichier du paquet : « files/<slug>.glb » ou « files/<slug>.jpg », rien d'autre. */
const FILE_PATTERN = /^files\/[a-z0-9]+(-[a-z0-9]+)*\.(glb|jpg)$/;

/** JSON aux clés triées (même texte quel que soit l'ordre des clés). */
function stableStringify(value) {
	if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
	if (value && typeof value === 'object') {
		const keys = Object.keys(value).sort();
		return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
	}
	return JSON.stringify(value === undefined ? null : value);
}

/** Valeur ramenée à sa forme stockée (vide = '' / 0 / [] / null, comme PocketBase). */
function normalizeValue(kind, value) {
	switch (kind) {
		case 'int': {
			const n = Number(value);
			return Number.isFinite(n) ? Math.trunc(n) : 0;
		}
		case 'list':
			return Array.isArray(value) ? value.map(String) : [];
		case 'json':
			if (typeof value === 'string') {
				if (value === '') return null;
				try {
					return JSON.parse(value);
				} catch {
					return value;
				}
			}
			return value === undefined ? null : value;
		default:
			return value === undefined || value === null ? '' : String(value);
	}
}

/**
 * Texte canonique des champs de référence d'un enregistrement (à hacher).
 * @param {string} collection
 * @param {(name: string, kind: string) => unknown} read lecture d'un champ
 */
function canonicalFields(collection, read) {
	const spec = FIELDS[collection];
	if (!spec) throw new Error(`Collection inconnue : ${collection}`);
	const out = {};
	for (const name of Object.keys(spec))
		out[name] = normalizeValue(spec[name], read(name, spec[name]));
	return stableStringify(out);
}

/**
 * Que faire d'un enregistrement de référence ?
 *
 * @param {{
 *   exists: boolean,          // un enregistrement avec ce slug (ou cet exercice) existe
 *   id: string,               // son identifiant (si exists)
 *   parentId?: string,        // repère de dosage : identifiant de son exercice
 *   collection: string,
 *   status: string,           // statut actuel ('' si la collection n'en a pas)
 *   validatedBy: string,      // champ validated_by ('' si absent)
 *   currentHash: string,      // empreinte des champs de référence en base
 *   wantedHash: string,       // empreinte des champs du paquet
 *   state: null | { hash: string, files: Record<string, string> }, // dernière synchro
 *   currentFiles: Record<string, string>, // noms de fichiers en base (animation, thumbnail)
 *   wantedFiles: Record<string, string>,  // empreintes SHA-256 des fichiers du paquet
 * }} input
 * @returns {{ action: 'create' | 'update' | 'none' | 'skip', reason: string,
 *   writeFields: boolean, writeFiles: string[] }}
 */
function decide(input) {
	if (!input.exists) {
		return {
			action: 'create',
			reason: 'nouveau',
			writeFields: true,
			writeFiles: Object.keys(input.wantedFiles).filter((f) => input.wantedFiles[f])
		};
	}
	// Validé par le kiné (ou Nathan) : c'est SA version, on n'y touche plus.
	if (input.status === 'valide' || (input.validatedBy || '') !== '') {
		return none('skip', 'validé par un kiné');
	}
	let owned;
	if (input.state) {
		// Déjà synchronisé : à nous tant que personne n'a changé les champs ni les fichiers.
		// (Déjà identique au paquet : rien à protéger, on reprend la main.)
		owned =
			(input.currentHash === input.state.hash || input.currentHash === input.wantedHash) &&
			Object.keys(input.currentFiles).every(
				(f) => (input.currentFiles[f] || '') === ((input.state.files || {})[f + ':name'] || '')
			);
	} else {
		// Première synchronisation de cette base : seuls les enregistrements écrits par le seed
		// (identifiant fixe « seed… ») et restés « à valider » sont repris. Un exercice créé par
		// un kiné avec le même slug garde son identifiant aléatoire : jamais touché.
		// Repère de dosage : suit son exercice (ceux d'avant le 17/12 ont été recopiés par la
		// migration A1 avec un identifiant aléatoire).
		const prefix = SEED_PREFIX[input.collection] || '\u0000';
		owned =
			(String(input.id).startsWith(prefix) ||
				(input.collection === 'exercise_dosages' &&
					String(input.parentId || '').startsWith(SEED_PREFIX.exercises))) &&
			input.status !== 'valide';
	}
	if (!owned) return none('skip', 'modifié par un kiné depuis la dernière synchronisation');

	const previous = (input.state && input.state.files) || {};
	const writeFiles = Object.keys(input.wantedFiles).filter((f) => {
		const sha = input.wantedFiles[f];
		if (!sha) return false; // pas de fichier dans le paquet : on garde celui en base
		return previous[f] !== sha || !input.currentFiles[f];
	});
	const writeFields = input.currentHash !== input.wantedHash;
	if (!writeFields && writeFiles.length === 0) {
		return { action: 'none', reason: 'à jour', writeFields: false, writeFiles: [] };
	}
	return { action: 'update', reason: 'contenu de référence modifié', writeFields, writeFiles };
}

function none(action, reason) {
	return { action, reason, writeFields: false, writeFiles: [] };
}

/** Le paquet (manifest.json) a-t-il la forme attendue ? Renvoie la liste des problèmes. */
function validateManifest(manifest) {
	const problems = [];
	if (!manifest || typeof manifest !== 'object') return ['paquet illisible'];
	if (manifest.format !== SYNC_FORMAT) problems.push(`format ${manifest.format} inattendu`);
	if (typeof manifest.fingerprint !== 'string' || !/^[0-9a-f]{64}$/.test(manifest.fingerprint)) {
		problems.push('empreinte du paquet absente');
	}
	const slugs = new Set();
	for (const ex of manifest.exercises || []) {
		if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(ex.slug || ''))
			problems.push(`slug invalide : ${ex.slug}`);
		if (slugs.has(ex.slug)) problems.push(`slug en double : ${ex.slug}`);
		slugs.add(ex.slug);
		for (const field of ['animation', 'thumbnail']) {
			const f = ex[field];
			if (!f) continue;
			if (!FILE_PATTERN.test(f.file || '')) problems.push(`fichier refusé : ${f.file}`);
			if (!/^[0-9a-f]{64}$/.test(f.sha256 || '')) problems.push(`empreinte absente : ${f.file}`);
		}
	}
	const tslugs = new Set();
	for (const t of manifest.templates || []) {
		if (!/^[a-z0-9-]+$/.test(t.slug || '')) problems.push(`slug de modèle invalide : ${t.slug}`);
		if (tslugs.has(t.slug)) problems.push(`slug de modèle en double : ${t.slug}`);
		tslugs.add(t.slug);
	}
	return problems;
}

/**
 * Synchronisation APRÈS le démarrage (correctif du 19/12/2026) : lancée par une tâche planifiée
 * (chaque minute) ou à la demande (route admin), jamais pendant le démarrage. Faite AVANT, elle
 * retardait la réponse de /api/health au-delà de l'attente d'apply-release.sh sur le VPS (CPU
 * lent) : chaque nouvelle version était jugée « ne répond pas » et retirée.
 *
 * Décision pure : faut-il lancer la synchronisation maintenant ?
 * `memory` = état gardé en mémoire par le serveur (vide après un redémarrage : la synchro est
 * donc toujours retentée au démarrage suivant) : { busySince, doneStamp, failedStamp, failedAt }.
 * `stamp` = signature bon marché du paquet (taille + date du manifeste), lue sans l'ouvrir.
 *   'absent' pas de paquet ; 'busy' une synchro tourne déjà ; 'done' ce paquet est déjà traité
 *   dans ce processus ; 'wait' il a échoué il y a moins de RETRY_DELAY_MS ; 'run' sinon.
 */
const BUSY_TIMEOUT_MS = 30 * 60 * 1000;
const RETRY_DELAY_MS = 15 * 60 * 1000;

function syncRunDecision(stamp, memory, now) {
	if (!stamp) return 'absent';
	const m = memory || {};
	if (m.busySince && now - m.busySince < BUSY_TIMEOUT_MS) return 'busy';
	if (m.doneStamp === stamp) return 'done';
	if (m.failedStamp === stamp && now - (m.failedAt || 0) < RETRY_DELAY_MS) return 'wait';
	return 'run';
}

/** Mémoire après une synchro : réussie (ou rien à faire) → 'done' ; sinon échec daté. */
function memoryAfterSync(stamp, summary, now) {
	if (summary && (summary.status === 'synced' || summary.status === 'unchanged')) {
		return { doneStamp: stamp, lastSummary: summary };
	}
	return { failedStamp: stamp, failedAt: now, lastSummary: summary };
}

module.exports = {
	BUSY_TIMEOUT_MS,
	RETRY_DELAY_MS,
	syncRunDecision,
	memoryAfterSync,
	SYNC_FORMAT,
	FIELDS,
	SEED_PREFIX,
	FILE_PATTERN,
	stableStringify,
	normalizeValue,
	canonicalFields,
	decide,
	validateManifest
};
