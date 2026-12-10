import { pb } from '#lib/pocketbase.ts';
import type { Patient } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => ({
	patient: await pb.collection('patients').getOne<Patient>(params.id)
});
