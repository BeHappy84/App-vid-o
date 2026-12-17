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
| A1 | **Masquer `dosage_reference` aux patients** : déplacer le champ dans une collection lisible seulement par les kinés (migration + reprise des données + seed), l'API patient ne le renvoie plus | ★★ | à faire | Test de règle : un patient qui lit un exercice de son programme ne reçoit pas le repère de dosage ; un kiné le lit et le modifie ; limite retirée du journal |
| A2 | **Export CSV de l'assiduité** pour le kiné (par patient et par programme), sans dépendance (CSV écrit à la main, séparateur `;` pour Excel français, BOM UTF-8) | ★ | à faire | Logique pure testée (échappement, dates en heure de Paris) ; bouton dans la fiche patient ; marche en natif (partage du fichier via `platform.ts`) |
| A3 | **Vue par défaut par exercice** : champ `default_view` (face, profil, 3/4) **choisi par le kiné** dans la fiche, utilisé par le lecteur ; rien n'est déduit par l'app | ★ | à faire | Migration + test de règle ; le lecteur s'ouvre sur la vue choisie ; vue actuelle si le champ est vide |
| A4 | **Audit d'accessibilité** des écrans patient et kiné (contraste, focus visible, cibles ≥ 48 px, libellés, ordre de lecture, rien porté par la seule couleur), puis corrections | ★★ | à faire | Rapport dans `docs/` écran par écran ; défauts corrigés ou listés avec la raison |
| A5 | **Performance sur téléphone modeste** : mesurer le temps d'ouverture d'une séance et du lecteur 3D (processeur ralenti, réseau 3G simulé), réduire ce qui pèse (taille des bundles, chargements) | ★★ | à faire | Mesures avant/après dans le journal ; aucun test cassé |
| A6 | **Robustesse hors ligne** : cas limites de la file d'envoi des séances (deux séances hors ligne, application fermée pendant l'envoi, jeton expiré) | ★ | à faire | Tests Vitest pour chaque cas ; comportement documenté |
| A7 | **Tests des règles d'accès : revue de couverture** — chaque règle de chaque collection a un test « autorisé » et un test « refusé » | ★ | à faire | Tableau collection × action dans le journal, aucune case vide |

## 🟡 Autonome, puis relecture par Nathan

| ID  | Tâche | Effort | Statut | Critère de fin |
| --- | ----- | ------ | ------ | -------------- |
| B1 | **Mode sombre** et respect de la taille de texte du téléphone (préférences système), contraste élevé conservé | ★★ | à faire | Toutes les pages relues en clair et en sombre (captures) ; contraste ≥ 4,5:1 vérifié par calcul |
| B2 | **Finitions du rendu 3D** : ombre de contact sous le corps, sol et fond plus travaillés, sans fichier à télécharger | ★ | à faire | Captures avant/après de 5 exercices ; même fluidité sur téléphone |
| B3 | **Consignes lues à voix haute** pendant la séance (synthèse vocale du navigateur, gratuite et hors ligne), bouton pour couper | ★★ | à faire | Marche en PWA ; en natif, si la synthèse du navigateur ne marche pas, la tâche passe en 🔴 (plugin = dépendance à demander) |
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

## Historique du pilotage

Une ligne par passage de l'agent : date, tâche, résultat, commit.

| Date | Tâche | Résultat |
| ---- | ----- | -------- |
| 17/12/2026 | — | Backlog créé, agent pilote ajouté |
