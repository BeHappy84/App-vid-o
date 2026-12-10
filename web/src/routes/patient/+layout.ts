import { requireRole } from '#lib/auth.svelte.ts';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ url }) => ({ user: await requireRole('patient', url) });
