import type { CapacitorConfig } from '@capacitor/cli';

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
	backgroundColor: '#f7f8f9',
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
		LocalNotifications: {
			// Petite icône blanche de la barre de notifications (res/drawable, Android).
			smallIcon: 'ic_stat_kinesuivi',
			iconColor: '#1f6f8b'
		}
	}
};

export default config;
