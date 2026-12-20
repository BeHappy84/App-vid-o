/**
 * Export CSV pour le kiné (tâche A2) — logique pure, testée (csv-export.test.ts), sans dépendance.
 *
 * Format choisi pour Excel en français : séparateur « ; », virgule décimale, fin de ligne CRLF,
 * BOM UTF-8 en tête (sinon Excel lit les accents de travers). Les dates sont écrites en heure de
 * Paris, quel que soit le fuseau de l'ordinateur du kiné.
 *
 * Sécurité : une cellule de texte qui commence par = + - @ (ou tabulation / retour) serait prise
 * pour une formule par le tableur (« injection CSV », OWASP) : on la préfixe d'une apostrophe.
 */
import { parseEffort, sessionLoad } from './effort.ts';
import { AID_LABELS, ASSESSMENT_TESTS, formatDay, seriesByTest } from './assessments.ts';
import type { Assessment, Program, Session, SessionItem } from './types.ts';

export type Cell = string | number | null;

const BOM = '\uFEFF';
const SEP = ';';
const EOL = '\r\n';
const TZ = 'Europe/Paris';

/** Une cellule de texte, protégée et entre guillemets si besoin. */
export function textCell(value: string): string {
	let v = value.replace(/\r\n?/g, '\n');
	if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
	return /[;"\n]|^\s|\s$/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** Une cellule quelconque : nombres avec virgule décimale, vide pour null. */
export function cell(value: Cell): string {
	if (value === null) return '';
	if (typeof value === 'number') {
		return Number.isFinite(value) ? String(value).replace('.', ',') : '';
	}
	return textCell(value);
}

/** Fichier CSV complet (BOM + lignes). */
export function toCsv(rows: readonly (readonly Cell[])[]): string {
	return BOM + rows.map((row) => row.map(cell).join(SEP)).join(EOL) + EOL;
}

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
	timeZone: TZ,
	day: '2-digit',
	month: '2-digit',
	year: 'numeric'
});
const timeFormat = new Intl.DateTimeFormat('fr-FR', {
	timeZone: TZ,
	hour: '2-digit',
	minute: '2-digit'
});

/** Date PocketBase (UTC) → « JJ/MM/AAAA » et « HH:MM » à Paris. */
export function parisDateTime(pbDate: string): { date: string; time: string } | null {
	if (!pbDate) return null;
	const d = new Date(pbDate.replace(' ', 'T'));
	if (Number.isNaN(d.getTime())) return null;
	return { date: dateFormat.format(d), time: timeFormat.format(d) };
}

const FEELINGS: Record<string, string> = {
	facile: 'Facile',
	adapte: 'Adapté',
	difficile: 'Difficile'
};

/** Séances du patient (toutes, tous programmes), de la plus ancienne à la plus récente. */
export function sessionsCsv(
	sessions: readonly Session[],
	sessionItems: readonly Pick<SessionItem, 'session' | 'done' | 'pain'>[],
	programs: readonly Pick<Program, 'id' | 'title'>[]
): string {
	const titles = new Map(programs.map((p) => [p.id, p.title]));
	const header: Cell[] = [
		'Date',
		'Heure',
		'Programme',
		'Douleur avant (/10)',
		'Douleur après (/10)',
		'Douleur max. pendant (/10)',
		'Effort ressenti (CR10)',
		'Durée (min)',
		'Charge (UA)',
		'FC de fin (/min)',
		'Essoufflement (/10)',
		'Saturation (%)',
		'Ressenti',
		'Exercices faits',
		'Exercices proposés',
		'Commentaire'
	];
	const rows = [...sessions]
		.sort((a, b) => (a.performed_at < b.performed_at ? -1 : 1))
		.map((s): Cell[] => {
			const when = parisDateTime(s.performed_at);
			const items = sessionItems.filter((i) => i.session === s.id);
			const effort = parseEffort(s.effort_rpe);
			const duration = s.duration_minutes > 0 ? s.duration_minutes : null;
			return [
				when?.date ?? '',
				when?.time ?? '',
				titles.get(s.program) ?? '',
				s.pain_before,
				s.pain_after,
				items.length ? Math.max(...items.map((i) => i.pain)) : null,
				effort,
				duration,
				sessionLoad(effort, s.duration_minutes ?? 0),
				(s.heart_rate ?? 0) > 0 ? s.heart_rate : null,
				parseEffort(s.dyspnea),
				(s.spo2 ?? 0) > 0 ? s.spo2 : null,
				s.feeling ? FEELINGS[s.feeling] : '',
				items.filter((i) => i.done).length,
				items.length,
				s.comment
			];
		});
	return toCsv([header, ...rows]);
}

export interface WeekRow {
	/** Lundi de la semaine. */
	start: Date;
	count: number;
	target: number;
}

/** Assiduité par semaine d'un programme (séances faites / prévues). */
export function weeklyCsv(programTitle: string, weeks: readonly WeekRow[]): string {
	const header: Cell[] = [
		'Programme',
		'Semaine du',
		'Séances faites',
		'Séances prévues',
		'Assiduité (%)'
	];
	const rows = weeks.map((w): Cell[] => [
		programTitle,
		dateFormat.format(w.start),
		w.count,
		w.target,
		w.target > 0 ? Math.round(Math.min(1, w.count / w.target) * 100) : null
	]);
	return toCsv([header, ...rows]);
}

/**
 * Mesures de suivi (A8) : une ligne par mesure, rangées par test puis par date. FC et effort
 * non mesurés (0) restent vides : un 0 serait lu comme une vraie valeur. Conditions de passation
 * (tests de terrain, 20/12) : une colonne chacune, vide si non notée.
 */
export function assessmentsCsv(list: readonly Assessment[]): string {
	const header: Cell[] = [
		'Test',
		'Date',
		'Résultat',
		'Unité',
		'FC en fin de test (bpm)',
		'Effort en fin de test (/10)',
		'Aide technique',
		'Arrêts',
		'Couloir (m)',
		'Oxygène (l/min)',
		'SpO2 en fin de test (%)',
		'Essoufflement en fin de test (/10)',
		'Remarques'
	];
	const rows = seriesByTest(list).flatMap((s) =>
		s.points.map((a): Cell[] => [
			ASSESSMENT_TESTS[a.test].label,
			formatDay(a.day),
			a.value,
			ASSESSMENT_TESTS[a.test].unitLong,
			a.heart_rate > 0 ? a.heart_rate : null,
			a.effort > 0 ? a.effort : null,
			a.aid ? AID_LABELS[a.aid] : null,
			a.stops ? Number(a.stops) : null,
			a.track_m > 0 ? a.track_m : null,
			// Oxygène : 0 = sans oxygène pour la marche de 6 min ; vide pour les autres tests.
			a.test === 'marche_6min' ? (a.oxygen_lpm ?? 0) : null,
			a.spo2 > 0 ? a.spo2 : null,
			a.dyspnea ? Number(a.dyspnea) : null,
			a.note
		])
	);
	return toCsv([header, ...rows]);
}

/** « kinesuivi_martin-leo_seances_2026-12-17.csv » (sans accents ni espaces). */
export function csvFileName(patientName: string, kind: string, now: Date): string {
	const slug = patientName
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	const parts = new Intl.DateTimeFormat('fr-CA', { timeZone: TZ }).format(now); // AAAA-MM-JJ
	return `kinesuivi_${slug || 'patient'}_${kind}_${parts}.csv`;
}
