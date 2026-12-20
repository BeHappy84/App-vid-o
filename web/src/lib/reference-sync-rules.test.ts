/**
 * Synchronisation du contenu de référence (pb/pb_hooks/lib/reference-sync-rules.js) : décisions
 * pures, et accord entre le paquet fabriqué (scripts/reference-content.js) et ce que le serveur
 * sait écrire. L'essai réel dans PocketBase : tests/rules/reference-sync.test.ts.
 */
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import {
	buildReferencePackage,
	CONTENT_FORMAT,
	REFERENCE_EXERCISES
} from '../../../scripts/reference-content.js';
import { PROGRAM_TEMPLATES } from '../../../scripts/program-templates/index.js';

type Files = Record<string, string>;
interface Input {
	exists: boolean;
	id: string;
	parentId?: string;
	collection: string;
	status: string;
	validatedBy: string;
	currentHash: string;
	wantedHash: string;
	state: null | { hash: string; files: Files };
	currentFiles: Files;
	wantedFiles: Files;
}
interface Decision {
	action: 'create' | 'update' | 'none' | 'skip';
	reason: string;
	writeFields: boolean;
	writeFiles: string[];
}
interface Rules {
	SYNC_FORMAT: number;
	FIELDS: Record<string, Record<string, string>>;
	stableStringify(value: unknown): string;
	normalizeValue(kind: string, value: unknown): unknown;
	canonicalFields(collection: string, read: (name: string, kind: string) => unknown): string;
	decide(input: Input): Decision;
	validateManifest(manifest: unknown): string[];
	BUSY_TIMEOUT_MS: number;
	RETRY_DELAY_MS: number;
	syncRunDecision(stamp: string, memory: Record<string, unknown> | null, now: number): string;
	memoryAfterSync(stamp: string, summary: unknown, now: number): Record<string, unknown>;
}

const rules = createRequire(import.meta.url)(
	'../../../pb/pb_hooks/lib/reference-sync-rules.js'
) as Rules;

const SHA_A = 'a'.repeat(64);
const SHA_B = 'b'.repeat(64);

/** Exercice déjà synchronisé, inchangé depuis (cas de base, modifié par chaque test). */
function synced(over: Partial<Input> = {}): Input {
	return {
		exists: true,
		id: 'seedexer0000001',
		collection: 'exercises',
		status: 'a_valider',
		validatedBy: '',
		currentHash: 'h1',
		wantedHash: 'h1',
		state: {
			hash: 'h1',
			files: {
				animation: SHA_A,
				'animation:name': 'pont_abc.glb',
				thumbnail: SHA_A,
				'thumbnail:name': 'pont_abc.jpg'
			}
		},
		currentFiles: { animation: 'pont_abc.glb', thumbnail: 'pont_abc.jpg' },
		wantedFiles: { animation: SHA_A, thumbnail: SHA_A },
		...over
	};
}

describe('quand synchroniser (après le démarrage, correctif du 19/12)', () => {
	const now = 10_000_000;
	it('sans paquet : rien', () => {
		expect(rules.syncRunDecision('', {}, now)).toBe('absent');
	});
	it('redémarrage (mémoire vide) : la synchro est toujours relancée', () => {
		expect(rules.syncRunDecision('12:34', {}, now)).toBe('run');
		expect(rules.syncRunDecision('12:34', null, now)).toBe('run');
	});
	it('une seule synchro à la fois, sauf si elle semble bloquée depuis 30 min', () => {
		expect(rules.syncRunDecision('a', { busySince: now - 60_000 }, now)).toBe('busy');
		expect(rules.syncRunDecision('a', { busySince: now - rules.BUSY_TIMEOUT_MS - 1 }, now)).toBe(
			'run'
		);
	});
	it('paquet déjà traité : plus rien (une lecture de date par minute)', () => {
		const memory = rules.memoryAfterSync('a', { status: 'synced' }, now);
		expect(rules.syncRunDecision('a', memory, now + 60_000)).toBe('done');
		expect(
			rules.syncRunDecision('a', rules.memoryAfterSync('a', { status: 'unchanged' }, now), now)
		).toBe('done');
		// Nouveau paquet (autre date ou taille) : synchro.
		expect(rules.syncRunDecision('b', memory, now)).toBe('run');
	});
	it('échec : retenté 15 min plus tard (ou au redémarrage), jamais en boucle', () => {
		for (const summary of [{ status: 'partial' }, { status: 'error' }, null]) {
			const memory = rules.memoryAfterSync('a', summary, now);
			expect(rules.syncRunDecision('a', memory, now + 60_000)).toBe('wait');
			expect(rules.syncRunDecision('a', memory, now + rules.RETRY_DELAY_MS)).toBe('run');
			expect(rules.syncRunDecision('a', {}, now + 60_000)).toBe('run');
		}
	});
});

describe('décision par fiche', () => {
	it('fiche absente : créée, avec ses fichiers', () => {
		const d = rules.decide(synced({ exists: false, id: '', state: null, currentHash: '' }));
		expect(d.action).toBe('create');
		expect(d.writeFiles).toEqual(['animation', 'thumbnail']);
	});

	it('rien de changé : aucune écriture (idempotent)', () => {
		expect(rules.decide(synced()).action).toBe('none');
	});

	it('nouveau texte dans le paquet : mise à jour des champs seulement', () => {
		const d = rules.decide(synced({ wantedHash: 'h2' }));
		expect(d).toMatchObject({ action: 'update', writeFields: true, writeFiles: [] });
	});

	it('nouveau clip dans le paquet : seul ce fichier est renvoyé', () => {
		const d = rules.decide(synced({ wantedFiles: { animation: SHA_B, thumbnail: SHA_A } }));
		expect(d).toMatchObject({ action: 'update', writeFields: false, writeFiles: ['animation'] });
	});

	it('texte modifié par un kiné depuis la synchronisation : jamais écrasé', () => {
		const d = rules.decide(synced({ currentHash: 'kine', wantedHash: 'h2' }));
		expect(d.action).toBe('skip');
		expect(d.writeFiles).toEqual([]);
	});

	it('clip remplacé par un kiné : la fiche lui appartient', () => {
		const d = rules.decide(
			synced({
				currentFiles: { animation: 'le_sien.glb', thumbnail: 'pont_abc.jpg' },
				wantedFiles: { animation: SHA_B, thumbnail: SHA_A }
			})
		);
		expect(d.action).toBe('skip');
	});

	it('fiche validée (statut ou nom du validateur) : jamais touchée', () => {
		expect(rules.decide(synced({ status: 'valide', wantedHash: 'h2' })).action).toBe('skip');
		expect(rules.decide(synced({ validatedBy: 'N. Kiné', wantedHash: 'h2' })).action).toBe('skip');
	});

	it('déjà identique au nouveau paquet : reprise sans écriture', () => {
		const d = rules.decide(synced({ currentHash: 'h2', wantedHash: 'h2' }));
		expect(d.action).toBe('none');
	});

	describe('première synchronisation d’une base (pas de mémoire)', () => {
		it('fiche écrite par le seed, à valider : reprise et mise à jour, fichiers compris', () => {
			const d = rules.decide(synced({ state: null, currentHash: 'vieux', wantedHash: 'h2' }));
			expect(d).toMatchObject({
				action: 'update',
				writeFields: true,
				writeFiles: ['animation', 'thumbnail']
			});
		});

		it('fiche au même slug créée par un kiné (identifiant aléatoire) : jamais touchée', () => {
			const d = rules.decide(synced({ state: null, id: 'k7x2m9q4w1e5r8t', wantedHash: 'h2' }));
			expect(d.action).toBe('skip');
		});

		it('modèle validé par Nathan dans l’admin : gardé', () => {
			const d = rules.decide(
				synced({
					collection: 'program_templates',
					id: 'seedtmpl0000001',
					status: 'valide',
					state: null,
					currentFiles: {},
					wantedFiles: {},
					wantedHash: 'h2'
				})
			);
			expect(d.action).toBe('skip');
		});

		it('dosage recopié par la migration A1 (identifiant aléatoire) : suit son exercice', () => {
			const dosage = {
				collection: 'exercise_dosages',
				id: 'r4nd0m1d2345678',
				status: '',
				state: null,
				currentFiles: {},
				wantedFiles: {},
				currentHash: 'vieux',
				wantedHash: 'h2'
			};
			expect(rules.decide(synced({ ...dosage, parentId: 'seedexer0000003' })).action).toBe(
				'update'
			);
			expect(rules.decide(synced({ ...dosage, parentId: 'k1n3exerc1ce000' })).action).toBe('skip');
		});

		it('dosage écrit par le seed : repris', () => {
			const d = rules.decide(
				synced({
					collection: 'exercise_dosages',
					id: 'seeddosa0000001',
					status: '',
					state: null,
					currentFiles: {},
					wantedFiles: {},
					currentHash: 'vieux',
					wantedHash: 'h2'
				})
			);
			expect(d.action).toBe('update');
		});
	});
});

describe('texte canonique', () => {
	it('même empreinte quel que soit l’ordre des clés ou la forme stockée', () => {
		expect(rules.stableStringify({ b: 1, a: [{ d: 2, c: 3 }] })).toBe(
			rules.stableStringify({ a: [{ c: 3, d: 2 }], b: 1 })
		);
		const fromPackage = rules.canonicalFields('program_templates', (name) =>
			name === 'items' ? [{ exercise: 'x', sets: 3 }] : name === 'duration_weeks' ? undefined : ''
		);
		const fromDb = rules.canonicalFields('program_templates', (name) =>
			name === 'items' ? '[{"sets":3,"exercise":"x"}]' : name === 'duration_weeks' ? 0 : ''
		);
		expect(fromDb).toBe(fromPackage);
	});

	it('une collection inconnue est refusée', () => {
		expect(() => rules.canonicalFields('users', () => '')).toThrow();
	});
});

describe('paquet fabriqué depuis le dépôt', () => {
	const { manifest, files } = buildReferencePackage() as unknown as {
		manifest: {
			format: number;
			fingerprint: string;
			exercises: Array<{
				slug: string;
				fields: Record<string, unknown>;
				animation: { file: string } | null;
			}>;
			templates: Array<{ slug: string; fields: Record<string, unknown> }>;
		};
		files: Array<{ from: string; to: string }>;
	};

	it('même format des deux côtés, paquet valide', () => {
		expect(CONTENT_FORMAT).toBe(rules.SYNC_FORMAT);
		expect(rules.validateManifest(manifest)).toEqual([]);
	});

	it('tout le contenu y est : exercices, clips, modèles', () => {
		expect(manifest.exercises).toHaveLength(REFERENCE_EXERCISES.length);
		expect(manifest.templates).toHaveLength(PROGRAM_TEMPLATES.length);
		expect(manifest.exercises.filter((e) => e.animation).length).toBeGreaterThan(100);
		expect(new Set(files.map((f) => f.to)).size).toBe(files.length);
	});

	it('chaque champ du contenu est connu du serveur (sinon il ne serait jamais écrit)', () => {
		for (const ex of manifest.exercises) {
			expect(Object.keys(ex.fields).sort()).toEqual(Object.keys(rules.FIELDS.exercises).sort());
		}
		for (const t of manifest.templates) {
			expect(Object.keys(t.fields).sort()).toEqual(
				Object.keys(rules.FIELDS.program_templates).sort()
			);
		}
	});

	it('l’empreinte change avec le contenu, pas d’un appel à l’autre', () => {
		const again = buildReferencePackage().manifest as { fingerprint: string };
		expect(again.fingerprint).toBe(manifest.fingerprint);
		const { fingerprint: _f, ...body } = manifest;
		const expected = createHash('sha256').update(JSON.stringify(body)).digest('hex');
		expect(manifest.fingerprint).toBe(expected);
	});

	it('un paquet trafiqué est refusé (chemin de fichier, slug en double)', () => {
		const bad = structuredClone(manifest);
		bad.exercises[0].animation = { file: '../../pb_data/data.db' };
		bad.exercises[1].slug = bad.exercises[2].slug;
		const problems = rules.validateManifest(bad);
		expect(problems.some((p) => p.includes('fichier refusé'))).toBe(true);
		expect(problems.some((p) => p.includes('en double'))).toBe(true);
	});
});
