// Contrôle qualité image par image des clips : groupe « global » (voir library-qc.ts).
import { GLOBAL_CLIPS } from '../clips/global.ts';
import { describeLibraryQc } from './library-qc.test-helper.ts';

describeLibraryQc('global', GLOBAL_CLIPS);
