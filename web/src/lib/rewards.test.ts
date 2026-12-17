// Les patients sont en France : on calcule comme un téléphone réglé sur Europe/Paris (changements
// d'heure compris). Node relit TZ à chaque modification ; chaque fichier de test a son processus.
process.env.TZ = 'Europe/Paris';

import { describe, expect, it } from 'vitest';
import {
	countedSessions,
	newlyEarned,
	programWeeks,
	streakMessage,
	summarize,
	summarizeApp,
	pbCalendarDay,
	toRewardSessions,
	weekMessage,
	weekStreak,
	type RewardProgram,
	type RewardSession
} from './rewards.ts';

let n = 0;
const s = (date: Date, painStop = false): RewardSession => ({ id: `s${++n}`, date, painStop });
const d = (y: number, m: number, day: number, h = 18) => new Date(y, m - 1, day, h);

/** Programme 3 séances / semaine commencé le lundi 30 novembre 2026. */
const program = (over: Partial<RewardProgram> = {}): RewardProgram => ({
	start: d(2026, 11, 30, 0),
	end: null,
	sessionsPerWeek: 3,
	pausedNow: false,
	...over
});

const three = (y: number, m: number, mon: number) => [
	s(d(y, m, mon)),
	s(d(y, m, mon + 2)),
	s(d(y, m, mon + 4))
];

describe('semaines du programme', () => {
	it('liste les semaines du début à celle en cours, du lundi au dimanche', () => {
		const weeks = programWeeks([], program(), d(2026, 12, 17));
		expect(weeks.map((w) => w.start.getDate())).toEqual([30, 7, 14]);
		expect(weeks.at(-1)?.state).toBe('current');
	});

	it('semaine tenue = objectif du kiné atteint ; les jours de repos ne comptent pas', () => {
		const weeks = programWeeks(three(2026, 11, 30), program(), d(2026, 12, 10));
		expect(weeks[0]).toMatchObject({ done: 3, target: 3, state: 'kept' });
	});

	it('semaine passée sans l’objectif : la série repart, sans rien de plus', () => {
		const sessions = [...three(2026, 11, 30), s(d(2026, 12, 8))];
		const weeks = programWeeks(sessions, program(), d(2026, 12, 15));
		expect(weeks.map((w) => w.state)).toEqual(['kept', 'missed', 'current']);
		expect(weekStreak(weeks)).toBe(0);
	});

	it('semaine en cours pas encore tenue : rien n’est joué, la série est intacte', () => {
		const sessions = [...three(2026, 11, 30), ...three(2026, 12, 7), s(d(2026, 12, 14))];
		const weeks = programWeeks(sessions, program(), d(2026, 12, 16));
		expect(weeks.at(-1)?.state).toBe('current');
		expect(weekStreak(weeks)).toBe(2);
	});

	it('semaine en cours déjà tenue : elle compte tout de suite', () => {
		const sessions = [...three(2026, 11, 30), ...three(2026, 12, 7)];
		expect(weekStreak(programWeeks(sessions, program(), d(2026, 12, 12)))).toBe(2);
	});

	it('programme commencé un jeudi : objectif de la 1re semaine au prorata (4 jours → 2)', () => {
		const p = program({ start: d(2026, 12, 3, 0) }); // jeudi
		const weeks = programWeeks([s(d(2026, 12, 3)), s(d(2026, 12, 5))], p, d(2026, 12, 9));
		expect(weeks[0]).toMatchObject({ target: 2, done: 2, state: 'kept' });
		// Programme commencé un dimanche : au moins 1 séance, jamais 0.
		const sunday = programWeeks([], program({ start: d(2026, 12, 6, 0) }), d(2026, 12, 6));
		expect(sunday[0].target).toBe(1);
	});

	it('programme fini : pas de semaine après la fin, dernière semaine au prorata', () => {
		const p = program({ end: d(2026, 12, 9, 0) }); // fin un mercredi (3 jours)
		const weeks = programWeeks(three(2026, 11, 30), p, d(2026, 12, 30));
		expect(weeks).toHaveLength(2);
		expect(weeks[1].target).toBe(2);
	});
});

describe('douleur et pause : jamais de récompense perdue', () => {
	it('semaine avec un arrêt pour douleur : gardée, la série continue', () => {
		const sessions = [...three(2026, 11, 30), s(d(2026, 12, 7), true), ...three(2026, 12, 14)];
		const weeks = programWeeks(sessions, program(), d(2026, 12, 21, 9));
		expect(weeks.map((w) => w.state)).toEqual(['kept', 'protected', 'kept', 'current']);
		expect(weekStreak(weeks)).toBe(2);
	});

	it('la semaine qui suit une douleur est aussi gardée (repos après la douleur)', () => {
		const sessions = [...three(2026, 11, 30), s(d(2026, 12, 6), true)];
		const weeks = programWeeks(sessions, program(), d(2026, 12, 15));
		expect(weeks.map((w) => w.state)).toEqual(['kept', 'protected', 'current']);
		expect(weekStreak(weeks)).toBe(1);
	});

	it('pause décidée par le kiné (aucun exercice actif) : semaine en cours gelée', () => {
		const weeks = programWeeks(three(2026, 11, 30), program({ pausedNow: true }), d(2026, 12, 9));
		expect(weeks.at(-1)?.state).toBe('paused');
		expect(weekStreak(weeks)).toBe(1);
	});
});

describe('en faire plus que prévu ne rapporte rien', () => {
	it('séances comptées plafonnées à l’objectif de chaque semaine', () => {
		const extra = [...three(2026, 11, 30), s(d(2026, 12, 1)), s(d(2026, 12, 3)), s(d(2026, 12, 6))];
		const weeks = programWeeks(extra, program(), d(2026, 12, 7, 9));
		expect(weeks[0].done).toBe(6);
		expect(countedSessions(weeks, 3)).toBe(3);
		const summary = summarize(extra, program(), d(2026, 12, 7, 9));
		expect(summary.counted).toBe(3);
		expect(summary.badges.find((b) => b.id === 'dix_seances')?.current).toBe(3);
	});
});

describe('fuseau Europe/Paris et changements d’heure', () => {
	it('les tests tournent bien à l’heure de Paris (hiver UTC+1, été UTC+2)', () => {
		expect(new Date(2026, 2, 23).getTimezoneOffset()).toBe(-60);
		expect(new Date(2026, 2, 30).getTimezoneOffset()).toBe(-120);
	});

	it('dimanche 23 h 30 UTC = lundi 0 h 30 à Paris : semaine suivante', () => {
		const weeks = programWeeks([s(new Date('2026-12-06T23:30:00Z'))], program(), d(2026, 12, 8));
		expect(weeks.map((w) => w.done)).toEqual([0, 1]);
	});

	it('dimanche 29 mars 2026 à 23 h 30 (passage à l’heure d’été) : semaine du 23 mars', () => {
		const p = program({ start: d(2026, 3, 23, 0) });
		const weeks = programWeeks([s(new Date(2026, 2, 29, 23, 30))], p, d(2026, 3, 31));
		expect(weeks[0].start.getDate()).toBe(23);
		expect(weeks[0].done).toBe(1);
		expect(weeks[1].start).toEqual(new Date(2026, 2, 30, 0, 0)); // lundi 00:00 heure d'été
		expect(weeks[1].done).toBe(0);
	});

	it('passage à l’heure d’hiver (25 octobre 2026) : lundi 26 à 0 h 30 dans la nouvelle semaine', () => {
		const p = program({ start: d(2026, 10, 19, 0) });
		const weeks = programWeeks(
			[s(new Date(2026, 9, 25, 23, 59)), s(new Date(2026, 9, 26, 0, 30))],
			p,
			d(2026, 10, 27)
		);
		expect(weeks.map((w) => w.done)).toEqual([1, 1]);
	});

	it('une séance à 23 h 30 heure de Paris (22 h 30 UTC) compte le bon jour', () => {
		// Dimanche 6 décembre 2026, 23 h 30 à Paris = 22 h 30 UTC, toujours dimanche.
		const late = new Date('2026-12-06T22:30:00Z');
		const weeks = programWeeks([s(late)], program(), d(2026, 12, 8));
		expect(weeks[0].done).toBe(1);
		expect(weeks[1].done).toBe(0);
	});
});

describe('séance faite hors ligne, envoyée plus tard', () => {
	const sessions = [
		// Arrivée au serveur le lundi matin.
		{ id: 'a', performedAt: new Date(2026, 11, 7, 8, 0), painAfter: 2, itemPains: [1] },
		// Encore sur le téléphone.
		{ id: 'b', performedAt: null, painAfter: 7, itemPains: [] }
	];

	it('compte dans la semaine où elle a été faite (date gardée sur le téléphone)', () => {
		const local = { a: new Date(2026, 11, 6, 20, 0).toISOString() }; // dimanche soir
		const [a] = toRewardSessions(sessions, 6, local);
		expect(a.date.getDate()).toBe(6);
	});

	it('séance en attente : comptée avec sa date locale, et la douleur au seuil est repérée', () => {
		const local = { b: new Date(2026, 11, 9, 19, 0).toISOString() };
		const result = toRewardSessions(sessions, 6, local);
		expect(result.map((r) => r.id)).toEqual(['a', 'b']);
		expect(result[1].painStop).toBe(true);
		expect(result[0].painStop).toBe(false);
	});

	it('une date locale plus récente que celle du serveur ou invalide est ignorée', () => {
		const local = { a: new Date(2026, 11, 20).toISOString(), b: 'pas une date' };
		const result = toRewardSessions(sessions, 6, local);
		expect(result.map((r) => r.date.getDate())).toEqual([7]);
	});

	it('douleur pendant un exercice au seuil : arrêt pour douleur', () => {
		const [r] = toRewardSessions(
			[{ id: 'c', performedAt: new Date(2026, 11, 7), painAfter: 0, itemPains: [3, 6] }],
			6
		);
		expect(r.painStop).toBe(true);
	});
});

describe('badges', () => {
	it('premier pas, semaine tenue, puis progression vers les suivants', () => {
		const one = summarize([s(d(2026, 11, 30))], program(), d(2026, 12, 1));
		expect(one.badges.filter((b) => b.earned).map((b) => b.id)).toEqual(['premier_pas']);
		const week = summarize(three(2026, 11, 30), program(), d(2026, 12, 5));
		expect(week.badges.filter((b) => b.earned).map((b) => b.id)).toEqual([
			'premier_pas',
			'semaine_tenue'
		]);
		expect(newlyEarned(one.badges, week.badges).map((b) => b.id)).toEqual(['semaine_tenue']);
		const month = week.badges.find((b) => b.id === 'mois_regulier');
		expect(month).toMatchObject({ current: 1, goal: 4, earned: false });
	});

	it('« un mois régulier » : 4 semaines tenues, pas forcément d’affilée', () => {
		const sessions = [
			...three(2026, 11, 30),
			...three(2026, 12, 7),
			// semaine du 14 manquée
			...three(2026, 12, 21),
			...three(2026, 12, 28)
		];
		const r = summarize(sessions, program(), d(2027, 1, 4, 9));
		expect(r.keptWeeks).toBe(4);
		expect(r.streak).toBe(2);
		expect(r.badges.find((b) => b.id === 'mois_regulier')?.earned).toBe(true);
	});

	it('« jusqu’au bout » seulement pour un programme qui a une fin', () => {
		const open = summarize([], program(), d(2026, 12, 1));
		expect(open.badges.some((b) => b.id === 'jusqu_au_bout')).toBe(false);
		const p = program({ end: d(2026, 12, 11, 0) });
		const r = summarize([s(d(2026, 12, 10))], p, d(2026, 12, 12));
		expect(r.badges.find((b) => b.id === 'jusqu_au_bout')?.earned).toBe(true);
	});
});

describe('messages : encourager sans culpabiliser', () => {
	const week = (done: number, target = 3, extra = {}) => ({
		start: d(2026, 12, 14, 0),
		target,
		done,
		state: 'current' as const,
		painStop: false,
		...extra
	});

	it('jamais d’incitation à en faire plus', () => {
		expect(weekMessage(week(3))).toContain('Pas besoin d’en faire plus');
		expect(weekMessage(week(5))).toContain('Pas besoin d’en faire plus');
	});

	it('douleur : écouter son corps, série gardée', () => {
		expect(weekMessage(week(1, 3, { painStop: true }))).toContain('Ta série est gardée');
	});

	it('pause, début de semaine, reste à faire', () => {
		expect(weekMessage(week(0, 3, { state: 'paused' }))).toContain('en pause');
		expect(weekMessage(week(0))).toBe('Cette semaine, ton kiné a prévu 3 séances. À ton rythme !');
		expect(weekMessage(week(2))).toBe('Encore 1 séance pour tenir ta semaine.');
		expect(weekMessage(null)).toContain('pas de semaine en cours');
	});

	it('série', () => {
		expect(streakMessage(0)).toBe('Tiens une semaine pour lancer ta série.');
		expect(streakMessage(1)).toBe('1 semaine tenue d’affilée');
		expect(streakMessage(3)).toBe('3 semaines tenues d’affilée');
	});
});

describe('à partir des données de l’app', () => {
	const prog = {
		id: 'prog1',
		start_date: '2026-11-30 00:00:00.000Z',
		end_date: '',
		sessions_per_week: 2,
		pain_threshold: 6
	};
	const base = {
		program: prog,
		items: [{ status: 'actif' as const }],
		sessions: [
			{ id: 'a', program: 'prog1', performed_at: '2026-12-01 17:00:00.000Z', pain_after: 2 },
			{ id: 'old', program: 'autre', performed_at: '2026-12-02 17:00:00.000Z', pain_after: 1 }
		],
		sessionItems: [{ session: 'a', pain: 7 }],
		pending: [],
		localDoneAt: {},
		now: d(2026, 12, 3)
	};

	it('jour du programme lu comme un jour du calendrier', () => {
		expect(pbCalendarDay('2026-11-30 00:00:00.000Z')).toEqual(new Date(2026, 10, 30));
		expect(pbCalendarDay('')).toBeNull();
	});

	it('séances du programme actif seulement, douleur des exercices prise en compte', () => {
		const r = summarizeApp(base);
		expect(r?.thisWeek).toMatchObject({ done: 1, target: 2, painStop: true });
	});

	it('séance en attente sur le téléphone : comptée (date locale), sans doublon', () => {
		const pending = [
			{
				session: {
					id: 'p1',
					patient: 'x',
					program: 'prog1',
					pain_before: 1,
					pain_after: 1,
					feeling: 'adapte' as const,
					comment: ''
				},
				items: []
			},
			{
				session: {
					id: 'a',
					patient: 'x',
					program: 'prog1',
					pain_before: 1,
					pain_after: 1,
					feeling: 'adapte' as const,
					comment: ''
				},
				items: []
			}
		];
		const r = summarizeApp({
			...base,
			pending,
			localDoneAt: { p1: d(2026, 12, 2).toISOString() }
		});
		expect(r?.thisWeek?.done).toBe(2);
		expect(r?.thisWeek?.state).toBe('kept');
	});

	it('tous les exercices en pause : semaine gelée', () => {
		const r = summarizeApp({ ...base, items: [{ status: 'en_pause' as const }], sessions: [] });
		expect(r?.thisWeek?.state).toBe('paused');
	});

	it('pause datée du kiné en cours : semaine gelée, même avec des exercices actifs', () => {
		const r = summarizeApp({
			...base,
			sessions: [],
			program: {
				...prog,
				pause_start: '2026-12-02 00:00:00.000Z',
				pause_end: '2026-12-09 00:00:00.000Z'
			}
		});
		expect(r?.thisWeek?.state).toBe('paused');
	});

	it('pause datée finie : retour au fonctionnement normal', () => {
		const r = summarizeApp({
			...base,
			sessions: [],
			program: {
				...prog,
				pause_start: '2026-11-30 00:00:00.000Z',
				pause_end: '2026-12-01 00:00:00.000Z'
			}
		});
		expect(r?.thisWeek?.state).toBe('current');
		// 5 jours hors pause sur 7 : objectif au prorata, ceil(2 × 5 / 7) = 2.
		expect(r?.thisWeek?.target).toBe(2);
	});
});

describe('pause datée du kiné (B10)', () => {
	const pause = (a: Date, b: Date) => ({ pause: { start: a, end: b } });

	it('semaine entièrement en pause : gelée, la série continue avant et après', () => {
		// Semaine du 7/12 en pause ; semaines du 30/11 et du 14/12 tenues.
		const sessions = [...three(2026, 11, 30), ...three(2026, 12, 14)];
		const weeks = programWeeks(
			sessions,
			program(pause(d(2026, 12, 7, 0), d(2026, 12, 13, 0))),
			d(2026, 12, 21)
		);
		expect(weeks.map((w) => w.state)).toEqual(['kept', 'paused', 'kept', 'current']);
		expect(weekStreak(weeks)).toBe(2);
		// Sans la pause, la même semaine casserait la série.
		const without = programWeeks(sessions, program(), d(2026, 12, 21));
		expect(weekStreak(without)).toBe(1);
	});

	it('séances faites pendant une semaine en pause : ni récompensées ni reprochées', () => {
		const weeks = programWeeks(
			three(2026, 12, 7),
			program(pause(d(2026, 12, 7, 0), d(2026, 12, 13, 0))),
			d(2026, 12, 15)
		);
		expect(weeks[1]).toMatchObject({ state: 'paused', done: 3 });
	});

	it('semaine en partie en pause : objectif au prorata des jours hors pause', () => {
		// Pause du jeudi 10 au dimanche 13 : 3 jours actifs → ceil(3 × 3 / 7) = 2 séances.
		const sessions = [...three(2026, 11, 30), s(d(2026, 12, 7)), s(d(2026, 12, 8))];
		const weeks = programWeeks(
			sessions,
			program(pause(d(2026, 12, 10, 0), d(2026, 12, 13, 0))),
			d(2026, 12, 15)
		);
		expect(weeks[1]).toMatchObject({ target: 2, done: 2, state: 'kept' });
		expect(weekStreak(weeks)).toBe(2);
	});

	it('pause à cheval sur le changement d’heure (dimanche 28 mars 2027)', () => {
		const p = program({
			start: d(2027, 3, 15, 0),
			...pause(d(2027, 3, 22, 0), d(2027, 3, 28, 0))
		});
		const weeks = programWeeks([...three(2027, 3, 15), ...three(2027, 3, 29)], p, d(2027, 4, 5));
		expect(weeks.map((w) => w.state)).toEqual(['kept', 'paused', 'kept', 'current']);
	});
});
