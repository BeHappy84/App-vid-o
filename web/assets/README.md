# Images sources des apps natives

Logo de KinéSuivi (le même que `static/favicon.svg`) aux formats attendus par
`@capacitor/assets`, qui fabrique toutes les tailles d'icônes et d'écrans de démarrage
pour Android et iOS :

```bash
npm run make:native-assets
```

- `icon-only.svg` : icône complète (iOS, anciens Android) ;
- `icon-foreground.svg` + `icon-background.svg` : icône « adaptative » d'Android (le logo est
  au centre, dans la zone toujours visible quel que soit le masque du téléphone) ;
- `splash.svg`, `splash-dark.svg` : écran de démarrage (clair et mode sombre).

La petite icône blanche des notifications Android est dessinée à part :
`android/app/src/main/res/drawable/ic_stat_kinesuivi.xml`.
