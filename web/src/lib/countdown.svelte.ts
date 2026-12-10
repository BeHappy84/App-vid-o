/**
 * Compte à rebours (repos entre deux séries, maintien d'une position).
 *
 * Le temps restant est recalculé à partir de l'heure de fin, pas en décomptant des « tics » :
 * si le téléphone ralentit la page (écran verrouillé, appli en arrière-plan), le minuteur
 * reste juste quand on y revient.
 */
export class Countdown {
	/** Secondes restantes (arrondies au-dessus), 0 = arrêté. */
	remaining = $state(0);
	/** Durée totale du décompte en cours (pour l'affichage d'une barre). */
	total = $state(0);
	#endsAt = 0;
	#timer: ReturnType<typeof setInterval> | null = null;
	#onEnd: () => void;

	constructor(onEnd: () => void) {
		this.#onEnd = onEnd;
	}

	get running(): boolean {
		return this.remaining > 0;
	}

	start(seconds: number): void {
		this.stop();
		if (seconds <= 0) return;
		this.total = seconds;
		this.#endsAt = Date.now() + seconds * 1000;
		this.remaining = seconds;
		this.#timer = setInterval(() => this.#tick(), 250);
	}

	/** Arrête sans déclencher la fin (bouton « Passer », changement d'exercice). */
	stop(): void {
		if (this.#timer) clearInterval(this.#timer);
		this.#timer = null;
		this.remaining = 0;
	}

	#tick(): void {
		const left = Math.ceil((this.#endsAt - Date.now()) / 1000);
		if (left > 0) {
			this.remaining = left;
			return;
		}
		this.stop();
		this.#onEnd();
	}
}
