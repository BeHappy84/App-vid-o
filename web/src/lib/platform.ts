/**
 * Couche « plateforme » : TOUT ce qui diffère entre la PWA (navigateur) et l'app native
 * (Capacitor, phase 7) passe par ce module. Le reste de l'app ne doit jamais tester
 * lui-même s'il tourne dans un navigateur ou dans une app.
 *
 * Pourquoi une fabrique `createPlatform(env)` plutôt que des fonctions qui lisent `window`
 * directement ? Pour pouvoir tester ce code avec Vitest (sans navigateur) en lui passant
 * un faux environnement. L'instance utilisée par l'app est `platform`, en bas du fichier.
 *
 * L'app native est détectée via l'objet global `Capacitor`, injecté par l'app dans la page.
 * Les plugins natifs (notifications…) sont chargés À LA DEMANDE et seulement en natif : la PWA
 * ne télécharge pas leur code.
 */

import type { LiveUpdateBackend } from './app-update-sync.ts';
import type { WeeklyReminder } from './reminders.ts';
import type { CacheBackend } from './viewer/file-cache.ts';

export type PlatformName = 'web' | 'android' | 'ios';

/** Sous-ensemble de l'objet global injecté par Capacitor dans l'app native. */
interface CapacitorGlobal {
	isNativePlatform?: () => boolean;
	getPlatform?: () => string;
}

/** Stockage clé/valeur simple (préférences, petit état local). */
export interface KeyValueStorage {
	get(key: string): string | null;
	set(key: string, value: string): void;
	remove(key: string): void;
}

/** État de l'autorisation des notifications ; `unavailable` = pas de rappels sur cet appareil. */
export type ReminderPermission = 'granted' | 'denied' | 'prompt' | 'unavailable';

/** Texte d'une notification. */
export interface ReminderText {
	title: string;
	body: string;
}

/** Une notification locale, au format de @capacitor/local-notifications (sous-ensemble). */
export interface LocalNotificationSpec {
	id: number;
	title: string;
	body: string;
	channelId?: string;
	schedule:
		| { on: { weekday: number; hour: number; minute: number }; allowWhileIdle: boolean }
		| { at: Date; allowWhileIdle: boolean };
}

/**
 * Sous-ensemble du plugin @capacitor/local-notifications dont on se sert. Décrit ici pour
 * pouvoir le remplacer par un faux dans les tests.
 */
export interface ReminderBackend {
	checkPermissions(): Promise<{ display: string }>;
	requestPermissions(): Promise<{ display: string }>;
	schedule(options: { notifications: LocalNotificationSpec[] }): Promise<unknown>;
	cancel(options: { notifications: { id: number }[] }): Promise<void>;
	createChannel(channel: {
		id: string;
		name: string;
		description: string;
		importance: 1 | 2 | 3 | 4 | 5;
		visibility: -1 | 0 | 1;
	}): Promise<void>;
	addListener(
		event: 'localNotificationActionPerformed',
		listener: (action: { notification: { id: number } }) => void
	): Promise<unknown>;
}

/** Canal Android des rappels (l'utilisateur le voit dans les réglages de l'app). */
export const REMINDER_CHANNEL_ID = 'rappels';

/** Ce dont la couche plateforme a besoin de son environnement (injectable pour les tests). */
export interface PlatformEnv {
	capacitor?: CapacitorGlobal;
	storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
	open?: (url: string, target: string, features: string) => unknown;
	hasServiceWorker?: boolean;
	/** Origine de la page, pour distinguer liens internes et externes. */
	origin?: string;
	/** `navigator.vibrate` (absent sur iPhone : simplement ignoré). */
	vibrate?: (pattern: number | number[]) => boolean;
	/** `navigator.wakeLock.request('screen')` quand le navigateur le permet. */
	requestWakeLock?: () => Promise<{ release(): Promise<void> }>;
	/** `window.print` (boîte d'impression / PDF du navigateur). */
	print?: () => void;
	/** Téléchargement d'un fichier fabriqué par l'app (lien `download` du navigateur). */
	download?: (fileName: string, content: string, mimeType: string) => void;
	/** Cache Storage de la webview (`window.caches`), quand il existe. */
	caches?: CacheBackend;
	/** Synthèse vocale du navigateur (`speechSynthesis`), gratuite et sans réseau. */
	speech?: SpeechBackend;
	/** Chargement du plugin de notifications locales (natif seulement). */
	loadReminderBackend?: () => Promise<ReminderBackend>;
	/**
	 * Écrit un fichier texte (UTF-8) dans le cache de l'app puis ouvre la feuille de partage
	 * (natif seulement, plugins Filesystem + Share).
	 */
	shareFile?: (fileName: string, content: string) => Promise<void>;
	/** Style des barres système (natif seulement) : 'DARK' = icônes claires sur fond sombre. */
	setSystemBarsStyle?: (style: 'LIGHT' | 'DARK') => Promise<void>;
	/** Mise à jour à chaud de l'interface (natif seulement, plugin live-update, tâche C7). */
	liveUpdate?: LiveUpdateBackend;
}

/** Ce dont on a besoin de `window.speechSynthesis` (lecture à voix haute, tâche B8). */
export interface SpeechBackend {
	speak(text: string, lang: string, onend: () => void): void;
	cancel(): void;
}

export interface Platform {
	readonly name: PlatformName;
	readonly isNative: boolean;
	/** Le service worker (cache PWA) ne doit tourner que dans le navigateur, jamais en natif. */
	readonly canUseServiceWorker: boolean;
	readonly storage: KeyValueStorage;
	/** Vrai si l'URL sort de l'app (autre origine, mailto:, tel:…). */
	isExternalUrl(url: string): boolean;
	/** Ouvre un lien externe dans le navigateur du téléphone (ou un nouvel onglet en PWA). */
	openExternal(url: string): void;
	/** Petite vibration (fin du temps de repos). Sans effet si l'appareil ne sait pas faire. */
	vibrate(pattern: number | number[]): void;
	/**
	 * Garde l'écran allumé pendant la séance (le patient pose son téléphone pour faire
	 * l'exercice). Renvoie la fonction qui rend la main ; sans effet si non disponible.
	 */
	keepScreenOn(): Promise<() => void>;
	/**
	 * Impression (ou « Enregistrer en PDF ») possible ? Non dans l'app native : la webview
	 * Android n'a pas de boîte d'impression (phase 7 : plugin d'impression si besoin).
	 */
	readonly canPrint: boolean;
	print(): void;
	/**
	 * Enregistrer un fichier (export CSV). Navigateur : téléchargement. App native (A10) : la
	 * webview n'enregistre pas les téléchargements, donc le fichier est écrit dans le cache de
	 * l'app puis la feuille de partage du téléphone s'ouvre (Drive, e-mail, tableur…).
	 * Rejette seulement sur une vraie erreur : si le kiné ferme la feuille de partage, rien.
	 */
	readonly canDownload: boolean;
	download(fileName: string, content: string, mimeType: string): Promise<void>;
	/**
	 * Cache des fichiers d'exercices tenu par l'app elle-même : seulement en natif (dans la PWA,
	 * c'est le service worker qui garde les animations).
	 */
	readonly fileCache: CacheBackend | undefined;
	/** Rappels de séance (notifications locales) : seulement dans l'app native. */
	readonly canScheduleReminders: boolean;
	/** État de l'autorisation ; avec `ask`, la demande au patient si elle n'a jamais été faite. */
	reminderPermission(ask: boolean): Promise<ReminderPermission>;
	/** Programme des rappels hebdomadaires (sans annuler les précédents : voir `cancelReminders`). */
	scheduleWeeklyReminders(reminders: WeeklyReminder[], text: ReminderText): Promise<void>;
	/** Notifications à date fixe (pause du programme, tâche A11). */
	scheduleDatedReminders(reminders: { id: number; at: Date }[], text: ReminderText): Promise<void>;
	/** Une notification unique dans `delayMs` millisecondes (bouton « Tester »). */
	scheduleTestReminder(id: number, delayMs: number, text: ReminderText): Promise<void>;
	cancelReminders(ids: readonly number[]): Promise<void>;
	/** Appelé quand le patient touche une notification de rappel. */
	onReminderOpened(listener: () => void): void;
	/**
	 * Lecture à voix haute (bouton « Écouter », guide vocal de séance B3) : speechSynthesis
	 * dans le navigateur, moteur du téléphone (plugin) dans l'app native.
	 */
	readonly canSpeak: boolean;
	/** Lit le texte en français (coupe d'abord une lecture en cours) ; `onend` à la fin ou en cas d'échec. */
	speak(text: string, onend?: () => void): void;
	stopSpeaking(): void;
	/**
	 * Mode sombre (B1b) : en natif, icônes de la barre d'état claires sur fond sombre (sinon
	 * elles seraient invisibles sur le bandeau sombre). Sans effet dans le navigateur.
	 */
	setSystemBarsDark(dark: boolean): void;
	/**
	 * Mise à jour à chaud de l'interface (C7) : seulement dans l'app native. Dans le navigateur,
	 * c'est le service worker de la PWA qui prend les nouvelles versions (`autoUpdate`).
	 */
	readonly liveUpdate: LiveUpdateBackend | undefined;
}

/**
 * Nom de fichier sans risque pour le système de fichiers du téléphone : lettres sans accent,
 * chiffres, point, tiret et soulignés seulement ; jamais de dossier (« / ») ni de nom vide.
 */
export function safeFileName(name: string): string {
	const clean = name
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^\w.-]+/g, '_')
		.replace(/^[.]+/, '');
	return clean || 'export.csv';
}

/** Le patient (ou le kiné) a fermé la feuille de partage sans choisir : Android et iOS. */
export function isShareCancel(err: unknown): boolean {
	const message = err instanceof Error ? err.message : String(err);
	return /cancel/i.test(message);
}

/** Préfixe de toutes nos clés de stockage, pour ne pas se mélanger avec d'autres données. */
export const STORAGE_PREFIX = 'kinesuivi:';

function detectName(capacitor: CapacitorGlobal | undefined): PlatformName {
	if (!capacitor?.isNativePlatform?.()) return 'web';
	const name = capacitor.getPlatform?.();
	return name === 'android' || name === 'ios' ? name : 'web';
}

/** Stockage en mémoire : repli quand localStorage est absent ou bloqué (navigation privée…). */
function createMemoryStorage(): KeyValueStorage {
	const data = new Map<string, string>();
	return {
		get: (key) => data.get(key) ?? null,
		set: (key, value) => void data.set(key, value),
		remove: (key) => void data.delete(key)
	};
}

function createStorage(backend: PlatformEnv['storage']): KeyValueStorage {
	if (!backend) return createMemoryStorage();
	const memory = createMemoryStorage();
	// localStorage peut lever une exception (quota plein, mode privé) : on ne plante jamais l'app.
	return {
		get(key) {
			try {
				return backend.getItem(STORAGE_PREFIX + key);
			} catch {
				return memory.get(key);
			}
		},
		set(key, value) {
			try {
				backend.setItem(STORAGE_PREFIX + key, value);
			} catch {
				memory.set(key, value);
			}
		},
		remove(key) {
			try {
				backend.removeItem(STORAGE_PREFIX + key);
			} catch {
				memory.remove(key);
			}
		}
	};
}

/** 'prompt-with-rationale' (Android) = la question peut encore être posée. */
function toPermission(display: string): ReminderPermission {
	if (display === 'granted') return 'granted';
	if (display === 'denied') return 'denied';
	return 'prompt';
}

export function createPlatform(env: PlatformEnv = {}): Platform {
	const name = detectName(env.capacitor);
	const isNative = name !== 'web';
	const origin = env.origin ?? 'http://localhost';
	const canScheduleReminders = isNative && env.loadReminderBackend !== undefined;

	// Plugin chargé une seule fois, au premier besoin. Le canal Android est créé à ce moment-là
	// (sans effet s'il existe déjà).
	let backend: Promise<ReminderBackend> | null = null;
	const reminders = (): Promise<ReminderBackend> => {
		if (!canScheduleReminders || !env.loadReminderBackend) {
			return Promise.reject(new Error('Rappels indisponibles sur cet appareil'));
		}
		backend ??= env.loadReminderBackend().then(async (plugin) => {
			if (name === 'android') {
				await plugin.createChannel({
					id: REMINDER_CHANNEL_ID,
					name: 'Rappels de séance',
					description: 'Les rappels que tu as choisis pour faire tes exercices',
					importance: 4,
					visibility: 0
				});
			}
			return plugin;
		});
		// En cas d'échec, on réessaiera au prochain appel.
		backend.catch(() => (backend = null));
		return backend;
	};
	const channel = name === 'android' ? { channelId: REMINDER_CHANNEL_ID } : {};

	const isExternalUrl = (url: string): boolean => {
		try {
			return new URL(url, origin).origin !== origin;
		} catch {
			return false;
		}
	};

	return {
		name,
		isNative,
		canUseServiceWorker: !isNative && env.hasServiceWorker === true,
		// Phase 7 : en natif, on pourra brancher ici @capacitor/preferences sans toucher au reste.
		storage: createStorage(env.storage),
		isExternalUrl,
		openExternal(url) {
			// En natif, Capacitor ouvre les cibles `_blank` dans le navigateur système ;
			// phase 7 : remplacer par le plugin @capacitor/browser si besoin.
			// `noopener` empêche la page ouverte de contrôler notre app.
			env.open?.(url, '_blank', 'noopener,noreferrer');
		},
		vibrate(pattern) {
			// Phase 7 : en natif, plugin @capacitor/haptics.
			try {
				env.vibrate?.(pattern);
			} catch {
				// ignoré : simple confort
			}
		},
		fileCache: isNative ? env.caches : undefined,
		canScheduleReminders,
		async reminderPermission(ask) {
			if (!canScheduleReminders) return 'unavailable';
			try {
				const plugin = await reminders();
				const current = toPermission((await plugin.checkPermissions()).display);
				if (current !== 'prompt' || !ask) return current;
				return toPermission((await plugin.requestPermissions()).display);
			} catch {
				return 'unavailable';
			}
		},
		async scheduleWeeklyReminders(list, text) {
			if (list.length === 0) return;
			const plugin = await reminders();
			await plugin.schedule({
				notifications: list.map((r) => ({
					id: r.id,
					...text,
					...channel,
					// `on` : se répète à chaque fois que jour + heure + minute correspondent,
					// donc chaque semaine. allowWhileIdle : sonne aussi en mode économie d'énergie.
					schedule: {
						on: { weekday: r.weekday, hour: r.hour, minute: r.minute },
						allowWhileIdle: true
					}
				}))
			});
		},
		async scheduleDatedReminders(list, text) {
			if (list.length === 0) return;
			const plugin = await reminders();
			await plugin.schedule({
				notifications: list.map((r) => ({
					id: r.id,
					...text,
					...channel,
					schedule: { at: r.at, allowWhileIdle: true }
				}))
			});
		},
		async scheduleTestReminder(id, delayMs, text) {
			const plugin = await reminders();
			await plugin.schedule({
				notifications: [
					{
						id,
						...text,
						...channel,
						schedule: { at: new Date(Date.now() + delayMs), allowWhileIdle: true }
					}
				]
			});
		},
		async cancelReminders(ids) {
			if (!canScheduleReminders || ids.length === 0) return;
			const plugin = await reminders();
			await plugin.cancel({ notifications: ids.map((id) => ({ id })) });
		},
		onReminderOpened(listener) {
			if (!canScheduleReminders) return;
			reminders()
				.then((plugin) => plugin.addListener('localNotificationActionPerformed', () => listener()))
				.catch(() => undefined);
		},
		canPrint: !isNative && env.print !== undefined,
		print() {
			if (!isNative) env.print?.();
		},
		canDownload: isNative ? env.shareFile !== undefined : env.download !== undefined,
		async download(fileName, content, mimeType) {
			if (!isNative) return env.download?.(fileName, content, mimeType);
			if (!env.shareFile) return;
			try {
				await env.shareFile(safeFileName(fileName), content);
			} catch (err) {
				if (isShareCancel(err)) return; // feuille de partage fermée : pas une erreur
				throw err;
			}
		},
		canSpeak: env.speech !== undefined,
		speak(text, onend = () => undefined) {
			if (!env.speech) return onend();
			try {
				env.speech.cancel();
				env.speech.speak(text, 'fr-FR', onend);
			} catch {
				// voix absente ou refusée : simple confort, rien ne casse
				onend();
			}
		},
		stopSpeaking() {
			try {
				env.speech?.cancel();
			} catch {
				// ignoré
			}
		},
		liveUpdate: isNative ? env.liveUpdate : undefined,
		setSystemBarsDark(dark) {
			if (!isNative || !env.setSystemBarsStyle) return;
			// Simple confort : un échec du plugin ne doit jamais gêner l'app.
			env.setSystemBarsStyle(dark ? 'DARK' : 'LIGHT').catch(() => {});
		},
		async keepScreenOn() {
			// Phase 7 : en natif, plugin de maintien de l'écran allumé si besoin.
			try {
				const lock = await env.requestWakeLock?.();
				return () => void lock?.release().catch(() => undefined);
			} catch {
				return () => undefined; // refusé (batterie faible…) : pas grave
			}
		}
	};
}

/**
 * PIÈGE Capacitor : un plugin est un `Proxy` qui répond à N'IMPORTE QUELLE propriété, y compris
 * `then`. Si une promesse se résout avec le plugin lui-même, JavaScript le prend pour une
 * promesse, appelle `plugin.then(...)` (qui n'existe pas côté natif) et attend pour toujours.
 * On ne manipule donc jamais le plugin directement : seulement cet objet simple qui l'appelle.
 * (Le type du paramètre fait vérifier par TypeScript que le vrai plugin a bien ces méthodes.)
 */
export function plainBackend(plugin: ReminderBackend): ReminderBackend {
	return {
		checkPermissions: () => plugin.checkPermissions(),
		requestPermissions: () => plugin.requestPermissions(),
		schedule: (options) => plugin.schedule(options),
		cancel: (options) => plugin.cancel(options),
		createChannel: (channel) => plugin.createChannel(channel),
		addListener: (event, listener) => plugin.addListener(event, listener)
	};
}

/**
 * Synthèse vocale de l'app native (plugin text-to-speech, MIT), chargée au premier usage.
 * `speak` du plugin se termine à la fin de la phrase (ou quand elle est coupée) : c'est notre
 * `onend`. On ne garde jamais le plugin dans une promesse (voir plainBackend).
 */
function nativeSpeech(): SpeechBackend {
	const plugin = () => import('@capacitor-community/text-to-speech');
	return {
		speak(text, lang, onend) {
			plugin()
				.then(({ TextToSpeech }) => TextToSpeech.speak({ text, lang, rate: 0.9 }))
				.then(onend, onend);
		},
		cancel() {
			plugin()
				.then(({ TextToSpeech }) => TextToSpeech.stop())
				.catch(() => undefined);
		}
	};
}

/**
 * Plugin de mise à jour à chaud (MIT), chargé au premier appel. Chaque méthode renvoie le
 * résultat de l'appel, jamais le plugin lui-même (voir plainBackend).
 */
function nativeLiveUpdate(): LiveUpdateBackend {
	// On résout avec le MODULE (sans `then`), puis on appelle la méthode : la promesse ne
	// contient jamais le Proxy du plugin.
	type Plugin = typeof import('@capawesome/capacitor-live-update').LiveUpdate;
	const call = <T>(use: (plugin: Plugin) => Promise<T>): Promise<T> =>
		import('@capawesome/capacitor-live-update').then((m) => use(m.LiveUpdate));
	return {
		ready: () => call((p) => p.ready()),
		getVersionCode: () => call((p) => p.getVersionCode()),
		getDownloadedBundles: () => call((p) => p.getDownloadedBundles()),
		getBlockedBundles: () => call((p) => p.getBlockedBundles()),
		getNextBundle: () => call((p) => p.getNextBundle()),
		downloadBundle: (options) => call((p) => p.downloadBundle(options)),
		setNextBundle: (options) => call((p) => p.setNextBundle(options))
	};
}

/** Lit l'environnement réel (navigateur ou webview native). Sans `window` (tests, build) : env vide. */
function readBrowserEnv(): PlatformEnv {
	if (typeof window === 'undefined') return {};
	let storage: PlatformEnv['storage'];
	try {
		storage = window.localStorage;
	} catch {
		storage = undefined;
	}
	const capacitor = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
	return {
		capacitor,
		storage,
		open: (url, target, features) => window.open(url, target, features),
		hasServiceWorker: 'serviceWorker' in navigator,
		origin: window.location.origin,
		vibrate: 'vibrate' in navigator ? (p) => navigator.vibrate(p) : undefined,
		requestWakeLock:
			'wakeLock' in navigator ? () => navigator.wakeLock.request('screen') : undefined,
		print: () => window.print(),
		download: (fileName, content, mimeType) => {
			const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
			const link = document.createElement('a');
			link.href = url;
			link.download = fileName;
			link.rel = 'noopener';
			document.body.append(link);
			link.click();
			link.remove();
			// Laisse au navigateur le temps de lancer le téléchargement avant de libérer.
			setTimeout(() => URL.revokeObjectURL(url), 10_000);
		},
		caches: 'caches' in window ? window.caches : undefined,
		// Voix : en natif, moteur de synthèse du téléphone (plugin, B3) ; dans le navigateur,
		// speechSynthesis. Gratuit et sans réseau dans les deux cas (voix installées).
		speech: capacitor?.isNativePlatform?.()
			? nativeSpeech()
			: 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
				? {
						speak(text, lang, onend) {
							const utterance = new SpeechSynthesisUtterance(text);
							utterance.lang = lang;
							utterance.onend = onend;
							utterance.onerror = onend;
							utterance.rate = 0.9; // un peu plus lent : patients âgés, français mal compris
							window.speechSynthesis.speak(utterance);
						},
						cancel: () => window.speechSynthesis.cancel()
					}
				: undefined,
		// Import dynamique : le code du plugin n'est chargé que dans l'app native.
		loadReminderBackend: capacitor?.isNativePlatform?.()
			? () =>
					import('@capacitor/local-notifications').then((m) => plainBackend(m.LocalNotifications))
			: undefined,
		// Export CSV en natif (A10) : chargés seulement dans l'app native ; on ne garde jamais le
		// plugin lui-même dans une promesse (voir plainBackend).
		shareFile: capacitor?.isNativePlatform?.()
			? async (fileName, content) => {
					const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
						import('@capacitor/filesystem'),
						import('@capacitor/share')
					]);
					const { uri } = await Filesystem.writeFile({
						path: `exports/${fileName}`,
						data: content,
						directory: Directory.Cache,
						encoding: Encoding.UTF8,
						recursive: true
					});
					await Share.share({ title: fileName, files: [uri], dialogTitle: 'Envoyer le fichier' });
				}
			: undefined,
		liveUpdate: capacitor?.isNativePlatform?.() ? nativeLiveUpdate() : undefined,
		// Plugin intégré à @capacitor/core : on n'en garde qu'une fonction (voir plainBackend).
		setSystemBarsStyle: capacitor?.isNativePlatform?.()
			? (style) =>
					import('@capacitor/core').then((m) =>
						m.SystemBars.setStyle({
							style: style === 'DARK' ? m.SystemBarsStyle.Dark : m.SystemBarsStyle.Light
						})
					)
			: undefined
	};
}

/** Instance unique utilisée par toute l'app. */
export const platform: Platform = createPlatform(readBrowserEnv());
