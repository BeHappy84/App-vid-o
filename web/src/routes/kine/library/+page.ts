import { pb } from '#lib/pocketbase.ts';
import type { Exercise } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => ({
	exercises: await pb.collection('exercises').getFullList<Exercise>({ sort: 'title' })
});
