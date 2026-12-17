<!--
	Création / modification d'un exercice de la bibliothèque, avec envoi des fichiers
	(animation .glb ≤ 3 Mo, vignette ≤ 1 Mo). Le statut « Validé » exige le nom du kiné diplômé
	qui a relu le contenu : c'est une décision humaine, jamais automatique.
-->
<script lang="ts" module>
	export const MAX_ANIMATION_BYTES = 3 * 1024 * 1024;
	export const MAX_THUMBNAIL_BYTES = 1024 * 1024;
</script>

<script lang="ts">
	import Viewer3D from '#lib/components/Viewer3D.svelte';
	import FieldError from './FieldError.svelte';
	import FormNotice from './FormNotice.svelte';
	import ExerciseThumb from './ExerciseThumb.svelte';
	import { toBatchError, toFormError, type FormError } from '#lib/errors.ts';
	import {
		BODY_AREA_LABELS,
		EQUIPMENT_LABELS,
		EXERCISE_STATUS_LABELS,
		EXERCISE_TYPE_LABELS,
		LEVEL_LABELS,
		toOptions
	} from '#lib/labels.ts';
	import { htmlToText, textToHtml } from '#lib/rich-text.ts';
	import { slugify } from '#lib/slug.ts';
	import { startView } from '#lib/viewer/views.ts';
	import type { BodyArea, Equipment, Exercise, ExerciseStatus, ExerciseType } from '#lib/types.ts';

	let {
		exercise,
		dosageReference: initialDosage = '',
		allExercises,
		submitLabel,
		onsubmit,
		cancelHref
	}: {
		exercise?: Exercise;
		/** Repère de dosage actuel (collection séparée, kinés seulement). */
		dosageReference?: string;
		allExercises: Exercise[];
		submitLabel: string;
		/**
		 * Reçoit les champs de l'exercice (fichiers compris ; null = supprimer le fichier) et,
		 * à part, le repère de dosage (enregistré dans une collection réservée aux kinés).
		 */
		onsubmit: (data: Record<string, unknown>, dosageReference: string) => Promise<void>;
		cancelHref: string;
	} = $props();

	// Copie des valeurs initiales (le formulaire vit ensuite sa vie).
	const init = (() => exercise)();
	let title = $state(init?.title ?? '');
	let slug = $state(init?.slug ?? '');
	let slugTouched = $state(!!init); // en création, le slug suit le titre tant qu'on n'y touche pas
	let bodyAreas = $state<BodyArea[]>(init ? [...init.body_areas] : []);
	let type = $state<ExerciseType>(init?.type ?? 'renforcement');
	let level = $state(init?.level ?? 1);
	let equipment = $state<Equipment[]>(init ? [...init.equipment] : []);
	let startPosition = $state(init?.start_position ?? '');
	let instructions = $state(init ? htmlToText(init.instructions) : '');
	let breathing = $state(init?.breathing ?? '');
	let commonErrors = $state(init?.common_errors ?? '');
	let precautions = $state(init?.precautions ?? '');
	let muscles = $state(init?.muscles ?? '');
	let dosageReference = $state((() => initialDosage)());
	let sources = $state(init?.sources ?? '');
	let easier = $state(init?.easier ?? '');
	let harder = $state(init?.harder ?? '');
	let status = $state<ExerciseStatus>(init?.status ?? 'brouillon');
	let validatedBy = $state(init?.validated_by ?? '');
	// Vue de départ de l'animation (A3) : choisie par le kiné, vide = trois-quarts.
	let defaultView = $state<Exercise['default_view']>(init?.default_view ?? '');

	let animationFile = $state<File | null>(null);
	let removeAnimation = $state(false);
	let thumbnailFile = $state<File | null>(null);
	let removeThumbnail = $state(false);

	// Aperçu 3D du fichier choisi, AVANT l'envoi : le kiné voit tout de suite si le clip
	// est lisible et utilise le bon squelette.
	let previewUrl = $state<string | null>(null);
	$effect(() => {
		if (!animationFile) {
			previewUrl = null;
			return;
		}
		const url = URL.createObjectURL(animationFile);
		previewUrl = url;
		return () => URL.revokeObjectURL(url);
	});

	let busy = $state(false);
	let error = $state<FormError | null>(null);
	let local = $state<Record<string, string>>({});

	const others = $derived(allExercises.filter((e) => e.id !== init?.id));
	const fieldError = (name: string) => local[name] ?? error?.fields[name];

	$effect(() => {
		if (!slugTouched) slug = slugify(title);
	});

	function pickFile(event: Event, kind: 'animation' | 'thumbnail') {
		const file = (event.currentTarget as HTMLInputElement).files?.[0] ?? null;
		const max = kind === 'animation' ? MAX_ANIMATION_BYTES : MAX_THUMBNAIL_BYTES;
		const errors = { ...local };
		delete errors[kind];
		if (file && file.size > max) {
			errors[kind] =
				`Fichier trop lourd (${(file.size / 1024 / 1024).toFixed(1)} Mo, maximum ${max / 1024 / 1024} Mo).`;
		} else if (file && kind === 'animation' && !file.name.toLowerCase().endsWith('.glb')) {
			errors[kind] = 'Fichier .glb attendu.';
		}
		local = errors;
		if (kind === 'animation') animationFile = errors[kind] ? null : file;
		else thumbnailFile = errors[kind] ? null : file;
	}

	function validate(): boolean {
		const errors: Record<string, string> = {};
		if (!title.trim()) errors.title = 'Champ obligatoire.';
		if (!slug) errors.slug = 'Champ obligatoire.';
		if (bodyAreas.length === 0) errors.body_areas = 'Choisis au moins une zone.';
		if (status === 'valide' && !validatedBy.trim()) {
			errors.validated_by = 'Indique le nom du kiné diplômé qui a validé ce contenu.';
		}
		if (easier && easier === harder) errors.harder = 'Les deux variantes doivent être différentes.';
		for (const k of ['animation', 'thumbnail']) if (local[k]) errors[k] = local[k];
		local = errors;
		return Object.keys(errors).length === 0;
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		error = null;
		if (!validate()) {
			error = { message: 'Certains champs sont à corriger.', fields: {} };
			return;
		}
		const data: Record<string, unknown> = {
			title: title.trim(),
			slug,
			body_areas: bodyAreas,
			type,
			level,
			equipment,
			start_position: startPosition.trim(),
			instructions: textToHtml(instructions),
			breathing: breathing.trim(),
			common_errors: commonErrors.trim(),
			precautions: precautions.trim(),
			muscles: muscles.trim(),
			sources: sources.trim(),
			easier,
			harder,
			status,
			validated_by: validatedBy.trim(),
			default_view: defaultView
		};
		if (animationFile) data.animation = animationFile;
		else if (removeAnimation) data.animation = null;
		if (thumbnailFile) data.thumbnail = thumbnailFile;
		else if (removeThumbnail) data.thumbnail = null;

		busy = true;
		try {
			await onsubmit(data, dosageReference.trim());
		} catch (err) {
			// Enregistrement en transaction (exercice + repère de dosage) : on retrouve l'erreur
			// de l'opération fautive pour l'afficher sous le bon champ.
			error = toBatchError(err)?.error ?? toFormError(err);
		} finally {
			busy = false;
		}
	}
</script>

<form class="stack" onsubmit={submit} novalidate>
	<FormNotice message={error?.message} />

	<section class="card stack">
		<h2>Identification</h2>
		<div class="form-grid">
			<div>
				<label for="title">Titre</label>
				<input
					id="title"
					maxlength="150"
					bind:value={title}
					aria-invalid={!!fieldError('title')}
					aria-describedby="title-error"
				/>
				<FieldError id="title-error" message={fieldError('title')} />
			</div>
			<div>
				<label for="slug">Identifiant (nom du fichier d'animation)</label>
				<input
					id="slug"
					maxlength="80"
					bind:value={slug}
					oninput={() => (slugTouched = true)}
					aria-invalid={!!fieldError('slug')}
					aria-describedby="slug-hint slug-error"
				/>
				<span id="slug-hint" class="muted small">
					Animation attendue : <code>{slug || '…'}.glb</code>
				</span>
				<FieldError id="slug-error" message={fieldError('slug')} />
			</div>
		</div>

		<fieldset aria-describedby="body_areas-error">
			<legend>Zones du corps</legend>
			<div class="checks">
				{#each toOptions(BODY_AREA_LABELS) as o (o.value)}
					<label><input type="checkbox" value={o.value} bind:group={bodyAreas} /> {o.label}</label>
				{/each}
			</div>
			<FieldError id="body_areas-error" message={fieldError('body_areas')} />
		</fieldset>

		<div class="form-grid">
			<div>
				<label for="type">Type</label>
				<select id="type" bind:value={type}>
					{#each toOptions(EXERCISE_TYPE_LABELS) as o (o.value)}<option value={o.value}>
							{o.label}
						</option>{/each}
				</select>
			</div>
			<div>
				<label for="level">Niveau</label>
				<select id="level" bind:value={level}>
					{#each [1, 2, 3] as n (n)}<option value={n}>{LEVEL_LABELS[n]}</option>{/each}
				</select>
			</div>
		</div>

		<fieldset>
			<legend>Matériel</legend>
			<div class="checks">
				{#each toOptions(EQUIPMENT_LABELS) as o (o.value)}
					<label><input type="checkbox" value={o.value} bind:group={equipment} /> {o.label}</label>
				{/each}
			</div>
		</fieldset>
	</section>

	<section class="card stack">
		<h2>Déroulé</h2>
		<div>
			<label for="start_position">Position de départ</label>
			<textarea id="start_position" rows="2" maxlength="2000" bind:value={startPosition}></textarea>
		</div>
		<div>
			<label for="instructions">Déroulé du mouvement</label>
			<textarea
				id="instructions"
				rows="5"
				bind:value={instructions}
				aria-describedby="instructions-hint"></textarea>
			<span id="instructions-hint" class="muted small">
				Laisse une ligne vide entre deux paragraphes.
			</span>
		</div>
		<div>
			<label for="breathing">Respiration</label>
			<textarea id="breathing" rows="2" maxlength="1000" bind:value={breathing}></textarea>
		</div>
		<div>
			<label for="common_errors">Erreurs fréquentes</label>
			<textarea id="common_errors" rows="3" maxlength="2000" bind:value={commonErrors}></textarea>
		</div>
		<div>
			<label for="precautions">Précautions et contre-indications</label>
			<textarea id="precautions" rows="3" maxlength="2000" bind:value={precautions}></textarea>
		</div>
	</section>

	<section class="card stack">
		<h2>Fiche sourcée</h2>
		<div>
			<label for="muscles">Muscles principalement sollicités</label>
			<textarea id="muscles" rows="2" maxlength="1000" bind:value={muscles}></textarea>
			<span class="muted small">Affiché aussi au patient (« Muscles travaillés »).</span>
		</div>
		<div>
			<label for="dosage_reference">Repères de dosage (littérature)</label>
			<textarea
				id="dosage_reference"
				rows="4"
				maxlength="3000"
				bind:value={dosageReference}
				aria-describedby="dosage-hint"></textarea>
			<span id="dosage-hint" class="muted small">
				Information pour le kiné uniquement : jamais montrée au patient ni appliquée automatiquement
				au programme.
			</span>
		</div>
		<div>
			<label for="sources">Sources</label>
			<textarea
				id="sources"
				rows="4"
				maxlength="5000"
				bind:value={sources}
				aria-describedby="sources-hint"></textarea>
			<span id="sources-hint" class="muted small">
				Une référence par ligne : auteurs, titre, revue, année, puis le lien (https://…).
			</span>
		</div>
	</section>

	<section class="card stack">
		<h2>Variantes</h2>
		<p class="muted small">
			Proposées au kiné dans l'éditeur de programme ; aucune bascule automatique.
		</p>
		<div class="form-grid">
			<div>
				<label for="easier">Variante plus facile</label>
				<select id="easier" bind:value={easier}>
					<option value="">Aucune</option>
					{#each others as o (o.id)}<option value={o.id}>{o.title}</option>{/each}
				</select>
			</div>
			<div>
				<label for="harder">Variante plus difficile</label>
				<select id="harder" bind:value={harder} aria-describedby="harder-error">
					<option value="">Aucune</option>
					{#each others as o (o.id)}<option value={o.id}>{o.title}</option>{/each}
				</select>
				<FieldError id="harder-error" message={fieldError('harder')} />
			</div>
		</div>
	</section>

	<section class="card stack">
		<h2>Fichiers</h2>
		<div class="form-grid">
			<div>
				<label for="animation">Animation 3D (.glb, 3 Mo max)</label>
				{#if init?.animation && !removeAnimation && !animationFile}
					<p class="small">Fichier actuel : <code>{init.animation}</code></p>
				{/if}
				<input
					id="animation"
					type="file"
					accept=".glb,model/gltf-binary"
					onchange={(e) => pickFile(e, 'animation')}
					aria-describedby="animation-error"
				/>
				<FieldError id="animation-error" message={fieldError('animation')} />
				{#if init?.animation}
					<label class="inline">
						<input type="checkbox" bind:checked={removeAnimation} /> Supprimer l'animation
					</label>
				{/if}
			</div>
			<div>
				<label for="thumbnail">Vignette (JPEG, PNG ou WebP, 1 Mo max)</label>
				{#if init?.thumbnail && !removeThumbnail && !thumbnailFile}
					<p><ExerciseThumb exercise={init} size={80} /></p>
				{/if}
				<input
					id="thumbnail"
					type="file"
					accept="image/jpeg,image/png,image/webp"
					onchange={(e) => pickFile(e, 'thumbnail')}
					aria-describedby="thumbnail-error"
				/>
				<FieldError id="thumbnail-error" message={fieldError('thumbnail')} />
				{#if init?.thumbnail}
					<label class="inline">
						<input type="checkbox" bind:checked={removeThumbnail} /> Supprimer la vignette
					</label>
				{/if}
			</div>
		</div>
		<div>
			<label for="default_view">Vue de départ de l'animation</label>
			<select id="default_view" bind:value={defaultView} aria-describedby="default-view-hint">
				<option value="">Trois-quarts (par défaut)</option>
				<option value="front">Face</option>
				<option value="side">Profil</option>
			</select>
			<span id="default-view-hint" class="muted small">
				Ce que le patient voit en premier : profil pour un mouvement d'avant en arrière (flexion de
				hanche, squat), face pour un mouvement sur le côté (abduction). Il peut toujours changer de
				vue.
			</span>
		</div>
		{#if previewUrl}
			<div class="stack preview">
				<h3>Aperçu de l'animation choisie</h3>
				{#key defaultView}
					<Viewer3D
						clipUrl={previewUrl}
						label={title || 'Nouvel exercice'}
						showDiagnostics
						initialView={startView(defaultView)}
					/>
				{/key}
			</div>
		{/if}
	</section>

	<section class="card stack">
		<h2>Validation du contenu</h2>
		<div class="form-grid">
			<div>
				<label for="status">Statut</label>
				<select id="status" bind:value={status}>
					{#each toOptions(EXERCISE_STATUS_LABELS) as o (o.value)}<option value={o.value}>
							{o.label}
						</option>{/each}
				</select>
			</div>
			<div>
				<label for="validated_by">Validé par (kiné diplômé)</label>
				<input
					id="validated_by"
					maxlength="150"
					bind:value={validatedBy}
					aria-invalid={!!fieldError('validated_by')}
					aria-describedby="validated_by-error"
				/>
				<FieldError id="validated_by-error" message={fieldError('validated_by')} />
			</div>
		</div>
	</section>

	<div class="form-actions">
		<button class="btn" type="submit" disabled={busy}>
			{busy ? 'Enregistrement…' : submitLabel}
		</button>
		<a class="btn btn-secondary" href={cancelHref}>Annuler</a>
	</div>
</form>

<style>
	.preview {
		max-width: 30rem;
	}

	h2 {
		margin: 0;
	}

	.inline {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-weight: normal;
		min-height: 40px;
	}

	input[type='file'] {
		display: block;
		margin: 0.25rem 0;
	}
</style>
