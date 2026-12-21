<!--
	Éditeur de programme (création et modification).

	Tout se fait sur un brouillon en mémoire ; rien n'est envoyé avant « Enregistrer ».
	L'enregistrement est une seule transaction (voir program-draft.ts et batch.ts) :
	réglages du programme + exercices ajoutés, modifiés, réordonnés ou retirés.
-->
<script lang="ts">
	import { beforeNavigate, goto } from '$app/navigation';
	import Badge from './Badge.svelte';
	import ExerciseFiltersBar from './ExerciseFiltersBar.svelte';
	import ExerciseThumb from './ExerciseThumb.svelte';
	import FieldError from './FieldError.svelte';
	import FormNotice from './FormNotice.svelte';
	import { runInTransaction } from '#lib/batch.ts';
	import { dayToPb, pbToDay, todayDay } from '#lib/dates.ts';
	import { toBatchError, toFormError } from '#lib/errors.ts';
	import { EMPTY_FILTERS, filterExercises } from '#lib/exercise-filter.ts';
	import { newRecordId } from '#lib/ids.ts';
	import {
		BODY_AREA_LABELS,
		EXERCISE_STATUS_LABELS,
		EXERCISE_TYPE_LABELS,
		ITEM_STATUS_LABELS,
		SIDE_LABELS,
		toOptions
	} from '#lib/labels.ts';
	import { pb } from '#lib/pocketbase.ts';
	import {
		draftFromItem,
		hasErrors,
		newDraftItem,
		planProgramSave,
		validateDraft,
		type DraftErrors,
		SAFETY_NOTE_MAX,
		type DraftItem,
		type ProgramFields
	} from '#lib/program-draft.ts';
	import { moveItem } from '#lib/program-items.ts';
	import { planDay, stagesToCreate, type TemplateDraft } from '#lib/program-templates.ts';
	import { NOT_COPIED } from '#lib/program-copy.ts';
	import { intervalPlan, planSeconds, shortDuration } from '#lib/intervals.ts';
	import { dosageSummary } from '#lib/stages.ts';
	import type { Exercise, Patient, Program, ProgramItem, Side } from '#lib/types.ts';

	let {
		patient,
		program,
		originalItems,
		exercises,
		otherActiveProgram,
		kineId,
		template = null
	}: {
		patient: Patient;
		program: Program | null;
		originalItems: ProgramItem[];
		exercises: Exercise[];
		otherActiveProgram: Program | null;
		kineId: string;
		/** Copie d'un programme modèle choisi par le kiné (nouveau programme seulement). */
		template?: TemplateDraft | null;
	} = $props();

	const patientHref = $derived(`/kine/patients/${patient.id}`);
	const patientName = $derived(`${patient.first_name} ${patient.last_name}`);

	// ---------- Brouillon (copié une fois depuis les données chargées) ----------
	const init = (() => ({ program, originalItems, template: program ? null : template }))();
	let title = $state(init.program?.title ?? init.template?.title ?? '');
	let goal = $state(init.program?.goal ?? init.template?.goal ?? '');
	let startDay = $state(init.program ? pbToDay(init.program.start_date) : todayDay());
	let endDay = $state(init.program ? pbToDay(init.program.end_date) : '');
	// Nouveau programme : actif par défaut (c'est le cas le plus courant). Copie d'un modèle :
	// inactif par défaut, pour qu'aucun programme en cours ne soit désactivé sans geste du kiné.
	let active = $state(init.program?.active ?? !init.template);
	let sessionsPerWeek = $state(
		init.program?.sessions_per_week ?? init.template?.sessionsPerWeek ?? 3
	);
	let painThreshold = $state(init.program?.pain_threshold ?? 6);
	let autoPause = $state(init.program?.auto_pause_on_pain ?? true);
	let inactivityDays = $state(init.program?.inactivity_days_alert ?? 4);
	// 0 = pas d'alerte d'effort : champ laissé vide (aucun seuil proposé par l'app).
	let effortThreshold = $state<number | null>(init.program?.effort_threshold || null);
	// 0 = pas d'objectif d'activité : champ vide (l'app ne propose aucun chiffre).
	let activityGoal = $state<number | null>(init.program?.activity_goal_minutes || null);
	// Pause datée (B10) : vide = pas de pause ; seul le kiné la pose.
	let pauseStart = $state(init.program ? pbToDay(init.program.pause_start ?? '') : '');
	let pauseEnd = $state(init.program ? pbToDay(init.program.pause_end ?? '') : '');
	let pauseNote = $state(init.program?.pause_note ?? '');
	// Consigne de sécurité (A14) : texte du kiné, montré au début et à la fin des séances.
	let safetyNote = $state(init.program?.safety_note ?? '');
	// Fréquence cardiaque de fin (B11) : demandée seulement si le kiné le choisit ; fourchette et
	// seuil vides = non précisés (l'app ne propose aucun chiffre).
	let askHeartRate = $state(init.program?.ask_heart_rate ?? false);
	let hrTargetMin = $state<number | null>(init.program?.hr_target_min || null);
	let hrTargetMax = $state<number | null>(init.program?.hr_target_max || null);
	let hrAlert = $state<number | null>(init.program?.hr_alert || null);
	// Essoufflement et saturation (B12) : même principe, seuils vides = pas d'alerte.
	let askDyspnea = $state(init.program?.ask_dyspnea ?? false);
	let dyspneaAlert = $state<number | null>(init.program?.dyspnea_alert || null);
	let askSpo2 = $state(init.program?.ask_spo2 ?? false);
	let spo2Alert = $state<number | null>(init.program?.spo2_alert || null);
	let items = $state<DraftItem[]>(
		init.template
			? init.template.items.map((i) => ({ ...i }))
			: init.originalItems.map(draftFromItem)
	);
	// Paliers du modèle (B7) : créés avec le programme si le kiné le laisse coché ; ce sont des
	// rappels pour lui, jamais appliqués d'eux-mêmes.
	let withTemplateStages = $state(true);
	const templateStages = $derived(
		init.template
			? init.template.stages.filter((s) => items.some((i) => i.key === s.itemKey && !i.id))
			: []
	);

	let filters = $state({ ...EMPTY_FILTERS });
	let errors = $state<DraftErrors>({ program: {}, items: {} });
	let message = $state<string | null>(null);
	let saving = $state(false);
	let saved = false;

	const byId = $derived(new Map(exercises.map((e) => [e.id, e])));
	const found = $derived(filterExercises(exercises, filters));
	const willDeactivate = $derived(
		active && otherActiveProgram && otherActiveProgram.id !== program?.id
			? otherActiveProgram
			: null
	);

	/** Les champs numériques vides valent `null` côté navigateur : on les ramène à 0. */
	const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

	function currentFields(): ProgramFields {
		return {
			title,
			goal,
			start_date: dayToPb(startDay),
			end_date: dayToPb(endDay),
			active,
			sessions_per_week: num(sessionsPerWeek),
			pain_threshold: num(painThreshold),
			auto_pause_on_pain: autoPause,
			inactivity_days_alert: num(inactivityDays),
			effort_threshold: num(effortThreshold),
			activity_goal_minutes: num(activityGoal),
			// Dates vides : message effacé aussi (validatePause signale un message sans dates).
			pause_start: dayToPb(pauseStart),
			pause_end: dayToPb(pauseEnd),
			pause_note: pauseNote.trim(),
			safety_note: safetyNote.trim(),
			// Case décochée : fourchette et seuil effacés avec elle.
			ask_heart_rate: askHeartRate,
			hr_target_min: askHeartRate ? num(hrTargetMin) : 0,
			hr_target_max: askHeartRate ? num(hrTargetMax) : 0,
			hr_alert: askHeartRate ? num(hrAlert) : 0,
			ask_dyspnea: askDyspnea,
			dyspnea_alert: askDyspnea ? num(dyspneaAlert) : 0,
			ask_spo2: askSpo2,
			spo2_alert: askSpo2 ? num(spo2Alert) : 0
		};
	}

	function currentItems(): DraftItem[] {
		return items.map((i) => ({
			...i,
			sets: num(i.sets),
			reps: num(i.reps),
			hold_seconds: num(i.hold_seconds),
			rest_seconds: num(i.rest_seconds),
			work_seconds: num(i.work_seconds),
			warmup_minutes: num(i.warmup_minutes),
			cooldown_minutes: num(i.cooldown_minutes)
		}));
	}

	// ---------- Modifications non enregistrées ----------
	const snapshot = () => JSON.stringify([currentFields(), currentItems()]);
	const initialSnapshot = snapshot();
	beforeNavigate(({ cancel }) => {
		if (!saved && snapshot() !== initialSnapshot) {
			if (!confirm('Des modifications ne sont pas enregistrées. Quitter quand même ?')) cancel();
		}
	});

	// ---------- Actions sur la liste ----------
	function add(exercise: Exercise) {
		items.push(newDraftItem(exercise, `new-${newRecordId()}`));
	}

	function move(index: number, delta: -1 | 1) {
		items = moveItem(items, index, delta);
	}

	function remove(index: number) {
		items.splice(index, 1);
	}

	/** Remplace l'exercice par une variante choisie par le kiné, en gardant les réglages. */
	function swap(index: number, variantId: string) {
		const variant = byId.get(variantId);
		if (variant)
			items[index].exercise = { id: variant.id, title: variant.title, status: variant.status };
	}

	// ---------- Enregistrement ----------
	async function save(event: SubmitEvent) {
		event.preventDefault();
		message = null;
		const fields = currentFields();
		const drafts = currentItems();
		errors = validateDraft(fields, drafts);
		if (hasErrors(errors)) {
			message = 'Certains champs sont à corriger.';
			return;
		}

		const newProgramId = newRecordId();
		const ops = planProgramSave({
			program,
			newProgramId,
			patientId: patient.id,
			kineId,
			fields,
			originalItems,
			items: drafts,
			otherActiveProgramId: otherActiveProgram?.id ?? null,
			newId: newRecordId,
			newStages:
				init.template && withTemplateStages
					? stagesToCreate(
							init.template.stages,
							new Set(drafts.filter((d) => !d.id).map((d) => d.key)),
							startDay
						)
					: []
		});

		saving = true;
		try {
			await runInTransaction(ops);
			saved = true;
			await goto(patientHref);
		} catch (err) {
			const batch = toBatchError(err);
			if (batch) {
				// Retrouve l'élément concerné pour un message précis.
				const op = ops[batch.index];
				const itemKey = op && 'itemKey' in op ? op.itemKey : undefined;
				const draft = itemKey ? drafts.find((d) => d.key === itemKey) : null;
				const details = Object.values(batch.error.fields).join(' ');
				message = draft
					? `Exercice « ${draft.exercise.title} » : ${details || batch.error.message}`
					: `${batch.error.message} ${details}`.trim();
				if (op?.collection === 'programs') errors.program = batch.error.fields;
			} else {
				message = toFormError(err).message;
			}
		} finally {
			saving = false;
		}
	}

	async function deleteProgram() {
		if (!program) return;
		if (
			!confirm(
				`Supprimer le programme « ${program.title} » ?\nSes séances enregistrées seront aussi supprimées.`
			)
		)
			return;
		try {
			await pb.collection('programs').delete(program.id);
			saved = true;
			await goto(patientHref);
		} catch (err) {
			message = toFormError(err).message;
		}
	}
</script>

<p class="small"><a href={patientHref}>← {patientName}</a></p>
<div class="page-header">
	<h1>{program ? 'Modifier le programme' : 'Nouveau programme'} — {patientName}</h1>
	{#if program}
		<a class="btn btn-secondary btn-small" href="/kine/programs/{program.id}/copier">
			Copier vers un autre patient
		</a>
		<button class="btn btn-danger btn-small" type="button" onclick={deleteProgram}>
			Supprimer le programme
		</button>
	{/if}
</div>

<div class="layout">
	<form class="stack" onsubmit={save} novalidate>
		<FormNotice {message} />

		{#if init.template}
			{@const isCopy = init.template.kind === 'copie'}
			<!-- Copie d'un programme modèle ou du programme d'un patient (idée 5) : rien n'est
			     enregistré, donc rien n'arrive chez le patient, avant « Enregistrer ». -->
			<section class="card stack from-template" aria-labelledby="template-title">
				<h2 id="template-title">
					{#if isCopy}
						Copie du programme « {init.template.templateTitle} »{#if init.template.sourcePatientName}
							{' '}de {init.template.sourcePatientName}{/if}
					{:else}
						Copie du modèle « {init.template.templateTitle} »
					{/if}
				</h2>
				<p>
					Brouillon à adapter à {patientName} : rien n'est enregistré, ni envoyé au patient, tant que
					tu n'as pas cliqué sur « Enregistrer ». Le programme est créé <strong>inactif</strong> :
					coche « Programme actif » quand il est prêt.{#if !isCopy}
						Contenu du modèle à valider (relecture de Nathan).{/if}
				</p>
				{#if isCopy}
					<p class="small">
						<strong>Non copiés</strong> (réglés pour l'autre patient) : {NOT_COPIED}. Un côté gauche
						ou droit est à rechoisir ; un exercice en pause repart actif.
					</p>
				{/if}
				{#if init.template.unknown.length}
					<p class="notice notice-warn small">
						<span aria-hidden="true">⚠️</span>
						{isCopy ? 'Non copiés' : 'Exercices du modèle absents de la bibliothèque, non copiés'} :
						{init.template.unknown.join(', ')}.
					</p>
				{/if}
				{#if init.template.stopped?.length}
					<p class="small">
						Exercices arrêtés dans le programme d'origine, non copiés :
						{init.template.stopped.join(', ')}.
					</p>
				{/if}
				{#if templateStages.length}
					<label class="inline">
						<input type="checkbox" bind:checked={withTemplateStages} />
						Créer aussi les {templateStages.length} paliers prévus par le {isCopy
							? 'programme copié'
							: 'modèle'} (rappels pour toi, jamais appliqués d'eux-mêmes)
					</label>
					<ul class="small">
						{#each templateStages as s (`${s.itemKey}-${s.week}-${s.dayOffset ?? ''}`)}
							<li>
								{items.find((i) => i.key === s.itemKey)?.exercise.title} :
								{s.dayOffset !== undefined
									? `${s.dayOffset} jours après le début`
									: `semaine ${s.week}`}
								({startDay ? planDay(startDay, s).split('-').reverse().join('/') : '—'}) → {dosageSummary(
									s
								)}
							</li>
						{/each}
					</ul>
				{/if}
				{#if isCopy}
					<a class="small" href="/kine/programs/{init.template.templateId}">
						Revoir le programme d'origine
					</a>
				{:else}
					<a class="small" href="/kine/modeles/{init.template.templateId}?patient={patient.id}">
						Revoir le modèle (drapeaux rouges, sources)
					</a>
				{/if}
			</section>
		{/if}

		<!-- Réglages du programme -->
		<section class="card stack" aria-labelledby="settings-title">
			<h2 id="settings-title">Programme</h2>
			<div class="form-grid">
				<div>
					<label for="title">Titre</label>
					<input
						id="title"
						maxlength="150"
						placeholder="ex. Genou droit — phase 2"
						bind:value={title}
						aria-invalid={!!errors.program.title}
						aria-describedby="title-error"
					/>
					<FieldError id="title-error" message={errors.program.title} />
				</div>
				<div>
					<label for="sessions_per_week">Séances par semaine</label>
					<input
						id="sessions_per_week"
						type="number"
						min="1"
						max="14"
						bind:value={sessionsPerWeek}
						aria-invalid={!!errors.program.sessions_per_week}
						aria-describedby="spw-error"
					/>
					<FieldError id="spw-error" message={errors.program.sessions_per_week} />
				</div>
			</div>
			<div>
				<label for="goal">Objectif <span class="muted">(facultatif)</span></label>
				<input
					id="goal"
					maxlength="1000"
					placeholder="ex. Monter les escaliers sans douleur"
					bind:value={goal}
				/>
			</div>
			<div class="form-grid">
				<div>
					<label for="start">Début</label>
					<input
						id="start"
						type="date"
						bind:value={startDay}
						aria-invalid={!!errors.program.start_date}
						aria-describedby="start-error"
					/>
					<FieldError id="start-error" message={errors.program.start_date} />
				</div>
				<div>
					<label for="end">Fin <span class="muted">(facultatif)</span></label>
					<input
						id="end"
						type="date"
						bind:value={endDay}
						aria-invalid={!!errors.program.end_date}
						aria-describedby="end-error"
					/>
					<FieldError id="end-error" message={errors.program.end_date} />
				</div>
			</div>
			<label class="inline">
				<input type="checkbox" bind:checked={active} />
				Programme actif (c'est celui que le patient voit)
			</label>
			{#if willDeactivate}
				<p class="notice notice-info small">
					<span aria-hidden="true">ℹ️</span> Le programme actif actuel « {willDeactivate.title} » sera
					désactivé à l'enregistrement (un seul programme actif par patient).
				</p>
			{/if}
		</section>

		<!-- Sécurité -->
		<section class="card stack" aria-labelledby="safety-title">
			<h2 id="safety-title">Sécurité</h2>
			<p class="muted small">
				Ces seuils déclenchent des alertes pour toi. L'app ne modifie jamais le programme
				d'elle-même, à part la mise en pause d'un exercice douloureux si tu l'autorises ci-dessous.
			</p>
			<div class="form-grid">
				<div>
					<label for="pain_threshold">Seuil de douleur (0 à 10)</label>
					<input
						id="pain_threshold"
						type="number"
						min="0"
						max="10"
						bind:value={painThreshold}
						aria-invalid={!!errors.program.pain_threshold}
						aria-describedby="pain-hint pain-error"
					/>
					<span id="pain-hint" class="muted small">
						Alerte si une douleur atteint ou dépasse ce seuil.
					</span>
					<FieldError id="pain-error" message={errors.program.pain_threshold} />
				</div>
				<div>
					<label for="inactivity">Alerte d'inactivité après (jours)</label>
					<input
						id="inactivity"
						type="number"
						min="1"
						max="60"
						bind:value={inactivityDays}
						aria-invalid={!!errors.program.inactivity_days_alert}
						aria-describedby="inactivity-error"
					/>
					<FieldError id="inactivity-error" message={errors.program.inactivity_days_alert} />
				</div>
				<div>
					<label for="effort_threshold">Seuil d'effort ressenti (1 à 10, facultatif)</label>
					<input
						id="effort_threshold"
						type="number"
						min="1"
						max="10"
						bind:value={effortThreshold}
						aria-invalid={!!errors.program.effort_threshold}
						aria-describedby="effort-hint effort-error"
					/>
					<span id="effort-hint" class="muted small">
						Échelle CR10 de Borg, notée par le patient en fin de séance. Alerte si l'effort atteint
						ou dépasse ce seuil ; vide = pas d'alerte.
					</span>
					<FieldError id="effort-error" message={errors.program.effort_threshold} />
				</div>
			</div>
			<label class="inline">
				<input type="checkbox" bind:checked={autoPause} />
				Mettre automatiquement en pause un exercice dont la douleur atteint le seuil
			</label>
			<!-- Consigne de sécurité (A14) -->
			<div>
				<label for="safety_note">
					Ta consigne de sécurité pour ce patient <span class="muted">
						(facultatif, {SAFETY_NOTE_MAX} caractères au plus)
					</span>
				</label>
				<textarea
					id="safety_note"
					rows="3"
					maxlength={SAFETY_NOTE_MAX}
					bind:value={safetyNote}
					aria-invalid={!!errors.program.safety_note}
					aria-describedby="safety-hint safety-error"></textarea>
				<span id="safety-hint" class="muted small">
					Montrée au patient au début et à la fin de chaque séance, et sur la fiche imprimée : ce
					qui doit le faire arrêter, et qui prévenir. L’app n’écrit rien à ta place.
				</span>
				<FieldError id="safety-error" message={errors.program.safety_note} />
			</div>
		</section>

		<!-- Fréquence cardiaque de fin (B11) -->
		<section class="card stack" aria-labelledby="hr-title">
			<h2 id="hr-title">Fréquence cardiaque en fin de séance</h2>
			<p id="hr-hint" class="muted small">
				Facultatif, pour le réentraînement à l’effort. Le patient note sa FC à la fin de la séance
				(au poignet ou sur une montre, comme tu le lui as appris). Il voit la fourchette que tu
				fixes, telle quelle : l’app ne calcule aucune zone et ne juge pas la valeur.
			</p>
			<label class="inline">
				<input type="checkbox" bind:checked={askHeartRate} aria-describedby="hr-hint" />
				Demander la fréquence cardiaque en fin de séance
			</label>
			{#if askHeartRate}
				<div class="form-grid">
					<div>
						<label for="hr_target_min">Fourchette visée : bas (/min, facultatif)</label>
						<input
							id="hr_target_min"
							type="number"
							min="30"
							max="250"
							bind:value={hrTargetMin}
							aria-invalid={!!errors.program.hr_target_min}
							aria-describedby="hr-min-error"
						/>
						<FieldError id="hr-min-error" message={errors.program.hr_target_min} />
					</div>
					<div>
						<label for="hr_target_max">Fourchette visée : haut (/min, facultatif)</label>
						<input
							id="hr_target_max"
							type="number"
							min="30"
							max="250"
							bind:value={hrTargetMax}
							aria-invalid={!!errors.program.hr_target_max}
							aria-describedby="hr-max-error"
						/>
						<FieldError id="hr-max-error" message={errors.program.hr_target_max} />
					</div>
					<div>
						<label for="hr_alert">M’alerter à partir de (/min, facultatif)</label>
						<input
							id="hr_alert"
							type="number"
							min="30"
							max="250"
							bind:value={hrAlert}
							aria-invalid={!!errors.program.hr_alert}
							aria-describedby="hr-alert-hint hr-alert-error"
						/>
						<span id="hr-alert-hint" class="muted small">
							Alerte d’information si la FC de fin atteint ou dépasse ce chiffre ; vide = pas
							d’alerte. Aucune pause, aucun message au patient.
						</span>
						<FieldError id="hr-alert-error" message={errors.program.hr_alert} />
					</div>
				</div>
			{/if}
		</section>

		<!-- Essoufflement et saturation (B12) -->
		<section class="card stack" aria-labelledby="breath-title">
			<h2 id="breath-title">Essoufflement et saturation en fin de séance</h2>
			<p id="breath-hint" class="muted small">
				Facultatif, pour la réadaptation respiratoire. Le patient note son essoufflement (échelle de
				Borg sur 10) et/ou la saturation lue sur son oxymètre. L’app ne juge pas les valeurs : elle
				te les montre et t’alerte selon les seuils que tu fixes ici.
			</p>
			<label class="inline">
				<input type="checkbox" bind:checked={askDyspnea} aria-describedby="breath-hint" />
				Demander l’essoufflement en fin de séance
			</label>
			{#if askDyspnea}
				<div>
					<label for="dyspnea_alert">M’alerter à partir de (sur 10, facultatif)</label>
					<input
						id="dyspnea_alert"
						type="number"
						min="1"
						max="10"
						bind:value={dyspneaAlert}
						aria-invalid={!!errors.program.dyspnea_alert}
						aria-describedby="dyspnea-alert-hint dyspnea-alert-error"
					/>
					<span id="dyspnea-alert-hint" class="muted small">
						Alerte d’information si l’essoufflement atteint ou dépasse ce niveau ; vide = pas
						d’alerte.
					</span>
					<FieldError id="dyspnea-alert-error" message={errors.program.dyspnea_alert} />
				</div>
			{/if}
			<label class="inline">
				<input type="checkbox" bind:checked={askSpo2} aria-describedby="breath-hint" />
				Demander la saturation (oxymètre de pouls) en fin de séance
			</label>
			{#if askSpo2}
				<div>
					<label for="spo2_alert">M’alerter si la saturation est au plus (%, facultatif)</label>
					<input
						id="spo2_alert"
						type="number"
						min="70"
						max="99"
						bind:value={spo2Alert}
						aria-invalid={!!errors.program.spo2_alert}
						aria-describedby="spo2-alert-hint spo2-alert-error"
					/>
					<span id="spo2-alert-hint" class="muted small">
						Alerte d’information si la saturation de fin est égale ou inférieure à ce chiffre ; vide
						= pas d’alerte. Aucune pause, aucun message au patient.
					</span>
					<FieldError id="spo2-alert-error" message={errors.program.spo2_alert} />
				</div>
			{/if}
		</section>

		<!-- Activité au quotidien -->
		<section class="card stack" aria-labelledby="activity-goal-title">
			<h2 id="activity-goal-title">Activité au quotidien</h2>
			<div>
				<label for="activity_goal">Objectif d'activité par semaine (minutes, facultatif)</label>
				<input
					id="activity_goal"
					type="number"
					min="1"
					max="3000"
					bind:value={activityGoal}
					aria-invalid={!!errors.program.activity_goal_minutes}
					aria-describedby="activity-goal-hint activity-goal-error"
				/>
				<span id="activity-goal-hint" class="muted small">
					Le patient note ses minutes de marche, vélo ou autre activité ; il voit « 75 min sur 150
					». Vide = pas d'objectif affiché. Jamais d'alerte sur l'activité.
				</span>
				<FieldError id="activity-goal-error" message={errors.program.activity_goal_minutes} />
			</div>
		</section>

		<!-- Pause datée (B10) -->
		<section class="card stack" aria-labelledby="pause-title">
			<h2 id="pause-title">Pause du programme</h2>
			<p id="pause-hint" class="muted small">
				Facultatif. Pendant la pause, le patient voit « programme en pause jusqu'au … » et ton
				message ; aucune alerte d'inactivité n'est envoyée, et sa série de régularité est gardée. Le
				décompte d'inactivité repart le lendemain de la fin. Efface les deux dates pour retirer la
				pause.
			</p>
			<div class="form-grid">
				<div>
					<label for="pause_start">Premier jour de pause</label>
					<input
						id="pause_start"
						type="date"
						bind:value={pauseStart}
						aria-invalid={!!errors.program.pause_start}
						aria-describedby="pause-hint pause-start-error"
					/>
					<FieldError id="pause-start-error" message={errors.program.pause_start} />
				</div>
				<div>
					<label for="pause_end">Dernier jour de pause (inclus)</label>
					<input
						id="pause_end"
						type="date"
						min={pauseStart || undefined}
						bind:value={pauseEnd}
						aria-invalid={!!errors.program.pause_end}
						aria-describedby="pause-hint pause-end-error"
					/>
					<FieldError id="pause-end-error" message={errors.program.pause_end} />
				</div>
			</div>
			<div>
				<label for="pause_note">
					Message pour le patient <span class="muted">(facultatif)</span>
				</label>
				<input
					id="pause_note"
					type="text"
					maxlength="200"
					placeholder="ex. Repos jusqu'à la consultation de contrôle"
					bind:value={pauseNote}
					aria-invalid={!!errors.program.pause_note}
					aria-describedby="pause-note-error"
				/>
				<FieldError id="pause-note-error" message={errors.program.pause_note} />
			</div>
			{#if pauseStart || pauseEnd}
				<button
					type="button"
					class="btn btn-secondary"
					onclick={() => {
						pauseStart = '';
						pauseEnd = '';
						pauseNote = '';
					}}
				>
					Retirer la pause
				</button>
			{/if}
		</section>

		<!-- Exercices -->
		<section class="card" aria-labelledby="items-title">
			<h2 id="items-title">Exercices ({items.length})</h2>
			{#if items.length === 0}
				<p class="empty">Ajoute des exercices depuis la bibliothèque.</p>
			{/if}
			<ol class="items">
				{#each items as item, i (item.key)}
					{@const e = errors.items[item.key] ?? {}}
					{@const full = byId.get(item.exercise.id)}
					<li class="item">
						<header class="row">
							<span class="num" aria-hidden="true">{i + 1}</span>
							<strong class="item-title">{item.exercise.title}</strong>
							{#if item.exercise.status !== 'valide'}
								<Badge tone="warn">{EXERCISE_STATUS_LABELS[item.exercise.status]}</Badge>
							{/if}
							<span class="spacer"></span>
							<button
								class="btn btn-secondary btn-small"
								type="button"
								disabled={i === 0}
								onclick={() => move(i, -1)}
								aria-label="Monter « {item.exercise.title} »"
							>
								↑
							</button>
							<button
								class="btn btn-secondary btn-small"
								type="button"
								disabled={i === items.length - 1}
								onclick={() => move(i, 1)}
								aria-label="Descendre « {item.exercise.title} »"
							>
								↓
							</button>
							<button
								class="btn btn-danger btn-small"
								type="button"
								onclick={() => remove(i)}
								aria-label="Retirer « {item.exercise.title} »"
							>
								Retirer
							</button>
						</header>

						<label class="inline interval-toggle">
							<input type="checkbox" bind:checked={item.interval} />
							Fractionné (endurance : actif / récupération, chronométré pour le patient)
						</label>
						{#if item.interval}
							<div class="dosage">
								<div>
									<label for="sets-{item.key}">Intervalles</label>
									<input
										id="sets-{item.key}"
										type="number"
										min="1"
										max="20"
										bind:value={item.sets}
										aria-invalid={!!e.sets}
										aria-describedby="sets-err-{item.key}"
									/>
									<FieldError id="sets-err-{item.key}" message={e.sets} />
								</div>
								<div>
									<label for="work-{item.key}">Actif (s)</label>
									<input
										id="work-{item.key}"
										type="number"
										min="10"
										max="3600"
										bind:value={item.work_seconds}
										aria-invalid={!!e.work_seconds}
										aria-describedby="work-err-{item.key} work-hint-{item.key}"
									/>
									<p id="work-hint-{item.key}" class="muted small hint">ex. 180 = 3 min</p>
									<FieldError id="work-err-{item.key}" message={e.work_seconds} />
								</div>
								<div>
									<label for="rest-{item.key}">Récupération (s)</label>
									<input
										id="rest-{item.key}"
										type="number"
										min="0"
										max="600"
										bind:value={item.rest_seconds}
										aria-invalid={!!e.rest_seconds}
										aria-describedby="rest-err-{item.key}"
									/>
									<FieldError id="rest-err-{item.key}" message={e.rest_seconds} />
								</div>
								<div>
									<label for="warmup-{item.key}">Échauffement (min)</label>
									<input
										id="warmup-{item.key}"
										type="number"
										min="0"
										max="60"
										bind:value={item.warmup_minutes}
										aria-invalid={!!e.warmup_minutes}
										aria-describedby="warmup-err-{item.key}"
									/>
									<FieldError id="warmup-err-{item.key}" message={e.warmup_minutes} />
								</div>
								<div>
									<label for="cooldown-{item.key}">Retour au calme (min)</label>
									<input
										id="cooldown-{item.key}"
										type="number"
										min="0"
										max="60"
										bind:value={item.cooldown_minutes}
										aria-invalid={!!e.cooldown_minutes}
										aria-describedby="cooldown-err-{item.key}"
									/>
									<FieldError id="cooldown-err-{item.key}" message={e.cooldown_minutes} />
								</div>
								<div>
									<label for="side-{item.key}">Côté</label>
									<select
										id="side-{item.key}"
										value={item.needsSide ? '' : item.side}
										onchange={(ev) => {
											item.side = ev.currentTarget.value as Side;
											item.needsSide = false;
										}}
										aria-invalid={!!e.side}
										aria-describedby="side-err-{item.key}"
									>
										{#if item.needsSide}<option value="" disabled>— à choisir —</option>{/if}
										{#each toOptions(SIDE_LABELS) as o (o.value)}<option value={o.value}>
												{o.label}
											</option>{/each}
									</select>
									<FieldError id="side-err-{item.key}" message={e.side} />
								</div>
								<div>
									<label for="load-{item.key}">Charge</label>
									<input
										id="load-{item.key}"
										maxlength="100"
										placeholder="ex. résistance 3 du vélo"
										bind:value={item.load}
									/>
								</div>
							</div>
							{@const plan = intervalPlan({
								sets: num(item.sets),
								rest_seconds: num(item.rest_seconds),
								work_seconds: num(item.work_seconds),
								warmup_minutes: num(item.warmup_minutes),
								cooldown_minutes: num(item.cooldown_minutes)
							})}
							<p class="small interval-help">
								{#if num(item.work_seconds) > 0}
									Durée totale : <strong>{shortDuration(planSeconds(plan))}</strong>.
								{/if}
								L'app chronomètre et annonce les changements ; elle ne fixe pas l'intensité : écris-la
								dans la consigne (ex. effort perçu, allure, fréquence cardiaque visée). Effort et fréquence
								cardiaque sont demandés en fin de séance selon tes réglages. Repères : réadaptation cardiaque
								(EAPC, Ambrosetti 2021) et respiratoire (ATS/ERS, Spruit 2013).
							</p>
						{:else}
							<div class="dosage">
								<div>
									<label for="sets-{item.key}">Séries</label>
									<input
										id="sets-{item.key}"
										type="number"
										min="1"
										max="20"
										bind:value={item.sets}
										aria-invalid={!!e.sets}
										aria-describedby="sets-err-{item.key}"
									/>
									<FieldError id="sets-err-{item.key}" message={e.sets} />
								</div>
								<div>
									<label for="reps-{item.key}">Répétitions</label>
									<input
										id="reps-{item.key}"
										type="number"
										min="0"
										max="200"
										bind:value={item.reps}
										aria-invalid={!!(e.reps || e.dosage)}
										aria-describedby="dosage-err-{item.key}"
									/>
								</div>
								<div>
									<label for="hold-{item.key}">Maintien (s)</label>
									<input
										id="hold-{item.key}"
										type="number"
										min="0"
										max="600"
										bind:value={item.hold_seconds}
										aria-invalid={!!(e.hold_seconds || e.dosage)}
										aria-describedby="dosage-err-{item.key}"
									/>
								</div>
								<div>
									<label for="rest-{item.key}">Repos (s)</label>
									<input
										id="rest-{item.key}"
										type="number"
										min="0"
										max="600"
										bind:value={item.rest_seconds}
										aria-invalid={!!e.rest_seconds}
										aria-describedby="rest-err-{item.key}"
									/>
									<FieldError id="rest-err-{item.key}" message={e.rest_seconds} />
								</div>
								<div>
									<label for="side-{item.key}">Côté</label>
									<select
										id="side-{item.key}"
										value={item.needsSide ? '' : item.side}
										onchange={(ev) => {
											item.side = ev.currentTarget.value as Side;
											item.needsSide = false;
										}}
										aria-invalid={!!e.side}
										aria-describedby="side-err-{item.key}"
									>
										{#if item.needsSide}<option value="" disabled>— à choisir —</option>{/if}
										{#each toOptions(SIDE_LABELS) as o (o.value)}<option value={o.value}>
												{o.label}
											</option>{/each}
									</select>
									<FieldError id="side-err-{item.key}" message={e.side} />
								</div>
								<div>
									<label for="load-{item.key}">Charge</label>
									<input
										id="load-{item.key}"
										maxlength="100"
										placeholder="ex. élastique rouge"
										bind:value={item.load}
									/>
								</div>
							</div>
							<FieldError
								id="dosage-err-{item.key}"
								message={e.dosage ?? e.reps ?? e.hold_seconds}
							/>
						{/if}

						<div>
							<label for="custom-{item.key}">
								Consigne personnalisée <span class="muted">(facultatif)</span>
							</label>
							<textarea
								id="custom-{item.key}"
								rows="2"
								maxlength="2000"
								bind:value={item.custom_instructions}></textarea>
						</div>

						<div class="form-grid">
							<div>
								<label for="status-{item.key}">Statut</label>
								<select id="status-{item.key}" bind:value={item.status}>
									{#each toOptions(ITEM_STATUS_LABELS) as o (o.value)}<option value={o.value}>
											{o.label}
										</option>{/each}
								</select>
							</div>
							{#if item.status === 'en_pause'}
								<div>
									<label for="reason-{item.key}">Motif de la pause</label>
									<input
										id="reason-{item.key}"
										maxlength="300"
										bind:value={item.pause_reason}
										aria-invalid={!!e.pause_reason}
										aria-describedby="reason-err-{item.key}"
									/>
									<FieldError id="reason-err-{item.key}" message={e.pause_reason} />
								</div>
							{/if}
						</div>

						{#if full?.easier || full?.harder}
							<div class="row small variants">
								<span class="muted">Variantes :</span>
								{#if full.easier && byId.get(full.easier)}
									<button
										class="btn btn-secondary btn-small"
										type="button"
										onclick={() => swap(i, full.easier)}
									>
										Plus facile : {byId.get(full.easier)?.title}
									</button>
								{/if}
								{#if full.harder && byId.get(full.harder)}
									<button
										class="btn btn-secondary btn-small"
										type="button"
										onclick={() => swap(i, full.harder)}
									>
										Plus difficile : {byId.get(full.harder)?.title}
									</button>
								{/if}
							</div>
						{/if}
					</li>
				{/each}
			</ol>
		</section>

		<div class="form-actions sticky">
			<button class="btn" type="submit" disabled={saving}>
				{saving ? 'Enregistrement…' : 'Enregistrer le programme'}
			</button>
			<a class="btn btn-secondary" href={patientHref}>Annuler</a>
		</div>
	</form>

	<!-- Bibliothèque -->
	<aside class="card picker" aria-labelledby="picker-title">
		<h2 id="picker-title">Ajouter un exercice</h2>
		<ExerciseFiltersBar bind:filters idPrefix="pick" />
		<p class="muted small" aria-live="polite">{found.length} exercice(s)</p>
		<ul>
			{#each found as ex (ex.id)}
				<li>
					<ExerciseThumb exercise={ex} size={48} />
					<div class="pick-main">
						<strong>{ex.title}</strong>
						<div class="muted small">
							{EXERCISE_TYPE_LABELS[ex.type]} · niv. {ex.level} · {ex.body_areas
								.map((a) => BODY_AREA_LABELS[a])
								.join(', ')}
						</div>
						{#if ex.status !== 'valide'}<Badge tone="warn">
								{EXERCISE_STATUS_LABELS[ex.status]}
							</Badge>{/if}
					</div>
					<button
						class="btn btn-small"
						type="button"
						onclick={() => add(ex)}
						aria-label="Ajouter « {ex.title} »"
					>
						+ Ajouter
					</button>
				</li>
			{:else}
				<li class="muted">Aucun exercice ne correspond.</li>
			{/each}
		</ul>
	</aside>
</div>

<style>
	/* Copie d'un modèle : bord d'accent épais (pas seulement une couleur : titre explicite). */
	.from-template {
		border-left: var(--accent-bar) solid var(--color-primary);
	}

	.from-template p,
	.from-template ul {
		margin: 0;
	}

	.layout {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(18rem, 2fr);
		gap: 1.5rem;
		align-items: start;
	}

	@media (max-width: 1000px) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	h2 {
		margin: 0 0 0.5rem;
	}

	.inline {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: normal;
		min-height: 44px;
	}

	.items {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.item {
		display: grid;
		gap: 0.75rem;
		padding: 1rem 0;
		border-top: 1px solid var(--color-border);
	}

	.num {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		background: var(--color-primary);
		color: var(--color-on-primary);
		font-weight: 700;
	}

	.item-title {
		font-size: 1.05rem;
	}

	.dosage {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 8rem), 1fr));
		gap: 0.75rem;
	}

	.dosage label {
		font-size: 0.9rem;
	}

	.interval-toggle input {
		width: 1.5rem;
		height: 1.5rem;
		flex: none;
	}

	.dosage .hint {
		margin: 0.25rem 0 0;
	}

	.interval-help {
		margin: 0;
		max-width: 60ch;
	}

	.variants {
		gap: 0.5rem;
	}

	/* La barre d'enregistrement reste visible en bas de l'écran pendant l'édition. */
	.sticky {
		position: sticky;
		bottom: 0;
		margin: 0;
		padding: 0.75rem 0 calc(0.75rem + var(--safe-bottom));
		background: var(--color-bg);
		border-top: 1px solid var(--color-border);
	}

	.picker {
		position: sticky;
		top: 3rem;
		max-height: calc(100dvh - 4rem);
		overflow-y: auto;
	}

	@media (max-width: 1000px) {
		.picker {
			position: static;
			max-height: none;
		}
	}

	.picker ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.picker li {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.6rem 0;
		border-top: 1px solid var(--color-border);
	}

	.pick-main {
		flex: 1;
		min-width: 0;
	}
</style>
