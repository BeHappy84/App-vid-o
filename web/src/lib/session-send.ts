/**
 * Envoi d'une séance au serveur, même avec une connexion capricieuse.
 *
 * - La séance et ses exercices partent en UNE transaction (API batch) : tout ou rien.
 * - Sans réseau, la séance est gardée sur le téléphone (« en attente ») et renvoyée plus tard
 *   (ouverture de l'accueil, retour du réseau). Elle n'est jamais perdue en silence.
 * - Pas de doublon : l'identifiant de la séance est fixé sur le téléphone ; si un envoi est
 *   arrivé au serveur mais que la réponse s'est perdue, le renvoi le détecte.
 *
 * Limite connue (notée dans le journal) : la date de la séance est celle de son arrivée au
 * serveur (`performed_at`, fixé par le serveur pour qu'on ne puisse pas antidater).
 */
import { ClientResponseError } from 'pocketbase';
import { platform } from './platform.ts';
import { pb } from './pocketbase.ts';
import type { SessionPayload } from './session-flow.ts';

export type SendResult =
	| { kind: 'sent' }
	| { kind: 'queued' } // pas de réseau : gardée sur le téléphone
	| { kind: 'refused'; message: string }; // le serveur refuse (programme changé…)

const pendingKey = (userId: string) => `pending-sessions:${userId}`;

export function pendingSessions(userId: string): SessionPayload[] {
	try {
		const list = JSON.parse(platform.storage.get(pendingKey(userId)) ?? '[]') as unknown;
		return Array.isArray(list) ? (list as SessionPayload[]) : [];
	} catch {
		return [];
	}
}

function savePending(userId: string, list: SessionPayload[]): void {
	if (list.length === 0) platform.storage.remove(pendingKey(userId));
	else platform.storage.set(pendingKey(userId), JSON.stringify(list));
}

function isNetworkError(err: unknown): boolean {
	return err instanceof ClientResponseError ? err.status === 0 : err instanceof TypeError;
}

async function alreadyOnServer(sessionId: string): Promise<boolean> {
	try {
		await pb.collection('sessions').getOne(sessionId, { fields: 'id' });
		return true;
	} catch {
		return false;
	}
}

async function sendOnce(payload: SessionPayload): Promise<SendResult> {
	const batch = pb.createBatch();
	batch.collection('sessions').create(payload.session);
	for (const item of payload.items) {
		batch.collection('session_items').create({ ...item, pain: item.pain ?? 0 });
	}
	try {
		await batch.send();
		return { kind: 'sent' };
	} catch (err) {
		if (isNetworkError(err)) return { kind: 'queued' };
		// Réponse perdue lors d'un envoi précédent : la séance est déjà enregistrée.
		if (await alreadyOnServer(payload.session.id)) return { kind: 'sent' };
		console.error('Séance refusée par le serveur', err);
		return {
			kind: 'refused',
			message:
				'Ta séance n’a pas pu être enregistrée : ton programme a peut-être été modifié par ' +
				'ton kiné. Parles-en avec lui.'
		};
	}
}

// ---------------------------------------------------------------------------------------------
// Date réelle des séances envoyées plus tard (pour les récompenses, rewards.ts)
// ---------------------------------------------------------------------------------------------

const doneAtKey = (userId: string) => `session-done-at:${userId}`;
/** On oublie les dates de plus de 60 jours (plus utiles pour la série en cours). */
const DONE_AT_KEEP_MS = 60 * 24 * 60 * 60 * 1000;

/**
 * Dates « faite le » des séances mises en attente sur ce téléphone (identifiant → ISO). Le
 * serveur, lui, date la séance à son arrivée (on ne peut pas antidater) ; ces dates servent
 * seulement à compter la séance dans la bonne semaine pour les récompenses du patient.
 */
export function localDoneDates(userId: string): Record<string, string> {
	try {
		const map = JSON.parse(platform.storage.get(doneAtKey(userId)) ?? '{}') as unknown;
		return map && typeof map === 'object' && !Array.isArray(map)
			? (map as Record<string, string>)
			: {};
	} catch {
		return {};
	}
}

function rememberDoneAt(userId: string, sessionId: string, now: Date): void {
	const map = localDoneDates(userId);
	map[sessionId] = now.toISOString();
	for (const [id, iso] of Object.entries(map)) {
		if (now.getTime() - new Date(iso).getTime() > DONE_AT_KEEP_MS) delete map[id];
	}
	platform.storage.set(doneAtKey(userId), JSON.stringify(map));
}

/** Envoie une séance ; sans réseau, la met en attente. */
export async function sendSession(userId: string, payload: SessionPayload): Promise<SendResult> {
	const result = await sendOnce(payload);
	if (result.kind === 'queued') {
		rememberDoneAt(userId, payload.session.id, new Date());
		const list = pendingSessions(userId).filter((p) => p.session.id !== payload.session.id);
		savePending(userId, [...list, payload]);
	}
	return result;
}

/**
 * Renvoie les séances en attente. Celles refusées par le serveur sont retirées (elles ne
 * passeront jamais) et signalées. Renvoie le nombre de séances encore en attente.
 */
let flushing: Promise<FlushResult> | null = null;

export interface FlushResult {
	sent: number;
	remaining: number;
	refused: number;
}

export function flushPending(userId: string): Promise<FlushResult> {
	// Un seul renvoi à la fois (ouverture de l'accueil + retour du réseau en même temps).
	flushing ??= doFlush(userId).finally(() => (flushing = null));
	return flushing;
}

async function doFlush(userId: string): Promise<FlushResult> {
	const list = pendingSessions(userId);
	const remaining: SessionPayload[] = [];
	let sent = 0;
	let refused = 0;
	for (const payload of list) {
		const result = await sendOnce(payload);
		if (result.kind === 'sent') sent++;
		else if (result.kind === 'refused') refused++;
		else remaining.push(payload);
	}
	savePending(userId, remaining);
	return { sent, remaining: remaining.length, refused };
}

/** Brouillon de la séance en cours (reprise le jour même). */
export const draftKey = (userId: string) => `session-draft:${userId}`;
