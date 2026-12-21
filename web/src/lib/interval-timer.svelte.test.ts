import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { intervalPlan } from './intervals.ts';
import { IntervalTimer } from './interval-timer.svelte.ts';

// 1 min d'échauffement, 2 × (30 s actif / 30 s récup), pas de retour au calme : 150 s.
const plan = intervalPlan({
	sets: 2,
	rest_seconds: 30,
	work_seconds: 30,
	warmup_minutes: 1,
	cooldown_minutes: 0
});

describe('IntervalTimer (fractionné)', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	function timer() {
		const phases: number[] = [];
		const soon: number[] = [];
		const t = new IntervalTimer(plan, {
			onPhase: (i) => phases.push(i),
			onSoon: (i) => soon.push(i)
		});
		return { t, phases, soon };
	}

	it('annonce chaque étape une fois, et prévient avant la fin d’une étape longue', () => {
		const { t, phases, soon } = timer();
		expect(t.started).toBe(false);
		t.start();
		expect(phases).toEqual([0]);
		vi.advanceTimersByTime(51_000);
		expect(soon).toEqual([0]); // 10 s avant la fin de l'échauffement (60 s)
		vi.advanceTimersByTime(10_000);
		expect(phases).toEqual([0, 1]);
		expect(t.state).toMatchObject({ index: 1, activeDone: 0 });
		vi.advanceTimersByTime(90_000);
		expect(phases).toEqual([0, 1, 2, 3, 4]);
		expect(t.state).toMatchObject({ done: true, activeDone: 2 });
		expect(t.running).toBe(false);
	});

	it('la pause arrête le temps ; la reprise repart d’où on était', () => {
		const { t } = timer();
		t.start();
		vi.advanceTimersByTime(20_000);
		t.pause();
		vi.advanceTimersByTime(60_000);
		expect(Math.round(t.elapsed)).toBe(20);
		t.start();
		vi.advanceTimersByTime(5_000);
		expect(Math.round(t.elapsed)).toBe(25);
	});

	it('« étape suivante » saute au début de l’étape d’après', () => {
		const { t, phases } = timer();
		t.start();
		vi.advanceTimersByTime(5_000);
		t.skip();
		expect(t.state).toMatchObject({ index: 1, remaining: 30 });
		expect(phases).toEqual([0, 1]);
	});

	it('reste juste si les tics sont retardés (écran verrouillé)', () => {
		const { t, phases } = timer();
		t.start();
		vi.setSystemTime(Date.now() + 100_000);
		vi.advanceTimersByTime(250);
		// 100 s : récupération (de 90 à 120 s), seule l'étape en cours est annoncée.
		expect(t.state).toMatchObject({ index: 2, remaining: 20, activeDone: 1 });
		expect(phases).toEqual([0, 2]);
	});
});
