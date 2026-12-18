# Clips faits dans Blender

Un fichier `<slug>.glb` par exercice (même identifiant que la fiche), exporté par
`assets-3d/scripts/export_clips.py`. Ces fichiers **remplacent** les clips générés par le code
(`assets-3d/exercices/`) pour le seed et les vignettes ; aucun script ne les écrit
(`npm run make:clips` n'y touche jamais).

- Sources Blender (facultatif) : `sources/<slug>.blend`, un fichier par exercice.
- Vérifiés par `npm test` (`web/src/lib/viewer/blender-clips.test.ts`).
- Retoucher un clip existant : `assets-3d/scripts/import_clip.py`.

Détails : docs/PIPELINE_3D.md, sections 3.6 et 3.7.
