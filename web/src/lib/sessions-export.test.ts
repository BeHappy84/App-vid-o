import { describe, expect, it } from 'vitest';
import { toPbDate } from './dates.ts';
import { localDateAndTime, SESSION_CSV_HEADERS, sessionsCsv } from './sessions-export.ts';
import type { Exercise, ProgramItem, Session, SessionItem } from './types.ts';

const ex = (title: string) => ({ title }) as Exercise;
const item = (id: string, title: string, extra: Partial<ProgramItem> = {}) =>
	({ id, sets: 3, side: 'sans_objet', expand: { exercise: ex(title) }, ...extra }) as ProgramItem;
const session = (id: string, at: Date, extra: Partial<Session> = {}) =>
	({
		id,
		performed_at: toPbDate(at),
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

describe('export CSV des séances', () => {
	// Dates construites en heure locale : le test passe quel que soit le fuseau de la machine.
	const monday = new Date(2026, 11, 7, 18, 30);
	const wednesday = new Date(2026, 11, 9, 8, 5);
	const items = [
		item('i1', 'Pont fessier'),
		item('i2', 'Fente avant', { side: 'gauche', sets: 2 })
	];

	it('date et heure locales, lisibles et triables', () => {
		expect(localDateAndTime(wednesday)).toEqual(['2026-12-09', '08:05']);
	});

	it('une ligne par exercice, séances de la plus ancienne à la plus récente', () => {
		const csv = sessionsCsv(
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
		expect(header).toBe(SESSION_CSV_HEADERS.join(';'));
		expect(rows).toEqual([
			'2026-12-07;18:30;Pont fessier;;oui;3;3;1;2;3;Adapté;',
			// Dans une séance, les exercices suivent l'ordre du programme.
			'2026-12-09;08:05;Pont fessier;;oui;3;3;1;2;3;Difficile;genou raide',
			'2026-12-09;08:05;Fente avant;Côté gauche;non;1;2;5;2;3;Difficile;genou raide'
		]);
	});

	it('ne perd ni une séance sans détail ni un exercice retiré du programme', () => {
		const csv = sessionsCsv(
			[session('s1', monday, { feeling: '' }), session('s2', wednesday)],
			[done('s2', 'supprime')],
			items
		);
		const rows = lines(csv).slice(1);
		expect(rows[0]).toBe('2026-12-07;18:30;;;;;;;2;3;;');
		expect(rows[1]).toContain('Exercice retiré du programme');
	});

	it('sans séance : seulement les en-têtes', () => {
		expect(lines(sessionsCsv([], [], items))).toHaveLength(1);
	});
});
