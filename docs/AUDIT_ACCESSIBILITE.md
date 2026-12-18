# Audit d'accessibilité — KinéSuivi

Tâche A4 du backlog, 17/12/2026 (pilote). Référentiels : WCAG 2.2 niveau AA, RGAA 4.1 (qui
reprend WCAG), règle du projet « cibles tactiles ≥ 48 px côté patient ».

## Méthode

1. **Automatique** : `web/scripts/a11y-audit.mjs` (axe-core 4.14, règles WCAG 2.0 / 2.1 / 2.2
   A et AA + bonnes pratiques) sur 21 écrans, avec les données de démo. Côté patient (téléphone
   390 px) : mesure de chaque cible tactile et débordement horizontal à 320 px (WCAG 1.4.10).
   Le contraste des textes est calculé par axe (règle `color-contrast`, ratio ≥ 4,5:1).
2. **Manuel, piloté par Playwright** : parcours au clavier seul (connexion, échelle de douleur,
   début de séance), contour de focus mesuré, préférence « réduire les animations », arbre
   d'accessibilité du lecteur 3D (tâche A9).
3. **Non fait** (à faire par une personne) : essai avec de vrais lecteurs d'écran (TalkBack sur
   Android, VoiceOver sur iPhone, NVDA sur Windows), et avec de vrais patients (tâche N9).

## Défauts trouvés et corrigés

| #   | Écran(s)                                                     | Défaut                                                                                                                                                                                            | Critère                                         | Correction                                                                                                                         |
| --- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Toutes les pages                                             | Bandeau « Prototype » hors de toute zone (landmark) : un lecteur d'écran qui navigue par zones ne le trouve pas                                                                                   | RGAA 12.6, bonne pratique axe `region`          | Bandeau devenu `<aside aria-label="Avertissement">`                                                                                |
| 2   | Connexion, page d'erreur (404)                               | Pas de zone principale `<main>` : le lien « aller au contenu » des lecteurs d'écran ne mène nulle part                                                                                            | WCAG 1.3.1, RGAA 12.6                           | `<main>` ajouté ; erreurs dans l'espace kiné ou patient affichées dans leur mise en page (un seul `<main>`) via `ErrorView.svelte` |
| 3   | Accueil patient (activité)                                   | Boutons « + 10 min » dont le nom vocal (« Ajouter 10 minutes ») ne contient pas le texte visible : la commande vocale « appuie sur plus 10 min » échoue                                           | WCAG 2.5.3                                      | Nom vocal « + 10 min : ajouter 10 minutes » (commence par le texte visible)                                                        |
| 4   | Connexion, activation                                        | Champs de saisie de 44 px de haut                                                                                                                                                                 | Règle projet ≥ 48 px                            | Tous les champs à 48 px (`--tap-min`)                                                                                              |
| 5   | Espace patient                                               | Boutons compacts de 40 px (« Se déconnecter », « Masquer », « Reprendre plus tard », « Revenir aux exercices ») ; lien « KinéSuivi » de 29 px                                                     | Règle projet ≥ 48 px (WCAG 2.5.8 demande 24 px) | Dans l'espace patient, `.btn-small` et le lien de marque font 48 px                                                                |
| 6   | Séance : douleur                                             | Échelle 0–10 qui déborde à 320 px de large (petit téléphone, zoom fort) : défilement horizontal                                                                                                   | WCAG 1.4.10                                     | Grille de 6 colonnes au plus, jamais sous 48 px : passe à 5 colonnes au lieu de déborder                                           |
| 7   | Séance (douleur, effort, ressenti), accueil (jour, activité) | Groupes déclarés « boutons radio » sans le clavier attendu : 11 arrêts de tabulation pour l'échelle de douleur, flèches sans effet alors que le lecteur d'écran annonce « bouton radio 3 sur 11 » | WCAG 2.1.1, 4.1.2 ; ARIA APG « Radio Group »    | `radio-group.ts` (testé) : un seul arrêt de tabulation par groupe, flèches, Début, Fin ; appliqué aux 5 groupes                    |

## Résultat après corrections

| Écran                                                     | axe (règles en défaut) | Cibles < 48 px | 320 px |
| --------------------------------------------------------- | ---------------------- | -------------- | ------ |
| Connexion                                                 | 0                      | 0              | OK     |
| Activation du compte                                      | 0                      | 0              | OK     |
| Patient — accueil                                         | 0                      | 0              | OK     |
| Patient — accueil, programme en pause                     | 0                      | 0              | OK     |
| Patient — historique                                      | 0                      | 0              | OK     |
| Patient — rappels                                         | 0                      | 0              | OK     |
| Patient — séance : douleur avant                          | 0                      | 0              | OK     |
| Patient — séance : exercice (lecteur 3D)                  | 0                      | 0              | OK     |
| Patient — séance : fin (douleur, effort, durée, ressenti) | 0                      | 0              | OK     |
| Kiné — tableau de bord                                    | 0                      | —              | —      |
| Kiné — page introuvable                                   | 0                      | —              | —      |
| Kiné — nouveau patient, modifier patient                  | 0                      | —              | —      |
| Kiné — fiche patient                                      | 0                      | —              | —      |
| Kiné — programme (éditeur), nouveau programme             | 0                      | —              | —      |
| Kiné — bibliothèque, fiche exercice, nouvel exercice      | 0                      | —              | —      |
| Kiné — impression du programme, rapport imprimable        | 0                      | —              | —      |

Contrôles manuels (Playwright) :

- **Focus visible** : contour plein de 3 px sur les boutons et les choix des échelles.
- **Clavier** : connexion au clavier seul (Tab, saisie, Entrée) ; échelle de douleur : un seul
  arrêt de tabulation, flèche droite = choix suivant, Fin = 10, Début = 0 ; « Commencer les
  exercices » avec Entrée.
- **Réduire les animations** : le lecteur 3D s'ouvre en pause (bouton « Lecture »).
- **Couleur** : chaque information colorée a un équivalent écrit (chiffre de douleur, coche,
  libellés d'effort, état des semaines) — relu écran par écran.

## Ce qui reste (et pourquoi)

| Sujet                                              | État                                                                                                                                    | Suite                                                   |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Vrais lecteurs d'écran (TalkBack, VoiceOver, NVDA) | Non testé : pas d'appareil dans la session                                                                                              | À faire par Nathan sur son téléphone ; scénario dans N9 |
| Texte agrandi à 200 % par le téléphone             | Corrigé le 17/12 (tâche B1a) : aucun débordement à 150 % et 200 %                                                                       | En natif Android, à vérifier sur un vrai téléphone      |
| Mode sombre                                        | Non traité ici                                                                                                                          | Tâche B1b                                               |
| Lecture difficile (faible littératie, FALC)        | Non traité ici                                                                                                                          | Tâche B8                                                |
| Graphiques Chart.js (kiné)                         | Toujours accompagnés d'un résumé écrit et d'un tableau (règle du projet) ; le canevas lui-même n'est pas lisible par un lecteur d'écran | Rien de plus à faire tant que la règle est tenue        |
| Contraste des contours (non-texte, WCAG 1.4.11)    | axe ne le mesure pas ; relu à l'œil : contours des boutons et champs foncés sur fond clair                                              | Vérifier par calcul avec B1 (mode sombre)               |

## Rejouer l'audit

```bash
cd web && npm run build            # puis PocketBase + seed lancés
npm i --no-save playwright axe-core && npx playwright install chromium
node scripts/a11y-audit.mjs        # code de sortie 1 s'il reste un défaut
```

## Mode sombre (B1b, 18/12/2026)

Audit rejoué avec `node scripts/a11y-audit.mjs --dark` (téléphone et tablette réglés en
sombre) : 21 écrans, 0 défaut. Contrastes des deux palettes calculés par
`web/src/lib/theme-contrast.test.ts`. Corrigé au passage : contour des champs à 3,7:1 (WCAG
1.4.11) au lieu de 2,5:1.
