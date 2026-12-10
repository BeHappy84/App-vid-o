// Application 100 % statique (SPA) : aucun rendu côté serveur ni pré-rendu.
// Toutes les pages sont construites dans le navigateur, à partir de index.html.
// C'est ce qu'attendent PocketBase (pb_public) et Capacitor (app native).
export const ssr = false;
export const prerender = false;
