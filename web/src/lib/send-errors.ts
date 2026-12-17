/**
 * Que faire d'un envoi qui a échoué ? (tâche A6 — robustesse hors ligne)
 *
 * Règle d'or : une saisie du patient ne se perd JAMAIS sur une panne passagère. On ne l'abandonne
 * que si le serveur l'a refusée pour de bon (données devenues invalides), et on le dit.
 *
 * - `network` : pas de réseau, requête coupée → on garde et on renverra.
 * - `server`  : serveur momentanément indisponible (redémarrage, proxy 502/503/504, trop de
 *               requêtes 429, délai 408) → on garde et on renverra.
 * - `auth`    : session expirée ou jeton refusé (401/403, ou jeton périmé côté téléphone : le
 *               serveur traite alors le patient en visiteur et répond « refusé ») → on garde ;
 *               l'envoi repartira après la reconnexion.
 * - `rejected`: refus définitif (400, 404…) avec une session valide → on abandonne et on le dit.
 */
import { ClientResponseError } from 'pocketbase';

export type SendErrorClass = 'network' | 'server' | 'auth' | 'rejected';

export function classifySendError(err: unknown, authValid: boolean): SendErrorClass {
	if (!(err instanceof ClientResponseError)) {
		// fetch qui échoue (hors ligne, DNS…) : TypeError ; autre chose : on ne sait pas, on garde.
		return 'network';
	}
	const status = err.status;
	if (status === 0) return 'network';
	if (status === 408 || status === 429 || status >= 500) return 'server';
	if (status === 401 || status === 403) return 'auth';
	if (!authValid) return 'auth';
	return 'rejected';
}

/** Faut-il garder la saisie pour la renvoyer plus tard ? */
export function shouldKeep(kind: SendErrorClass): boolean {
	return kind !== 'rejected';
}

/** Phrase pour le patient quand sa séance est gardée sur le téléphone (tutoiement). */
export function keptMessage(reason: Exclude<SendErrorClass, 'rejected'>): string {
	switch (reason) {
		case 'server':
			return 'Le serveur ne répond pas pour l’instant. Ta séance est bien enregistrée sur ton téléphone et repartira toute seule (ouvre l’app de temps en temps).';
		case 'auth':
			return 'Ta connexion a expiré. Ta séance est bien enregistrée sur ton téléphone : reconnecte-toi et elle partira toute seule.';
		default:
			return 'Pas de réseau pour l’instant. Ta séance est bien enregistrée sur ton téléphone et partira toute seule dès que tu seras connecté (ouvre l’app de temps en temps).';
	}
}
