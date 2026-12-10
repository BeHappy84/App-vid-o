import { pb } from '#lib/pocketbase.ts';
import type { Exercise } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => ({
	exercise: await pb
		.collection('exercises')
		.getOne<Exercise & { expand?: { easier?: Exercise; harder?: Exercise } }>(params.id, {
			expand: 'easier,harder'
		})
});
