// Contrôle qualité image par image des clips : groupe « membre-inferieur-1 » (voir library-qc.ts).
import { LOWER_LIMB_CLIPS } from '../clips/lower-limb.ts';
import { describeLibraryQc } from './library-qc.test-helper.ts';

describeLibraryQc(
	'membre-inferieur-1',
	LOWER_LIMB_CLIPS.slice(0, Math.ceil(LOWER_LIMB_CLIPS.length / 2))
);
