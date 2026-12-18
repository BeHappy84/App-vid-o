import type { CapacitorConfig } from '@capacitor/cli';
import { existsSync, readFileSync } from 'node:fs';

/**
 * Clé PUBLIQUE de signature des mises à jour à chaud (C7, même fichier que vite.config.ts).
 * Sans elle, le plugin ne vérifierait pas les signatures : l'interface refuse alors toute mise
 * à jour (app-update.ts), et on ne configure pas de clé ici.
 */
const LIVE_UPDATE_PUBLIC_KEY = existsSync('live-update-public.pem')
	? readFileSync('live-update-public.pem', 'utf8').trim()
	: undefined;

/**
 * Configuration des apps natives Android et iOS (phase 7, cahier des charges section 12 bis).
 * Les projets générés sont dans web/android et web/ios ; l'interface vient de build-native/
 * (`npm run build:native`) ; `npm run android` (ou `ios`) synchronise UNE plateforme puis ouvre
 * son éditeur. Sous Windows, synchroniser iOS échoue (liens symboliques) et ne sert à rien.
 */
const config: CapacitorConfig = {
	// Identifiant unique de l'app (impossible à changer une fois publiée ; ici, prototype).
	appId: 'fr.kinesuivi.prototype',
	appName: 'KinéSuivi',
	webDir: 'build-native',
	// Fond affiché avant le premier rendu (même couleur que l'app, pas d'éclair blanc/noir).
	backgroundColor: '#1b1c1f',
	android: {
		// L'app parle au VPS en HTTPS uniquement : on interdit le contenu HTTP mélangé.
		allowMixedContent: false
	},
	plugins: {
		SplashScreen: {
			// Masqué automatiquement après un court instant, même si l'interface tarde.
			launchShowDuration: 800,
			launchAutoHide: true,
			backgroundColor: '#1f6f8b',
			showSpinner: false
		},
		SystemBars: {
			// Bord à bord : l'interface gère encoche et barre du bas avec env(safe-area-inset-*)
			// (déjà le cas depuis la phase 0, voir app.css).
			insetsHandling: 'native',
			initialViewportFitValueHint: 'cover',
			// Bandeau « Prototype » clair en haut : icônes de la barre d'état en sombre.
			style: 'LIGHT'
		},
		// Mise à jour à chaud (C7, @capawesome/capacitor-live-update, MIT) en mode auto-hébergé :
		// paquets signés publiés par le VPS, aucun service Capawesome (pas d'appId, pas de sync).
		LiveUpdate: {
			// Sans ready() dans les 10 s (interface cassée), retour aux écrans de l'APK…
			readyTimeout: 10000,
			// … et le paquet fautif n'est plus jamais repris.
			autoBlockRolledBackBundles: true,
			// Les anciens paquets sont effacés après ready() (place sur le téléphone).
			autoDeleteBundles: true,
			// Rien d'automatique côté plugin : c'est app-update-sync.ts qui décide.
			autoUpdateStrategy: 'none',
			...(LIVE_UPDATE_PUBLIC_KEY ? { publicKey: LIVE_UPDATE_PUBLIC_KEY } : {})
		},
		LocalNotifications: {
			// Petite icône blanche de la barre de notifications (res/drawable, Android).
			smallIcon: 'ic_stat_kinesuivi',
			iconColor: '#ff7f27'
		}
	}
};

export default config;
