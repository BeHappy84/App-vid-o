// Contrôle qualité image par image des clips : groupe « membre-superieur » (voir library-qc.ts).
import { UPPER_LIMB_CLIPS } from '../clips/upper-limb.ts';
import { describeLibraryQc } from './library-qc.test-helper.ts';

describeLibraryQc('membre-superieur', UPPER_LIMB_CLIPS);
