// Contrôle qualité image par image des clips : groupe « rachis » (voir library-qc.ts).
import { SPINE_CLIPS } from '../clips/spine.ts';
import { describeLibraryQc } from './library-qc.test-helper.ts';

describeLibraryQc('rachis', SPINE_CLIPS);
