/**
 * Page de relecture des programmes modèles : docs/relecture/modeles.html (texte seul, aucun
 * serveur requis). À relancer quand un modèle change.
 * Lancement : cd web && node scripts/make-templates-review.mjs
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { EXERCISE_LIBRARY } from '../../scripts/exercise-library.js';
import { PROGRAM_TEMPLATES, TEMPLATE_FREQUENCY } from '../../scripts/program-templates/index.js';
import { buildTemplatesPage } from '../src/lib/review-sheet.ts';

const out = resolve(import.meta.dirname, '../../docs/relecture/modeles.html');
const titles = new Map(EXERCISE_LIBRARY.map((e) => [e.slug, e.title]));
const frequency = new Map(TEMPLATE_FREQUENCY.map((f) => [f.slug, f.frequency]));
const today = new Date().toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
writeFileSync(out, buildTemplatesPage(PROGRAM_TEMPLATES, titles, frequency, today));
console.log(`écrit ${out} (${PROGRAM_TEMPLATES.length} modèles)`);
