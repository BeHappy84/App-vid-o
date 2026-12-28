import { pb } from '#lib/pocketbase.ts';
import type { PatientRoutine } from '#lib/types.ts';
import type { PageLoad } from './$types';

// Une routine d'étirement que le kiné a rendue disponible (D17), avec ses fiches en une seule
// requête. Le serveur refuse une routine qui n'est pas celle du patient connecté.
export const load: PageLoad = async ({ params }) => ({
	routine: await pb
		.collection('patient_routines')
		.getOne<PatientRoutine>(params.id, { expand: 'exercises' })
});
