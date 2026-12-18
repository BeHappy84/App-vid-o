// Contrôle qualité image par image des clips : groupe « base » (voir library-qc.ts).
import { EXERCISE_CLIPS } from '../exercise-clips.ts';
import { describeLibraryQc } from './library-qc.test-helper.ts';

describeLibraryQc('base', EXERCISE_CLIPS.slice(0, 15));
