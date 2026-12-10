/**
 * Client PocketBase unique de l'app.
 *
 * L'URL vient de PUBLIC_PB_URL (web/.env) :
 * - en local, http://127.0.0.1:8090 (l'interface tourne sur le port 5173 de Vite) ;
 * - en production web, vide : PocketBase sert lui-même l'interface, donc même origine ;
 * - dans l'app native (phase 7), l'URL HTTPS complète du VPS.
 */
import PocketBase from 'pocketbase';
import { PUBLIC_PB_URL } from '$app/env/public';

/** Vide = même origine que la page (PocketBase sert l'interface depuis pb_public). */
export const pbUrl: string = PUBLIC_PB_URL || '/';

export const pb = new PocketBase(pbUrl);

// Une même requête lancée deux fois (ex. double rendu) ne doit pas annuler la première.
pb.autoCancellation(false);

export type ServerStatus =
	{ state: 'ok'; url: string } | { state: 'unreachable'; url: string; error: string };

/** Vérifie que le serveur PocketBase répond (route publique /api/health). */
export async function checkServer(): Promise<ServerStatus> {
	const url = pb.baseURL || window.location.origin;
	try {
		await pb.health.check({ requestKey: null });
		return { state: 'ok', url };
	} catch (err) {
		return {
			state: 'unreachable',
			url,
			error: err instanceof Error ? err.message : String(err)
		};
	}
}
