/**
 * État de connexion, partagé par toute l'app.
 *
 * Le SDK PocketBase garde le jeton dans `pb.authStore`, persisté dans localStorage. Ça marche
 * aussi dans l'app native : la webview Capacitor a son propre localStorage. Ici, on en fait un
 * état réactif Svelte (`$state`) : quand on se connecte ou se déconnecte, l'interface se met à
 * jour toute seule.
 */
import { redirect } from '@sveltejs/kit';
import { ClientResponseError } from 'pocketbase';
import { pb } from './pocketbase.ts';
import type { Role, User } from './types.ts';
import { reminderSync } from './reminder-sync.ts';

function currentUser(): User | null {
	const record = pb.authStore.record;
	return record && record.collectionName === 'users' ? (record as User) : null;
}

class AuthState {
	user = $state<User | null>(currentUser());

	constructor() {
		pb.authStore.onChange(() => {
			this.user = currentUser();
		});
	}

	async login(email: string, password: string): Promise<User> {
		const { record } = await pb.collection('users').authWithPassword<User>(email, password);
		return record;
	}

	logout(): void {
		pb.authStore.clear();
		// Plus aucun rappel de séance sur ce téléphone (il peut changer de main).
		void reminderSync.clear();
	}
}

export const auth = new AuthState();

/** Page d'accueil selon le rôle. */
export function homeFor(role: Role | undefined): string {
	return role === 'kine' ? '/kine' : role === 'patient' ? '/patient' : '/login';
}

/** N'accepte qu'une adresse interne à l'app (évite les redirections vers un site externe). */
export function safeRedirect(target: string | null): string | null {
	return target && target.startsWith('/') && !target.startsWith('//') ? target : null;
}

/**
 * Vérifie une fois par lancement de l'app, auprès du serveur, que le jeton est toujours valide et
 * que le rôle n'a pas changé. Si le serveur est injoignable, on garde la session locale :
 * la page affichera ensuite sa propre erreur de chargement.
 */
let refreshed: Promise<void> | null = null;
function refreshOnce(): Promise<void> {
	refreshed ??= pb
		.collection('users')
		.authRefresh()
		.then(
			() => undefined,
			(err: unknown) => {
				if (err instanceof ClientResponseError && err.status !== 0) pb.authStore.clear();
				refreshed = null; // on retentera au prochain chargement
			}
		);
	return refreshed;
}

/**
 * Garde de route, à appeler dans le `load` d'un +layout.ts : exige une connexion avec le bon rôle,
 * sinon redirige vers la connexion (ou vers l'espace qui correspond au rôle).
 */
export async function requireRole(role: Role, url: URL): Promise<User> {
	const toLogin = () =>
		redirect(307, `/login?redirect=${encodeURIComponent(url.pathname + url.search)}`);
	if (!pb.authStore.isValid) toLogin();
	await refreshOnce();
	const user = currentUser();
	if (!user || !pb.authStore.isValid) toLogin();
	if (user!.role !== role) redirect(307, homeFor(user!.role));
	return user!;
}
