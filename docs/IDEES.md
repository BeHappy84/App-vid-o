# Idées pour KinéSuivi — liste priorisée (20/12/2026)

Liste préparée par le pilote pour Nathan. Chaque idée dit **ce qu'elle apporte** (au patient, au
kiné, au réentraînement à l'effort), **l'effort** (★ une soirée · ★★ quelques jours · ★★★ gros
chantier) et **qui peut la lancer** :

- 🟢 autonome (pas de contenu clinique, se vérifie par des tests) ;
- 🟡 autonome puis relecture de Nathan (rendu, ergonomie, texte clinique sourcé « à valider ») ;
- 🔴 Nathan d'abord (décision clinique, dépendance, VPS, ou ligne « l'app ne décide pas »).

Règle de tri : d'abord ce qui fait **mieux faire les exercices** ou **gagner du temps au kiné**,
pour un effort raisonnable. Les idées qui franchiraient la limite « dispositif médical » sont
listées à la fin, avec la raison.

## 1. Tout de suite (gros intérêt, petit effort)

| #   | Idée                                                                                                                                                                                    | Pour qui / intérêt                                                                | Effort | Autonomie                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------ | ----------------------------------- |
| 1   | **Séance en paysage** : lecteur 3D à gauche, compteur et bouton « Fait » à droite quand le téléphone est couché (aujourd'hui il faut défiler, vu pendant C16) — ✅ _fait le 21/12 (D8)_ | Patient : téléphone posé au sol pour un exercice allongé, le bouton reste visible | ★      | 🟡                                  |
| 2   | **Minuteur de tenue séparé du mouvement** (question N5) : « tiens 5 s » compté à l'écran et à la voix, indépendamment de l'animation                                                    | Patient : respecte la tenue prescrite ; kiné : dosage réellement fait             | ★★     | 🔴 (N5)                             |
| 3   | **Rappel « pas de séance depuis X jours » côté patient**, avec le même seuil que l'alerte du kiné (fixé par lui) — message neutre, jamais culpabilisant — ✅ _fait le 21/12 (D12)_      | Adhésion : le patient est prévenu avant que le kiné ne reçoive l'alerte           | ★      | 🟢                                  |
| 4   | **Mesures de suivi : graphique de la vitesse de marche** (distance du 6MWT / 360 s) affichée à côté de la distance, calcul seulement, sans norme                                        | Kiné : lecture habituelle en réadaptation ; aucune interprétation                 | ★      | 🟢                                  |
| 5   | **Copier le programme d'un patient vers un autre** (comme un modèle personnel du kiné) — ✅ _fait le 21/12 (D11)_                                                                       | Kiné : gagne du temps pour ses « programmes maison »                              | ★★     | 🟢                                  |
| 6   | **Raccourci « dernière séance » sur la fiche patient** : douleur avant/après, effort, FC, remarque, en une carte en haut — ✅ _fait le 21/12 (D9)_                                      | Kiné : lu en 5 s en début de séance au cabinet                                    | ★      | 🟢                                  |
| 7   | **Audit de mise en page dans la CI** (GitHub Actions gratuit pour un dépôt public, sinon sur le PC) : `audit:layout --quick` à chaque fusion                                            | Technique : un débordement ne revient plus en silence                             | ★      | 🔴 (N6 : Playwright dans le projet) |

## 2. Réentraînement à l'effort

| #   | Idée                                                                                                                                                                                                                                                                                                                                                             | Intérêt                                                                 | Effort | Autonomie               |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------ | ----------------------- |
| 8   | **Séance d'endurance fractionnée guidée** (marche ou vélo) : le kiné écrit « 6 × (3 min actif / 2 min récup) », l'app chronomètre et annonce les changements à la voix, puis demande effort et FC — _inspiration : EAPC 2021 (Ambrosetti), ATS/ERS 2013_ — ✅ _fait le 21/12 (D13)_                                                                              | Patient : fait le fractionné prescrit sans montre ; kiné : durée réelle | ★★     | 🟡                      |
| 9   | **Test de lever de chaise 1 minute et test de marche 2 minutes** (autres tests de terrain courants en réadaptation respiratoire et chez l'âgé), même modèle que A8                                                                                                                                                                                               | Kiné : tests faisables au domicile, sans couloir de 30 m                | ★      | 🟡 (sources à vérifier) |
| 10  | **Essoufflement et effort AVANT la séance** (Borg de repos) en plus de la fin, au choix du kiné                                                                                                                                                                                                                                                                  | Kiné : différence repos / fin (ATS 2002 note les deux)                  | ★      | 🟡                      |
| 11  | **Paliers d'endurance** : B7 pour la durée et le nombre de fractions (pas seulement séries × répétitions) — ✅ _fait le 21/12 (D15)_                                                                                                                                                                                                                             | Kiné : progression par paliers fixés à l'avance en réentraînement       | ★★     | 🟢                      |
| 28  | **Hauteur de la chaise notée pour le lever de chaise** (même logique que les conditions du 6MWT et du TUG, A15) — _Jones 1999 : chaise de 43 cm_                                                                                                                                                                                                                 | Kiné : deux mesures comparables d'une fois à l'autre                    | ★      | 🟡                      |
| 30  | **Historique de l'activité au quotidien lisible pour le kiné** : chiffres clés, tableau semaine par semaine (par activité, jours actifs, séances, écart), grille jour par jour, 8/12/26 semaines — seul repère : l'objectif du kiné — _inspiration : tableaux hebdomadaires des programmes de réadaptation (EAPC 2021, ATS/ERS 2013)_ — ✅ _fait le 21/12 (D14)_ | Kiné : suit le réentraînement semaine après semaine sans recompter      | ★      | 🟢                      |
| 31  | **Historique kiné : « intervalles » au lieu de « séries » pour un fractionné** (détail des séances, export CSV marqué « (fractionné) ») — _suite de D13_ — ✅ _fait le 21/12 (D16)_                                                                                                                                                                              | Kiné : lit juste ce que le patient a fait                               | ★      | 🟢                      |
| 12  | **Saisie de la FC par un capteur Bluetooth** (ceinture cardio standard « Heart Rate Profile ») dans l'app native                                                                                                                                                                                                                                                 | Patient : plus de saisie à la main ; dépendance et matériel             | ★★★    | 🔴                      |

## 3. Patient : comprendre, oser, continuer

| #   | Idée                                                                                                                                        | Intérêt                                                              | Effort | Autonomie |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------ | --------- |
| 13  | **« Pourquoi cet exercice ? »** : une phrase écrite par le kiné par exercice du programme, montrée dans la séance                           | Adhésion : on fait mieux ce qu'on comprend (éducation thérapeutique) | ★      | 🟢        |
| 14  | **Question de fin de séance « qu'est-ce qui a été difficile ? »** (choix simples : douleur, temps, compréhension, matériel) lue par le kiné | Kiné : repère vite ce qui bloque, sans entretien                     | ★      | 🟢        |
| 15  | **Pictogrammes FALC pour le matériel** (chaise, élastique, tapis) dans la liste de séance                                                   | Patients qui lisent mal : préparer le matériel avant de commencer    | ★      | 🟡        |
| 16  | **Lecture à voix haute de toute la fiche** en un bouton (B8 lit déjà une consigne), avec vitesse réglable                                   | Malvoyants, lecteurs faibles                                         | ★      | 🟢        |
| 17  | **Contraste renforcé** (troisième thème « contraste élevé », noir et jaune) — _inspiration : DSFR, réglages d'accessibilité des OS_         | Malvoyants                                                           | ★★     | 🟡        |
| 18  | **Traductions** (anglais, arabe, portugais, turc) des textes de l'interface, consignes restant écrites par le kiné                          | Patients non francophones (N10)                                      | ★★★    | 🔴 (N10)  |

## 4. Kiné : moins de saisie, plus de clarté

| #   | Idée                                                                                                                                    | Intérêt                                                  | Effort | Autonomie |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------ | --------- |
| 19  | **Tri et filtres du tableau de bord** : alertes non lues d'abord, « sans séance depuis… », « palier prêt » — ✅ _fait le 21/12 (D10)_   | Kiné : voit d'abord qui a besoin de lui                  | ★      | 🟢        |
| 20  | **Courrier au médecin pré-rempli** (rapport imprimable + mesures de suivi + texte libre du kiné), en PDF via l'impression du navigateur | Kiné : bilan de fin de série en quelques clics           | ★★     | 🟡        |
| 21  | **Bilan d'entrée et de sortie** structuré (douleur, mesures, objectifs du patient) et comparaison côte à côte                           | Kiné : montre le chemin parcouru ; aucune interprétation | ★★     | 🟡        |
| 22  | **Modèles : « Pour qui » relu par Nathan** (N1) puis statut « validé », et filtre « validés seulement »                                 | Kiné : confiance dans la bibliothèque                    | ★      | 🔴 (N1)   |
| 23  | **Raccourcis clavier dans l'éditeur de programme** (ajouter un exercice, dupliquer une ligne)                                           | Kiné sur ordinateur : prescription plus rapide           | ★      | 🟢        |

## 5. Technique et robustesse

| #   | Idée                                                                                                                                                               | Intérêt                                    | Effort | Autonomie |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ | ------ | --------- |
| 24  | **Tests de bout en bout** (parcours patient et kiné) avec Playwright dans le projet (N6)                                                                           | Moins de régressions                       | ★★     | 🔴 (N6)   |
| 25  | **Moins de fichiers au démarrage** (regroupement des petits morceaux, piste de A5b) si un vrai téléphone montre une ouverture lente                                | Ouverture en 3G                            | ★★     | 🟢        |
| 26  | **Sauvegarde du brouillon de programme** dans le téléphone (onglet fermé par erreur)                                                                               | Kiné : pas de saisie perdue                | ★      | 🟢        |
| 29  | **Clips 3D des 10 fiches D3 et D3b** (vélo : matériel à dessiner), avec `qc:clips`, contrôle à l'image et vignettes — ✅ _fait en partie le 21/12 (D3c, 6 sur 10)_ | Patient : voit le geste au lieu de le lire | ★★★    | 🟡        |
| 27  | **Export de toutes les données d'un patient** (droit d'accès, même fictif : bonne habitude RGPD)                                                                   | Préparation d'une future version réelle    | ★      | 🟢        |

## 6. Gardées en 🔴 car l'app déciderait à la place du kiné

| Idée                                                                                 | Pourquoi elle reste bloquée                                                                        |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Proposer un modèle de programme selon le diagnostic saisi                            | L'app choisirait le traitement : c'est le kiné qui choisit (règle 3, statut de dispositif médical) |
| Passer seule au palier suivant quand la séance est « facile »                        | Modification d'un programme par l'app (B7 rappelle, le kiné applique)                              |
| Colorer une mesure en vert/rouge selon des normes d'âge (6MWT, TUG, lever de chaise) | Interprétation clinique ; les normes ne s'appliquent pas à tous les patients                       |
| Calculer une zone de FC (Karvonen, 220 − âge)                                        | Décision d'intensité ; la fourchette vient de l'épreuve d'effort et du kiné (B11)                  |

## Ce qui attend Nathan avant tout le reste

1. Relire et passer en « validé » les fiches et modèles (N1) — le « Pour qui » des modèles est
   maintenant structuré pour aller vite.
2. Trancher N5 (minuteur de tenue) et N6 (Playwright dans le projet).
3. Essayer sur son téléphone : affichage (C16), menu (D5), recherche (D4), nom (D6), « Pour
   qui » des modèles (D7), conditions des tests de terrain (A15).
4. Fiches transferts lit/voiture, escalier avec canne et plancher pelvien (D3b) : donner une
   source (ou ouvrir PubMed / HAS au réseau des sessions cloud) ; sans source relue, le pilote
   n'écrit pas de contenu clinique.
