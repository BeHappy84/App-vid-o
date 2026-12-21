/**
 * Minuteur du fractionné (idée 8) : déroule le plan d'intervalles (intervals.ts) avec pause,
 * reprise et « étape suivante ».
 *
 * Comme `Countdown`, le temps est recalculé à partir de l'horloge, pas en comptant des tics :
 * si le téléphone ralentit la page (écran verrouillé), le minuteur reste juste au retour ; les
 * étapes passées entre-temps ne sont pas annoncées une à une (seule l'étape en cours l'est).
 */
import {
	WARNING_SECONDS,
	phaseStarts,
	planSeconds,
	stateAt,
	type Phase,
	type TimerState
} from './intervals.ts';

export interface IntervalTimerEvents {
	/** Entrée dans l'étape `index` (plan.length = tout est fini). */
	onPhase: (index: number) => void;
	/** Quelques secondes avant la fin de l'étape `index`. */
	onSoon: (index: number) => void;
}

export class IntervalTimer {
	/** Secondes de déroulé écoulées (pauses non comptées). */
	elapsed = $state(0);
	running = $state(false);
	started = $state(false);
	readonly plan: readonly Phase[];
	readonly total: number;
	#base = 0;
	#since = 0;
	#timer: ReturnType<typeof setInterval> | null = null;
	#lastIndex = -1;
	#warned = -1;
	#events: IntervalTimerEvents;

	constructor(plan: readonly Phase[], events: IntervalTimerEvents) {
		this.plan = plan;
		this.total = planSeconds(plan);
		this.#events = events;
	}

	get state(): TimerState {
		return stateAt(this.plan, this.elapsed);
	}

	start(): void {
		if (this.running || this.state.done) return;
		this.started = true;
		this.running = true;
		this.#since = Date.now();
		this.#timer = setInterval(() => this.#tick(), 250);
		this.#tick();
	}

	pause(): void {
		if (!this.running) return;
		this.#base = this.#now();
		this.elapsed = this.#base;
		this.#clear();
	}

	/** Passe à l'étape suivante (le patient décide : récupération plus courte, etc.). */
	skip(): void {
		const { index, done } = this.state;
		if (done) return;
		const starts = phaseStarts(this.plan);
		const next = index + 1 < this.plan.length ? starts[index + 1] : this.total;
		this.#base = next;
		this.#since = Date.now();
		this.elapsed = next;
		if (this.running) this.#tick();
		else this.#notify();
	}

	/** Arrêt définitif (exercice quitté). */
	stop(): void {
		this.#base = this.#now();
		this.#clear();
	}

	#now(): number {
		return this.running ? this.#base + (Date.now() - this.#since) / 1000 : this.#base;
	}

	#clear(): void {
		if (this.#timer) clearInterval(this.#timer);
		this.#timer = null;
		this.running = false;
	}

	#tick(): void {
		this.elapsed = Math.min(this.total, this.#now());
		this.#notify();
		if (this.state.done) {
			this.#base = this.total;
			this.#clear();
		}
	}

	#notify(): void {
		const st = this.state;
		if (st.index !== this.#lastIndex) {
			this.#lastIndex = st.index;
			this.#events.onPhase(st.index);
		}
		if (!st.done && st.remaining <= WARNING_SECONDS && this.#warned !== st.index) {
			this.#warned = st.index;
			this.#events.onSoon(st.index);
		}
	}
}
