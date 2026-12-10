/**
 * Activation d'un compte patient avec le code d'invitation (routes de
 * pb/pb_hooks/patient_accounts.pb.js). Aucun e-mail : le patient choisit un identifiant.
 */
import { normalizeCode } from './activation-rules.ts';
import { pb } from './pocketbase.ts';
import type { User } from './types.ts';

export interface CodeInfo {
	firstName: string;
	/** Le patient a déjà un compte : le code sert à choisir un nouveau mot de passe. */
	hasAccount: boolean;
	username: string;
}

export function checkCode(code: string): Promise<CodeInfo> {
	return pb.send<CodeInfo>('/api/kinesuivi/invitation/check', {
		method: 'POST',
		body: { code: normalizeCode(code) }
	});
}

/** Crée le compte (ou change le mot de passe) puis connecte le patient. */
export async function activate(input: {
	code: string;
	username: string;
	password: string;
	passwordConfirm: string;
}): Promise<User> {
	const res = await pb.send<{ token: string; record: User }>('/api/kinesuivi/invitation/activate', {
		method: 'POST',
		body: {
			...input,
			code: normalizeCode(input.code),
			username: input.username.trim().toLowerCase()
		}
	});
	pb.authStore.save(res.token, res.record);
	return res.record;
}
