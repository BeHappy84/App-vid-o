# Le « K articulé » devient le K de « KinéSuivi » (20/12/2026)

Demande de Nathan : on n'affiche plus le logo à côté du mot ; le K articulé remplace la
première lettre, le reste du mot suit en Archivo, posé sur la ligne de base, haut comme une
capitale (0,69 em, mesuré sur la police servie par l'app).

Où : barre kiné, barre patient, écran de connexion, écran de lancement (`app.html`, 1,85 s,
même comportement). Les pages imprimables n'ont pas de nom en titre. Le favicon et les icônes
d'app restent le K seul (trop petits pour le mot).

Lecteurs d'écran : le dessin et « inéSuivi » sont cachés (`aria-hidden`), un texte caché dit
« KinéSuivi » (jamais « K inéSuivi »). Vérifié par `web/src/lib/brand.test.ts`.

| Avant                              | Après                              |
| ---------------------------------- | ---------------------------------- |
| ![](avant-connexion-dark.png)      | ![](apres-connexion-dark.png)      |
| ![](avant-connexion-light.png)     | ![](apres-connexion-light.png)     |
| ![](avant-barre-kine-dark.png)     | ![](apres-barre-kine-dark.png)     |
| ![](avant-barre-patient-light.png) | ![](apres-barre-patient-light.png) |
| ![](avant-lancement.png)           | ![](apres-lancement.png)           |
