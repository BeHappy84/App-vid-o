# Affichage sur téléphone : audit du 20/12/2026

Demande de Nathan : « il y a des décalages de l'affichage et des possibilités de mouvement sur
l'appli ». Audit rejouable : `cd web && npm run audit:layout` (PocketBase lancé avec le build et
le seed ; Playwright installé à part, voir l'en-tête de `web/scripts/layout-audit.mjs`).
`--quick` : une seule taille ; `--shots=<dossier>` : captures (×2).

Ce qui est vérifié, écran par écran (patient : 5 tailles × 2 thèmes × avec et sans lecture
facile ; kiné : 4 tailles × 2 thèmes) : page qui défile de côté ou que le téléphone dézoome,
élément qui sort de l'écran (volets « Voir les données » ouverts), saut de mise en page au
chargement (CLS > 0,1), rebond de la page, page qui défile quand on tourne le mannequin 3D au
doigt, zoom de l'utilisateur bloqué.

| Avant : 288 vérifications, 230 en défaut | Après : 288 vérifications, 0 en défaut  |
| ---------------------------------------- | --------------------------------------- |
| ![](avant-kine-tableau-de-bord-390.png)  | ![](apres-kine-tableau-de-bord-390.png) |
| ![](avant-kine-fiche-patient-390.png)    | ![](apres-kine-fiche-patient-390.png)   |
| ![](avant-kine-rapport-390.png)          | ![](apres-kine-rapport-390.png)         |

Avant : la liste « Couleurs de l'écran » de la barre kiné dépassait à droite (le téléphone
dézoomait toute la page, 438 px pour 390) ; la fiche patient poussait jusqu'à 543 px ; les
tableaux du rapport et de la fiche imprimable jusqu'à 630 px. Après : la liste passe à la ligne,
les tableaux larges défilent dans leur cadre, la page ne bouge plus.
