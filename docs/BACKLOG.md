# Backlog — KinéSuivi

Liste des tâches à faire après les phases 0 à 7, tenue à jour par l'agent **pilote**
(`.claude/agents/pilote.md`) et par Nathan. Ce fichier est la « mémoire » du pilotage :
l'agent y lit quoi faire, et y écrit où il en est.

Origine des idées : [PISTES_AMELIORATION.md](PISTES_AMELIORATION.md) (nuit du 10/12) et le
point du 17/12/2026.

## Comment lire ce fichier

**Niveau d'autonomie** (qui peut lancer la tâche) :

- 🟢 **Autonome** : pas de contenu clinique, pas de nouvelle dépendance, pas de VPS, le
  résultat se vérifie par des tests. L'agent peut la faire seul.
- 🟡 **Autonome, puis relecture** : l'agent peut la faire seul, mais le résultat se juge à
  l'œil (rendu, ergonomie). Nathan valide avant que la tâche passe en « Fait ».
- 🔴 **Nathan d'abord** : décision clinique, nouvelle dépendance, VPS, choix de conception,
  ou travail que seul Nathan peut faire (filmer, relire, tester sur son téléphone).
  L'agent ne la commence pas ; il peut préparer les questions.

**Effort** : ★ une soirée · ★★ quelques jours · ★★★ gros chantier.

**Statut** : `à faire` · `en cours` · `à relire` (fait, attend Nathan) · `fait` · `bloqué`
(avec la raison).

Une tâche n'est « fait » que si son **critère de fin** est rempli et vérifié.

---

## 🟢 Autonome

| ID  | Tâche | Effort | Statut | Critère de fin |
| --- | ----- | ------ | ------ | -------------- |
| A1 | **Masquer `dosage_reference` aux patients** : déplacer le champ dans une collection lisible seulement par les kinés (migration + reprise des données + seed), l'API patient ne le renvoie plus | ★★ | **fait** (17/12) | Test de règle : un patient qui lit un exercice de son programme ne reçoit pas le repère de dosage ; un kiné le lit et le modifie ; limite retirée du journal |
| A2 | **Export CSV de l'assiduité** pour le kiné (par patient et par programme), sans dépendance (CSV écrit à la main, séparateur `;` pour Excel français, BOM UTF-8) | ★ | **fait** (17/12), sauf natif | Logique pure testée (échappement, dates en heure de Paris) ; bouton dans la fiche patient ; marche en natif (partage du fichier via `platform.ts`) — en natif, le bouton est remplacé par une note : partager un fichier demande deux plugins Capacitor (voir A10) |
| A3 | **Vue par défaut par exercice** : champ `default_view` (face, profil, 3/4) **choisi par le kiné** dans la fiche, utilisé par le lecteur ; rien n'est déduit par l'app | ★ | **fait** (17/12) | Migration + test de règle ; le lecteur s'ouvre sur la vue choisie ; vue actuelle si le champ est vide |
| A4 | **Audit d'accessibilité** des écrans patient et kiné (contraste, focus visible, cibles ≥ 48 px, libellés, ordre de lecture, rien porté par la seule couleur), puis corrections | ★★ | **fait** (17/12) | Rapport dans `docs/` écran par écran ; défauts corrigés ou listés avec la raison |
| A5 | **Performance sur téléphone modeste** : mesurer le temps d'ouverture d'une séance et du lecteur 3D (processeur ralenti, réseau 3G simulé), réduire ce qui pèse (taille des bundles, chargements) | ★★ | à faire | Mesures avant/après dans le journal ; aucun test cassé |
| A6 | **Robustesse hors ligne** : cas limites de la file d'envoi des séances (deux séances hors ligne, application fermée pendant l'envoi, jeton expiré) | ★ | **fait** (17/12) | Tests Vitest pour chaque cas ; comportement documenté |
| A7 | **Tests des règles d'accès : revue de couverture** — chaque règle de chaque collection a un test « autorisé » et un test « refusé » | ★ | **fait** (17/12) | Tableau collection × action dans le journal, aucune case vide |
| A8 | **Mesures de suivi saisies par le kiné** (tests fonctionnels répétés : lever de chaise 30 s, Timed Up and Go, test de marche de 6 min) avec date, valeur et courbe dans la fiche patient ; l'app n'interprète pas (pas de « normal / anormal ») — *inspiration : Jones 1999 (déjà cité dans la bibliothèque), recommandations ATS 2002 sur le test de marche de 6 min, bilans de la HAS* | ★★ | à faire | Migration + tests de règles (patient : lecture seule des siennes, ou rien — à trancher au moment de la tâche) ; graphique avec résumé + tableau (règle du projet) ; sources citées pour chaque test |
| A10 | **Export CSV dans l'app native** : écrire le fichier puis ouvrir la feuille de partage du téléphone (plugins `@capacitor/filesystem` et `@capacitor/share`, licence MIT), branchés derrière `platform.download()` | ★ | à faire | Essai sur un vrai Android (Nathan) : le fichier s'ouvre dans un tableur ; rien ne change en PWA |
| A11 | **Rappels de séance muets pendant une pause datée** (B10) : aujourd'hui les rappels hebdomadaires du téléphone continuent de sonner pendant la pause décidée par le kiné ; les remplacer pendant la pause par des rappels ponctuels qui reprennent le jour de la reprise, sans que le patient ait à rouvrir l'app | ★★ | à faire | Logique pure testée (`reminders.ts` : dates à programmer autour d'une pause) ; essai sur Android par Nathan |
| A9 | **Description textuelle du mouvement à côté de l'animation 3D** pour les lecteurs d'écran (le lecteur 3D est une image animée muette) : texte alternatif construit à partir de la position de départ et des consignes déjà saisies, et commande « mettre en pause l'animation » accessible au clavier — *inspiration : WCAG 2.2 critères 1.1.1 et 2.2.2 (« Pause, Stop, Hide »), RGAA 4.1 thèmes 1 et 13* | ★ | **fait** (17/12) | Test Vitest de la construction du texte ; vérification clavier + lecteur d'écran (arbre d'accessibilité Playwright) |

## 🟡 Autonome, puis relecture par Nathan

| ID  | Tâche | Effort | Statut | Critère de fin |
| --- | ----- | ------ | ------ | -------------- |
| B1a | **Texte agrandi** (taille de police du téléphone jusqu'à 200 %) : rien ne déborde, aucun mot coupé sur les boutons principaux — découpé de B1 le 17/12 | ★ | **fait** (17/12) | Pages patient mesurées à 150 % et 200 % sur 390 px : aucun débordement (captures) |
| B1b | **Mode sombre** (préférence système), contraste élevé conservé ; impression toujours en clair ; couleurs des graphiques et du lecteur 3D adaptées — découpé de B1 le 17/12 | ★★ | à faire | Toutes les pages relues en clair et en sombre (captures) ; contraste ≥ 4,5:1 vérifié par calcul (axe) |
| B2 | **Finitions du rendu 3D** : ombre de contact sous le corps, sol et fond plus travaillés, sans fichier à télécharger | ★ | à faire | Captures avant/après de 5 exercices ; même fluidité sur téléphone |
| B3 | **Consignes lues à voix haute** pendant la séance (synthèse vocale du navigateur, gratuite et hors ligne), bouton pour couper | ★★ | à faire | Marche en PWA ; en natif, si la synthèse du navigateur ne marche pas, la tâche passe en 🔴 (plugin = dépendance à demander) |
| B5 | **Effort perçu (échelle de Borg CR10) et durée en fin de séance**, pour le réentraînement à l'effort : le patient indique l'effort ressenti (0 à 10, avec les libellés de l'échelle et un repère visuel non porté par la couleur) et la durée ; le kiné voit l'évolution et la « charge de séance » (effort × durée) ; une alerte seulement si le kiné a fixé un seuil — *inspiration : Borg 1982 (échelle CR10), Foster 2001 (méthode session-RPE), HAS 2022 « Consultation et prescription médicale d'activité physique », programmes de réadaptation cardiaque et respiratoire* | ★★ | **à relire** (17/12) | Migration + tests de règles ; logique pure testée (charge, seuil) ; écran patient relu sur téléphone (capture) ; sources dans le code et le journal |
| B6 | **Activité au quotidien** : le patient note ses minutes de marche (ou d'une autre activité) du jour, en un geste ; objectif hebdomadaire **fixé par le kiné**, affiché sans jugement (« 75 min sur 150 ») — *inspiration : OMS 2020 (activité physique, 150 min/semaine pour l'adulte), réadaptation respiratoire (BPCO) où la marche au quotidien est le cœur du programme* | ★★ | **à relire** (17/12) | Migration + tests de règles ; saisie possible hors ligne (file d'envoi existante) ; écran relu sur téléphone |
| B7 | **Paliers de progression planifiés par le kiné** : le kiné prépare d'avance « semaines 1-2 : 2 × 10, semaines 3-4 : 3 × 10 » ; à la date prévue, l'app **rappelle au kiné** que le palier suivant est prêt, et c'est lui qui l'applique d'un clic (jamais de bascule automatique, règle 3) — *inspiration : principes de surcharge progressive (ACSM 2009, déjà cité) et des applis de programmes à domicile (Physitrack, Wibbi) qui proposent des progressions programmées* | ★★★ | à faire | Logique pure testée (palier courant, rappel) ; test : aucun programme n'est modifié sans action du kiné |
| B8 | **Mode « lecture facile »** côté patient : texte plus grand, phrases courtes, pictogrammes pour position de départ / mouvement / respiration, bouton « relire » — *inspiration : FALC (Facile à lire et à comprendre, règles européennes Inclusion Europe), design system NHS (contenu pour faible littératie), DSFR* | ★★ | à faire | Réglage mémorisé sur l'appareil ; captures avant/après ; consignes simplifiées marquées « à valider » par Nathan (contenu clinique) |
| B9 | **Récompenses de régularité « à la Duolingo »** (idée de Nathan, 17/12) : jauge de la semaine, série de **semaines** tenues (objectif du kiné atteint), badges d'étapes, encouragements en tutoiement ; on récompense le fait de suivre la prescription, jamais d'en faire plus (comptage plafonné) ; jours de repos, douleur (semaine concernée et suivante) et pause du programme ne cassent jamais la série ; aucun classement, aucun score pour le kiné ; masquable par le patient — *inspiration : Duolingo (série, « gel de série »), Mazeas et al. 2022 (méta-analyse JMIR, gamification et activité physique), Argent et al. 2018 (adhésion aux programmes à domicile)* | ★★ | **à relire** (17/12) | Logique pure testée (fuseau Europe/Paris, changements d'heure, début en milieu de semaine, repos, hors ligne) ; captures téléphone ; rien porté par la couleur, animations coupées si « réduire les animations » |
| B10 | **Pause de programme datée, décidée par le kiné** (« du 20 au 27 : pause, reprise après la consultation ») : le patient voit « programme en pause jusqu'au … », pas d'alerte d'inactivité pendant la pause, série de régularité gelée sur ces semaines (aujourd'hui seul le gel « tous les exercices en pause » existe, et seulement pour la semaine en cours) — *inspiration : « gel de série » de Duolingo, besoin clinique d'une pause après une poussée douloureuse ou une chirurgie* | ★★ | **à relire** (17/12) | Migration + tests de règles (kiné seul) ; logique pure testée (inactivité, série) |
| B4 | **Relecture des 148 clips** générée automatiquement : planche contact (face + profil de chaque clip) pour que Nathan relise vite | ★ | à faire | Une page HTML ou un PDF avec toutes les planches, rangées par région |

## 🔴 Nathan d'abord

| ID  | Tâche | Ce qu'il faut de Nathan | Statut |
| --- | ----- | ----------------------- | ------ |
| N1 | **Relecture clinique des 156 fiches** (passer en « validé », corriger dosages et consignes) | Son œil de kiné ; l'agent peut préparer une fiche de relecture par région | à faire |
| N2 | **Avatar définitif** (MPFB2 / MakeHuman dans Blender, CC0) | Générer l'avatar avec Blender MCP sur son PC, puis commiter le `.glb` | à faire |
| N3 | **Essai de capture de mouvement** sur un exercice (MediaPipe ou Rokoko Vision) | Choisir l'outil (licence), filmer l'exercice de face et de profil | à faire |
| N4 | **Mascotte** : intégration dans l'app | Fichier `.glb` corrigé dans `assets-3d/mascotte/` ; dire où elle apparaît | à faire |
| N5 | **Durée des répétitions** (4,5 à 7 s avec la tenue, contre 2 à 4 s dans la charte) | Décider : garder, ou séparer mouvement et tenue (minuteur) | à faire |
| N6 | **Tests de bout en bout** (parcours patient et kiné dans un vrai navigateur) | Accord pour ajouter Playwright au projet (Apache 2.0) | à faire |
| N7 | **Muscles ciblés en surbrillance** | Accord sur l'approche (mannequin découpé par zones, dépend de N2) | à faire |
| N8 | **8 exercices non animés** (doigts, marche en huit, se relever du sol) | Dépend de N2 (avatar avec doigts) ou de N3 | bloqué |
| N9 | **Test avec 5 personnes** non soignantes sur l'espace patient | Trouver les testeurs ; l'agent prépare le scénario et la grille | à faire |
| N10 | **Traductions** (patients non francophones) | Décider si c'est utile pour le prototype | à faire |

---

## Prochaine tâche

**B8 — Mode « lecture facile » côté patient.** Pourquoi : après l'accessibilité technique
(A4, B1a), le prochain obstacle est la compréhension : patients qui lisent mal le français ou
fatigués. Texte plus grand, phrases courtes, pictogrammes, bouton « relire ». Le contenu
simplifié reste « à valider » par Nathan. Ensuite : B1b (mode sombre), A8 (mesures de suivi).

## Historique du pilotage

Une ligne par passage de l'agent : date, tâche, résultat, commit.

| Date | Tâche | Résultat |
| ---- | ----- | -------- |
| 17/12/2026 | — | Backlog créé, agent pilote ajouté |
| 17/12/2026 | A1 Repères de dosage masqués aux patients | Fait : collection `exercise_dosages` kinés seulement, données reprises, transaction exercice + repère ; check, 1563 tests, 76 tests de règles, lint, build OK ; vérifié à l'écran et par requête patient. Idées ajoutées : A8, A9, B5 à B8. Prochaine tâche choisie : **B5** (effort perçu Borg + durée) |
| 17/12/2026 | B5 Effort perçu (CR10) et durée de séance | À relire par Nathan : écran de fin de séance (effort + durée mesurée ajustable), seuil d'effort facultatif du kiné, alerte `effort_eleve` (information seulement), courbes effort et charge hebdomadaire ; check, tests, tests de règles, lint, build OK |
| 17/12/2026 | B9 Récompenses de régularité | À relire par Nathan : jauge de semaine, série de semaines, 6 badges, nouveau badge annoncé après l'envoi, réglage « masquer » ; rien sur le serveur (tout est recalculé, rien ne se perd) ; check, tests, tests de règles, lint, build OK |
| 17/12/2026 | A9 Description textuelle du lecteur 3D | Fait : description construite depuis la fiche (départ, mouvement, respiration, matériel, côté), reliée par aria-describedby (vérifiée dans l'arbre d'accessibilité de Chromium) ; nom accessible du bouton lecture/pause aligné sur le texte visible (WCAG 2.5.3) ; check, tests, tests de règles, lint, build OK |
| 17/12/2026 | A7 Couverture des règles d'accès | Fait : grille `tests/rules/coverage.test.ts` (11 collections × 5 actions, cas autorisé + cas refusé, base laissée intacte), tableau dans le journal ; ordre des fichiers mélangé 3 fois : vert ; check, tests, tests de règles (107), lint, build OK |
| 17/12/2026 | B6 Activité au quotidien | À relire par Nathan : carnet `daily_activities` (marche, vélo, autre ; aujourd'hui ou hier ; +10 / +30 / −10), objectif hebdomadaire facultatif du kiné, saisie hors ligne, graphique et tableau côté kiné ; check, tests, tests de règles (114), lint, build OK |
| 17/12/2026 | A2 Export CSV pour le kiné | Fait (navigateur) : deux fichiers depuis la fiche patient (séances détaillées ; assiduité par semaine et par programme), `;` + virgule décimale + BOM pour Excel, dates en heure de Paris, protection contre l'injection de formules ; en natif : note à la place du bouton, suite en A10 ; check, tests, tests de règles, lint, build OK |
| 17/12/2026 | B10 Pause de programme datée | À relire par Nathan : le kiné fixe premier et dernier jour + message ; le patient voit « en pause jusqu'au … », plus de bouton « Commencer » pendant la pause ; aucune alerte d'inactivité pendant, décompte repris au lendemain ; série gelée sur les jours de pause ; check, tests (1668), tests de règles (122), lint, build OK |
| 17/12/2026 | A6 Robustesse hors ligne | Fait : 2 défauts corrigés qui pouvaient PERDRE une séance (serveur momentanément indisponible 502/503 et session expirée étaient pris pour des refus définitifs) ; séance rangée dans la file avant l'envoi (app fermée pendant l'envoi) ; renvois concurrents sans écrasement (séances et activité) ; 23 tests, dont 13 échouent sur l'ancien code ; essai réel 503 → gardée → renvoyée ; check, tests, tests de règles, lint, build OK |
| 17/12/2026 | A4 Audit d'accessibilité | Fait : 21 écrans (axe-core + cibles + 320 px + clavier) ; 7 défauts corrigés (bandeau hors zone, `<main>` manquant, nom vocal ≠ texte visible, champs et boutons patient < 48 px, échelle de douleur qui débordait à 320 px, groupes radio sans flèches) ; rapport `docs/AUDIT_ACCESSIBILITE.md`, outil rejouable `web/scripts/a11y-audit.mjs` ; reste : vrais lecteurs d'écran (Nathan), B1, B8 ; check, tests, tests de règles, lint, build OK |
| 17/12/2026 | B1a Texte agrandi | Fait : à 200 % de texte sur 390 px, 5 écrans patient débordaient (menu, boutons d'activité, commandes du lecteur 3D, en-tête du calendrier, badges) ; tout passe maintenant à la ligne, « Commencer » reste entier ; 0 débordement à 150 % et 200 % ; audit A4 rejoué : 21 écrans sans défaut ; B1 découpé en B1a / B1b ; check, tests, tests de règles, lint, build OK |
| 17/12/2026 | A3 Vue de départ de l'animation | Fait : champ `default_view` choisi par le kiné (face, profil, trois-quarts par défaut), lecteur patient et kiné ; **2 défauts du lecteur corrigés** : en miroir (côté droit) la caméra reste du même côté (jambe qui travaille cachée) → vue miroir ; exercices allongés et à quatre pattes : « Profil » regardait par la tête ou par derrière → vues relatives au corps ; check, tests, tests de règles (125), lint, build OK |
