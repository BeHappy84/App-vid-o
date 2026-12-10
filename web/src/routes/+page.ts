import { redirect } from '@sveltejs/kit';
import { homeFor } from '#lib/auth.svelte.ts';
import { pb } from '#lib/pocketbase.ts';
import type { PageLoad } from './$types';

// L'accueil redirige vers l'espace qui correspond au compte connecté, sinon vers la connexion.
export const load: PageLoad = () => {
	const record = pb.authStore.record;
	redirect(307, pb.authStore.isValid && record ? homeFor(record.role) : '/login');
};
