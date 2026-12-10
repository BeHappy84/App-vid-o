/**
 * Dates : PocketBase stocke tout en UTC, au format « AAAA-MM-JJ HH:MM:SS.mmmZ ».
 *
 * Deux sortes de dates dans l'app :
 * - les instants (séances, notes…) → affichés à l'heure locale ;
 * - les « jours » (début/fin de programme, saisis avec <input type="date">) → stockés à minuit
 *   UTC et relus en UTC, pour qu'un « 3 mars » reste le 3 mars quel que soit le fuseau horaire.
 */
import type { PbDate } from './types.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Convertit une date PocketBase en Date JS (null si vide ou invalide). */
export function parsePbDate(value: PbDate | null | undefined): Date | null {
	if (!value) return null;
	const d = new Date(value.replace(' ', 'T'));
	return Number.isNaN(d.getTime()) ? null : d;
}

/** Instant JS → format PocketBase. */
export function toPbDate(date: Date): PbDate {
	return date.toISOString().replace('T', ' ');
}

/** « AAAA-MM-JJ » (valeur d'un <input type="date">) → date PocketBase à minuit UTC. */
export function dayToPb(day: string): PbDate {
	return day ? `${day} 00:00:00.000Z` : '';
}

/** Date PocketBase → « AAAA-MM-JJ » pour un <input type="date"> (lecture en UTC). */
export function pbToDay(value: PbDate): string {
	return value ? value.slice(0, 10) : '';
}

/** Aujourd'hui (fuseau local) au format « AAAA-MM-JJ ». */
export function todayDay(now: Date = new Date()): string {
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, '0');
	const d = String(now.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
	return new Date(date.getTime() + days * DAY_MS);
}

/** Nombre de jours entiers écoulés entre deux instants (≥ 0). */
export function daysBetween(from: Date, to: Date): number {
	return Math.max(0, Math.floor((to.getTime() - from.getTime()) / DAY_MS));
}

const dateFmt = new Intl.DateTimeFormat('fr-FR', {
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});
const shortFmt = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit' });
const dateTimeFmt = new Intl.DateTimeFormat('fr-FR', {
	day: 'numeric',
	month: 'short',
	hour: '2-digit',
	minute: '2-digit'
});
const dayFmtUtc = new Intl.DateTimeFormat('fr-FR', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
	timeZone: 'UTC'
});

/** « 10 décembre 2026 » (instant, heure locale). */
export function formatDate(value: PbDate | Date): string {
	const d = value instanceof Date ? value : parsePbDate(value);
	return d ? dateFmt.format(d) : '—';
}

/** « 10/12 » (instant, heure locale). */
export function formatShortDate(value: PbDate | Date): string {
	const d = value instanceof Date ? value : parsePbDate(value);
	return d ? shortFmt.format(d) : '—';
}

/** « 10 déc., 18:30 » (instant, heure locale). */
export function formatDateTime(value: PbDate | Date): string {
	const d = value instanceof Date ? value : parsePbDate(value);
	return d ? dateTimeFmt.format(d) : '—';
}

/** « 3 mars 2026 » pour une date-jour (début/fin de programme), lue en UTC. */
export function formatDay(value: PbDate): string {
	const d = parsePbDate(value);
	return d ? dayFmtUtc.format(d) : '—';
}

/** « aujourd'hui », « hier », « il y a 5 jours ». */
export function formatRelativeDays(value: PbDate, now: Date = new Date()): string {
	const d = parsePbDate(value);
	if (!d) return '—';
	const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
	const days = Math.round((startOfDay(now) - startOfDay(d)) / DAY_MS);
	if (days <= 0) return "aujourd'hui";
	if (days === 1) return 'hier';
	return `il y a ${days} jours`;
}
