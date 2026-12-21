/**
 * Carte « dernière séance » de la fiche patient (idée 6, 21/12/2026).
 *
 * Le kiné, en début de séance au cabinet, lit en quelques secondes ce que le patient a
 * déclaré la dernière fois. Logique pure : elle REPREND les valeurs saisies, sans les
 * interpréter. Le seul repère ajouté est celui que l'historique montre déjà : douleur
 * d'après au niveau du seuil fixé par le kiné, ou au-dessus.
 */
import { formatEndMeasures } from './breathing.ts';
import { formatEffortDuration } from './effort.ts';
import { FEELING_LABELS } from './labels.ts';
import type { Program, Session, SessionItem } from './types.ts';

export interface LastSessionLine {
	/** Intitulé court (« Douleur », « Effort · durée »…). */
	label: string;
	/** Valeur telle que saisie, mise en mots. */
	value: string;
	/** Repère textuel (jamais porté par la seule couleur), ex. « au seuil fixé ou au-dessus ». */
	flag?: string;
}

export interface LastSessionSummary {
	session: Session;
	/** Lignes à afficher, dans l'ordre ; les valeurs non renseignées sont omises. */
	lines: LastSessionLine[];
	/** Titre du programme de la séance s'il n'est plus le programme actif. */
	otherProgramTitle: string | null;
}

/** Séance la plus récente (par `performed_at`), quel que soit l'ordre reçu. */
export function latestSession(sessions: readonly Session[]): Session | null {
	let latest: Session | null = null;
	for (const s of sessions) {
		if (!s.performed_at) continue;
		if (!latest || s.performed_at > latest.performed_at) latest = s;
	}
	return latest;
}

function itemTitle(item: SessionItem): string {
	return item.expand?.program_item?.expand?.exercise?.title ?? 'Exercice';
}

/**
 * Résumé de la dernière séance. `program` = programme ACTIF du patient (son seuil de douleur
 * sert de repère, comme dans l'historique), `programs` = tous ses programmes (pour nommer un
 * ancien programme).
 */
export function lastSessionSummary(
	sessions: readonly Session[],
	sessionItems: readonly SessionItem[],
	program: Pick<Program, 'id' | 'pain_threshold'> | null,
	programs: readonly Pick<Program, 'id' | 'title'>[] = []
): LastSessionSummary | null {
	const session = latestSession(sessions);
	if (!session) return null;
	const lines: LastSessionLine[] = [];

	const pain: LastSessionLine = {
		label: 'Douleur',
		value: `${session.pain_before}/10 avant → ${session.pain_after}/10 après`
	};
	if (program && session.pain_after >= program.pain_threshold) {
		pain.flag = `au seuil fixé (${program.pain_threshold}/10) ou au-dessus`;
	}
	lines.push(pain);

	const effort = formatEffortDuration(session);
	if (effort !== '—') lines.push({ label: 'Effort · durée', value: effort });

	const measures = formatEndMeasures(session);
	if (measures) lines.push({ label: 'Mesures de fin', value: measures });

	if (session.feeling) lines.push({ label: 'Ressenti', value: FEELING_LABELS[session.feeling] });

	const items = sessionItems
		.filter((si) => si.session === session.id)
		.sort((a, b) => (a.expand?.program_item?.order ?? 0) - (b.expand?.program_item?.order ?? 0));
	if (items.length > 0) {
		const notDone = items.filter((i) => !i.done).map(itemTitle);
		lines.push({
			label: 'Exercices faits',
			value:
				`${items.length - notDone.length} sur ${items.length}` +
				(notDone.length ? ` — pas faits : ${notDone.join(', ')}` : '')
		});
		const painful = items.filter((i) => i.pain > 0);
		if (painful.length) {
			lines.push({
				label: 'Douleur pendant',
				value: painful.map((i) => `${itemTitle(i)} ${i.pain}/10`).join(', ')
			});
		}
	}

	const comment = session.comment.trim();
	if (comment) lines.push({ label: 'Remarque du patient', value: `« ${comment} »` });

	const otherProgramTitle =
		session.program && session.program !== program?.id
			? (programs.find((p) => p.id === session.program)?.title ?? 'un ancien programme')
			: null;

	return { session, lines, otherProgramTitle };
}
