import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Variables d'environnement de l'interface (lues dans web/.env, voir .env.example).
 *
 * `static: true` : la valeur est inscrite dans le code au moment du build. C'est indispensable
 * ici, car l'app est 100 % statique (aucun serveur SvelteKit pour la fournir au démarrage),
 * et dans l'app native (Capacitor) l'interface est servie depuis le téléphone.
 */
export const variables = defineEnvVars({
	PUBLIC_PB_URL: {
		public: true,
		static: true,
		description:
			"URL complète du serveur PocketBase, ex. http://127.0.0.1:8090 en local, https://kine.mondomaine.fr en ligne. Vide = même origine que l'interface.",
		schema: (value) => {
			const url = (value ?? '').trim();
			if (url === '') return '';
			try {
				// On valide le format tout de suite : une URL fausse doit casser le build, pas l'app.
				const parsed = new URL(url);
				if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error();
			} catch {
				throw new Error(`PUBLIC_PB_URL invalide : « ${url} » (attendu : http(s)://hôte[:port])`);
			}
			return url.replace(/\/+$/, '');
		}
	}
});
