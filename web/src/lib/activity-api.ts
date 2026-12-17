/**
 * Activité au quotidien : lecture et enregistrement (tâche B6), même avec un réseau capricieux.
 *
 * Une ligne par jour et par activité (index unique côté serveur). Chaque geste du patient
 * enregistre la NOUVELLE valeur (pas un écart) : renvoyer deux fois la même saisie ne double
 * jamais les minutes. Sans réseau, la saisie est gardée sur le téléphone et renvoyée plus tard
 * (la dernière saisie gagne).
 */
import { ClientResponseError } from 'pocketbase';
import { queueEntry, type ActivityEntry } from './activity.ts';
import { platform } from './platform.ts';
import { pb } from './pocketbase.ts';
import type { DailyActivity } from './types.ts';

const pendingKey = (userId: string) => `pending-activities:${userId}`;

export function pendingActivities(userId: string): ActivityEntry[] {
	try {
		const list = JSON.parse(platform.storage.get(pendingKey(userId)) ?? '[]') as unknown;
		return Array.isArray(list) ? (list as ActivityEntry[]) : [];
	} catch {
		return [];
	}
}

function savePending(userId: string, list: ActivityEntry[]): void {
	if (list.length === 0) platform.storage.remove(pendingKey(userId));
	else platform.storage.set(pendingKey(userId), JSON.stringify(list));
}

function isNetworkError(err: unknown): boolean {
	return err instanceof ClientResponseError ? err.status === 0 : err instanceof TypeError;
}

/** Lignes du carnet depuis `sinceDay` (« AAAA-MM-JJ »), la plus récente d'abord. */
export function loadActivities(patientId: string, sinceDay: string): Promise<DailyActivity[]> {
	return pb.collection('daily_activities').getFullList<DailyActivity>({
		filter: pb.filter('patient = {:p} && day >= {:d}', { p: patientId, d: sinceDay }),
		sort: '-day'
	});
}

/** Écrit une valeur sur le serveur : crée, met à jour ou efface (0) la ligne du jour. */
async function writeOnce(patientId: string, entry: ActivityEntry): Promise<void> {
	const existing = await pb.collection('daily_activities').getList<DailyActivity>(1, 1, {
		filter: pb.filter('patient = {:p} && day = {:d} && kind = {:k}', {
			p: patientId,
			d: entry.day,
			k: entry.kind
		})
	});
	const record = existing.items[0];
	if (entry.minutes <= 0) {
		if (record) await pb.collection('daily_activities').delete(record.id);
	} else if (record) {
		await pb.collection('daily_activities').update(record.id, { minutes: entry.minutes });
	} else {
		await pb.collection('daily_activities').create({ patient: patientId, ...entry });
	}
}

export type ActivitySaveResult = 'saved' | 'queued' | { refused: string };

export async function saveActivity(
	userId: string,
	patientId: string,
	entry: ActivityEntry
): Promise<ActivitySaveResult> {
	try {
		await writeOnce(patientId, entry);
		// Une saisie plus ancienne du même jour, encore en attente, est maintenant dépassée.
		savePending(
			userId,
			pendingActivities(userId).filter((e) => !(e.day === entry.day && e.kind === entry.kind))
		);
		return 'saved';
	} catch (err) {
		if (isNetworkError(err)) {
			savePending(userId, queueEntry(pendingActivities(userId), entry));
			return 'queued';
		}
		const message =
			err instanceof ClientResponseError && typeof err.response?.message === 'string'
				? err.response.message
				: 'Enregistrement impossible.';
		return { refused: message };
	}
}

/** Renvoie les saisies en attente ; renvoie le nombre encore en attente. */
export async function flushActivities(userId: string, patientId: string): Promise<number> {
	const remaining: ActivityEntry[] = [];
	for (const entry of pendingActivities(userId)) {
		try {
			await writeOnce(patientId, entry);
		} catch (err) {
			// Refusée par le serveur (jour trop ancien…) : abandonnée ; réseau : gardée.
			if (isNetworkError(err)) remaining.push(entry);
		}
	}
	savePending(userId, remaining);
	return remaining.length;
}
