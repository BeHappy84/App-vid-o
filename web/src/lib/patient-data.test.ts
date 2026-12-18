/** Chargement des données patient en un seul aller-retour (tâche A5). */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Patient, Program, ProgramItem } from './types.ts';

const sim = vi.hoisted(() => ({
	/** Réponses par collection, et journal des requêtes (collection + filtre) dans l'ordre. */
	lists: new Map<string, unknown[]>(),
	calls: [] as { collection: string; filter: string; expand?: string; started: number }[],
	inFlight: 0,
	maxInFlight: 0
}));

vi.mock('./pocketbase.ts', () => ({
	pb: {
		filter: (raw: string, params: Record<string, string>) =>
			raw.replace(/\{:(\w+)\}/g, (_, k: string) => `"${params[k]}"`),
		collection: (collection: string) => ({
			getFullList: async (options: { filter: string; expand?: string }) => {
				sim.calls.push({ collection, ...options, started: sim.inFlight });
				sim.inFlight++;
				sim.maxInFlight = Math.max(sim.maxInFlight, sim.inFlight);
				await new Promise((r) => setTimeout(r, 5));
				sim.inFlight--;
				return sim.lists.get(collection) ?? [];
			}
		})
	}
}));

const { loadPatientContext, loadSessions, loadSessionItems, pickContext } =
	await import('./patient-data.ts');

const patient = { id: 'pat1', user: 'usr1' } as Patient;
const program = (id: string) =>
	({ id, patient: 'pat1', active: true, expand: { patient } }) as unknown as Program & {
		expand: { patient: Patient };
	};
const item = (id: string, programId: string) => ({ id, program: programId }) as ProgramItem;

beforeEach(() => {
	sim.lists.clear();
	sim.calls.length = 0;
	sim.inFlight = 0;
	sim.maxInFlight = 0;
});

describe('pickContext', () => {
	it('programme actif, fiche patient, exercices de CE programme seulement', () => {
		const ctx = pickContext(
			[program('prog1'), program('prog2')],
			[item('a', 'prog1'), item('b', 'prog2'), item('c', 'prog1')]
		);
		expect(ctx?.patient).toBe(patient);
		expect(ctx?.program?.id).toBe('prog1');
		expect('expand' in (ctx?.program ?? {})).toBe(false);
		expect(ctx?.items.map((i) => i.id)).toEqual(['a', 'c']);
	});

	it('rien sans programme actif ni fiche patient lisible', () => {
		expect(pickContext([], [])).toBeNull();
		expect(pickContext([{ ...program('p'), expand: {} }], [])).toBeNull();
	});
});

describe('loadPatientContext', () => {
	it('un seul aller-retour : programme et exercices lus EN MÊME TEMPS, par le compte', async () => {
		sim.lists.set('programs', [program('prog1')]);
		sim.lists.set('program_items', [item('a', 'prog1')]);
		const ctx = await loadPatientContext('usr1');
		expect(ctx.program?.id).toBe('prog1');
		expect(ctx.items).toHaveLength(1);
		expect(sim.calls.map((c) => c.collection)).toEqual(['programs', 'program_items']);
		expect(sim.maxInFlight).toBe(2);
		expect(sim.calls[0].filter).toBe('patient.user = "usr1" && active = true');
		expect(sim.calls[0].expand).toBe('patient');
		expect(sim.calls[1].filter).toBe(
			'program.patient.user = "usr1" && program.active = true && status != "arrete"'
		);
	});

	it('sans programme actif : la fiche patient est lue ensuite', async () => {
		sim.lists.set('patients', [patient]);
		const ctx = await loadPatientContext('usr1');
		expect(ctx).toEqual({ patient, program: null, items: [] });
		expect(sim.calls.map((c) => c.collection)).toEqual(['programs', 'program_items', 'patients']);
		expect(sim.calls[2].filter).toBe('user = "usr1"');
	});

	it('pas encore de fiche patient : tout est vide', async () => {
		expect(await loadPatientContext('usr1')).toEqual({ patient: null, program: null, items: [] });
	});
});

describe('séances du patient connecté', () => {
	it('filtrées par le compte, sans attendre la fiche patient', async () => {
		await Promise.all([loadSessions('usr1'), loadSessionItems('usr1')]);
		expect(sim.calls.map((c) => c.filter)).toEqual([
			'patient.user = "usr1"',
			'session.patient.user = "usr1"'
		]);
		expect(sim.maxInFlight).toBe(2);
	});
});
