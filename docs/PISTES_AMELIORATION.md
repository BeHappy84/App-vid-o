# Pistes d'amélioration — KinéSuivi

Document de travail écrit pendant la nuit du 10 au 11/12/2026, à trier avec Nathan.
Rien de ce qui suit n'est codé : ce sont des propositions, classées par intérêt et par effort.
Règle 3 du projet rappelée partout : **l'app n'invente pas de contenu clinique et ne décide
rien** ; tout exercice ajouté passe par la relecture d'un kiné (statut « à valider »).

---

## 1. Exercices à ajouter (pistes sourcées)

Chaque piste s'appuie sur une source **déjà utilisée** dans `scripts/exercise-library.js`
(références vérifiées cette nuit). Avant d'écrire une fiche : relire le texte intégral (pas
seulement le résumé), noter muscles, consignes et dosage **tels qu'écrits dans la source**.

### Hanche et genou

| Exercice                                  | Source de départ                                                                             | Intérêt                                               | Matériel / 3D                     |
| ----------------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------- | --------------------------------- |
| Clam (« coquillage »), couché sur le côté | DiStefano 2009 (EMG fessiers)                                                                | progression avant l'abduction couchée, très prescrit  | tapis — facile à animer           |
| Marche latérale avec élastique            | DiStefano 2009                                                                               | moyen fessier en charge                               | élastique aux genoux              |
| Soulevé de terre sur une jambe            | DiStefano 2009                                                                               | grand fessier + équilibre                             | aucun — IK du pied d'appui        |
| Pont fessier sur une jambe                | Ekstrom 2007                                                                                 | progression du pont fessier (lien « plus difficile ») | tapis — réutilise le pont         |
| Montée de marche latérale                 | Ekstrom 2007                                                                                 | quadriceps/fessiers, fonctionnel (escaliers)          | marche (nouvel accessoire `step`) |
| Mini-squat / squat contre le mur          | **à sourcer** (Jette 2020 recommande le renforcement après PTG, sans détailler cet exercice) | progression de l'assis-debout                         | mur (existe déjà)                 |

### Tronc

| Exercice                           | Source de départ           | Intérêt                                        | Matériel / 3D                                    |
| ---------------------------------- | -------------------------- | ---------------------------------------------- | ------------------------------------------------ |
| Gainage latéral (planche latérale) | Ekstrom 2007               | progression après la quadrupédie               | tapis                                            |
| Gainage ventral (planche)          | Ekstrom 2007               | idem ; versions genoux au sol / pieds au sol   | tapis                                            |
| Marche / activité aérobie          | HAS lombalgie 2019 et 2024 | la HAS met l'activité physique au premier plan | pas d'animation : fiche texte + suivi en minutes |

### Épaule et cou

| Exercice                                        | Source de départ                                                        | Intérêt                            | Matériel / 3D                              |
| ----------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------ |
| Rotation externe couché sur le côté             | Reinold 2004 (meilleure activation EMG de l'infra-épineux dans l'étude) | alternative sans élastique         | haltère léger (nouvel accessoire `weight`) |
| Abduction horizontale à plat ventre             | Reinold 2004                                                            | coiffe postérieure, trapèze        | table / tapis                              |
| Rotation externe à 90° d'abduction              | Reinold 2004                                                            | phase tardive (sportifs lanceurs)  | élastique                                  |
| Renforcement scapulaire (rétraction, élastique) | Blanpied 2017 (exercices cervico-scapulo-thoraciques)                   | complément de la rentrée du menton | élastique                                  |

### Cheville

| Exercice                                     | Source de départ                                           | Intérêt                                           | Matériel / 3D               |
| -------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------- | --------------------------- |
| Équilibre unipodal yeux fermés / sur coussin | Vuurberg 2018 (entraînement neuromusculaire après entorse) | progression de l'équilibre existant               | coussin (nouvel accessoire) |
| Montée sur pointe sur une jambe              | Hébert-Losier 2017 (test de montée sur pointe)             | progression de l'exercice existant, aussi un test | chaise / mur                |
| Alphabet de la cheville                      | **à sourcer** (pas trouvé dans nos références)             | mobilité précoce, très prescrit                   | assis                       |

**Conseil d'organisation** : faire les fiches par **familles de progression** (ex. pont → pont
une jambe ; abduction couchée → clam → marche latérale), puis remplir les liens « plus facile /
plus difficile », que le kiné voit déjà dans la bibliothèque.

---

## 2. Sources d'inspiration pour l'interface (gratuites)

| Ressource                                                          | Pourquoi                                                                                                            |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| **NHS Design System** (service-manual.nhs.uk)                      | système conçu pour la santé : formulaires, messages d'alerte, ton bienveillant, testé avec des patients âgés        |
| **DSFR** — Système de design de l'État (systeme-de-design.gouv.fr) | en français, accessible (RGAA), sous licence ouverte : formulations et composants réutilisables comme modèles       |
| **GOV.UK Design System**                                           | modèles de pages « une question par page » : idéal pour le ressenti de fin de séance                                |
| **WCAG 2.2 / RGAA 4**                                              | référentiels d'accessibilité : contraste, cibles tactiles, focus visible                                            |
| **Material Design 3** et **Apple Human Interface Guidelines**      | conventions Android/iOS : barre du bas, retour, tailles de texte système (utile avec Capacitor)                     |
| **Inclusive Components** (Heydon Pickering)                        | recettes de composants accessibles (onglets, curseurs, notifications)                                               |
| **Laws of UX** (lawsofux.com)                                      | principes courts (Fitts, Hick…) pour justifier un choix d'écran                                                     |
| Applis d'exercices à domicile (Physitrack, MedBridge, PhysiaX…)    | **inspiration seulement** (produits commerciaux) : fiche avec vidéo/3D en haut, minuteur, ressenti en fin de séance |

Méthode proposée : pour chaque écran patient, regarder le composant équivalent du NHS ou du
DSFR, et tester l'écran à voix haute avec une personne non soignante (5 utilisateurs suffisent
pour trouver l'essentiel des problèmes).

---

## 3. Axes d'amélioration (priorisés)

Effort : ★ = une soirée, ★★ = quelques jours, ★★★ = gros chantier.

### Priorité haute

1. **Relecture clinique des fiches** (156 depuis le 11/12, Nathan) : valider/passer en « validé », corriger les
   dosages et les consignes. Sans ça, rien ne doit sortir du prototype. ★
2. ~~**Vue par défaut par exercice**~~ : **fait le 12/12/2026** (champ `default_view`
   choisi par le kiné dans le formulaire, vide = trois-quarts). Reste : les boutons de vue
   sont fixes par rapport à la pièce, pas au corps (allongé, « Face » montre le côté).
3. **Durée des clips** : décider si les répétitions de 4,5 à 7 s (tenues incluses) sont
   acceptables ou s'il faut séparer « mouvement » et « tenue » (minuteur à l'écran). ★
4. ~~**Masquer `dosage_reference` côté API patient**~~ : **fait le 12/12/2026**
   (`pb_hooks/field_visibility.pb.js`, voir le journal).

### Priorité moyenne

5. **Muscles ciblés en surbrillance** sur le mannequin (couleur d'accent **et** motif ou
   étiquette : jamais la couleur seule, règle d'accessibilité). Demande un mannequin découpé par
   zones. ★★
6. **Avatar définitif** (MakeHuman, squelette « Game engine ») : à faire **avant** d'avoir
   beaucoup de clips Blender (voir PIPELINE_3D, section 5). ★★
7. **Clips par capture vidéo** (FreeMoCap, open source) pour les mouvements complexes que la
   génération par le code rend mal (colonne, épaule). ★★★
8. **Consignes audio** (synthèse vocale du téléphone, gratuite et hors ligne) pendant la
   séance : utile quand le téléphone est posé loin. ★★
9. ~~**Fiche imprimable / PDF**~~ : existait déjà (« Imprimer la fiche programme », fiche
   du patient) ; **vignettes des exercices ajoutées le 12/12/2026**.

### Plus tard

10. ~~**Mode sombre** et **grande police**~~ : mode sombre = charte « Club » ; **grande police
    faite le 12/12/2026** (tailles en rem, mise en page vérifiée jusqu'à 200 %).
11. **Traductions** (patients non francophones) : toutes les chaînes déjà en un seul endroit
    faciliteraient le travail. ★★★
12. ~~**Statistiques d'assiduité exportables**~~ : **fait le 12/12/2026** (bouton « Exporter
   les séances (CSV) » du rapport de suivi ; navigateur seulement, pas dans l'app native).

---

## 4. Idées écartées (contraires aux règles du projet)

- Proposer automatiquement un dosage ou une progression au patient : **non** (règle 3).
- Détecter la posture du patient par la caméra pour « corriger » le mouvement : relève du
  dispositif médical ; hors du cadre d'un prototype.
- Services payants de capture de mouvement ou d'avatars : **non** (budget 0 €).
