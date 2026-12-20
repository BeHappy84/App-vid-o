/**
 * Synchronisation du contenu de référence : lecture du paquet livré avec la version
 * (`pb_content/manifest.json` + `pb_content/files/`), écriture en base. Chargé avec `require`
 * par reference_content.pb.js. Décisions dans reference-sync-rules.js (logique pure, testée).
 *
 * Ne touche QUE trois collections (exercises, exercise_dosages, program_templates) et sa propre
 * mémoire (reference_sync). Ne supprime jamais rien : un exercice retiré de la bibliothèque
 * reste en base (il peut être dans le programme d'un patient).
 */
const rules = require(`${__hooks}/lib/reference-sync-rules.js`);

const STATE = 'reference_sync';
const PACKAGE_KEY = '__package__';

function exists(path) {
	try {
		$os.stat(path);
		return true;
	} catch {
		return false;
	}
}

function findOrNull(app, collection, field, value) {
	try {
		return app.findFirstRecordByData(collection, field, value);
	} catch {
		return null;
	}
}

function idTaken(app, collection, id) {
	try {
		app.findRecordById(collection, id);
		return true;
	} catch {
		return false;
	}
}

/** Lecture d'un champ en base selon sa forme (voir FIELDS). */
function reader(record) {
	return (name, kind) => {
		if (!record) return undefined;
		switch (kind) {
			case 'int':
				return record.getInt(name);
			case 'list':
				return record.getStringSlice(name);
			case 'json': {
				const raw = record.get(name);
				if (raw === null || raw === undefined) return null;
				const text = toString(raw);
				return text === '' || text === 'null' ? null : JSON.parse(text);
			}
			default:
				return record.getString(name);
		}
	};
}

function hashOf(collection, read) {
	return $security.sha256(rules.canonicalFields(collection, read));
}

function loadState(app, key) {
	const rec = findOrNull(app, STATE, 'key', key);
	if (!rec) return { rec: null, value: null };
	const raw = toString(rec.get('files'));
	let files = {};
	try {
		files = raw ? JSON.parse(raw) || {} : {};
	} catch {
		files = {};
	}
	return { rec, value: { hash: rec.getString('hash'), files } };
}

function saveState(app, existing, key, hash, files) {
	const rec = existing || new Record(app.findCollectionByNameOrId(STATE));
	rec.set('key', key);
	rec.set('hash', hash);
	rec.set('files', files);
	app.save(rec);
}

/**
 * Synchronise un enregistrement. `wanted` = valeurs du paquet ; `files` = { champ: { path, sha256 } }.
 * Renvoie l'action faite ('create' | 'update' | 'none' | 'skip') et l'enregistrement en base.
 */
function syncOne(app, opts) {
	const { collection, key, record, preferredId, wanted, onCreate, files } = opts;
	const wantedHash = hashOf(collection, (name) => wanted[name]);
	const state = loadState(app, key);
	const currentFiles = {};
	const wantedFiles = {};
	for (const field of Object.keys(files)) {
		currentFiles[field] = record ? record.getString(field) : '';
		wantedFiles[field] = files[field] ? files[field].sha256 : '';
	}
	const decision = rules.decide({
		exists: !!record,
		id: record ? record.id : '',
		parentId: opts.parentId || '',
		collection,
		status: record && collection !== 'exercise_dosages' ? record.getString('status') : '',
		validatedBy: record && collection === 'exercises' ? record.getString('validated_by') : '',
		currentHash: record ? hashOf(collection, reader(record)) : '',
		wantedHash,
		state: state.value,
		currentFiles,
		wantedFiles
	});
	if (decision.action === 'skip' || decision.action === 'none') {
		// « à jour » : la mémoire est (re)écrite (ex. après un seed, qui l'efface), la fiche
		// reste à nous pour la prochaine version.
		if (decision.action === 'none' && record) {
			saveState(app, state.rec, key, hashOf(collection, reader(record)), filesState(record, files));
		}
		return { action: decision.action, reason: decision.reason, record };
	}

	let target = record;
	if (!target) {
		target = new Record(app.findCollectionByNameOrId(collection));
		if (preferredId && !idTaken(app, collection, preferredId)) target.set('id', preferredId);
		for (const [name, value] of Object.entries(onCreate || {})) target.set(name, value);
	}
	if (decision.writeFields) {
		for (const name of Object.keys(rules.FIELDS[collection])) {
			const value = wanted[name];
			target.set(name, value === undefined ? null : value);
		}
	}
	for (const field of decision.writeFiles) {
		target.set(field, $filesystem.fileFromPath(files[field].path));
	}
	app.save(target);
	// Relu en base : l'empreinte gardée est celle de ce qui est VRAIMENT stocké.
	const saved = app.findRecordById(collection, target.id);
	saveState(app, state.rec, key, hashOf(collection, reader(saved)), filesState(saved, files));
	return { action: decision.action, reason: decision.reason, record: saved };
}

function filesState(record, files) {
	const out = {};
	for (const field of Object.keys(files)) {
		if (!files[field]) continue;
		out[field] = files[field].sha256;
		out[`${field}:name`] = record.getString(field);
	}
	return out;
}

/**
 * Point d'entrée. `contentDir` = dossier du paquet (absent = rien à faire, ex. en développement).
 * Renvoie un résumé (compteurs, fiches laissées au kiné, erreurs).
 */
function hasPackage(contentDir) {
	return exists(`${contentDir}/manifest.json`);
}

function syncReferenceContent(app, contentDir) {
	const manifestPath = `${contentDir}/manifest.json`;
	if (!exists(manifestPath)) return { status: 'absent' };
	const manifest = JSON.parse(toString($os.readFile(manifestPath)));
	const problems = rules.validateManifest(manifest);
	if (problems.length > 0) throw new Error(`Paquet refusé : ${problems.slice(0, 5).join(' ; ')}`);

	const pkg = loadState(app, PACKAGE_KEY);
	if (pkg.value && pkg.value.hash === manifest.fingerprint) {
		return { status: 'unchanged', fingerprint: manifest.fingerprint };
	}

	const summary = {
		status: 'synced',
		fingerprint: manifest.fingerprint,
		created: 0,
		updated: 0,
		unchanged: 0,
		kept: [],
		errors: []
	};
	const count = (res, label) => {
		if (res.action === 'create') summary.created++;
		else if (res.action === 'update') summary.updated++;
		else if (res.action === 'none') summary.unchanged++;
		else summary.kept.push(`${label} (${res.reason})`);
	};

	for (const ex of manifest.exercises) {
		try {
			const files = {};
			for (const field of ['animation', 'thumbnail']) {
				const f = ex[field];
				if (!f) {
					files[field] = null;
					continue;
				}
				const path = `${contentDir}/${f.file}`;
				if (!exists(path)) throw new Error(`fichier manquant : ${f.file}`);
				files[field] = { path, sha256: f.sha256 };
			}
			const res = syncOne(app, {
				collection: 'exercises',
				key: `exercises/${ex.slug}`,
				record: findOrNull(app, 'exercises', 'slug', ex.slug),
				preferredId: ex.id,
				wanted: ex.fields,
				onCreate: { status: 'a_valider', validated_by: '' },
				files
			});
			count(res, `exercice ${ex.slug}`);
			if (res.record && ex.dosage) {
				const dosage = syncOne(app, {
					collection: 'exercise_dosages',
					key: `exercise_dosages/${ex.slug}`,
					record: findOrNull(app, 'exercise_dosages', 'exercise', res.record.id),
					preferredId: ex.dosage.id,
					wanted: { dosage_reference: ex.dosage.dosage_reference },
					parentId: res.record.id,
					onCreate: { exercise: res.record.id },
					files: {}
				});
				count(dosage, `dosage ${ex.slug}`);
			}
		} catch (err) {
			summary.errors.push(`exercice ${ex.slug} : ${String(err)}`);
		}
	}
	for (const t of manifest.templates) {
		try {
			const res = syncOne(app, {
				collection: 'program_templates',
				key: `program_templates/${t.slug}`,
				record: findOrNull(app, 'program_templates', 'slug', t.slug),
				preferredId: t.id,
				wanted: t.fields,
				onCreate: { status: t.status || 'a_valider' },
				files: {}
			});
			count(res, `modèle ${t.slug}`);
		} catch (err) {
			summary.errors.push(`modèle ${t.slug} : ${String(err)}`);
		}
	}

	// Empreinte du paquet gardée seulement si tout est passé : sinon, nouvel essai au prochain
	// démarrage (chaque étape est rejouable sans risque).
	if (summary.errors.length === 0) {
		saveState(app, pkg.rec, PACKAGE_KEY, manifest.fingerprint, {});
	} else {
		summary.status = 'partial';
	}
	return summary;
}

/** Signature bon marché du paquet : taille et date du manifeste ('' sans paquet). */
function packageStamp(contentDir) {
	try {
		const info = $os.stat(`${contentDir}/manifest.json`);
		return `${info.size()}:${info.modTime().unixNano()}`;
	} catch (_) {
		return '';
	}
}

const MEMORY_KEY = 'kinesuivi.referenceSync';

function readMemory(app) {
	const raw = app.store().get(MEMORY_KEY);
	if (!raw) return {};
	try {
		return JSON.parse(String(raw));
	} catch (_) {
		return {};
	}
}

function writeMemory(app, memory) {
	app.store().set(MEMORY_KEY, JSON.stringify(memory));
}

/**
 * Synchronisation lancée APRÈS le démarrage (tâche planifiée ou route admin), jamais pendant :
 * le serveur répond déjà. Une seule à la fois ; une erreur est journalisée et retentée plus tard
 * (au plus tôt 15 min, ou au redémarrage), sans jamais arrêter le serveur.
 * Renvoie { decision, summary } (summary = dernier résultat connu pour ce paquet).
 */
function runReferenceSync(app, contentDir, origin) {
	const stamp = packageStamp(contentDir);
	const memory = readMemory(app);
	const decision = rules.syncRunDecision(stamp, memory, Date.now());
	if (decision !== 'run') return { decision, summary: memory.lastSummary || null };

	writeMemory(app, Object.assign({}, memory, { busySince: Date.now() }));
	console.log(`[contenu de référence] synchronisation en cours (${origin})`);
	let summary;
	try {
		summary = syncReferenceContent(app, contentDir);
		console.log(`[contenu de référence] ${JSON.stringify(summary)}`);
		if (summary.status === 'partial') {
			app
				.logger()
				.error('Contenu de référence : synchronisation incomplète', 'errors', summary.errors);
		} else if (summary.status === 'synced') {
			app
				.logger()
				.info(
					'Contenu de référence synchronisé',
					'created',
					summary.created,
					'updated',
					summary.updated,
					'kept',
					summary.kept.length
				);
		}
	} catch (err) {
		summary = { status: 'error', errors: [String(err)] };
		console.log(`[contenu de référence] ERREUR ${String(err)}`);
		app.logger().error('Contenu de référence : synchronisation impossible', 'error', String(err));
	}
	writeMemory(app, rules.memoryAfterSync(stamp, summary, Date.now()));
	return { decision, summary };
}

module.exports = { hasPackage, syncReferenceContent, runReferenceSync };
