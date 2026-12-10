# Prompt de démarrage pour Claude Code

## Avant de lancer Claude Code

1. Crée un dossier `kine-app`, puis un sous-dossier `docs` dedans.
2. Mets `CAHIER_DES_CHARGES.md` dans `kine-app/docs/`.
3. Ouvre un terminal dans `kine-app`, lance `claude`.
4. Complète les crochets [ ] ci-dessous, puis copie-colle tout le bloc.

---

## Le prompt à coller

```
Salut ! On va développer ensemble KinéSuivi, une app (PWA) de suivi de rééducation pour kinés et patients, avec des exercices animés en 3D.

1. Lis d'abord en entier docs/CAHIER_DES_CHARGES.md. C'est la référence du projet : stack, modèle de données, règles, phases. Respecte-le, et si quelque chose te semble faux ou impossible, dis-le-moi au lieu de le contourner.

2. Les règles les plus importantes :
- Budget 0 € : uniquement des outils gratuits ou open source, aucune API payante, aucun service qui demande une carte bancaire. Demande-moi avant d'ajouter une dépendance.
- Données fictives uniquement : mon VPS n'est pas certifié HDS.
- L'app ne diagnostique pas, ne recommande pas et ne modifie jamais un programme d'elle-même : c'est le kiné qui décide.
- On avance une phase à la fois. À la fin de chaque phase : récap, comment tester, commit, puis tu t'arrêtes et tu attends mon feu vert.
- Parle-moi en français. Je suis étudiant en kiné, avec des bases en HTML/CSS/JS et en Python, mais n'hésite pas à utiliser du code avancé si c'est la meilleure solution : si je ne comprends pas, je te demanderai et tu m'expliqueras en détail.
- L'app est d'abord une PWA, mais elle doit être prête dès le départ à devenir une app Android et iOS avec Capacitor, sans réécriture (section 12 bis).
- Ne touche pas à mon VPS avant la phase 6, et même là rien sans mon accord.

3. Mon contexte :
- Mon ordinateur : [Windows / Mac / Linux]
- Mon téléphone : [Android / iPhone] — accès à un Mac pour tester l'app iOS : [oui / non]
- Déjà installé : [Node.js ? Git ? Blender ? — mets ce que tu sais]
- Compte GitHub : [oui / non]
- Mon VPS : [hébergeur, système (ex. Ubuntu 24.04), RAM, disque]
- Ce qui tourne déjà sur le VPS : [ex. un site sous nginx, un bot Python, Docker… ou « je ne sais pas »]
- Nom de domaine : [oui, lequel / non]

4. Ce que je te demande maintenant :
a) Crée CLAUDE.md à la racine (80 lignes maximum) : résumé du projet, stack, règles de travail et commandes utiles, avec un lien vers docs/CAHIER_DES_CHARGES.md pour le détail.
b) Vérifie mon environnement (Node, npm, Git) et donne-moi les commandes exactes pour installer ce qui manque.
c) Présente-moi ton plan pour la phase 0 et pose-moi tes questions bloquantes (5 au maximum) avant d'écrire du code.
d) Une fois mes réponses reçues, réalise uniquement la phase 0, puis arrête-toi avec le récap et les étapes pour tester.
```

---

## Pour les sessions suivantes

Claude Code relit `CLAUDE.md` tout seul à chaque session. Pour reprendre :

```
Relis CLAUDE.md et docs/JOURNAL.md. On en était à la phase [X]. Fais-moi un point rapide sur ce qui est fait et ce qui reste, puis attaque la phase [X] en suivant le cahier des charges.
```

Pour la mise en ligne (phase 6) :

```
On passe à la phase 6 (VPS). Commence par l'audit en lecture seule décrit dans la section 12 du cahier des charges : donne-moi les commandes une par une, je te colle les résultats. Ne modifie rien sur le serveur sans mon accord.
```
