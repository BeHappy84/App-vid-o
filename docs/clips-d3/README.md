# Clips 3D des fiches D3 et D3b — contrôle à l'image (21/12/2026)

Six images par clip, prises dans le vrai lecteur 3D de l'app (lecture, pause tous les
sixièmes de boucle), vue de profil puis de face. But : vérifier ce que le contrôle
automatique (`npm run qc:clips`) ne voit pas — corps qui flotte, main à 90°, geste parasite,
matériel qui cache le geste.

| Clip                         | Profil                                           | Face                                           | Remarque                                                                             |
| ---------------------------- | ------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| Vélo d'appartement           | `velo-appartement-profil.jpg`                    | `velo-appartement-face.jpg`                    | vélo dessiné par `props.ts` (pédales non dessinées : le pied tourne autour de l'axe) |
| Lever rapide de chaise       | `lever-rapide-chaise-profil.jpg`                 | `lever-rapide-chaise-face.jpg`                 | même geste que l'assis-debout, lever en 1 s, rassis en 2,5 s                         |
| Marche en double tâche       | `marche-double-tache-profil.jpg`                 | `marche-double-tache-face.jpg`                 | marche sur place ; la tâche (compter) ne se voit pas                                 |
| Pas chassés                  | `pas-chasses-changements-direction-profil.jpg`   | `pas-chasses-changements-direction-face.jpg`   | trois pas à gauche, trois à droite                                                   |
| Abduction de hanche statique | `abduction-hanche-isometrique-couche-profil.jpg` | `abduction-hanche-isometrique-couche-face.jpg` | statique : ceinture aux genoux, rien ne bouge (voulu)                                |
| Squat sur plan incliné       | `squat-declive-excentrique-profil.jpg`           | `squat-declive-excentrique-face.jpg`           | planche à 25° dessinée par `props.ts` ; chaise du côté opposé à la caméra de profil  |

Pas de clip (raison dans `web/src/lib/viewer/clips/complements.ts`) : pied court (geste
interne au pied), écarter le pouce (pas de doigts), petits sauts et reprise de la course (phase
en l'air ; la course sans vol essayée se lisait comme une marche raide).
