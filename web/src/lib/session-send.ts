/**
 * Envoi d'une séance au serveur, même avec une connexion capricieuse.
 *
 * - La séance et ses exercices partent en UNE transaction (API batch) : tout ou rien.
 * - Sans réseau, la séance est gardée sur le téléphone (« en attente ») et renvoyée plus tard
 *   (ouverture de l'accueil, retour du réseau). Elle n'est jamais perdue en silence.
 * - Pas de doublon : l'identifiant de la séance est fixé sur le téléphone ; si un envoi est
 *   arrivé au serveur mais que la réponse s'est perdue, le renvoi le détecte.
 * - Écriture avant envoi (A6) : la séance est rangée dans la file AVANT de partir et retirée
 *   seulement quand le serveur l'a. Si l'app est fermée (ou le téléphone éteint) pendant
 *   l'envoi, elle repart à la prochaine ouverture de l'accueil.
 * - Panne passagère (serveur qui redémarre, 502/503), session expirée : la séance est gardée
 *   (voir send-errors.ts). Seul un refus définitif du serveur la retire, et on le dit.
 *
 * Limite connue (notée dans le journal) : la date de la séance est celle de son arrivée au
 * serveur (`performed_at`, fixé par le serveur pour qu'on ne puisse pas antidater).
 */
import { ClientResponseError } from 'pocketbase';
import { platform } from './platform.ts';
import { pb } from './pocketbase.ts';
import { classifySendError } from './send-errors.ts';
import type { SessionPayload } from './session-flow.ts';

export type SendResult =
	| { kind: 'sent' }
	// Gardée sur le téléphone : pas de réseau, serveur indisponible, ou reconnexion nécessaire.
	| { kind: 'queued'; reason: 'network' | 'server' | 'auth' }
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

/** La séance est-elle déjà sur le serveur ? `unknown` si on n'a pas pu le savoir. */
async function alreadyOnServer(sessionId: string): Promise<'yes' | 'no' | 'unknown'> {
	try {
		await pb.collection('sessions').getOne(sessionId, { fields: 'id' });
		return 'yes';
	} catch (err) {
		return err instanceof ClientResponseError && err.status === 404 ? 'no' : 'unknown';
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
		const kind = classifySendError(err, pb.authStore.isValid);
		if (kind !== 'rejected') return { kind: 'queued', reason: kind };
		// Réponse perdue lors d'un envoi précédent : la séance est déjà enregistrée.
		const onServer = await alreadyOnServer(payload.session.id);
		if (onServer === 'yes') return { kind: 'sent' };
		// Impossible de vérifier (réseau tombé entre-temps) : dans le doute, on garde.
		if (onServer === 'unknown') return { kind: 'queued', reason: 'network' };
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

/** Note (ou oublie, avec `null`) la date réelle d'une séance ; purge les dates trop vieilles. */
function rememberDoneAt(userId: string, sessionId: string, doneAt: Date | null): void {
	const map = localDoneDates(userId);
	if (doneAt) map[sessionId] = doneAt.toISOString();
	else delete map[sessionId];
	const now = Date.now();
	for (const [id, iso] of Object.entries(map)) {
		const t = new Date(iso).getTime();
		if (!Number.isFinite(t) || now - t > DONE_AT_KEEP_MS) delete map[id];
	}
	if (Object.keys(map).length === 0) platform.storage.remove(doneAtKey(userId));
	else platform.storage.set(doneAtKey(userId), JSON.stringify(map));
}

/** Range la séance dans la file (sans doublon : même identifiant = même séance). */
function enqueue(userId: string, payload: SessionPayload): void {
	const list = pendingSessions(userId).filter((p) => p.session.id !== payload.session.id);
	savePending(userId, [...list, payload]);
}

function dequeue(userId: string, sessionIds: ReadonlySet<string>): void {
	savePending(
		userId,
		pendingSessions(userId).filter((p) => !sessionIds.has(p.session.id))
	);
}

/**
 * Envoie une séance. Elle est rangée dans la file AVANT l'envoi (l'app peut être fermée
 * pendant) et n'en sort que si le serveur l'a, ou l'a refusée pour de bon.
 */
export async function sendSession(userId: string, payload: SessionPayload): Promise<SendResult> {
	enqueue(userId, payload);
	rememberDoneAt(userId, payload.session.id, new Date());
	const result = await sendOnce(payload);
	if (result.kind === 'queued') return result;
	dequeue(userId, new Set([payload.session.id]));
	// Arrivée tout de suite : le serveur a la bonne date, inutile de la garder.
	if (result.kind === 'sent') rememberDoneAt(userId, payload.session.id, null);
	return result;
}

let flushing: Promise<FlushResult> | null = null;

export interface FlushResult {
	sent: number;
	remaining: number;
	refused: number;
	/** Au moins une séance attend une reconnexion (session expirée). */
	needsLogin: boolean;
}

/**
 * Renvoie les séances en attente. Celles refusées pour de bon par le serveur sont retirées
 * (elles ne passeront jamais) et signalées ; les autres restent dans la file.
 */
export function flushPending(userId: string): Promise<FlushResult> {
	// Un seul renvoi à la fois (ouverture de l'accueil + retour du réseau en même temps).
	flushing ??= doFlush(userId).finally(() => (flushing = null));
	return flushing;
}

async function doFlush(userId: string): Promise<FlushResult> {
	const list = pendingSessions(userId);
	const done = new Set<string>();
	let sent = 0;
	let refused = 0;
	let needsLogin = false;
	for (const payload of list) {
		const result = await sendOnce(payload);
		if (result.kind === 'sent') {
			sent++;
			done.add(payload.session.id);
		} else if (result.kind === 'refused') {
			refused++;
			done.add(payload.session.id);
		} else if (result.reason === 'auth') {
			needsLogin = true;
		}
	}
	// On relit la file : une séance a pu y être ajoutée pendant le renvoi (autre onglet, séance
	// envoyée en même temps) ; on ne retire que ce qui est réglé.
	dequeue(userId, done);
	return { sent, remaining: pendingSessions(userId).length, refused, needsLogin };
}

/** Brouillon de la séance en cours (reprise le jour même). */
export const draftKey = (userId: string) => `session-draft:${userId}`;
