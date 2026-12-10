import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Countdown } from './countdown.svelte.ts';

describe('Countdown (minuteur de repos / maintien)', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it('décompte puis appelle la fin une seule fois', () => {
		const onEnd = vi.fn();
		const c = new Countdown(onEnd);
		c.start(3);
		expect(c.running).toBe(true);
		expect(c.remaining).toBe(3);
		vi.advanceTimersByTime(1100);
		expect(c.remaining).toBe(2);
		vi.advanceTimersByTime(2000);
		expect(c.running).toBe(false);
		expect(onEnd).toHaveBeenCalledTimes(1);
		vi.advanceTimersByTime(5000);
		expect(onEnd).toHaveBeenCalledTimes(1);
	});

	it('reste juste même si les tics sont retardés (écran verrouillé)', () => {
		const c = new Countdown(() => {});
		c.start(60);
		vi.setSystemTime(Date.now() + 45_000); // l'horloge avance sans tic
		vi.advanceTimersByTime(250);
		expect(c.remaining).toBe(15);
	});

	it('« Passer » arrête sans déclencher la fin ; 0 s ne démarre rien', () => {
		const onEnd = vi.fn();
		const c = new Countdown(onEnd);
		c.start(10);
		c.stop();
		vi.advanceTimersByTime(20_000);
		expect(onEnd).not.toHaveBeenCalled();
		c.start(0);
		expect(c.running).toBe(false);
	});
});
