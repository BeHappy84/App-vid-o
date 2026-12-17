// L'ordinateur du kiné peut être réglé sur un autre fuseau : l'export doit rester en heure de Paris.
process.env.TZ = 'America/New_York';

import { describe, expect, it } from 'vitest';
import {
	cell,
	csvFileName,
	parisDateTime,
	sessionsCsv,
	textCell,
	toCsv,
	weeklyCsv
} from './csv-export.ts';
import type { Session } from './types.ts';

describe('cellules', () => {
	it('texte simple tel quel ; séparateur, guillemets et retours à la ligne entre guillemets', () => {
		expect(textCell('Genou droit')).toBe('Genou droit');
		expect(textCell('a;b')).toBe('"a;b"');
		expect(textCell('il dit "aïe"')).toBe('"il dit ""aïe"""');
		expect(textCell('ligne 1\r\nligne 2')).toBe('"ligne 1\nligne 2"');
		expect(textCell(' espace')).toBe('" espace"');
	});

	it('protège contre les formules (injection CSV)', () => {
		expect(textCell('=1+1')).toBe("'=1+1");
		expect(textCell('+33 6')).toBe("'+33 6");
		expect(textCell('-2')).toBe("'-2");
		expect(textCell('@SOMME(A1)')).toBe("'@SOMME(A1)");
	});

	it('nombres à la française, vide pour null', () => {
		expect(cell(2.5)).toBe('2,5');
		expect(cell(0)).toBe('0');
		expect(cell(null)).toBe('');
		expect(cell(Number.NaN)).toBe('');
	});

	it('BOM UTF-8, « ; » et CRLF', () => {
		const csv = toCsv([
			['a', 1],
			['b', null]
		]);
		expect(csv).toBe('\uFEFFa;1\r\nb;\r\n');
	});
});

describe('dates en heure de Paris', () => {
	it('quel que soit le fuseau de l’ordinateur (ici New York)', () => {
		// 22 h 30 UTC le 6 décembre = 23 h 30 à Paris (hiver).
		expect(parisDateTime('2026-12-06 22:30:00.000Z')).toEqual({
			date: '06/12/2026',
			time: '23:30'
		});
		// 23 h 30 UTC = 0 h 30 le lendemain à Paris.
		expect(parisDateTime('2026-12-06 23:30:00.000Z')).toEqual({
			date: '07/12/2026',
			time: '00:30'
		});
		// Heure d'été : UTC+2.
		expect(parisDateTime('2026-07-01 10:00:00.000Z')?.time).toBe('12:00');
		expect(parisDateTime('')).toBeNull();
	});

	it('nom de fichier sans accents, date de Paris', () => {
		expect(csvFileName('Léo Martin', 'seances', new Date('2026-12-17T23:30:00Z'))).toBe(
			'kinesuivi_leo-martin_seances_2026-12-18.csv'
		);
	});
});

describe('séances du patient', () => {
	const session = (over: Partial<Session>) =>
		({
			id: 's1',
			program: 'p1',
			performed_at: '2026-12-10 17:00:00.000Z',
			pain_before: 2,
			pain_after: 3,
			feeling: 'adapte',
			comment: '',
			effort_rpe: '5',
			duration_minutes: 30,
			...over
		}) as Session;

	it('une ligne par séance, dans l’ordre chronologique, avec effort et charge', () => {
		const csv = sessionsCsv(
			[
				session({ id: 's2', performed_at: '2026-12-12 17:00:00.000Z', comment: '=piège' }),
				session({ effort_rpe: '', duration_minutes: 0, feeling: '' })
			],
			[
				{ session: 's1', done: true, pain: 1 },
				{ session: 's1', done: false, pain: 4 },
				{ session: 's2', done: true, pain: 0 }
			],
			[{ id: 'p1', title: 'Genou ; phase 2' }]
		);
		const lines = csv.slice(1).split('\r\n');
		expect(lines[0].split(';')).toHaveLength(13);
		expect(lines[1]).toBe('10/12/2026;18:00;"Genou ; phase 2";2;3;4;;;;;1;2;');
		expect(lines[2]).toBe('12/12/2026;18:00;"Genou ; phase 2";2;3;0;5;30;150;Adapté;1;1;\'=piège');
		expect(lines[3]).toBe('');
	});
});

describe('assiduité par semaine', () => {
	it('séances faites / prévues, plafonnée à 100 %', () => {
		const csv = weeklyCsv('Genou', [
			{ start: new Date(2026, 11, 7), count: 2, target: 3 },
			{ start: new Date(2026, 11, 14), count: 4, target: 3 }
		]);
		const lines = csv.slice(1).split('\r\n');
		expect(lines[0]).toBe('Programme;Semaine du;Séances faites;Séances prévues;Assiduité (%)');
		expect(lines[1]).toBe('Genou;07/12/2026;2;3;67');
		expect(lines[2]).toBe('Genou;14/12/2026;4;3;100');
	});
});
