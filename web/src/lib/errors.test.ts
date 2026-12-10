import { ClientResponseError } from 'pocketbase';
import { describe, expect, it } from 'vitest';
import { toBatchError, toFormError } from './errors.ts';

const pbError = (status: number, data: Record<string, unknown> = {}) =>
	new ClientResponseError({ status, response: { status, message: 'x', data } });

describe('traduction des erreurs', () => {
	it('traduit les erreurs de validation par champ', () => {
		const e = toFormError(
			pbError(400, {
				first_name: { code: 'validation_required', message: 'Cannot be blank.' },
				slug: { code: 'validation_not_unique', message: 'Value must be unique.' }
			})
		);
		expect(e.message).toBe('Certains champs sont à corriger.');
		expect(e.fields.first_name).toBe('Champ obligatoire.');
		expect(e.fields.slug).toMatch(/déjà pris/);
	});

	it('explique le refus du « second programme actif »', () => {
		const e = toFormError(
			pbError(400, { patient: { code: 'validation_not_unique', message: '' } })
		);
		expect(e.fields.patient).toBe('Ce patient a déjà un programme actif.');
	});

	it('gère serveur injoignable, accès refusé et introuvable', () => {
		expect(toFormError(pbError(0)).message).toMatch(/injoignable/);
		expect(toFormError(pbError(403)).message).toBe('Action non autorisée.');
		expect(toFormError(pbError(404)).message).toMatch(/introuvable/);
	});

	it('accepte une erreur quelconque', () => {
		expect(toFormError(new Error('boum')).message).toBe('boum');
	});
});

describe('erreurs de transaction (batch)', () => {
	it('retrouve l’opération fautive et traduit son erreur', () => {
		const err = new ClientResponseError({
			status: 400,
			response: {
				message: 'Batch transaction failed.',
				data: {
					requests: {
						'1': {
							code: 'batch_request_failed',
							response: {
								status: 400,
								message: 'Failed to create record.',
								data: { sets: { code: 'validation_required', message: 'Cannot be blank.' } }
							}
						}
					}
				}
			}
		});
		const result = toBatchError(err);
		expect(result?.index).toBe(1);
		expect(result?.error.fields.sets).toBe('Champ obligatoire.');
	});

	it('renvoie null pour une erreur ordinaire', () => {
		expect(toBatchError(pbError(400))).toBeNull();
	});
});
