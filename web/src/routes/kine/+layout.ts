import { requireRole } from '#lib/auth.svelte.ts';
import type { LayoutLoad } from './$types';

// Toutes les pages /kine/* exigent un compte kiné.
export const load: LayoutLoad = async ({ url }) => ({ user: await requireRole('kine', url) });
