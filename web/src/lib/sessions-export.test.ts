import { describe, expect, it } from 'vitest';
import { SESSION_DETAIL_CSV_HEADERS, sessionDetailCsv } from './sessions-export.ts';
import type { Exercise, ProgramItem, Session, SessionItem } from './types.ts';

const ex = (title: string) => ({ title }) as Exercise;
const item = (id: string, title: string, extra: Partial<ProgramItem> = {}) =>
	({ id, sets: 3, side: 'sans_objet', expand: { exercise: ex(title) }, ...extra }) as ProgramItem;
const session = (id: string, performedAt: string, extra: Partial<Session> = {}) =>
	({
		id,
		performed_at: performedAt,
		pain_before: 2,
		pain_after: 3,
		feeling: 'adapte',
		comment: '',
		...extra
	}) as Session;
const done = (sessionId: string, itemId: string, extra: Partial<SessionItem> = {}) =>
	({
		session: sessionId,
		program_item: itemId,
		done: true,
		sets_done: 3,
		pain: 1,
		...extra
	}) as SessionItem;

/** Lignes sans le BOM ni la ligne vide finale. */
const lines = (csv: string) => csv.replace(/^﻿/, '').trimEnd().split('\r\n');

describe('export CSV détaillé par exercice', () => {
	// Dates PocketBase (UTC) : 17 h 30 UTC = 18 h 30 à Paris en décembre (heure d'hiver).
	const monday = '2026-12-07 17:30:00.000Z';
	const wednesday = '2026-12-09 07:05:00.000Z';
	const items = [
		item('i1', 'Pont fessier'),
		item('i2', 'Fente avant', { side: 'gauche', sets: 2 })
	];

	it('une ligne par exercice, séances de la plus ancienne à la plus récente, heure de Paris', () => {
		const csv = sessionDetailCsv(
			[
				session('s2', wednesday, { feeling: 'difficile', comment: 'genou raide' }),
				session('s1', monday)
			],
			[
				done('s2', 'i2', { done: false, sets_done: 1, pain: 5 }),
				done('s2', 'i1'),
				done('s1', 'i1')
			],
			items
		);
		const [header, ...rows] = lines(csv);
		expect(header).toBe(SESSION_DETAIL_CSV_HEADERS.join(';'));
		expect(rows).toEqual([
			'07/12/2026;18:30;Pont fessier;;oui;3;3;1;2;3;Adapté;',
			// Dans une séance, les exercices suivent l'ordre du programme.
			'09/12/2026;08:05;Pont fessier;;oui;3;3;1;2;3;Difficile;genou raide',
			'09/12/2026;08:05;Fente avant;Côté gauche;non;1;2;5;2;3;Difficile;genou raide'
		]);
	});

	it('ne perd ni une séance sans détail ni un exercice retiré du programme', () => {
		const csv = sessionDetailCsv(
			[session('s1', monday, { feeling: '' }), session('s2', wednesday)],
			[done('s2', 'supprime')],
			items
		);
		const rows = lines(csv).slice(1);
		expect(rows[0]).toBe('07/12/2026;18:30;;;;;;;2;3;;');
		expect(rows[1]).toContain('Exercice retiré du programme');
	});

	it('un commentaire qui ressemble à une formule reste du texte', () => {
		const csv = sessionDetailCsv(
			[session('s1', monday, { comment: '=1+1' })],
			[done('s1', 'i1')],
			items
		);
		expect(lines(csv)[1].endsWith(";'=1+1")).toBe(true);
	});

	it('fractionné (D16) : exercice marqué, intervalles faits et prescrits', () => {
		const velo = item('v', 'Vélo d’appartement', { sets: 6, work_seconds: 120 });
		const csv = sessionDetailCsv(
			[session('s1', '2026-12-07 17:30:00.000Z')],
			[done('s1', 'v', { sets_done: 4 })],
			[velo]
		);
		expect(lines(csv)[1]).toContain(';Vélo d’appartement (fractionné);;oui;4;6;');
		expect(SESSION_DETAIL_CSV_HEADERS).toContain('Séries (ou intervalles) faites');
	});

	it('sans séance : seulement les en-têtes', () => {
		expect(lines(sessionDetailCsv([], [], items))).toHaveLength(1);
	});
});
