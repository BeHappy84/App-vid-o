/**
 * File d'envoi des séances et des saisies d'activité (tâche A6 — robustesse hors ligne).
 *
 * Le serveur PocketBase et le stockage du téléphone sont simulés : chaque test décrit une
 * situation réelle (réseau coupé, serveur qui redémarre, app fermée pendant l'envoi, session
 * expirée…) et vérifie qu'aucune saisie du patient n'est perdue ni comptée deux fois.
 */
import { ClientResponseError } from 'pocketbase';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// ---------------------------------------------------------------------------------------------
// Simulations
// ---------------------------------------------------------------------------------------------

const sim = vi.hoisted(() => {
	const storage = new Map<string, string>();
	const state = {
		authValid: true,
		/** Erreur renvoyée par le prochain envoi (puis remise à null si `once`). */
		failBatch: null as null | (() => unknown | null),
		failOnce: false,
		/** La séance arrive au serveur mais la réponse se perd. */
		loseResponse: false,
		/** L'envoi ne répond jamais (app fermée pendant l'envoi). */
		hang: false,
		/** Erreur de la vérification « déjà sur le serveur ? ». */
		failGetOne: null as null | (() => unknown),
		/** Erreur des écritures d'activité. */
		failActivity: null as null | (() => unknown),
		batchCalls: 0,
		/** Retient le PROCHAIN envoi jusqu'à ce que le test ouvre la porte. */
		gate: null as null | Promise<void>,
		sessions: new Map<string, unknown>(),
		activities: [] as { id: string; patient: string; day: string; kind: string; minutes: number }[]
	};
	return { storage, state };
});

const httpError = (status: number) => () => new ClientResponseError({ status, response: {} });

vi.mock('./platform.ts', () => ({
	platform: {
		storage: {
			get: (k: string) => sim.storage.get(k) ?? null,
			set: (k: string, v: string) => void sim.storage.set(k, v),
			remove: (k: string) => void sim.storage.delete(k)
		}
	}
}));

vi.mock('./pocketbase.ts', () => {
	const { state } = sim;
	const fail = () => {
		const f = state.failBatch;
		if (!f) return;
		if (state.failOnce) state.failBatch = null;
		const err = f();
		if (err) throw err;
	};
	const activityOp = <T>(fn: () => T): Promise<T> => {
		if (state.failActivity) return Promise.reject(state.failActivity());
		return Promise.resolve(fn());
	};
	return {
		pb: {
			authStore: {
				get isValid() {
					return state.authValid;
				}
			},
			filter: (expr: string, params: Record<string, string>) => ({ expr, params }),
			createBatch() {
				const ops: { name: string; data: { id?: string } }[] = [];
				return {
					collection: (name: string) => ({
						create: (data: { id?: string }) => void ops.push({ name, data })
					}),
					async send() {
						state.batchCalls++;
						if (state.hang) return new Promise(() => {});
						const gate = state.gate;
						state.gate = null;
						if (gate) await gate;
						fail();
						const session = ops.find((o) => o.name === 'sessions')!.data;
						if (state.sessions.has(session.id!)) {
							throw new ClientResponseError({ status: 400, response: {} });
						}
						state.sessions.set(session.id!, session);
						if (state.loseResponse) throw new ClientResponseError({ status: 0 });
						return [];
					}
				};
			},
			collection: (name: string) => ({
				async getOne(id: string) {
					if (state.failGetOne) throw state.failGetOne();
					if (name === 'sessions' && state.sessions.has(id)) return { id };
					throw new ClientResponseError({ status: 404, response: {} });
				},
				getList: (_p: number, _n: number, opts: { filter: { params: Record<string, string> } }) =>
					activityOp(() => {
						const { p, d, k } = opts.filter.params;
						return {
							items: state.activities.filter((a) => a.patient === p && a.day === d && a.kind === k)
						};
					}),
				create: (data: { patient: string; day: string; kind: string; minutes: number }) =>
					activityOp(() => {
						const rec = { id: `a${state.activities.length + 1}`, ...data };
						state.activities.push(rec);
						return rec;
					}),
				update: (id: string, data: { minutes: number }) =>
					activityOp(() => {
						const rec = state.activities.find((a) => a.id === id)!;
						rec.minutes = data.minutes;
						return rec;
					}),
				delete: (id: string) =>
					activityOp(() => {
						state.activities = state.activities.filter((a) => a.id !== id);
						return true;
					})
			})
		}
	};
});

import { pendingActivities, flushActivities, saveActivity } from './activity-api.ts';
import { classifySendError, keptMessage } from './send-errors.ts';
import { flushPending, localDoneDates, pendingSessions, sendSession } from './session-send.ts';
import type { SessionPayload } from './session-flow.ts';

const USER = 'u1';

const payload = (id: string): SessionPayload => ({
	session: {
		id,
		patient: 'p1',
		program: 'prog1',
		pain_before: 2,
		pain_after: 3,
		feeling: 'adapte',
		comment: '',
		effort_rpe: '4',
		duration_minutes: 20
	},
	items: [{ session: id, program_item: 'it1', done: true, sets_done: 3, pain: 2 }]
});

beforeEach(() => {
	sim.storage.clear();
	Object.assign(sim.state, {
		authValid: true,
		failBatch: null,
		failOnce: false,
		loseResponse: false,
		hang: false,
		failGetOne: null,
		failActivity: null,
		batchCalls: 0,
		gate: null,
		sessions: new Map(),
		activities: []
	});
});

// ---------------------------------------------------------------------------------------------

describe('classement des erreurs d’envoi', () => {
	it('réseau, serveur indisponible, session expirée : on garde', () => {
		expect(classifySendError(new TypeError('Failed to fetch'), true)).toBe('network');
		expect(classifySendError(httpError(0)(), true)).toBe('network');
		for (const status of [408, 429, 500, 502, 503, 504]) {
			expect(classifySendError(httpError(status)(), true)).toBe('server');
		}
		expect(classifySendError(httpError(401)(), true)).toBe('auth');
		expect(classifySendError(httpError(403)(), true)).toBe('auth');
		// Jeton périmé : le serveur voit un visiteur et refuse (400) ; ce n'est pas définitif.
		expect(classifySendError(httpError(400)(), false)).toBe('auth');
	});

	it('refus définitif seulement avec une session valide', () => {
		expect(classifySendError(httpError(400)(), true)).toBe('rejected');
		expect(classifySendError(httpError(404)(), true)).toBe('rejected');
	});

	it('message au patient selon la raison', () => {
		expect(keptMessage('network')).toMatch(/^Pas de réseau/);
		expect(keptMessage('server')).toMatch(/^Le serveur ne répond pas/);
		expect(keptMessage('auth')).toMatch(/reconnecte-toi/);
	});
});

describe('envoi d’une séance', () => {
	it('réseau présent : envoyée, file vide, aucune date locale gardée', async () => {
		expect(await sendSession(USER, payload('s1'))).toEqual({ kind: 'sent' });
		expect(pendingSessions(USER)).toEqual([]);
		expect(localDoneDates(USER)).toEqual({});
		expect(sim.state.sessions.has('s1')).toBe(true);
	});

	it('sans réseau : gardée sur le téléphone avec sa date réelle', async () => {
		sim.state.failBatch = httpError(0);
		expect(await sendSession(USER, payload('s1'))).toEqual({ kind: 'queued', reason: 'network' });
		expect(pendingSessions(USER).map((p) => p.session.id)).toEqual(['s1']);
		expect(Object.keys(localDoneDates(USER))).toEqual(['s1']);
	});

	it('serveur qui redémarre (502) : gardée, pas perdue', async () => {
		sim.state.failBatch = httpError(502);
		expect(await sendSession(USER, payload('s1'))).toEqual({ kind: 'queued', reason: 'server' });
		expect(pendingSessions(USER)).toHaveLength(1);
	});

	it('session expirée : gardée, puis envoyée après reconnexion', async () => {
		sim.state.authValid = false;
		sim.state.failBatch = httpError(400);
		expect(await sendSession(USER, payload('s1'))).toEqual({ kind: 'queued', reason: 'auth' });
		let r = await flushPending(USER);
		expect(r).toMatchObject({ sent: 0, remaining: 1, needsLogin: true });
		// Reconnexion.
		sim.state.authValid = true;
		sim.state.failBatch = null;
		r = await flushPending(USER);
		expect(r).toEqual({ sent: 1, remaining: 0, refused: 0, needsLogin: false });
	});

	it('jeton refusé par le serveur (401) : gardée', async () => {
		sim.state.failBatch = httpError(401);
		expect(await sendSession(USER, payload('s1'))).toEqual({ kind: 'queued', reason: 'auth' });
	});

	it('réponse perdue (la séance est arrivée) : comptée envoyée, jamais en double', async () => {
		sim.state.loseResponse = true;
		expect(await sendSession(USER, payload('s1'))).toEqual({ kind: 'queued', reason: 'network' });
		sim.state.loseResponse = false;
		const r = await flushPending(USER);
		expect(r).toMatchObject({ sent: 1, remaining: 0, refused: 0 });
		expect(sim.state.sessions.size).toBe(1);
	});

	it('refus définitif (programme modifié) : retirée de la file et signalée', async () => {
		sim.state.failBatch = httpError(400);
		const r = await sendSession(USER, payload('s1'));
		expect(r.kind).toBe('refused');
		expect(pendingSessions(USER)).toEqual([]);
	});

	it('refus, mais impossible de vérifier si elle est déjà arrivée : gardée dans le doute', async () => {
		sim.state.failBatch = httpError(400);
		sim.state.failGetOne = httpError(0);
		expect(await sendSession(USER, payload('s1'))).toEqual({ kind: 'queued', reason: 'network' });
		expect(pendingSessions(USER)).toHaveLength(1);
	});
});

describe('app fermée pendant l’envoi', () => {
	it('la séance est déjà dans la file avant de partir, et repart à la réouverture', async () => {
		sim.state.hang = true;
		void sendSession(USER, payload('s1')); // ne répond jamais : l'app est tuée ici
		await Promise.resolve();
		expect(pendingSessions(USER).map((p) => p.session.id)).toEqual(['s1']);
		// Réouverture de l'app : l'envoi suivant passe.
		sim.state.hang = false;
		const r = await flushPending(USER);
		expect(r).toMatchObject({ sent: 1, remaining: 0 });
	});

	it('si elle était quand même arrivée au serveur : pas de doublon', async () => {
		sim.state.sessions.set('s1', payload('s1').session);
		sim.state.hang = true;
		void sendSession(USER, payload('s1'));
		await Promise.resolve();
		sim.state.hang = false;
		const r = await flushPending(USER);
		expect(r).toMatchObject({ sent: 1, remaining: 0, refused: 0 });
		expect(sim.state.sessions.size).toBe(1);
	});
});

describe('plusieurs séances hors ligne', () => {
	it('deux séances gardées, renvoyées dans l’ordre où elles ont été faites', async () => {
		sim.state.failBatch = httpError(0);
		await sendSession(USER, payload('lundi'));
		await sendSession(USER, payload('mercredi'));
		expect(pendingSessions(USER).map((p) => p.session.id)).toEqual(['lundi', 'mercredi']);
		sim.state.failBatch = null;
		const r = await flushPending(USER);
		expect(r).toEqual({ sent: 2, remaining: 0, refused: 0, needsLogin: false });
		expect([...sim.state.sessions.keys()]).toEqual(['lundi', 'mercredi']);
		// Les dates réelles restent pour compter chaque séance dans sa semaine.
		expect(Object.keys(localDoneDates(USER)).sort()).toEqual(['lundi', 'mercredi']);
	});

	it('le réseau retombe au milieu du renvoi : la seconde reste en attente', async () => {
		sim.state.failBatch = httpError(0);
		await sendSession(USER, payload('a'));
		await sendSession(USER, payload('b'));
		// Premier envoi OK, puis plus de réseau.
		let calls = 0;
		sim.state.failBatch = () => (calls++ === 0 ? null : httpError(0)());
		const r = await flushPending(USER);
		expect(r).toEqual({ sent: 1, remaining: 1, refused: 0, needsLogin: false });
		expect(pendingSessions(USER).map((p) => p.session.id)).toEqual(['b']);
	});

	it('même séance renvoyée deux fois de suite (double appui) : une seule dans la file', async () => {
		sim.state.failBatch = httpError(0);
		await sendSession(USER, payload('s1'));
		await sendSession(USER, payload('s1'));
		expect(pendingSessions(USER)).toHaveLength(1);
	});

	it('deux renvois en même temps (accueil + retour du réseau) : un seul envoi par séance', async () => {
		sim.state.failBatch = httpError(0);
		await sendSession(USER, payload('s1'));
		sim.state.failBatch = null;
		sim.state.batchCalls = 0;
		const [a, b] = await Promise.all([flushPending(USER), flushPending(USER)]);
		expect(a).toBe(b);
		expect(sim.state.batchCalls).toBe(1);
	});

	it('une séance gardée pendant un renvoi en cours n’est pas effacée de la file', async () => {
		sim.state.failBatch = httpError(0);
		await sendSession(USER, payload('ancienne'));
		sim.state.failBatch = null;
		let open!: () => void;
		sim.state.gate = new Promise<void>((resolve) => (open = resolve));
		const flushing = flushPending(USER); // retenu par la porte
		// Pendant le renvoi, une nouvelle séance part sans réseau.
		sim.state.failBatch = httpError(0);
		await sendSession(USER, payload('nouvelle'));
		sim.state.failBatch = null;
		open();
		const r = await flushing;
		expect(r.sent).toBe(1);
		expect(pendingSessions(USER).map((p) => p.session.id)).toEqual(['nouvelle']);
	});

	it('stockage abîmé : file vide plutôt qu’un plantage', () => {
		sim.storage.set(`pending-sessions:${USER}`, '{pas du json');
		expect(pendingSessions(USER)).toEqual([]);
		sim.storage.set(`session-done-at:${USER}`, '[1,2]');
		expect(localDoneDates(USER)).toEqual({});
	});
});

describe('activité au quotidien', () => {
	const entry = (minutes: number) => ({ day: '2026-12-17', kind: 'marche' as const, minutes });

	it('serveur indisponible (503) : saisie gardée, puis envoyée', async () => {
		sim.state.failActivity = httpError(503);
		expect(await saveActivity(USER, 'p1', entry(30))).toBe('queued');
		expect(await flushActivities(USER, 'p1')).toBe(1);
		sim.state.failActivity = null;
		expect(await flushActivities(USER, 'p1')).toBe(0);
		expect(sim.state.activities.map((a) => a.minutes)).toEqual([30]);
	});

	it('refus définitif (jour trop ancien) : abandonnée au renvoi', async () => {
		sim.state.failActivity = httpError(0);
		await saveActivity(USER, 'p1', entry(30));
		sim.state.failActivity = httpError(400);
		expect(await flushActivities(USER, 'p1')).toBe(0);
		expect(pendingActivities(USER)).toEqual([]);
	});

	it('session expirée : gardée', async () => {
		sim.state.authValid = false;
		sim.state.failActivity = httpError(400);
		expect(await saveActivity(USER, 'p1', entry(30))).toBe('queued');
		expect(await flushActivities(USER, 'p1')).toBe(1);
	});

	it('nouvelle saisie pendant un renvoi : ni écrasée par l’ancienne, ni perdue', async () => {
		sim.state.failActivity = httpError(0);
		await saveActivity(USER, 'p1', entry(30));
		await saveActivity(USER, 'p1', { ...entry(10), kind: 'velo' });
		sim.state.failActivity = null;
		const flushing = flushActivities(USER, 'p1');
		// Pendant le renvoi, le patient corrige la marche à 40 min, encore sans réseau.
		sim.storage.set(
			`pending-activities:${USER}`,
			JSON.stringify([entry(40), { ...entry(10), kind: 'velo' }])
		);
		await flushing;
		// La correction reste à envoyer ; le vélo, envoyé, sort de la file.
		expect(pendingActivities(USER)).toEqual([entry(40)]);
		expect(sim.state.activities.find((a) => a.kind === 'velo')?.minutes).toBe(10);
		await flushActivities(USER, 'p1');
		expect(sim.state.activities.find((a) => a.kind === 'marche')?.minutes).toBe(40);
	});
});
