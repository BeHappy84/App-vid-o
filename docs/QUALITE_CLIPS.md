# Contrôle qualité des clips 3D

> Fichier généré par `cd web && npm run qc:clips` (module `web/src/lib/viewer/qc/`). Ne pas
> modifier à la main. Mesures image par image (30 images/s) sur le mannequin de référence.

**149 clips** — 46 sans défaut — **243 défaut(s) grave(s)**, 246 modéré(s).

## Seuils

| Contrôle                   | Modéré          | Grave               | Justification                                                    |
| -------------------------- | --------------- | ------------------- | ---------------------------------------------------------------- |
| Pénétration sol / matériel | > 1,5 cm        | > 3 cm              | ≈ 5 px à l'écran ; écrasement des tissus mous en appui           |
| Glissement d'un appui      | > 1 cm          | > 3 cm              | un appui fixe ne bouge pas (Kovar 2002) ; bande de contact 1 cm  |
| Interpénétration du corps  | > 1,5 cm        | > 3 cm              | au-delà du recouvrement au repos                                 |
| Amplitude articulaire      | > borne normale | > borne + 5°        | AAOS (Norkin & White) ; marge goniométrique (Gajdosik 1987)      |
| Vitesse angulaire d'un os  | > 400 °/s       | > 600 °/s           | geste de rééducation lent et contrôlé                            |
| Accélération angulaire     | > 6000 °/s²     | > 12000 °/s²        | à-coup visible d'une image à l'autre                             |
| Vitesse du bassin          | > 1,5 m/s       | > 3 m/s             | se lever d'une chaise : < 1 m/s                                  |
| Boucle                     | —               | > 0,5° ou 1 mm      | première image = dernière                                        |
| Côté                       | —               | droite > 2 × gauche | exercice d'un seul côté animé à gauche (sauf exception déclarée) |

Bornes articulaires (degrés) : Hanche — flexion 120 · Hanche — extension 30 · Hanche — abduction 45 · Hanche — adduction 30 · Hanche — rotation interne 45 · Hanche — rotation externe 45 · Genou — flexion 135 · Genou — hyperextension 5 · Genou — varus/valgus 5 · Genou — rotation axiale 5 · Cheville — flexion dorsale 20 · Cheville — flexion plantaire 50 · Pied — inversion 35 · Pied — éversion 15 · Épaule — élévation (flexion/abduction) 180 · Épaule — extension 60 · Épaule — rotation interne 70 · Épaule — rotation externe 90 · Coude — flexion 150 · Coude — hyperextension 5 · Poignet — flexion 80 · Poignet — extension 70 · Poignet — inclinaison radiale 20 · Poignet — inclinaison ulnaire 30 · Tronc — flexion 80 · Tronc — extension 25 · Tronc — inclinaison latérale 35 · Tronc — rotation 45 · Cou — flexion 45 · Cou — extension 45 · Cou — inclinaison latérale 45 · Cou — rotation 60.

Sources : Norkin CC, White DJ. Measurement of Joint Motion: A Guide to Goniometry. 5e éd. F.A. Davis ; 2016. Annexe A (valeurs normatives AAOS). — American Academy of Orthopaedic Surgeons. Joint Motion: Method of Measuring and Recording. Chicago : AAOS ; 1965. — Soucie JM et al. Range of motion measurements: reference values and a database for comparison studies. Haemophilia. 2011;17(3):500-7. https://pubmed.ncbi.nlm.nih.gov/21070485/ — Gajdosik RL, Bohannon RW. Clinical measurement of range of motion. Review of goniometry emphasizing reliability and validity. Phys Ther. 1987;67(12):1867-72. doi:10.1093/ptj/67.12.1867 — Bennell KL et al. Intra-rater and inter-rater reliability of a weight-bearing lunge measure of ankle dorsiflexion. Aust J Physiother. 1998;44(3):175-80. https://pubmed.ncbi.nlm.nih.gov/11676731/ — Wu G et al. ISB recommendation on definitions of joint coordinate systems of various joints for the reporting of human joint motion — Part II: shoulder, elbow, wrist and hand. J Biomech. 2005;38(5):981-92. https://pubmed.ncbi.nlm.nih.gov/15844264/ — Kovar L, Schreiner J, Gleicher M. Footskate cleanup for motion capture editing. ACM SIGGRAPH/Eurographics Symposium on Computer Animation (SCA) 2002. https://research.cs.wisc.edu/graphics/Gallery/kovar.vol/Cleanup/

## Défauts par gravité

### Graves (243)

| Clip                                          | Contrôle                  | Détail                                                                                                  | Valeur     | Seuil     | Instant |
| --------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------- | ---------- | --------- | ------- |
| assis-debout-chaise                           | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 3.5 cm                                                           | 3,5 cm     | 1,5 cm    | 3,07 s  |
| assis-debout-chaise                           | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 3.5 cm                                                           | 3,5 cm     | 1,5 cm    | 3,07 s  |
| flexion-extension-genou-assis                 | Glissement d'un appui     | foot_l glisse de 19.3 cm sur : sol, pendant l'appui                                                     | 19,3 cm    | 1 cm      | 4,1 s   |
| rotation-externe-epaule-elastique             | Interpénétration du corps | lowerarm_l / spine_02 s'interpénètrent de 5.3 cm                                                        | 5,3 cm     | 1,5 cm    | 0 s     |
| rotation-externe-epaule-elastique             | Interpénétration du corps | hand_l / spine_02 s'interpénètrent de 3.3 cm                                                            | 3,3 cm     | 1,5 cm    | 0 s     |
| contraction-statique-quadriceps               | Amplitude hors normes     | Cheville — flexion dorsale gauche : 25° (borne 20°)                                                     | 25 °       | 20 °      | 0,6 s   |
| contraction-statique-quadriceps               | Glissement d'un appui     | thigh_l glisse de 3.7 cm sur : serviette, pendant l'appui                                               | 3,7 cm     | 1 cm      | 0,63 s  |
| contraction-statique-quadriceps               | Glissement d'un appui     | calf_l glisse de 4.1 cm sur : serviette, pendant l'appui                                                | 4,1 cm     | 1 cm      | 0,63 s  |
| contraction-statique-quadriceps               | Pénétration du matériel   | thigh_l entre de 3.6 cm dans : serviette                                                                | 3,6 cm     | 1,5 cm    | 0,63 s  |
| contraction-statique-quadriceps               | Pénétration du matériel   | calf_l entre de 5.2 cm dans : serviette                                                                 | 5,2 cm     | 1,5 cm    | 3,27 s  |
| contraction-statique-quadriceps               | Pénétration du matériel   | thigh_r entre de 3.6 cm dans : serviette                                                                | 3,6 cm     | 1,5 cm    | 0 s     |
| contraction-statique-quadriceps               | Pénétration du matériel   | calf_r entre de 4.7 cm dans : serviette                                                                 | 4,7 cm     | 1,5 cm    | 0 s     |
| glissement-talon                              | Amplitude hors normes     | Cheville — flexion dorsale gauche : 45° (borne 20°)                                                     | 45 °       | 20 °      | 1,53 s  |
| elevation-talons-debout                       | Glissement d'un appui     | hand_l glisse de 6.5 cm sur : chaise, pendant l'appui                                                   | 6,5 cm     | 1 cm      | 3,27 s  |
| elevation-talons-debout                       | Glissement d'un appui     | hand_r glisse de 6.5 cm sur : chaise, pendant l'appui                                                   | 6,5 cm     | 1 cm      | 3,27 s  |
| equilibre-unipodal                            | Mauvais côté animé        | c'est le côté DROIT qui bouge : un exercice d'un seul côté s'anime à GAUCHE (le lecteur fait le miroir) | 112 °      | 4 °       | 0 s     |
| equilibre-unipodal                            | Glissement d'un appui     | hand_l glisse de 3.2 cm sur : chaise, pendant l'appui                                                   | 3,2 cm     | 1 cm      | 1 s     |
| equilibre-unipodal                            | Glissement d'un appui     | foot_r glisse de 17.5 cm sur : sol, pendant l'appui                                                     | 17,5 cm    | 1 cm      | 0,57 s  |
| quadrupedie-bras-jambe-opposes                | Amplitude hors normes     | Poignet — extension gauche : 90° (borne 70°)                                                            | 90 °       | 70 °      | 0 s     |
| quadrupedie-bras-jambe-opposes                | Amplitude hors normes     | Poignet — extension droit(e) : 90° (borne 70°)                                                          | 90 °       | 70 °      | 0 s     |
| quadrupedie-bras-jambe-opposes                | Glissement d'un appui     | calf_l glisse de 16.9 cm sur : tapis, pendant l'appui                                                   | 16,9 cm    | 1 cm      | 3,87 s  |
| quadrupedie-bras-jambe-opposes                | Glissement d'un appui     | calf_l glisse de 18.1 cm sur : sol, pendant l'appui                                                     | 18,1 cm    | 1 cm      | 6,67 s  |
| quadrupedie-bras-jambe-opposes                | Glissement d'un appui     | foot_l glisse de 15.8 cm sur : tapis, pendant l'appui                                                   | 15,8 cm    | 1 cm      | 3,87 s  |
| quadrupedie-bras-jambe-opposes                | Glissement d'un appui     | foot_l glisse de 24.5 cm sur : sol, pendant l'appui                                                     | 24,5 cm    | 1 cm      | 6,67 s  |
| quadrupedie-bras-jambe-opposes                | Glissement d'un appui     | calf_r glisse de 16.9 cm sur : tapis, pendant l'appui                                                   | 16,9 cm    | 1 cm      | 0,37 s  |
| quadrupedie-bras-jambe-opposes                | Glissement d'un appui     | calf_r glisse de 18.1 cm sur : sol, pendant l'appui                                                     | 18,1 cm    | 1 cm      | 3,17 s  |
| quadrupedie-bras-jambe-opposes                | Glissement d'un appui     | foot_r glisse de 15.8 cm sur : tapis, pendant l'appui                                                   | 15,8 cm    | 1 cm      | 0,37 s  |
| quadrupedie-bras-jambe-opposes                | Glissement d'un appui     | foot_r glisse de 24.5 cm sur : sol, pendant l'appui                                                     | 24,5 cm    | 1 cm      | 3,17 s  |
| dos-rond-dos-creux                            | Amplitude hors normes     | Poignet — extension gauche : 90° (borne 70°)                                                            | 90 °       | 70 °      | 0 s     |
| dos-rond-dos-creux                            | Amplitude hors normes     | Poignet — extension droit(e) : 90° (borne 70°)                                                          | 90 °       | 70 °      | 0 s     |
| dos-rond-dos-creux                            | Amplitude hors normes     | Tronc — extension : 31° (borne 25°)                                                                     | 31 °       | 25 °      | 4,5 s   |
| dos-rond-dos-creux                            | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 3.6 cm                                                           | 3,6 cm     | 1,5 cm    | 4,5 s   |
| dos-rond-dos-creux                            | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 3.6 cm                                                           | 3,6 cm     | 1,5 cm    | 4,5 s   |
| pendulaire-epaule                             | Glissement d'un appui     | hand_r glisse de 3.5 cm sur : chaise, pendant l'appui                                                   | 3,5 cm     | 1 cm      | 1 s     |
| pendulaire-epaule                             | Glissement d'un appui     | hand_l glisse de 15.4 cm sur : chaise, pendant l'appui                                                  | 15,4 cm    | 1 cm      | 3,33 s  |
| fente-avant                                   | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 43° (borne 20°)                                                   | 43 °       | 20 °      | 2,33 s  |
| fente-avant                                   | Glissement d'un appui     | foot_l glisse de 3.5 cm sur : sol, pendant l'appui                                                      | 3,5 cm     | 1 cm      | 1,1 s   |
| fente-arriere                                 | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 43° (borne 20°)                                                   | 43 °       | 20 °      | 2,33 s  |
| montee-marche-avant                           | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 29° (borne 20°)                                                   | 29 °       | 20 °      | 4,57 s  |
| montee-marche-avant                           | Glissement d'un appui     | foot_l glisse de 23 cm sur : marche, pendant l'appui                                                    | 23 cm      | 1 cm      | 5,2 s   |
| montee-marche-avant                           | Glissement d'un appui     | foot_r glisse de 21.8 cm sur : marche, pendant l'appui                                                  | 21,8 cm    | 1 cm      | 3,57 s  |
| montee-marche-avant                           | Pénétration du matériel   | foot_l entre de 3.1 cm dans : marche                                                                    | 3,1 cm     | 1,5 cm    | 5,67 s  |
| montee-marche-laterale                        | Amplitude hors normes     | Cheville — flexion dorsale gauche : 27° (borne 20°)                                                     | 27 °       | 20 °      | 0,23 s  |
| montee-marche-laterale                        | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 31° (borne 20°)                                                   | 31 °       | 20 °      | 4,4 s   |
| montee-marche-laterale                        | Glissement d'un appui     | calf_l glisse de 5 cm sur : marche, pendant l'appui                                                     | 5 cm       | 1 cm      | 0,37 s  |
| montee-marche-laterale                        | Glissement d'un appui     | foot_l glisse de 26.1 cm sur : marche, pendant l'appui                                                  | 26,1 cm    | 1 cm      | 3,6 s   |
| montee-marche-laterale                        | Glissement d'un appui     | foot_r glisse de 5.5 cm sur : marche, pendant l'appui                                                   | 5,5 cm     | 1 cm      | 2,93 s  |
| montee-marche-laterale                        | Pénétration du matériel   | foot_l entre de 4.2 cm dans : marche                                                                    | 4,2 cm     | 1,5 cm    | 5,77 s  |
| squat-unipodal-assiste                        | Amplitude hors normes     | Cheville — flexion dorsale gauche : 26° (borne 20°)                                                     | 26 °       | 20 °      | 1,5 s   |
| squat-unipodal-assiste                        | Glissement d'un appui     | hand_l glisse de 8.4 cm sur : chaise, pendant l'appui                                                   | 8,4 cm     | 1 cm      | 3,6 s   |
| squat-unipodal-assiste                        | Glissement d'un appui     | foot_r glisse de 21.1 cm sur : sol, pendant l'appui                                                     | 21,1 cm    | 1 cm      | 3,6 s   |
| extension-genou-assis-elastique               | Glissement d'un appui     | foot_l glisse de 16 cm sur : sol, pendant l'appui                                                       | 16 cm      | 1 cm      | 4,3 s   |
| flexion-genou-debout-elastique                | Glissement d'un appui     | foot_l glisse de 29.7 cm sur : sol, pendant l'appui                                                     | 29,7 cm    | 1 cm      | 0,5 s   |
| flexion-genou-sur-le-ventre                   | Interpénétration du corps | hand_l / head s'interpénètrent de 3.9 cm                                                                | 3,9 cm     | 1,5 cm    | 0 s     |
| flexion-genou-sur-le-ventre                   | Interpénétration du corps | hand_r / head s'interpénètrent de 3.9 cm                                                                | 3,9 cm     | 1,5 cm    | 0 s     |
| flexion-genou-sur-le-ventre                   | Interpénétration du corps | hand_r / lowerarm_l s'interpénètrent de 3.1 cm                                                          | 3,1 cm     | 1,5 cm    | 0 s     |
| flexion-genou-sur-le-ventre                   | Interpénétration du corps | hand_l / lowerarm_r s'interpénètrent de 3.1 cm                                                          | 3,1 cm     | 1,5 cm    | 0 s     |
| pont-ischio-pieds-sur-chaise                  | Pénétration du matériel   | head entre de 3.2 cm dans : tapis                                                                       | 3,2 cm     | 1,5 cm    | 1,4 s   |
| etirement-ischio-jambiers-assis               | Glissement d'un appui     | pelvis glisse de 5.6 cm sur : chaise, pendant l'appui                                                   | 5,6 cm     | 1 cm      | 1,5 s   |
| etirement-ischio-jambiers-assis               | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 3.3 cm                                                           | 3,3 cm     | 1,5 cm    | 1,5 s   |
| etirement-ischio-jambiers-assis               | Pénétration du matériel   | thigh_l entre de 6.2 cm dans : chaise                                                                   | 6,2 cm     | 1,5 cm    | 0 s     |
| etirement-quadriceps-debout                   | Glissement d'un appui     | foot_l glisse de 31.7 cm sur : sol, pendant l'appui                                                     | 31,7 cm    | 1 cm      | 0,5 s   |
| marche-laterale-elastique                     | Amplitude hors normes     | Cheville — flexion dorsale gauche : 30° (borne 20°)                                                     | 30 °       | 20 °      | 4,27 s  |
| marche-laterale-elastique                     | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 30° (borne 20°)                                                   | 30 °       | 20 °      | 1,77 s  |
| abduction-hanche-debout                       | Glissement d'un appui     | foot_l glisse de 14.1 cm sur : sol, pendant l'appui                                                     | 14,1 cm    | 1 cm      | 0,53 s  |
| abduction-hanche-debout-elastique             | Glissement d'un appui     | foot_l glisse de 14.7 cm sur : sol, pendant l'appui                                                     | 14,7 cm    | 1 cm      | 3,43 s  |
| extension-hanche-debout                       | Glissement d'un appui     | foot_l glisse de 23.4 cm sur : sol, pendant l'appui                                                     | 23,4 cm    | 1 cm      | 3,43 s  |
| extension-hanche-sur-le-ventre                | Interpénétration du corps | hand_l / head s'interpénètrent de 3.9 cm                                                                | 3,9 cm     | 1,5 cm    | 0 s     |
| extension-hanche-sur-le-ventre                | Interpénétration du corps | hand_r / head s'interpénètrent de 3.9 cm                                                                | 3,9 cm     | 1,5 cm    | 0 s     |
| extension-hanche-sur-le-ventre                | Interpénétration du corps | hand_r / lowerarm_l s'interpénètrent de 3.1 cm                                                          | 3,1 cm     | 1,5 cm    | 0 s     |
| extension-hanche-sur-le-ventre                | Interpénétration du corps | hand_l / lowerarm_r s'interpénètrent de 3.1 cm                                                          | 3,1 cm     | 1,5 cm    | 0 s     |
| souleve-de-terre-unipodal                     | Glissement d'un appui     | hand_l glisse de 16.6 cm sur : chaise, pendant l'appui                                                  | 16,6 cm    | 1 cm      | 3,4 s   |
| souleve-de-terre-unipodal                     | Glissement d'un appui     | foot_l glisse de 3.4 cm sur : sol, pendant l'appui                                                      | 3,4 cm     | 1 cm      | 2 s     |
| fente-laterale                                | Amplitude hors normes     | Cheville — flexion dorsale gauche : 28° (borne 20°)                                                     | 28 °       | 20 °      | 0,47 s  |
| fente-laterale                                | Amplitude hors normes     | Pied — éversion gauche : 22° (borne 15°)                                                                | 22 °       | 15 °      | 0,83 s  |
| fente-laterale                                | Glissement d'un appui     | foot_l glisse de 3.9 cm sur : sol, pendant l'appui                                                      | 3,9 cm     | 1 cm      | 1,77 s  |
| fente-laterale                                | Interpénétration du corps | calf_l / calf_r s'interpénètrent de 3.2 cm                                                              | 3,2 cm     | 1,5 cm    | 0 s     |
| marche-sur-place-genoux-hauts                 | Glissement d'un appui     | hand_l glisse de 3.4 cm sur : chaise, pendant l'appui                                                   | 3,4 cm     | 1 cm      | 3,5 s   |
| marche-sur-place-genoux-hauts                 | Glissement d'un appui     | foot_l glisse de 9.5 cm sur : sol, pendant l'appui                                                      | 9,5 cm     | 1 cm      | 3,5 s   |
| marche-sur-place-genoux-hauts                 | Glissement d'un appui     | foot_r glisse de 9.3 cm sur : sol, pendant l'appui                                                      | 9,3 cm     | 1 cm      | 4,93 s  |
| etirement-adducteurs-papillon                 | Amplitude hors normes     | Hanche — rotation externe gauche : 75° (borne passive 65°)                                              | 75 °       | 65 °      | 1,8 s   |
| etirement-adducteurs-papillon                 | Amplitude hors normes     | Hanche — rotation externe droit(e) : 75° (borne passive 65°)                                            | 75 °       | 65 °      | 1,8 s   |
| etirement-adducteurs-papillon                 | Interpénétration du corps | foot_l / foot_r s'interpénètrent de 3.4 cm                                                              | 3,4 cm     | 1,5 cm    | 5,2 s   |
| rotations-hanche-couche-essuie-glace          | Glissement d'un appui     | thigh_l glisse de 6.2 cm sur : tapis, pendant l'appui                                                   | 6,2 cm     | 1 cm      | 2,77 s  |
| rotations-hanche-couche-essuie-glace          | Glissement d'un appui     | thigh_r glisse de 6.2 cm sur : tapis, pendant l'appui                                                   | 6,2 cm     | 1 cm      | 2,77 s  |
| inversion-cheville-elastique                  | Amplitude hors normes     | Pied — éversion gauche : 28° (borne 15°)                                                                | 28 °       | 15 °      | 1,07 s  |
| equilibre-unipodal-yeux-fermes                | Mauvais côté animé        | c'est le côté DROIT qui bouge : un exercice d'un seul côté s'anime à GAUCHE (le lecteur fait le miroir) | 122 °      | 4 °       | 0 s     |
| equilibre-unipodal-yeux-fermes                | Glissement d'un appui     | hand_l glisse de 3.2 cm sur : chaise, pendant l'appui                                                   | 3,2 cm     | 1 cm      | 0,9 s   |
| equilibre-unipodal-yeux-fermes                | Glissement d'un appui     | foot_r glisse de 17 cm sur : sol, pendant l'appui                                                       | 17 cm      | 1 cm      | 0,5 s   |
| equilibre-pieds-en-tandem                     | Glissement d'un appui     | hand_l glisse de 7 cm sur : chaise, pendant l'appui                                                     | 7 cm       | 1 cm      | 6 s     |
| equilibre-pieds-en-tandem                     | Glissement d'un appui     | foot_l glisse de 3.1 cm sur : sol, pendant l'appui                                                      | 3,1 cm     | 1 cm      | 1,2 s   |
| marche-talon-pointe                           | Amplitude hors normes     | Cheville — flexion dorsale gauche : 26° (borne 20°)                                                     | 26 °       | 20 °      | 2,4 s   |
| marche-talon-pointe                           | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 26° (borne 20°)                                                   | 26 °       | 20 °      | 0,9 s   |
| marche-talon-pointe                           | Glissement d'un appui     | foot_l glisse de 25.3 cm sur : sol, pendant l'appui                                                     | 25,3 cm    | 1 cm      | 1,83 s  |
| marche-talon-pointe                           | Glissement d'un appui     | foot_r glisse de 20.3 cm sur : sol, pendant l'appui                                                     | 20,3 cm    | 1 cm      | 3 s     |
| marche-talon-pointe                           | Interpénétration du corps | calf_l / calf_r s'interpénètrent de 3.6 cm                                                              | 3,6 cm     | 1,5 cm    | 2,4 s   |
| marche-talon-pointe                           | Interpénétration du corps | calf_l / foot_r s'interpénètrent de 3.5 cm                                                              | 3,5 cm     | 1,5 cm    | 0,73 s  |
| marche-talon-pointe                           | Interpénétration du corps | calf_r / foot_l s'interpénètrent de 3.5 cm                                                              | 3,5 cm     | 1,5 cm    | 2,23 s  |
| marche-sur-les-talons                         | Amplitude hors normes     | Cheville — flexion dorsale gauche : 51° (borne 20°)                                                     | 51 °       | 20 °      | 1,93 s  |
| marche-sur-les-talons                         | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 51° (borne 20°)                                                   | 51 °       | 20 °      | 0,63 s  |
| marche-sur-les-talons                         | Glissement d'un appui     | foot_l glisse de 23.4 cm sur : sol, pendant l'appui                                                     | 23,4 cm    | 1 cm      | 1,6 s   |
| marche-sur-les-talons                         | Glissement d'un appui     | foot_r glisse de 19.7 cm sur : sol, pendant l'appui                                                     | 19,7 cm    | 1 cm      | 2,6 s   |
| marche-sur-la-pointe-des-pieds                | Saut / à-coup             | à-coup sur thigh_l : 12491 °/s²                                                                         | 12491 °/s² | 6000 °/s² | 2,6 s   |
| marche-sur-la-pointe-des-pieds                | Saut / à-coup             | à-coup sur calf_l : 17076 °/s²                                                                          | 17076 °/s² | 6000 °/s² | 2,6 s   |
| marche-sur-la-pointe-des-pieds                | Saut / à-coup             | à-coup sur thigh_r : 12491 °/s²                                                                         | 12491 °/s² | 6000 °/s² | 1,3 s   |
| marche-sur-la-pointe-des-pieds                | Saut / à-coup             | à-coup sur calf_r : 17076 °/s²                                                                          | 17076 °/s² | 6000 °/s² | 1,3 s   |
| marche-sur-la-pointe-des-pieds                | Glissement d'un appui     | foot_l glisse de 16.5 cm sur : sol, pendant l'appui                                                     | 16,5 cm    | 1 cm      | 1,03 s  |
| marche-sur-la-pointe-des-pieds                | Glissement d'un appui     | foot_r glisse de 12.1 cm sur : sol, pendant l'appui                                                     | 12,1 cm    | 1 cm      | 2,3 s   |
| elevation-talons-unipodale                    | Glissement d'un appui     | hand_l glisse de 6.1 cm sur : chaise, pendant l'appui                                                   | 6,1 cm     | 1 cm      | 0,87 s  |
| elevation-talons-unipodale                    | Glissement d'un appui     | hand_r glisse de 5.3 cm sur : chaise, pendant l'appui                                                   | 5,3 cm     | 1 cm      | 0,73 s  |
| excentrique-mollet-marche-genou-tendu         | Saut / à-coup             | à-coup sur calf_r : 12438 °/s²                                                                          | 12438 °/s² | 6000 °/s² | 0,87 s  |
| excentrique-mollet-marche-genou-tendu         | Saut / à-coup             | foot_r tourne à 1290 °/s                                                                                | 1290 °/s   | 400 °/s   | 4,3 s   |
| excentrique-mollet-marche-genou-tendu         | Saut / à-coup             | à-coup sur foot_r : 38713 °/s²                                                                          | 38713 °/s² | 6000 °/s² | 4,3 s   |
| excentrique-mollet-marche-genou-tendu         | Mauvais côté animé        | c'est le côté DROIT qui bouge : un exercice d'un seul côté s'anime à GAUCHE (le lecteur fait le miroir) | 116 °      | 33 °      | 0 s     |
| excentrique-mollet-marche-genou-tendu         | Glissement d'un appui     | foot_l glisse de 4.4 cm sur : marche, pendant l'appui                                                   | 4,4 cm     | 1 cm      | 4,33 s  |
| excentrique-mollet-marche-genou-tendu         | Glissement d'un appui     | foot_r glisse de 19.5 cm sur : marche, pendant l'appui                                                  | 19,5 cm    | 1 cm      | 4,9 s   |
| excentrique-mollet-marche-genou-tendu         | Pénétration du matériel   | foot_l entre de 3.4 cm dans : marche                                                                    | 3,4 cm     | 1,5 cm    | 4,33 s  |
| excentrique-mollet-marche-genou-tendu         | Pénétration du matériel   | foot_r entre de 3.8 cm dans : marche                                                                    | 3,8 cm     | 1,5 cm    | 4,9 s   |
| excentrique-mollet-marche-genou-plie          | Saut / à-coup             | thigh_r tourne à 643 °/s                                                                                | 643 °/s    | 400 °/s   | 4,9 s   |
| excentrique-mollet-marche-genou-plie          | Saut / à-coup             | à-coup sur thigh_r : 19642 °/s²                                                                         | 19642 °/s² | 6000 °/s² | 0,87 s  |
| excentrique-mollet-marche-genou-plie          | Saut / à-coup             | calf_r tourne à 1317 °/s                                                                                | 1317 °/s   | 400 °/s   | 4,9 s   |
| excentrique-mollet-marche-genou-plie          | Saut / à-coup             | à-coup sur calf_r : 40749 °/s²                                                                          | 40749 °/s² | 6000 °/s² | 0,87 s  |
| excentrique-mollet-marche-genou-plie          | Saut / à-coup             | foot_r tourne à 1290 °/s                                                                                | 1290 °/s   | 400 °/s   | 4,3 s   |
| excentrique-mollet-marche-genou-plie          | Saut / à-coup             | à-coup sur foot_r : 38713 °/s²                                                                          | 38713 °/s² | 6000 °/s² | 4,3 s   |
| excentrique-mollet-marche-genou-plie          | Mauvais côté animé        | c'est le côté DROIT qui bouge : un exercice d'un seul côté s'anime à GAUCHE (le lecteur fait le miroir) | 126 °      | 32 °      | 0 s     |
| excentrique-mollet-marche-genou-plie          | Glissement d'un appui     | foot_l glisse de 4.4 cm sur : marche, pendant l'appui                                                   | 4,4 cm     | 1 cm      | 4,33 s  |
| excentrique-mollet-marche-genou-plie          | Glissement d'un appui     | foot_r glisse de 36 cm sur : marche, pendant l'appui                                                    | 36 cm      | 1 cm      | 4,83 s  |
| excentrique-mollet-marche-genou-plie          | Glissement d'un appui     | calf_r glisse de 10.2 cm sur : marche, pendant l'appui                                                  | 10,2 cm    | 1 cm      | 4,9 s   |
| excentrique-mollet-marche-genou-plie          | Pénétration du matériel   | foot_l entre de 3.4 cm dans : marche                                                                    | 3,4 cm     | 1,5 cm    | 4,33 s  |
| excentrique-mollet-marche-genou-plie          | Pénétration du matériel   | foot_r entre de 8.5 cm dans : marche                                                                    | 8,5 cm     | 1,5 cm    | 4,87 s  |
| etirement-soleaire-mur                        | Amplitude hors normes     | Cheville — flexion dorsale gauche : 54° (borne passive 40°)                                             | 54 °       | 40 °      | 1,5 s   |
| etirement-fascia-plantaire-assis              | Interpénétration du corps | foot_l / thigh_r s'interpénètrent de 6.2 cm                                                             | 6,2 cm     | 1,5 cm    | 0 s     |
| etirement-fascia-plantaire-assis              | Interpénétration du corps | calf_r / foot_l s'interpénètrent de 3.4 cm                                                              | 3,4 cm     | 1,5 cm    | 5,4 s   |
| genou-poitrine                                | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 3.5 cm                                                           | 3,5 cm     | 1,5 cm    | 1,27 s  |
| deux-genoux-poitrine                          | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 3.5 cm                                                           | 3,5 cm     | 1,5 cm    | 1,1 s   |
| deux-genoux-poitrine                          | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 3.5 cm                                                           | 3,5 cm     | 1,5 cm    | 2 s     |
| rotation-lombaire-couche                      | Glissement d'un appui     | foot_l glisse de 5.7 cm sur : tapis, pendant l'appui                                                    | 5,7 cm     | 1 cm      | 1,23 s  |
| rotation-lombaire-couche                      | Glissement d'un appui     | foot_l glisse de 6.7 cm sur : sol, pendant l'appui                                                      | 6,7 cm     | 1 cm      | 1,23 s  |
| rotation-lombaire-couche                      | Glissement d'un appui     | foot_r glisse de 5.8 cm sur : tapis, pendant l'appui                                                    | 5,8 cm     | 1 cm      | 4,73 s  |
| rotation-lombaire-couche                      | Glissement d'un appui     | foot_r glisse de 7.6 cm sur : sol, pendant l'appui                                                      | 7,6 cm     | 1 cm      | 4,73 s  |
| extension-lombaire-sur-coudes                 | Amplitude hors normes     | Tronc — extension : 40° (borne 25°)                                                                     | 40 °       | 25 °      | 1,5 s   |
| extension-lombaire-sur-coudes                 | Glissement d'un appui     | lowerarm_l glisse de 5.2 cm sur : tapis, pendant l'appui                                                | 5,2 cm     | 1 cm      | 5,27 s  |
| extension-lombaire-sur-coudes                 | Glissement d'un appui     | lowerarm_r glisse de 5.2 cm sur : tapis, pendant l'appui                                                | 5,2 cm     | 1 cm      | 5,27 s  |
| extension-lombaire-bras-tendus                | Amplitude hors normes     | Tronc — extension : 62° (borne 25°)                                                                     | 62 °       | 25 °      | 1,37 s  |
| gainage-ventral                               | Glissement d'un appui     | foot_l glisse de 6.4 cm sur : tapis, pendant l'appui                                                    | 6,4 cm     | 1 cm      | 1,23 s  |
| gainage-ventral                               | Glissement d'un appui     | foot_l glisse de 7.2 cm sur : sol, pendant l'appui                                                      | 7,2 cm     | 1 cm      | 1,23 s  |
| gainage-ventral                               | Glissement d'un appui     | foot_r glisse de 6.4 cm sur : tapis, pendant l'appui                                                    | 6,4 cm     | 1 cm      | 1,23 s  |
| gainage-ventral                               | Glissement d'un appui     | foot_r glisse de 7.2 cm sur : sol, pendant l'appui                                                      | 7,2 cm     | 1 cm      | 1,23 s  |
| posture-enfant                                | Amplitude hors normes     | Hanche — flexion gauche : 168° (borne en charge 140°)                                                   | 168 °      | 140 °     | 2,1 s   |
| posture-enfant                                | Amplitude hors normes     | Hanche — flexion droit(e) : 168° (borne en charge 140°)                                                 | 168 °      | 140 °     | 2,1 s   |
| posture-enfant                                | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 6.9 cm                                                           | 6,9 cm     | 1,5 cm    | 5,3 s   |
| posture-enfant                                | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 6.9 cm                                                           | 6,9 cm     | 1,5 cm    | 5,3 s   |
| posture-enfant                                | Interpénétration du corps | spine_02 / thigh_l s'interpénètrent de 6.7 cm                                                           | 6,7 cm     | 1,5 cm    | 2,03 s  |
| posture-enfant                                | Interpénétration du corps | spine_02 / thigh_r s'interpénètrent de 6.7 cm                                                           | 6,7 cm     | 1,5 cm    | 2,03 s  |
| posture-enfant                                | Interpénétration du corps | spine_03 / thigh_l s'interpénètrent de 5.8 cm                                                           | 5,8 cm     | 1,5 cm    | 2,1 s   |
| posture-enfant                                | Interpénétration du corps | spine_03 / thigh_r s'interpénètrent de 5.8 cm                                                           | 5,8 cm     | 1,5 cm    | 2,1 s   |
| posture-enfant                                | Interpénétration du corps | calf_l / spine_03 s'interpénètrent de 4.8 cm                                                            | 4,8 cm     | 1,5 cm    | 2,1 s   |
| posture-enfant                                | Interpénétration du corps | calf_r / spine_03 s'interpénètrent de 4.8 cm                                                            | 4,8 cm     | 1,5 cm    | 2,1 s   |
| rotation-cou-active                           | Amplitude hors normes     | Cou — rotation : 65° (borne 60°)                                                                        | 65 °       | 60 °      | 1,07 s  |
| isometrique-cou-extension                     | Amplitude hors normes     | Épaule — rotation externe gauche : 103° (borne 90°)                                                     | 103 °      | 90 °      | 1,2 s   |
| isometrique-cou-extension                     | Amplitude hors normes     | Épaule — rotation externe droit(e) : 103° (borne 90°)                                                   | 103 °      | 90 °      | 1,2 s   |
| etirement-trapeze-superieur                   | Mauvais côté animé        | c'est le côté DROIT qui bouge : un exercice d'un seul côté s'anime à GAUCHE (le lecteur fait le miroir) | 178 °      | 0 °       | 0 s     |
| enroulements-epaules                          | Glissement d'un appui     | hand_l glisse de 6.9 cm sur : chaise, pendant l'appui                                                   | 6,9 cm     | 1 cm      | 3 s     |
| enroulements-epaules                          | Glissement d'un appui     | hand_r glisse de 6.9 cm sur : chaise, pendant l'appui                                                   | 6,9 cm     | 1 cm      | 3 s     |
| rotation-thoracique-assis                     | Interpénétration du corps | lowerarm_l / lowerarm_r s'interpénètrent de 3.2 cm                                                      | 3,2 cm     | 1,5 cm    | 2,27 s  |
| rotation-thoracique-assis                     | Interpénétration du corps | hand_l / lowerarm_r s'interpénètrent de 3.1 cm                                                          | 3,1 cm     | 1,5 cm    | 2,03 s  |
| livre-ouvert-couche-cote                      | Amplitude hors normes     | Épaule — rotation externe gauche : 112° (borne 90°)                                                     | 112 °      | 90 °      | 2,1 s   |
| livre-ouvert-couche-cote                      | Glissement d'un appui     | upperarm_r glisse de 13.9 cm sur : tapis, pendant l'appui                                               | 13,9 cm    | 1 cm      | 2,1 s   |
| livre-ouvert-couche-cote                      | Glissement d'un appui     | upperarm_r glisse de 14.7 cm sur : sol, pendant l'appui                                                 | 14,7 cm    | 1 cm      | 2,1 s   |
| rotation-interne-elastique                    | Interpénétration du corps | lowerarm_l / spine_02 s'interpénètrent de 4.3 cm                                                        | 4,3 cm     | 1,5 cm    | 1,27 s  |
| abduction-horizontale-ventre-rotation-externe | Amplitude hors normes     | Épaule — rotation externe gauche : 104° (borne 90°)                                                     | 104 °      | 90 °      | 1,6 s   |
| abduction-horizontale-ventre-rotation-externe | Interpénétration du corps | hand_r / head s'interpénètrent de 3.9 cm                                                                | 3,9 cm     | 1,5 cm    | 0 s     |
| elevation-bras-ventre-en-y                    | Amplitude hors normes     | Épaule — rotation interne gauche : 110° (borne 70°)                                                     | 110 °      | 70 °      | 0,9 s   |
| elevation-bras-ventre-en-y                    | Amplitude hors normes     | Épaule — rotation interne droit(e) : 110° (borne 70°)                                                   | 110 °      | 70 °      | 0,9 s   |
| extension-bras-sur-le-ventre                  | Interpénétration du corps | hand_r / head s'interpénètrent de 3.9 cm                                                                | 3,9 cm     | 1,5 cm    | 0 s     |
| pompes-mur-plus                               | Amplitude hors normes     | Poignet — extension gauche : 75° (borne 70°)                                                            | 75 °       | 70 °      | 0 s     |
| pompes-mur-plus                               | Amplitude hors normes     | Poignet — extension droit(e) : 75° (borne 70°)                                                          | 75 °       | 70 °      | 0 s     |
| glissement-table-epaule                       | Glissement d'un appui     | spine_01 glisse de 3.1 cm sur : table, pendant l'appui                                                  | 3,1 cm     | 1 cm      | 2 s     |
| glissement-table-epaule                       | Glissement d'un appui     | spine_02 glisse de 5.4 cm sur : table, pendant l'appui                                                  | 5,4 cm     | 1 cm      | 2 s     |
| glissement-table-epaule                       | Glissement d'un appui     | lowerarm_l glisse de 21.2 cm sur : table, pendant l'appui                                               | 21,2 cm    | 1 cm      | 2 s     |
| glissement-table-epaule                       | Glissement d'un appui     | upperarm_l glisse de 10.2 cm sur : table, pendant l'appui                                               | 10,2 cm    | 1 cm      | 2 s     |
| glissement-table-epaule                       | Pénétration du matériel   | spine_02 entre de 4.5 cm dans : table                                                                   | 4,5 cm     | 1,5 cm    | 4,03 s  |
| glissement-table-epaule                       | Pénétration du matériel   | lowerarm_l entre de 3.7 cm dans : table                                                                 | 3,7 cm     | 1,5 cm    | 1,3 s   |
| glissement-table-epaule                       | Pénétration du matériel   | upperarm_l entre de 3.1 cm dans : table                                                                 | 3,1 cm     | 1,5 cm    | 2 s     |
| etirement-bras-croise                         | Interpénétration du corps | lowerarm_l / lowerarm_r s'interpénètrent de 3.5 cm                                                      | 3,5 cm     | 1,5 cm    | 1,13 s  |
| rotation-interne-serviette-dos                | Amplitude hors normes     | Épaule — rotation interne gauche : 137° (borne passive 90°)                                             | 137 °      | 90 °      | 1,77 s  |
| etirement-pectoraux-porte                     | Amplitude hors normes     | Épaule — rotation externe gauche : 116° (borne en charge 110°)                                          | 116 °      | 110 °     | 1,5 s   |
| etirement-pectoraux-porte                     | Amplitude hors normes     | Épaule — rotation externe droit(e) : 116° (borne en charge 110°)                                        | 116 °      | 110 °     | 1,5 s   |
| etirement-pectoraux-porte                     | Glissement d'un appui     | upperarm_l glisse de 5.9 cm sur : mur, pendant l'appui                                                  | 5,9 cm     | 1 cm      | 1,5 s   |
| etirement-pectoraux-porte                     | Glissement d'un appui     | lowerarm_l glisse de 5.2 cm sur : mur, pendant l'appui                                                  | 5,2 cm     | 1 cm      | 1,5 s   |
| etirement-pectoraux-porte                     | Glissement d'un appui     | hand_l glisse de 5 cm sur : mur, pendant l'appui                                                        | 5 cm       | 1 cm      | 1,5 s   |
| etirement-pectoraux-porte                     | Glissement d'un appui     | upperarm_r glisse de 5.9 cm sur : mur, pendant l'appui                                                  | 5,9 cm     | 1 cm      | 1,5 s   |
| etirement-pectoraux-porte                     | Glissement d'un appui     | lowerarm_r glisse de 5.2 cm sur : mur, pendant l'appui                                                  | 5,2 cm     | 1 cm      | 1,5 s   |
| etirement-pectoraux-porte                     | Glissement d'un appui     | hand_r glisse de 5 cm sur : mur, pendant l'appui                                                        | 5 cm       | 1 cm      | 1,5 s   |
| etirement-pectoraux-porte                     | Pénétration du matériel   | upperarm_l entre de 3.8 cm dans : mur                                                                   | 3,8 cm     | 1,5 cm    | 0 s     |
| etirement-pectoraux-porte                     | Pénétration du matériel   | lowerarm_l entre de 3.2 cm dans : mur                                                                   | 3,2 cm     | 1,5 cm    | 0,23 s  |
| etirement-pectoraux-porte                     | Pénétration du matériel   | upperarm_r entre de 3.8 cm dans : mur                                                                   | 3,8 cm     | 1,5 cm    | 0 s     |
| etirement-pectoraux-porte                     | Pénétration du matériel   | lowerarm_r entre de 3.2 cm dans : mur                                                                   | 3,2 cm     | 1,5 cm    | 0,23 s  |
| prono-supination-marteau                      | Glissement d'un appui     | lowerarm_l glisse de 4.6 cm sur : table, pendant l'appui                                                | 4,6 cm     | 1 cm      | 3,4 s   |
| marche-rapide                                 | Saut / à-coup             | à-coup sur calf_l : 16604 °/s²                                                                          | 16604 °/s² | 6000 °/s² | 1,7 s   |
| marche-rapide                                 | Amplitude hors normes     | Cheville — flexion dorsale gauche : 34° (borne 20°)                                                     | 34 °       | 20 °      | 1,33 s  |
| marche-rapide                                 | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 34° (borne 20°)                                                   | 34 °       | 20 °      | 0,47 s  |
| marche-rapide                                 | Glissement d'un appui     | foot_l glisse de 44.6 cm sur : sol, pendant l'appui                                                     | 44,6 cm    | 1 cm      | 1 s     |
| marche-rapide                                 | Glissement d'un appui     | foot_r glisse de 44.8 cm sur : sol, pendant l'appui                                                     | 44,8 cm    | 1 cm      | 1,87 s  |
| marche-sur-place-dynamique                    | Glissement d'un appui     | foot_l glisse de 6.2 cm sur : sol, pendant l'appui                                                      | 6,2 cm     | 1 cm      | 0,7 s   |
| marche-sur-place-dynamique                    | Glissement d'un appui     | foot_r glisse de 6.2 cm sur : sol, pendant l'appui                                                      | 6,2 cm     | 1 cm      | 2,8 s   |
| marche-sur-place-dynamique                    | Glissement d'un appui     | hand_l glisse de 17.7 cm sur : chaise, pendant l'appui                                                  | 17,7 cm    | 1 cm      | 1,73 s  |
| montees-escalier                              | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 29° (borne 20°)                                                   | 29 °       | 20 °      | 4,57 s  |
| montees-escalier                              | Glissement d'un appui     | foot_l glisse de 23 cm sur : marche, pendant l'appui                                                    | 23 cm      | 1 cm      | 5,2 s   |
| montees-escalier                              | Glissement d'un appui     | foot_r glisse de 21.8 cm sur : marche, pendant l'appui                                                  | 21,8 cm    | 1 cm      | 3,57 s  |
| montees-escalier                              | Pénétration du matériel   | foot_l entre de 3.1 cm dans : marche                                                                    | 3,1 cm     | 1,5 cm    | 5,67 s  |
| montees-genoux-assis                          | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 3.3 cm                                                           | 3,3 cm     | 1,5 cm    | 0,4 s   |
| montees-genoux-assis                          | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 3.3 cm                                                           | 3,3 cm     | 1,5 cm    | 1,2 s   |
| boxe-assise                                   | Saut / à-coup             | upperarm_l tourne à 681 °/s                                                                             | 681 °/s    | 400 °/s   | 1,33 s  |
| boxe-assise                                   | Saut / à-coup             | lowerarm_l tourne à 625 °/s                                                                             | 625 °/s    | 400 °/s   | 1,63 s  |
| boxe-assise                                   | Saut / à-coup             | upperarm_r tourne à 681 °/s                                                                             | 681 °/s    | 400 °/s   | 2,23 s  |
| boxe-assise                                   | Saut / à-coup             | lowerarm_r tourne à 625 °/s                                                                             | 625 °/s    | 400 °/s   | 0,73 s  |
| equilibre-pieds-joints                        | Mauvais côté animé        | c'est le côté DROIT qui bouge : un exercice d'un seul côté s'anime à GAUCHE (le lecteur fait le miroir) | 64 °       | 8 °       | 0 s     |
| equilibre-pieds-joints                        | Glissement d'un appui     | hand_l glisse de 4.5 cm sur : chaise, pendant l'appui                                                   | 4,5 cm     | 1 cm      | 2,3 s   |
| equilibre-pieds-joints                        | Glissement d'un appui     | lowerarm_l glisse de 3.3 cm sur : chaise, pendant l'appui                                               | 3,3 cm     | 1 cm      | 2,5 s   |
| transfert-poids-debout                        | Glissement d'un appui     | hand_l glisse de 5.2 cm sur : chaise, pendant l'appui                                                   | 5,2 cm     | 1 cm      | 0,87 s  |
| transfert-poids-debout                        | Glissement d'un appui     | hand_r glisse de 8 cm sur : chaise, pendant l'appui                                                     | 8 cm       | 1 cm      | 2,63 s  |
| marche-laterale-appui                         | Glissement d'un appui     | hand_l glisse de 21.7 cm sur : table, pendant l'appui                                                   | 21,7 cm    | 1 cm      | 2,5 s   |
| marche-laterale-appui                         | Glissement d'un appui     | hand_r glisse de 21.7 cm sur : table, pendant l'appui                                                   | 21,7 cm    | 1 cm      | 2,5 s   |
| marche-arriere-appui                          | Amplitude hors normes     | Cheville — flexion dorsale gauche : 32° (borne 20°)                                                     | 32 °       | 20 °      | 2,67 s  |
| marche-arriere-appui                          | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 32° (borne 20°)                                                   | 32 °       | 20 °      | 1,17 s  |
| marche-arriere-appui                          | Glissement d'un appui     | foot_l glisse de 26.3 cm sur : sol, pendant l'appui                                                     | 26,3 cm    | 1 cm      | 1,8 s   |
| marche-arriere-appui                          | Glissement d'un appui     | foot_r glisse de 21.2 cm sur : sol, pendant l'appui                                                     | 21,2 cm    | 1 cm      | 3 s     |
| demi-tour-sur-place                           | Amplitude hors normes     | Cheville — flexion dorsale gauche : 26° (borne 20°)                                                     | 26 °       | 20 °      | 1,27 s  |
| demi-tour-sur-place                           | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 27° (borne 20°)                                                   | 27 °       | 20 °      | 0,5 s   |
| demi-tour-sur-place                           | Glissement d'un appui     | foot_l glisse de 15.1 cm sur : sol, pendant l'appui                                                     | 15,1 cm    | 1 cm      | 0,93 s  |
| demi-tour-sur-place                           | Glissement d'un appui     | foot_r glisse de 23.5 cm sur : sol, pendant l'appui                                                     | 23,5 cm    | 1 cm      | 4,67 s  |
| portee-avant-debout                           | Mauvais côté animé        | c'est le côté DROIT qui bouge : un exercice d'un seul côté s'anime à GAUCHE (le lecteur fait le miroir) | 179 °      | 89 °      | 0 s     |
| portee-avant-debout                           | Glissement d'un appui     | hand_l glisse de 15.3 cm sur : chaise, pendant l'appui                                                  | 15,3 cm    | 1 cm      | 2,4 s   |
| souleve-de-terre-jambes-tendues-poids         | Glissement d'un appui     | foot_l glisse de 3.2 cm sur : sol, pendant l'appui                                                      | 3,2 cm     | 1 cm      | 2,27 s  |
| souleve-de-terre-jambes-tendues-poids         | Glissement d'un appui     | foot_r glisse de 3.2 cm sur : sol, pendant l'appui                                                      | 3,2 cm     | 1 cm      | 2,27 s  |
| respiration-abdominale                        | Interpénétration du corps | hand_l / lowerarm_r s'interpénètrent de 3.6 cm                                                          | 3,6 cm     | 1,5 cm    | 4,63 s  |
| marche-avec-respiration-controlee             | Amplitude hors normes     | Cheville — flexion dorsale gauche : 31° (borne 20°)                                                     | 31 °       | 20 °      | 2,07 s  |
| marche-avec-respiration-controlee             | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 31° (borne 20°)                                                   | 31 °       | 20 °      | 0,77 s  |
| marche-avec-respiration-controlee             | Glissement d'un appui     | foot_l glisse de 32.3 cm sur : sol, pendant l'appui                                                     | 32,3 cm    | 1 cm      | 1,57 s  |
| marche-avec-respiration-controlee             | Glissement d'un appui     | foot_r glisse de 26.2 cm sur : sol, pendant l'appui                                                     | 26,2 cm    | 1 cm      | 2,6 s   |
| ouverture-thoracique-bras                     | Glissement d'un appui     | hand_l glisse de 3.1 cm sur : chaise, pendant l'appui                                                   | 3,1 cm     | 1 cm      | 0,37 s  |
| ouverture-thoracique-bras                     | Glissement d'un appui     | hand_r glisse de 3.1 cm sur : chaise, pendant l'appui                                                   | 3,1 cm     | 1 cm      | 0,37 s  |

### Modérés (246)

| Clip                                          | Contrôle                  | Détail                                                            | Valeur    | Seuil     | Instant |
| --------------------------------------------- | ------------------------- | ----------------------------------------------------------------- | --------- | --------- | ------- |
| pont-fessier                                  | Glissement d'un appui     | head glisse de 1.2 cm sur : tapis, pendant l'appui                | 1,2 cm    | 1 cm      | 1,27 s  |
| assis-debout-chaise                           | Amplitude hors normes     | Épaule — rotation interne gauche : 71° (borne 70°)                | 71 °      | 70 °      | 0 s     |
| assis-debout-chaise                           | Amplitude hors normes     | Épaule — rotation interne droit(e) : 71° (borne 70°)              | 71 °      | 70 °      | 0 s     |
| assis-debout-chaise                           | Glissement d'un appui     | pelvis glisse de 2.9 cm sur : chaise, pendant l'appui             | 2,9 cm    | 1 cm      | 3,37 s  |
| assis-debout-chaise                           | Interpénétration du corps | lowerarm_l / lowerarm_r s'interpénètrent de 2.8 cm                | 2,8 cm    | 1,5 cm    | 1,47 s  |
| assis-debout-chaise                           | Interpénétration du corps | hand_r / lowerarm_l s'interpénètrent de 2.6 cm                    | 2,6 cm    | 1,5 cm    | 1,13 s  |
| assis-debout-chaise                           | Interpénétration du corps | hand_l / lowerarm_r s'interpénètrent de 2.6 cm                    | 2,6 cm    | 1,5 cm    | 1,13 s  |
| rotation-externe-epaule-elastique             | Amplitude hors normes     | Épaule — rotation interne gauche : 75° (borne 70°)                | 75 °      | 70 °      | 0 s     |
| rotation-externe-epaule-elastique             | Interpénétration du corps | lowerarm_l / spine_01 s'interpénètrent de 2 cm                    | 2 cm      | 1,5 cm    | 0 s     |
| elevation-talons-debout                       | Pénétration du matériel   | hand_l entre de 1.7 cm dans : chaise                              | 1,7 cm    | 1,5 cm    | 2,7 s   |
| elevation-talons-debout                       | Pénétration du matériel   | hand_r entre de 1.7 cm dans : chaise                              | 1,7 cm    | 1,5 cm    | 2,7 s   |
| quadrupedie-bras-jambe-opposes                | Amplitude hors normes     | Cheville — flexion plantaire gauche : 55° (borne 50°)             | 55 °      | 50 °      | 4,03 s  |
| quadrupedie-bras-jambe-opposes                | Amplitude hors normes     | Cheville — flexion plantaire droit(e) : 55° (borne 50°)           | 55 °      | 50 °      | 0,53 s  |
| quadrupedie-bras-jambe-opposes                | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.9 cm                     | 1,9 cm    | 1,5 cm    | 0 s     |
| quadrupedie-bras-jambe-opposes                | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.9 cm                     | 1,9 cm    | 1,5 cm    | 0 s     |
| quadrupedie-bras-jambe-opposes                | Pénétration du matériel   | calf_l entre de 1.7 cm dans : tapis                               | 1,7 cm    | 1,5 cm    | 3,77 s  |
| quadrupedie-bras-jambe-opposes                | Pénétration du matériel   | foot_l entre de 2.8 cm dans : tapis                               | 2,8 cm    | 1,5 cm    | 3,73 s  |
| quadrupedie-bras-jambe-opposes                | Pénétration du matériel   | calf_r entre de 1.7 cm dans : tapis                               | 1,7 cm    | 1,5 cm    | 0,27 s  |
| quadrupedie-bras-jambe-opposes                | Pénétration du matériel   | foot_r entre de 2.8 cm dans : tapis                               | 2,8 cm    | 1,5 cm    | 0,23 s  |
| quadrupedie-bras-jambe-opposes                | Pénétration du sol        | foot_l traverse le sol de 2.1 cm                                  | 2,1 cm    | 1,5 cm    | 3,8 s   |
| quadrupedie-bras-jambe-opposes                | Pénétration du sol        | foot_r traverse le sol de 2.1 cm                                  | 2,1 cm    | 1,5 cm    | 0,3 s   |
| dos-rond-dos-creux                            | Amplitude hors normes     | Cheville — flexion plantaire gauche : 71° (borne en charge 70°)   | 71 °      | 70 °      | 4,5 s   |
| dos-rond-dos-creux                            | Amplitude hors normes     | Cheville — flexion plantaire droit(e) : 71° (borne en charge 70°) | 71 °      | 70 °      | 4,5 s   |
| pendulaire-epaule                             | Pénétration du matériel   | hand_r entre de 1.6 cm dans : chaise                              | 1,6 cm    | 1,5 cm    | 0 s     |
| pendulaire-epaule                             | Pénétration du matériel   | hand_l entre de 1.7 cm dans : chaise                              | 1,7 cm    | 1,5 cm    | 2,9 s   |
| squat-dos-au-mur                              | Glissement d'un appui     | foot_l glisse de 1.7 cm sur : sol, pendant l'appui                | 1,7 cm    | 1 cm      | 1,5 s   |
| squat-dos-au-mur                              | Glissement d'un appui     | foot_r glisse de 1.7 cm sur : sol, pendant l'appui                | 1,7 cm    | 1 cm      | 1,5 s   |
| mini-squat-appui-chaise                       | Pénétration du matériel   | hand_l entre de 1.5 cm dans : chaise                              | 1,5 cm    | 1,5 cm    | 2,07 s  |
| mini-squat-appui-chaise                       | Pénétration du matériel   | hand_r entre de 1.5 cm dans : chaise                              | 1,5 cm    | 1,5 cm    | 2,07 s  |
| squat-poids-du-corps                          | Glissement d'un appui     | foot_l glisse de 1.9 cm sur : sol, pendant l'appui                | 1,9 cm    | 1 cm      | 1,33 s  |
| squat-poids-du-corps                          | Glissement d'un appui     | foot_r glisse de 1.9 cm sur : sol, pendant l'appui                | 1,9 cm    | 1 cm      | 1,33 s  |
| squat-poids-du-corps                          | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 2.3 cm                     | 2,3 cm    | 1,5 cm    | 1,33 s  |
| squat-poids-du-corps                          | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 2.3 cm                     | 2,3 cm    | 1,5 cm    | 1,33 s  |
| fente-avant                                   | Amplitude hors normes     | Cheville — flexion dorsale gauche : 24° (borne 20°)               | 24 °      | 20 °      | 5,13 s  |
| fente-avant                                   | Glissement d'un appui     | foot_r glisse de 1.9 cm sur : sol, pendant l'appui                | 1,9 cm    | 1 cm      | 0,6 s   |
| fente-arriere                                 | Glissement d'un appui     | foot_l glisse de 1.1 cm sur : sol, pendant l'appui                | 1,1 cm    | 1 cm      | 2,33 s  |
| fente-arriere                                 | Glissement d'un appui     | foot_r glisse de 2.5 cm sur : sol, pendant l'appui                | 2,5 cm    | 1 cm      | 0,13 s  |
| montee-marche-avant                           | Amplitude hors normes     | Cheville — flexion dorsale gauche : 24° (borne 20°)               | 24 °      | 20 °      | 0,33 s  |
| montee-marche-avant                           | Pénétration du matériel   | foot_r entre de 2.6 cm dans : marche                              | 2,6 cm    | 1,5 cm    | 1,93 s  |
| montee-marche-laterale                        | Pénétration du matériel   | calf_l entre de 1.7 cm dans : marche                              | 1,7 cm    | 1,5 cm    | 0,33 s  |
| montee-marche-laterale                        | Pénétration du matériel   | foot_r entre de 2.3 cm dans : marche                              | 2,3 cm    | 1,5 cm    | 2,93 s  |
| descente-marche-controlee                     | Glissement d'un appui     | foot_l glisse de 1.4 cm sur : marche, pendant l'appui             | 1,4 cm    | 1 cm      | 2,77 s  |
| flexion-genou-debout-elastique                | Pénétration du matériel   | hand_l entre de 1.5 cm dans : chaise                              | 1,5 cm    | 1,5 cm    | 0 s     |
| flexion-genou-debout-elastique                | Pénétration du matériel   | hand_r entre de 1.5 cm dans : chaise                              | 1,5 cm    | 1,5 cm    | 0 s     |
| flexion-genou-debout-elastique                | Pénétration du sol        | foot_l traverse le sol de 1.8 cm                                  | 1,8 cm    | 1,5 cm    | 2,77 s  |
| flexion-genou-sur-le-ventre                   | Amplitude hors normes     | Cheville — flexion plantaire gauche : 55° (borne 50°)             | 55 °      | 50 °      | 0 s     |
| flexion-genou-sur-le-ventre                   | Amplitude hors normes     | Cheville — flexion plantaire droit(e) : 55° (borne 50°)           | 55 °      | 50 °      | 0 s     |
| flexion-genou-sur-le-ventre                   | Interpénétration du corps | hand_l / neck_01 s'interpénètrent de 2.1 cm                       | 2,1 cm    | 1,5 cm    | 0 s     |
| flexion-genou-sur-le-ventre                   | Interpénétration du corps | hand_r / neck_01 s'interpénètrent de 2.1 cm                       | 2,1 cm    | 1,5 cm    | 0 s     |
| flexion-genou-sur-le-ventre                   | Interpénétration du corps | hand_l / hand_r s'interpénètrent de 1.8 cm                        | 1,8 cm    | 1,5 cm    | 0 s     |
| extension-passive-genou-talon-sureleve        | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.8 cm                     | 1,8 cm    | 1,5 cm    | 0 s     |
| presse-jambe-elastique-couche                 | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 2.5 cm                     | 2,5 cm    | 1,5 cm    | 0 s     |
| pont-ischio-pieds-sur-chaise                  | Amplitude hors normes     | Cheville — flexion dorsale gauche : 22° (borne 20°)               | 22 °      | 20 °      | 1,4 s   |
| pont-ischio-pieds-sur-chaise                  | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 22° (borne 20°)             | 22 °      | 20 °      | 1,4 s   |
| pont-ischio-pieds-sur-chaise                  | Glissement d'un appui     | spine_02 glisse de 1.2 cm sur : tapis, pendant l'appui            | 1,2 cm    | 1 cm      | 4,87 s  |
| pont-ischio-pieds-sur-chaise                  | Glissement d'un appui     | spine_03 glisse de 2.4 cm sur : sol, pendant l'appui              | 2,4 cm    | 1 cm      | 1,4 s   |
| pont-ischio-pieds-sur-chaise                  | Glissement d'un appui     | spine_03 glisse de 2.3 cm sur : tapis, pendant l'appui            | 2,3 cm    | 1 cm      | 1,4 s   |
| pont-ischio-pieds-sur-chaise                  | Glissement d'un appui     | head glisse de 1.3 cm sur : tapis, pendant l'appui                | 1,3 cm    | 1 cm      | 1,4 s   |
| pont-ischio-pieds-sur-chaise                  | Glissement d'un appui     | calf_l glisse de 1.5 cm sur : chaise, pendant l'appui             | 1,5 cm    | 1 cm      | 5 s     |
| pont-ischio-pieds-sur-chaise                  | Glissement d'un appui     | calf_r glisse de 1.5 cm sur : chaise, pendant l'appui             | 1,5 cm    | 1 cm      | 5 s     |
| pont-ischio-pieds-sur-chaise                  | Glissement d'un appui     | neck_01 glisse de 1.2 cm sur : tapis, pendant l'appui             | 1,2 cm    | 1 cm      | 1,4 s   |
| pont-ischio-pieds-sur-chaise                  | Pénétration du sol        | head traverse le sol de 2.5 cm                                    | 2,5 cm    | 1,5 cm    | 1,4 s   |
| etirement-quadriceps-debout                   | Glissement d'un appui     | hand_r glisse de 2.6 cm sur : chaise, pendant l'appui             | 2,6 cm    | 1 cm      | 1,5 s   |
| etirement-quadriceps-debout                   | Glissement d'un appui     | foot_r glisse de 2.6 cm sur : sol, pendant l'appui                | 2,6 cm    | 1 cm      | 1,5 s   |
| etirement-quadriceps-debout                   | Glissement d'un appui     | lowerarm_r glisse de 1.2 cm sur : chaise, pendant l'appui         | 1,2 cm    | 1 cm      | 1,5 s   |
| etirement-quadriceps-debout                   | Pénétration du matériel   | hand_r entre de 1.8 cm dans : chaise                              | 1,8 cm    | 1,5 cm    | 1,5 s   |
| etirement-quadriceps-debout                   | Pénétration du sol        | foot_l traverse le sol de 2.1 cm                                  | 2,1 cm    | 1,5 cm    | 0,33 s  |
| pont-fessier-unipodal                         | Glissement d'un appui     | head glisse de 1.2 cm sur : tapis, pendant l'appui                | 1,2 cm    | 1 cm      | 1,27 s  |
| marche-laterale-elastique                     | Glissement d'un appui     | foot_l glisse de 2 cm sur : sol, pendant l'appui                  | 2 cm      | 1 cm      | 2,27 s  |
| marche-laterale-elastique                     | Glissement d'un appui     | foot_r glisse de 2 cm sur : sol, pendant l'appui                  | 2 cm      | 1 cm      | 4,8 s   |
| abduction-hanche-debout                       | Pénétration du matériel   | hand_l entre de 1.6 cm dans : chaise                              | 1,6 cm    | 1,5 cm    | 3,03 s  |
| abduction-hanche-debout                       | Pénétration du matériel   | hand_r entre de 1.5 cm dans : chaise                              | 1,5 cm    | 1,5 cm    | 0 s     |
| abduction-hanche-debout-elastique             | Pénétration du matériel   | hand_l entre de 1.6 cm dans : chaise                              | 1,6 cm    | 1,5 cm    | 3,03 s  |
| abduction-hanche-debout-elastique             | Pénétration du matériel   | hand_r entre de 1.5 cm dans : chaise                              | 1,5 cm    | 1,5 cm    | 0 s     |
| extension-hanche-debout                       | Pénétration du matériel   | hand_l entre de 1.6 cm dans : chaise                              | 1,6 cm    | 1,5 cm    | 0,27 s  |
| extension-hanche-debout                       | Pénétration du matériel   | hand_r entre de 1.5 cm dans : chaise                              | 1,5 cm    | 1,5 cm    | 0 s     |
| extension-hanche-sur-le-ventre                | Amplitude hors normes     | Cheville — flexion plantaire gauche : 55° (borne 50°)             | 55 °      | 50 °      | 0 s     |
| extension-hanche-sur-le-ventre                | Amplitude hors normes     | Cheville — flexion plantaire droit(e) : 55° (borne 50°)           | 55 °      | 50 °      | 0 s     |
| extension-hanche-sur-le-ventre                | Interpénétration du corps | hand_l / neck_01 s'interpénètrent de 2.1 cm                       | 2,1 cm    | 1,5 cm    | 0 s     |
| extension-hanche-sur-le-ventre                | Interpénétration du corps | hand_r / neck_01 s'interpénètrent de 2.1 cm                       | 2,1 cm    | 1,5 cm    | 0 s     |
| extension-hanche-sur-le-ventre                | Interpénétration du corps | hand_l / hand_r s'interpénètrent de 1.8 cm                        | 1,8 cm    | 1,5 cm    | 0 s     |
| souleve-de-terre-unipodal                     | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.5 cm                     | 1,5 cm    | 1,5 cm    | 2 s     |
| souleve-de-terre-unipodal                     | Pénétration du matériel   | hand_l entre de 1.7 cm dans : chaise                              | 1,7 cm    | 1,5 cm    | 1,8 s   |
| souleve-de-terre-unipodal                     | Pénétration du sol        | foot_l traverse le sol de 1.9 cm                                  | 1,9 cm    | 1,5 cm    | 2 s     |
| fente-laterale                                | Glissement d'un appui     | foot_r glisse de 2.8 cm sur : sol, pendant l'appui                | 2,8 cm    | 1 cm      | 2 s     |
| fente-laterale                                | Interpénétration du corps | foot_l / foot_r s'interpénètrent de 1.9 cm                        | 1,9 cm    | 1,5 cm    | 0 s     |
| fente-laterale                                | Pénétration du sol        | foot_r traverse le sol de 1.7 cm                                  | 1,7 cm    | 1,5 cm    | 2,1 s   |
| adduction-hanche-couche-cote                  | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 0 s     |
| marche-sur-place-genoux-hauts                 | Pénétration du matériel   | hand_l entre de 1.7 cm dans : chaise                              | 1,7 cm    | 1,5 cm    | 3,5 s   |
| etirement-flechisseurs-hanche-genou-au-sol    | Glissement d'un appui     | foot_r glisse de 1.6 cm sur : tapis, pendant l'appui              | 1,6 cm    | 1 cm      | 1,5 s   |
| etirement-flechisseurs-hanche-genou-au-sol    | Glissement d'un appui     | foot_r glisse de 1.6 cm sur : sol, pendant l'appui                | 1,6 cm    | 1 cm      | 1,5 s   |
| etirement-flechisseurs-hanche-genou-au-sol    | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.5 cm                     | 1,5 cm    | 1,5 cm    | 0 s     |
| etirement-fessier-figure-4                    | Glissement d'un appui     | foot_r glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 5,67 s  |
| etirement-fessier-figure-4                    | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.9 cm                     | 1,9 cm    | 1,5 cm    | 1,7 s   |
| etirement-adducteurs-papillon                 | Glissement d'un appui     | foot_l glisse de 1.2 cm sur : tapis, pendant l'appui              | 1,2 cm    | 1 cm      | 0,77 s  |
| etirement-adducteurs-papillon                 | Glissement d'un appui     | foot_r glisse de 1.2 cm sur : tapis, pendant l'appui              | 1,2 cm    | 1 cm      | 0,77 s  |
| etirement-adducteurs-papillon                 | Interpénétration du corps | calf_l / foot_r s'interpénètrent de 2.8 cm                        | 2,8 cm    | 1,5 cm    | 0 s     |
| etirement-adducteurs-papillon                 | Interpénétration du corps | calf_r / foot_l s'interpénètrent de 2.8 cm                        | 2,8 cm    | 1,5 cm    | 0 s     |
| rotations-hanche-couche-essuie-glace          | Glissement d'un appui     | foot_l glisse de 1.9 cm sur : tapis, pendant l'appui              | 1,9 cm    | 1 cm      | 3 s     |
| rotations-hanche-couche-essuie-glace          | Glissement d'un appui     | foot_r glisse de 1.9 cm sur : tapis, pendant l'appui              | 1,9 cm    | 1 cm      | 3 s     |
| rotations-hanche-couche-essuie-glace          | Glissement d'un appui     | thigh_l glisse de 2.8 cm sur : sol, pendant l'appui               | 2,8 cm    | 1 cm      | 3 s     |
| rotations-hanche-couche-essuie-glace          | Glissement d'un appui     | thigh_r glisse de 2.8 cm sur : sol, pendant l'appui               | 2,8 cm    | 1 cm      | 3 s     |
| rotations-hanche-couche-essuie-glace          | Glissement d'un appui     | calf_l glisse de 2.1 cm sur : tapis, pendant l'appui              | 2,1 cm    | 1 cm      | 3 s     |
| rotations-hanche-couche-essuie-glace          | Glissement d'un appui     | calf_r glisse de 2.2 cm sur : tapis, pendant l'appui              | 2,2 cm    | 1 cm      | 3 s     |
| rotations-hanche-couche-essuie-glace          | Glissement d'un appui     | foot_l glisse de 2 cm sur : sol, pendant l'appui                  | 2 cm      | 1 cm      | 3 s     |
| rotations-hanche-couche-essuie-glace          | Glissement d'un appui     | foot_r glisse de 2 cm sur : sol, pendant l'appui                  | 2 cm      | 1 cm      | 3 s     |
| rotations-hanche-couche-essuie-glace          | Glissement d'un appui     | calf_l glisse de 1.1 cm sur : sol, pendant l'appui                | 1,1 cm    | 1 cm      | 3 s     |
| rotations-hanche-couche-essuie-glace          | Glissement d'un appui     | calf_r glisse de 1.1 cm sur : sol, pendant l'appui                | 1,1 cm    | 1 cm      | 3 s     |
| rotations-hanche-couche-essuie-glace          | Pénétration du matériel   | foot_l entre de 1.8 cm dans : tapis                               | 1,8 cm    | 1,5 cm    | 3 s     |
| rotations-hanche-couche-essuie-glace          | Pénétration du matériel   | foot_r entre de 1.8 cm dans : tapis                               | 1,8 cm    | 1,5 cm    | 3 s     |
| genou-au-mur-flexion-dorsale                  | Glissement d'un appui     | foot_l glisse de 2.1 cm sur : sol, pendant l'appui                | 2,1 cm    | 1 cm      | 1,4 s   |
| genou-au-mur-flexion-dorsale                  | Pénétration du matériel   | hand_l entre de 1.9 cm dans : mur                                 | 1,9 cm    | 1,5 cm    | 0,9 s   |
| genou-au-mur-flexion-dorsale                  | Pénétration du matériel   | hand_r entre de 1.9 cm dans : mur                                 | 1,9 cm    | 1,5 cm    | 0,9 s   |
| equilibre-unipodal-yeux-fermes                | Pénétration du matériel   | hand_l entre de 1.6 cm dans : chaise                              | 1,6 cm    | 1,5 cm    | 5,43 s  |
| marche-talon-pointe                           | Interpénétration du corps | foot_l / foot_r s'interpénètrent de 2.7 cm                        | 2,7 cm    | 1,5 cm    | 2,13 s  |
| marche-sur-la-pointe-des-pieds                | Saut / à-coup             | calf_l tourne à 555 °/s                                           | 555 °/s   | 400 °/s   | 2,57 s  |
| marche-sur-la-pointe-des-pieds                | Saut / à-coup             | calf_r tourne à 555 °/s                                           | 555 °/s   | 400 °/s   | 1,27 s  |
| elevation-talons-unipodale                    | Pénétration du matériel   | hand_r entre de 1.7 cm dans : chaise                              | 1,7 cm    | 1,5 cm    | 0,3 s   |
| excentrique-mollet-marche-genou-plie          | Pénétration du matériel   | calf_r entre de 2.3 cm dans : marche                              | 2,3 cm    | 1,5 cm    | 4,9 s   |
| etirement-soleaire-mur                        | Glissement d'un appui     | foot_r glisse de 1.3 cm sur : sol, pendant l'appui                | 1,3 cm    | 1 cm      | 1,5 s   |
| etirement-soleaire-mur                        | Pénétration du matériel   | hand_l entre de 2 cm dans : mur                                   | 2 cm      | 1,5 cm    | 0,53 s  |
| etirement-soleaire-mur                        | Pénétration du matériel   | hand_r entre de 2 cm dans : mur                                   | 2 cm      | 1,5 cm    | 0,53 s  |
| etirement-fascia-plantaire-assis              | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 2.2 cm                     | 2,2 cm    | 1,5 cm    | 0 s     |
| etirement-fascia-plantaire-assis              | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 0 s     |
| etirement-fascia-plantaire-assis              | Interpénétration du corps | calf_l / thigh_r s'interpénètrent de 1.5 cm                       | 1,5 cm    | 1,5 cm    | 0 s     |
| genou-poitrine                                | Glissement d'un appui     | foot_l glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 4,5 s   |
| deux-genoux-poitrine                          | Glissement d'un appui     | foot_l glisse de 1 cm sur : tapis, pendant l'appui                | 1 cm      | 1 cm      | 0,1 s   |
| deux-genoux-poitrine                          | Glissement d'un appui     | foot_r glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 1,1 s   |
| rotation-lombaire-couche                      | Pénétration du matériel   | foot_l entre de 2.8 cm dans : tapis                               | 2,8 cm    | 1,5 cm    | 2,43 s  |
| rotation-lombaire-couche                      | Pénétration du matériel   | foot_r entre de 2.8 cm dans : tapis                               | 2,8 cm    | 1,5 cm    | 5,93 s  |
| rotation-lombaire-couche                      | Pénétration du sol        | foot_l traverse le sol de 1.9 cm                                  | 1,9 cm    | 1,5 cm    | 1,23 s  |
| rotation-lombaire-couche                      | Pénétration du sol        | foot_r traverse le sol de 1.9 cm                                  | 1,9 cm    | 1,5 cm    | 4,73 s  |
| extension-lombaire-sur-coudes                 | Glissement d'un appui     | spine_01 glisse de 1 cm sur : tapis, pendant l'appui              | 1 cm      | 1 cm      | 1,5 s   |
| extension-lombaire-sur-coudes                 | Glissement d'un appui     | lowerarm_l glisse de 1.5 cm sur : sol, pendant l'appui            | 1,5 cm    | 1 cm      | 5,7 s   |
| extension-lombaire-sur-coudes                 | Glissement d'un appui     | hand_l glisse de 2.7 cm sur : tapis, pendant l'appui              | 2,7 cm    | 1 cm      | 0,53 s  |
| extension-lombaire-sur-coudes                 | Glissement d'un appui     | lowerarm_r glisse de 1.5 cm sur : sol, pendant l'appui            | 1,5 cm    | 1 cm      | 5,7 s   |
| extension-lombaire-sur-coudes                 | Glissement d'un appui     | hand_r glisse de 2.7 cm sur : tapis, pendant l'appui              | 2,7 cm    | 1 cm      | 0,53 s  |
| extension-lombaire-bras-tendus                | Glissement d'un appui     | spine_01 glisse de 1.7 cm sur : tapis, pendant l'appui            | 1,7 cm    | 1 cm      | 3,83 s  |
| extension-lombaire-bras-tendus                | Glissement d'un appui     | head glisse de 1 cm sur : tapis, pendant l'appui                  | 1 cm      | 1 cm      | 3,7 s   |
| extension-lombaire-bras-tendus                | Glissement d'un appui     | hand_l glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 3,7 s   |
| extension-lombaire-bras-tendus                | Glissement d'un appui     | hand_r glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 3,7 s   |
| extension-lombaire-bras-tendus                | Interpénétration du corps | lowerarm_l / spine_03 s'interpénètrent de 1.9 cm                  | 1,9 cm    | 1,5 cm    | 0 s     |
| extension-lombaire-bras-tendus                | Interpénétration du corps | lowerarm_r / spine_03 s'interpénètrent de 1.9 cm                  | 1,9 cm    | 1,5 cm    | 0 s     |
| gainage-ventral-genoux                        | Glissement d'un appui     | thigh_l glisse de 1.2 cm sur : tapis, pendant l'appui             | 1,2 cm    | 1 cm      | 0,67 s  |
| gainage-ventral-genoux                        | Glissement d'un appui     | thigh_r glisse de 1.2 cm sur : tapis, pendant l'appui             | 1,2 cm    | 1 cm      | 0,67 s  |
| gainage-lateral-genoux                        | Glissement d'un appui     | calf_l glisse de 1.2 cm sur : tapis, pendant l'appui              | 1,2 cm    | 1 cm      | 1,2 s   |
| superman-alterne-ventre                       | Amplitude hors normes     | Cheville — flexion plantaire gauche : 55° (borne 50°)             | 55 °      | 50 °      | 0 s     |
| superman-alterne-ventre                       | Amplitude hors normes     | Cheville — flexion plantaire droit(e) : 55° (borne 50°)           | 55 °      | 50 °      | 0 s     |
| pont-fessier-marche                           | Glissement d'un appui     | head glisse de 1.2 cm sur : tapis, pendant l'appui                | 1,2 cm    | 1 cm      | 6,37 s  |
| posture-enfant                                | Saut / à-coup             | à-coup sur lowerarm_l : 6070 °/s²                                 | 6070 °/s² | 6000 °/s² | 1,93 s  |
| posture-enfant                                | Saut / à-coup             | à-coup sur lowerarm_r : 6070 °/s²                                 | 6070 °/s² | 6000 °/s² | 1,93 s  |
| posture-enfant                                | Amplitude hors normes     | Cheville — flexion plantaire gauche : 73° (borne en charge 70°)   | 73 °      | 70 °      | 2,1 s   |
| posture-enfant                                | Amplitude hors normes     | Cheville — flexion plantaire droit(e) : 73° (borne en charge 70°) | 73 °      | 70 °      | 2,1 s   |
| posture-enfant                                | Glissement d'un appui     | calf_l glisse de 1.3 cm sur : tapis, pendant l'appui              | 1,3 cm    | 1 cm      | 2,07 s  |
| posture-enfant                                | Glissement d'un appui     | calf_r glisse de 1.3 cm sur : tapis, pendant l'appui              | 1,3 cm    | 1 cm      | 2,07 s  |
| posture-enfant                                | Glissement d'un appui     | lowerarm_l glisse de 2 cm sur : tapis, pendant l'appui            | 2 cm      | 1 cm      | 5,63 s  |
| posture-enfant                                | Glissement d'un appui     | lowerarm_r glisse de 2 cm sur : tapis, pendant l'appui            | 2 cm      | 1 cm      | 5,63 s  |
| posture-enfant                                | Pénétration du matériel   | calf_l entre de 2.2 cm dans : tapis                               | 2,2 cm    | 1,5 cm    | 1,17 s  |
| posture-enfant                                | Pénétration du matériel   | calf_r entre de 2.2 cm dans : tapis                               | 2,2 cm    | 1,5 cm    | 1,17 s  |
| inclinaison-laterale-tronc-debout             | Interpénétration du corps | lowerarm_l / thigh_l s'interpénètrent de 1.5 cm                   | 1,5 cm    | 1,5 cm    | 1,07 s  |
| inclinaison-laterale-tronc-debout             | Interpénétration du corps | lowerarm_r / thigh_r s'interpénètrent de 1.5 cm                   | 1,5 cm    | 1,5 cm    | 4,07 s  |
| enroulements-epaules                          | Pénétration du matériel   | hand_l entre de 1.7 cm dans : chaise                              | 1,7 cm    | 1,5 cm    | 2,8 s   |
| enroulements-epaules                          | Pénétration du matériel   | hand_r entre de 1.7 cm dans : chaise                              | 1,7 cm    | 1,5 cm    | 2,8 s   |
| rotation-thoracique-assis                     | Amplitude hors normes     | Épaule — rotation interne gauche : 71° (borne 70°)                | 71 °      | 70 °      | 0 s     |
| rotation-thoracique-assis                     | Amplitude hors normes     | Épaule — rotation interne droit(e) : 71° (borne 70°)              | 71 °      | 70 °      | 0 s     |
| rotation-thoracique-assis                     | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.7 cm                     | 1,7 cm    | 1,5 cm    | 4,07 s  |
| rotation-thoracique-assis                     | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.7 cm                     | 1,7 cm    | 1,5 cm    | 1,07 s  |
| rotation-thoracique-assis                     | Interpénétration du corps | hand_r / lowerarm_l s'interpénètrent de 2.9 cm                    | 2,9 cm    | 1,5 cm    | 5,47 s  |
| livre-ouvert-couche-cote                      | Glissement d'un appui     | lowerarm_r glisse de 1.2 cm sur : tapis, pendant l'appui          | 1,2 cm    | 1 cm      | 5,43 s  |
| livre-ouvert-couche-cote                      | Glissement d'un appui     | thigh_r glisse de 1.2 cm sur : tapis, pendant l'appui             | 1,2 cm    | 1 cm      | 3,8 s   |
| livre-ouvert-couche-cote                      | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 2,1 s   |
| rotation-interne-elastique                    | Interpénétration du corps | lowerarm_l / spine_01 s'interpénètrent de 1.6 cm                  | 1,6 cm    | 1,5 cm    | 1,27 s  |
| rotation-interne-elastique                    | Interpénétration du corps | hand_l / spine_02 s'interpénètrent de 2 cm                        | 2 cm      | 1,5 cm    | 1,27 s  |
| abduction-horizontale-ventre-rotation-externe | Amplitude hors normes     | Cheville — flexion plantaire gauche : 55° (borne 50°)             | 55 °      | 50 °      | 0 s     |
| abduction-horizontale-ventre-rotation-externe | Amplitude hors normes     | Cheville — flexion plantaire droit(e) : 55° (borne 50°)           | 55 °      | 50 °      | 0 s     |
| abduction-horizontale-ventre-rotation-externe | Interpénétration du corps | hand_r / neck_01 s'interpénètrent de 2.1 cm                       | 2,1 cm    | 1,5 cm    | 0 s     |
| elevation-bras-ventre-en-y                    | Amplitude hors normes     | Cheville — flexion plantaire gauche : 55° (borne 50°)             | 55 °      | 50 °      | 0 s     |
| elevation-bras-ventre-en-y                    | Amplitude hors normes     | Cheville — flexion plantaire droit(e) : 55° (borne 50°)           | 55 °      | 50 °      | 0 s     |
| extension-bras-sur-le-ventre                  | Amplitude hors normes     | Cheville — flexion plantaire gauche : 55° (borne 50°)             | 55 °      | 50 °      | 0 s     |
| extension-bras-sur-le-ventre                  | Amplitude hors normes     | Cheville — flexion plantaire droit(e) : 55° (borne 50°)           | 55 °      | 50 °      | 0 s     |
| extension-bras-sur-le-ventre                  | Interpénétration du corps | hand_r / neck_01 s'interpénètrent de 2.1 cm                       | 2,1 cm    | 1,5 cm    | 0 s     |
| rotation-externe-baton                        | Interpénétration du corps | lowerarm_r / spine_02 s'interpénètrent de 2.3 cm                  | 2,3 cm    | 1,5 cm    | 1,6 s   |
| glissement-table-epaule                       | Glissement d'un appui     | spine_03 glisse de 2.2 cm sur : table, pendant l'appui            | 2,2 cm    | 1 cm      | 2 s     |
| glissement-table-epaule                       | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 3,37 s  |
| glissement-table-epaule                       | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 3,37 s  |
| glissement-table-epaule                       | Interpénétration du corps | lowerarm_r / thigh_r s'interpénètrent de 1.5 cm                   | 1,5 cm    | 1,5 cm    | 2 s     |
| glissement-table-epaule                       | Pénétration du matériel   | spine_01 entre de 1.8 cm dans : table                             | 1,8 cm    | 1,5 cm    | 3,73 s  |
| glissement-table-epaule                       | Pénétration du matériel   | foot_l entre de 1.9 cm dans : table                               | 1,9 cm    | 1,5 cm    | 0 s     |
| etirement-bras-croise                         | Interpénétration du corps | hand_r / lowerarm_l s'interpénètrent de 2.4 cm                    | 2,4 cm    | 1,5 cm    | 0,93 s  |
| etirement-pectoraux-porte                     | Glissement d'un appui     | foot_l glisse de 1.1 cm sur : sol, pendant l'appui                | 1,1 cm    | 1 cm      | 1,5 s   |
| etirement-pectoraux-porte                     | Pénétration du matériel   | hand_l entre de 2.4 cm dans : mur                                 | 2,4 cm    | 1,5 cm    | 4,4 s   |
| etirement-pectoraux-porte                     | Pénétration du matériel   | hand_r entre de 2.4 cm dans : mur                                 | 2,4 cm    | 1,5 cm    | 4,4 s   |
| etirement-extenseurs-poignet                  | Interpénétration du corps | hand_r / lowerarm_l s'interpénètrent de 2.9 cm                    | 2,9 cm    | 1,5 cm    | 1,5 s   |
| etirement-flechisseurs-poignet                | Interpénétration du corps | hand_r / lowerarm_l s'interpénètrent de 2.9 cm                    | 2,9 cm    | 1,5 cm    | 1,5 s   |
| marche-rapide                                 | Saut / à-coup             | à-coup sur thigh_l : 7221 °/s²                                    | 7221 °/s² | 6000 °/s² | 1,7 s   |
| marche-rapide                                 | Saut / à-coup             | calf_l tourne à 477 °/s                                           | 477 °/s   | 400 °/s   | 1,67 s  |
| marche-rapide                                 | Saut / à-coup             | à-coup sur foot_l : 9383 °/s²                                     | 9383 °/s² | 6000 °/s² | 1,7 s   |
| marche-rapide                                 | Saut / à-coup             | à-coup sur calf_r : 9050 °/s²                                     | 9050 °/s² | 6000 °/s² | 0,87 s  |
| montees-escalier                              | Amplitude hors normes     | Cheville — flexion dorsale gauche : 24° (borne 20°)               | 24 °      | 20 °      | 0,33 s  |
| montees-escalier                              | Pénétration du matériel   | foot_r entre de 2.6 cm dans : marche                              | 2,6 cm    | 1,5 cm    | 1,93 s  |
| boxe-assise                                   | Saut / à-coup             | à-coup sur upperarm_l : 7097 °/s²                                 | 7097 °/s² | 6000 °/s² | 1,5 s   |
| boxe-assise                                   | Saut / à-coup             | à-coup sur lowerarm_l : 6513 °/s²                                 | 6513 °/s² | 6000 °/s² | 1,5 s   |
| boxe-assise                                   | Saut / à-coup             | à-coup sur upperarm_r : 7097 °/s²                                 | 7097 °/s² | 6000 °/s² | 2,1 s   |
| boxe-assise                                   | Saut / à-coup             | à-coup sur lowerarm_r : 6513 °/s²                                 | 6513 °/s² | 6000 °/s² | 0,9 s   |
| equilibre-pieds-joints                        | Glissement d'un appui     | foot_r glisse de 1.1 cm sur : sol, pendant l'appui                | 1,1 cm    | 1 cm      | 1,63 s  |
| equilibre-pieds-joints                        | Pénétration du matériel   | hand_l entre de 2.6 cm dans : chaise                              | 2,6 cm    | 1,5 cm    | 3,03 s  |
| transfert-poids-debout                        | Pénétration du matériel   | hand_l entre de 1.7 cm dans : chaise                              | 1,7 cm    | 1,5 cm    | 4,93 s  |
| transfert-poids-debout                        | Pénétration du matériel   | hand_r entre de 1.7 cm dans : chaise                              | 1,7 cm    | 1,5 cm    | 4,93 s  |
| marche-laterale-appui                         | Saut / à-coup             | à-coup sur calf_l : 6162 °/s²                                     | 6162 °/s² | 6000 °/s² | 5 s     |
| marche-laterale-appui                         | Saut / à-coup             | à-coup sur calf_r : 6162 °/s²                                     | 6162 °/s² | 6000 °/s² | 2,5 s   |
| marche-laterale-appui                         | Amplitude hors normes     | Cheville — flexion dorsale gauche : 25° (borne 20°)               | 25 °      | 20 °      | 0,6 s   |
| marche-laterale-appui                         | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 25° (borne 20°)             | 25 °      | 20 °      | 1,9 s   |
| marche-laterale-appui                         | Pénétration du matériel   | hand_l entre de 1.8 cm dans : table                               | 1,8 cm    | 1,5 cm    | 1,4 s   |
| marche-laterale-appui                         | Pénétration du matériel   | hand_r entre de 1.8 cm dans : table                               | 1,8 cm    | 1,5 cm    | 0,2 s   |
| marche-arriere-appui                          | Saut / à-coup             | à-coup sur calf_l : 7414 °/s²                                     | 7414 °/s² | 6000 °/s² | 1,8 s   |
| marche-arriere-appui                          | Saut / à-coup             | à-coup sur calf_r : 7414 °/s²                                     | 7414 °/s² | 6000 °/s² | 0,3 s   |
| portee-avant-debout                           | Glissement d'un appui     | foot_l glisse de 1.3 cm sur : sol, pendant l'appui                | 1,3 cm    | 1 cm      | 2,4 s   |
| portee-avant-debout                           | Glissement d'un appui     | foot_r glisse de 1.3 cm sur : sol, pendant l'appui                | 1,3 cm    | 1 cm      | 2,4 s   |
| pompes-sur-les-genoux                         | Glissement d'un appui     | calf_l glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 1,8 s   |
| pompes-sur-les-genoux                         | Glissement d'un appui     | foot_l glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 1,8 s   |
| pompes-sur-les-genoux                         | Glissement d'un appui     | calf_r glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 1,8 s   |
| pompes-sur-les-genoux                         | Glissement d'un appui     | foot_r glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 1,8 s   |
| pompes-sur-les-genoux                         | Glissement d'un appui     | thigh_l glisse de 1.2 cm sur : tapis, pendant l'appui             | 1,2 cm    | 1 cm      | 2,9 s   |
| pompes-sur-les-genoux                         | Glissement d'un appui     | thigh_r glisse de 1.2 cm sur : tapis, pendant l'appui             | 1,2 cm    | 1 cm      | 2,9 s   |
| pompes-sur-les-genoux                         | Pénétration du matériel   | calf_l entre de 2.1 cm dans : tapis                               | 2,1 cm    | 1,5 cm    | 1,8 s   |
| pompes-sur-les-genoux                         | Pénétration du matériel   | foot_l entre de 1.9 cm dans : tapis                               | 1,9 cm    | 1,5 cm    | 1,8 s   |
| pompes-sur-les-genoux                         | Pénétration du matériel   | calf_r entre de 2.1 cm dans : tapis                               | 2,1 cm    | 1,5 cm    | 1,8 s   |
| pompes-sur-les-genoux                         | Pénétration du matériel   | foot_r entre de 1.9 cm dans : tapis                               | 1,9 cm    | 1,5 cm    | 1,8 s   |
| pompes-sur-les-genoux                         | Pénétration du matériel   | thigh_l entre de 1.7 cm dans : tapis                              | 1,7 cm    | 1,5 cm    | 1,8 s   |
| pompes-sur-les-genoux                         | Pénétration du matériel   | thigh_r entre de 1.7 cm dans : tapis                              | 1,7 cm    | 1,5 cm    | 1,8 s   |
| souleve-de-terre-jambes-tendues-poids         | Pénétration du sol        | foot_l traverse le sol de 1.5 cm                                  | 1,5 cm    | 1,5 cm    | 2,27 s  |
| souleve-de-terre-jambes-tendues-poids         | Pénétration du sol        | foot_r traverse le sol de 1.5 cm                                  | 1,5 cm    | 1,5 cm    | 2,27 s  |
| respiration-abdominale                        | Amplitude hors normes     | Épaule — rotation interne gauche : 72° (borne 70°)                | 72 °      | 70 °      | 4,37 s  |
| marche-avec-respiration-controlee             | Saut / à-coup             | à-coup sur calf_l : 6250 °/s²                                     | 6250 °/s² | 6000 °/s² | 2,6 s   |
| marche-avec-respiration-controlee             | Saut / à-coup             | à-coup sur calf_r : 6250 °/s²                                     | 6250 °/s² | 6000 °/s² | 1,3 s   |
| position-de-recuperation-essoufflement        | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 1,2 s   |
| position-de-recuperation-essoufflement        | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 1,2 s   |
| pont-fessier@blender                          | Glissement d'un appui     | spine_03 glisse de 1.9 cm sur : tapis, pendant l'appui            | 1,9 cm    | 1 cm      | 5 s     |
| pont-fessier@blender                          | Glissement d'un appui     | head glisse de 1.5 cm sur : tapis, pendant l'appui                | 1,5 cm    | 1 cm      | 1,23 s  |
| pont-fessier@blender                          | Glissement d'un appui     | upperarm_l glisse de 1.5 cm sur : tapis, pendant l'appui          | 1,5 cm    | 1 cm      | 3,4 s   |
| pont-fessier@blender                          | Glissement d'un appui     | lowerarm_l glisse de 1.6 cm sur : tapis, pendant l'appui          | 1,6 cm    | 1 cm      | 3,4 s   |
| pont-fessier@blender                          | Glissement d'un appui     | lowerarm_l glisse de 1.6 cm sur : sol, pendant l'appui            | 1,6 cm    | 1 cm      | 3,4 s   |
| pont-fessier@blender                          | Glissement d'un appui     | upperarm_r glisse de 1.5 cm sur : tapis, pendant l'appui          | 1,5 cm    | 1 cm      | 3,4 s   |
| pont-fessier@blender                          | Glissement d'un appui     | lowerarm_r glisse de 1.6 cm sur : tapis, pendant l'appui          | 1,6 cm    | 1 cm      | 3,4 s   |
| pont-fessier@blender                          | Glissement d'un appui     | lowerarm_r glisse de 1.6 cm sur : sol, pendant l'appui            | 1,6 cm    | 1 cm      | 3,4 s   |
| pont-fessier@blender                          | Pénétration du matériel   | head entre de 1.7 cm dans : tapis                                 | 1,7 cm    | 1,5 cm    | 0 s     |

## Mesures par clip

| Clip                                          | Graves | Modérés | Sol (cm) | Matériel (cm) | Glissement (cm) | Corps (cm) | Vitesse max (°/s) | Accél. max (°/s²) | Activité G / D (°) |
| --------------------------------------------- | ------ | ------- | -------- | ------------- | --------------- | ---------- | ----------------- | ----------------- | ------------------ |
| pont-fessier                                  | 0      | 1       | 0        | 1,3           | 1,2             | 0          | 52                | 153               | 86 / 86            |
| assis-debout-chaise                           | 2      | 6       | 0        | 0,5           | 2,9             | 3,5        | 181               | 2791              | 155 / 155          |
| elevation-jambe-tendue                        | 0      | 0       | 0        | 1,3           | 0               | 0          | 35                | 110               | 28 / 0             |
| flexion-extension-genou-assis                 | 1      | 0       | 0,7      | 0,5           | 19,3            | 1,5        | 192               | 5287              | 100 / 0            |
| rotation-externe-epaule-elastique             | 2      | 2       | 0        | 0             | 0               | 5,3        | 149               | 447               | 125 / 0            |
| contraction-statique-quadriceps               | 7      | 0       | 0,1      | 5,2           | 4,1             | 0          | 62                | 370               | 43 / 0             |
| glissement-talon                              | 1      | 0       | 0,1      | 1,3           | 0,8             | 0          | 125               | 3079              | 233 / 0            |
| elevation-talons-debout                       | 2      | 2       | 0        | 1,7           | 6,5             | 0          | 57                | 251               | 32 / 32            |
| equilibre-unipodal                            | 3      | 0       | 0        | 1,5           | 17,5            | 0          | 112               | 420               | 4 / 112            |
| abduction-hanche-couche-cote                  | 0      | 0       | 0        | 0             | 0               | 0          | 28                | 78                | 25 / 0             |
| quadrupedie-bras-jambe-opposes                | 10     | 10      | 2,1      | 2,8           | 24,5            | 1,9        | 138               | 494               | 404 / 404          |
| dos-rond-dos-creux                            | 5      | 2       | 0        | 1,1           | 0,2             | 3,6        | 57                | 2096              | 83 / 83            |
| pendulaire-epaule                             | 2      | 2       | 0        | 1,7           | 15,4            | 0,1        | 28                | 89                | 23 / 5             |
| rentree-menton                                | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 30                | 137               | 0 / 0              |
| etirement-mollet-mur                          | 0      | 0       | 0        | 0,7           | 0               | 0          | 63                | 415               | 120 / 135          |
| extension-terminale-genou-serviette           | 0      | 0       | 0        | 1,3           | 0               | 0          | 48                | 179               | 57 / 0             |
| squat-dos-au-mur                              | 0      | 2       | 0,3      | 0             | 1,7             | 0          | 46                | 255               | 90 / 90            |
| mini-squat-appui-chaise                       | 0      | 2       | 0        | 1,5           | 0,3             | 0          | 85                | 754               | 222 / 222          |
| squat-poids-du-corps                          | 0      | 4       | 0,6      | 0             | 1,9             | 2,3        | 98                | 535               | 212 / 212          |
| fente-avant                                   | 2      | 2       | 0,5      | 0             | 3,5             | 1          | 105               | 897               | 153 / 128          |
| fente-arriere                                 | 1      | 2       | 0,5      | 0             | 2,5             | 1          | 117               | 1023              | 153 / 128          |
| montee-marche-avant                           | 4      | 2       | 0        | 3,1           | 23              | 0          | 122               | 1106              | 105 / 67           |
| montee-marche-laterale                        | 6      | 2       | 0        | 4,2           | 26,1            | 0          | 124               | 1108              | 108 / 58           |
| descente-marche-controlee                     | 0      | 1       | 0        | 0,1           | 1,4             | 0          | 51                | 225               | 112 / 20           |
| squat-unipodal-assiste                        | 3      | 0       | 0,7      | 1,2           | 21,1            | 0          | 40                | 151               | 84 / 62            |
| extension-genou-assis-elastique               | 1      | 0       | 0,2      | 0,5           | 16              | 1,5        | 102               | 288               | 104 / 0            |
| flexion-genou-debout-elastique                | 1      | 3       | 1,8      | 1,5           | 29,7            | 0          | 119               | 374               | 110 / 0            |
| flexion-genou-sur-le-ventre                   | 4      | 5       | 0        | 0,7           | 0               | 3,9        | 101               | 227               | 155 / 0            |
| flexion-genou-assis-glisse                    | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 22                | 58                | 44 / 0             |
| extension-passive-genou-talon-sureleve        | 0      | 1       | 0        | 0,8           | 0               | 1,8        | 15                | 68                | 24 / 0             |
| presse-jambe-elastique-couche                 | 0      | 1       | 0        | 1,3           | 0               | 2,5        | 131               | 376               | 177 / 0            |
| pont-ischio-pieds-sur-chaise                  | 1      | 10      | 2,5      | 3,2           | 2,4             | 0          | 24                | 108               | 66 / 66            |
| etirement-ischio-jambiers-assis               | 3      | 0       | 0        | 6,2           | 5,6             | 3,3        | 28                | 71                | 36 / 36            |
| etirement-ischio-jambiers-couche-serviette    | 0      | 0       | 0        | 1,3           | 0               | 0,3        | 52                | 133               | 95 / 35            |
| etirement-quadriceps-debout                   | 1      | 5       | 2,1      | 1,8           | 31,7            | 0          | 140               | 357               | 215 / 0            |
| clam-coquillage                               | 0      | 0       | 0        | 0             | 0               | 0          | 50                | 157               | 40 / 0             |
| clam-elastique                                | 0      | 0       | 0        | 0             | 0               | 0          | 50                | 157               | 40 / 0             |
| pont-fessier-unipodal                         | 0      | 1       | 0        | 1,3           | 1,2             | 0          | 48                | 142               | 80 / 39            |
| marche-laterale-elastique                     | 2      | 2       | 0,1      | 0             | 2               | 0          | 62                | 434               | 34 / 34            |
| abduction-hanche-debout                       | 1      | 2       | 0,1      | 1,6           | 14,1            | 0          | 63                | 1901              | 61 / 22            |
| abduction-hanche-debout-elastique             | 1      | 2       | 0,1      | 1,6           | 14,7            | 0          | 63                | 1901              | 59 / 22            |
| extension-hanche-debout                       | 1      | 2       | 0,4      | 1,6           | 23,4            | 0          | 27                | 87                | 28 / 0             |
| extension-hanche-sur-le-ventre                | 4      | 5       | 0        | 0,7           | 0               | 3,9        | 19                | 62                | 14 / 0             |
| souleve-de-terre-unipodal                     | 2      | 3       | 1,9      | 1,7           | 16,6            | 1,5        | 57                | 129               | 142 / 107          |
| fente-laterale                                | 4      | 3       | 1,7      | 0             | 3,9             | 3,2        | 148               | 3662              | 135 / 115          |
| adduction-hanche-couche-cote                  | 0      | 1       | 0        | 0             | 0               | 1,6        | 17                | 50                | 14 / 0             |
| marche-sur-place-genoux-hauts                 | 3      | 1       | 0,1      | 1,7           | 9,5             | 1,3        | 138               | 515               | 190 / 190          |
| etirement-flechisseurs-hanche-genou-au-sol    | 0      | 3       | 0,1      | 1,3           | 1,6             | 1,5        | 21                | 56                | 37 / 39            |
| etirement-fessier-figure-4                    | 0      | 2       | 0        | 1,3           | 1,1             | 1,9        | 30                | 76                | 50 / 50            |
| etirement-adducteurs-papillon                 | 3      | 4       | 0        | 0,8           | 1,2             | 3,4        | 15                | 41                | 15 / 15            |
| rotations-hanche-couche-essuie-glace          | 2      | 12      | 0,8      | 1,8           | 6,2             | 0          | 44                | 69                | 28 / 28            |
| flexion-dorsale-cheville-elastique            | 0      | 0       | 0        | 0             | 0               | 0,6        | 57                | 204               | 40 / 0             |
| flexion-plantaire-cheville-elastique          | 0      | 0       | 0        | 0             | 0               | 1,5        | 64                | 229               | 45 / 0             |
| eversion-cheville-elastique                   | 0      | 0       | 0        | 0             | 0               | 0,6        | 36                | 127               | 25 / 0             |
| inversion-cheville-elastique                  | 1      | 0       | 0        | 0             | 0               | 0,6        | 40                | 143               | 28 / 0             |
| mobilisation-cheville-cercles                 | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 46                | 1010              | 23 / 0             |
| genou-au-mur-flexion-dorsale                  | 0      | 3       | 0        | 1,9           | 2,1             | 0          | 65                | 1311              | 189 / 145          |
| equilibre-unipodal-yeux-fermes                | 3      | 1       | 0        | 1,6           | 17              | 0          | 125               | 514               | 4 / 122            |
| equilibre-pieds-en-tandem                     | 2      | 0       | 0        | 1,2           | 7               | 0          | 180               | 5409              | 54 / 37            |
| marche-talon-pointe                           | 7      | 1       | 0        | 0             | 25,3            | 3,6        | 215               | 5370              | 123 / 104          |
| marche-sur-les-talons                         | 4      | 0       | 0        | 0             | 23,4            | 0          | 154               | 5327              | 112 / 100          |
| marche-sur-la-pointe-des-pieds                | 6      | 2       | 0        | 0             | 16,5            | 0          | 555               | 17076             | 98 / 101           |
| elevation-talons-unipodale                    | 2      | 1       | 0        | 1,7           | 6,1             | 0          | 45                | 168               | 30 / 0             |
| excentrique-mollet-marche-genou-tendu         | 8      | 0       | 0        | 3,8           | 19,5            | 0          | 1290              | 38713             | 33 / 116           |
| excentrique-mollet-marche-genou-plie          | 12     | 1       | 0        | 8,5           | 36              | 0          | 1317              | 40749             | 32 / 126           |
| etirement-soleaire-mur                        | 1      | 3       | 0        | 2             | 1,3             | 0          | 30                | 121               | 102 / 102          |
| etirement-fascia-plantaire-assis              | 2      | 3       | 0        | 0,5           | 0               | 6,2        | 20                | 51                | 20 / 0             |
| genou-poitrine                                | 1      | 1       | 0        | 1,3           | 1,1             | 3,5        | 90                | 273               | 195 / 98           |
| deux-genoux-poitrine                          | 2      | 2       | 0,1      | 1,3           | 1,1             | 3,5        | 144               | 676               | 200 / 200          |
| rotation-lombaire-couche                      | 4      | 4       | 1,9      | 2,8           | 7,6             | 0          | 32                | 98                | 0 / 0              |
| bascule-bassin-couche                         | 0      | 0       | 0        | 1,3           | 1               | 0          | 13                | 16                | 11 / 11            |
| extension-lombaire-sur-coudes                 | 3      | 5       | 0,1      | 1,3           | 5,2             | 0          | 40                | 116               | 63 / 63            |
| extension-lombaire-bras-tendus                | 1      | 6       | 0        | 0,7           | 1,7             | 1,9        | 55                | 154               | 51 / 51            |
| gainage-ventral-genoux                        | 0      | 2       | 0,2      | 1,4           | 1,2             | 0          | 23                | 74                | 37 / 37            |
| gainage-ventral                               | 4      | 0       | 0        | 1,2           | 7,2             | 0          | 43                | 262               | 67 / 67            |
| gainage-lateral-genoux                        | 0      | 1       | 0        | 1             | 1,2             | 0          | 37                | 145               | 37 / 28            |
| gainage-lateral                               | 0      | 0       | 0        | 1             | 0,9             | 0          | 40                | 176               | 45 / 28            |
| curl-up-modifie                               | 0      | 0       | 0        | 1,3           | 0               | 0          | 10                | 39                | 0 / 0              |
| insecte-mort-dead-bug                         | 0      | 0       | 0,1      | 1,3           | 0               | 1,5        | 108               | 333               | 233 / 233          |
| superman-alterne-ventre                       | 0      | 2       | 0        | 0,7           | 0               | 0          | 28                | 136               | 26 / 26            |
| pont-fessier-marche                           | 0      | 1       | 0        | 1,3           | 1,2             | 0          | 64                | 239               | 80 / 80            |
| posture-enfant                                | 10     | 10      | 1        | 2,2           | 2               | 6,9        | 202               | 6070              | 361 / 361          |
| inclinaison-laterale-tronc-debout             | 0      | 2       | 0        | 0             | 0               | 1,5        | 14                | 50                | 8 / 8              |
| retroversion-bassin-debout-mur                | 0      | 0       | 0,1      | 0             | 0,6             | 0          | 12                | 37                | 11 / 11            |
| flechisseurs-profonds-cou-couche              | 0      | 0       | 0        | 1,3           | 0               | 0          | 18                | 67                | 0 / 0              |
| rotation-cou-active                           | 1      | 0       | 0        | 0,5           | 0               | 1,5        | 56                | 199               | 0 / 0              |
| inclinaison-cou-active                        | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 30                | 107               | 0 / 0              |
| flexion-extension-cou-active                  | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 43                | 153               | 0 / 0              |
| isometrique-cou-flexion                       | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 102               | 323               | 167 / 0            |
| isometrique-cou-lateral                       | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 127               | 401               | 189 / 0            |
| isometrique-cou-extension                     | 2      | 0       | 0        | 0,5           | 0               | 1,5        | 151               | 477               | 210 / 210          |
| etirement-trapeze-superieur                   | 1      | 0       | 0        | 0,5           | 0               | 1,5        | 100               | 255               | 0 / 178            |
| etirement-elevateur-scapula                   | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 46                | 196               | 0 / 0              |
| enroulements-epaules                          | 2      | 2       | 0        | 1,7           | 6,9             | 1,5        | 25                | 1507              | 15 / 15            |
| serrage-omoplates-assis                       | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 25                | 92                | 16 / 16            |
| rotation-thoracique-assis                     | 2      | 5       | 0        | 0,5           | 0               | 3,2        | 23                | 82                | 0 / 0              |
| livre-ouvert-couche-cote                      | 3      | 3       | 0        | 1,2           | 14,7            | 1,6        | 80                | 148               | 112 / 0            |
| rotation-externe-couche-cote                  | 0      | 0       | 0        | 1,1           | 0               | 0,1        | 94                | 225               | 100 / 0            |
| rotation-interne-elastique                    | 1      | 2       | 0        | 0             | 0               | 4,3        | 125               | 376               | 105 / 0            |
| abduction-horizontale-ventre-rotation-externe | 2      | 3       | 0        | 0,7           | 0               | 3,9        | 71                | 171               | 86 / 0             |
| elevation-bras-ventre-en-y                    | 2      | 2       | 0        | 0,7           | 0               | 0          | 17                | 55                | 22 / 22            |
| extension-bras-sur-le-ventre                  | 1      | 3       | 0        | 0,7           | 0               | 3,9        | 30                | 72                | 42 / 0             |
| flexion-bras-couche-cote                      | 0      | 0       | 0        | 1,1           | 0               | 0          | 120               | 232               | 160 / 0            |
| elevation-plan-omoplate-pouce-haut            | 0      | 0       | 0        | 0             | 0               | 0          | 79                | 189               | 84 / 0             |
| tirage-elastique-rowing                       | 0      | 0       | 0        | 0             | 0               | 0          | 94                | 225               | 209 / 209          |
| pompes-mur-plus                               | 2      | 0       | 0        | 0             | 0,1             | 0          | 83                | 465               | 191 / 191          |
| coup-de-poing-plafond-couche                  | 0      | 0       | 0        | 1,3           | 0               | 0          | 26                | 92                | 18 / 0             |
| elevation-laterale-bras                       | 0      | 0       | 0        | 0             | 0               | 0          | 77                | 184               | 82 / 82            |
| elevation-frontale-bras                       | 0      | 0       | 0        | 0             | 0               | 0          | 84                | 202               | 90 / 0             |
| haussement-epaules-poids                      | 0      | 0       | 0        | 0             | 0               | 0          | 24                | 101               | 28 / 28            |
| rotation-externe-90-elastique                 | 0      | 0       | 0        | 0             | 0               | 0          | 82                | 198               | 88 / 0             |
| marche-des-doigts-mur                         | 0      | 0       | 0        | 0             | 0               | 0          | 75                | 765               | 117 / 0            |
| flexion-epaule-baton-couche                   | 0      | 0       | 0        | 1,3           | 0               | 0          | 60                | 116               | 80 / 80            |
| rotation-externe-baton                        | 0      | 1       | 0        | 0             | 0               | 2,3        | 47                | 112               | 50 / 50            |
| glissement-table-epaule                       | 7      | 6       | 0        | 4,5           | 21,2            | 1,6        | 33                | 84                | 77 / 0             |
| etirement-bras-croise                         | 1      | 1       | 0        | 0             | 0               | 3,5        | 48                | 126               | 48 / 35            |
| rotation-interne-serviette-dos                | 1      | 0       | 0        | 0             | 0               | 0          | 39                | 87                | 60 / 35            |
| etirement-pectoraux-porte                     | 12     | 3       | 0        | 3,8           | 5,9             | 0          | 85                | 1586              | 67 / 76            |
| flexion-coude-poids                           | 0      | 0       | 0        | 0             | 0               | 0          | 152               | 469               | 132 / 0            |
| extension-coude-poids-au-dessus-tete          | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 117               | 281               | 125 / 0            |
| extension-poignet-excentrique                 | 0      | 0       | 0        | 1,3           | 0               | 1,5        | 106               | 334               | 85 / 0             |
| prono-supination-marteau                      | 1      | 0       | 0        | 1,3           | 4,6             | 1,5        | 88                | 110               | 70 / 0             |
| etirement-extenseurs-poignet                  | 0      | 1       | 0        | 0             | 0               | 2,9        | 70                | 184               | 70 / 12            |
| etirement-flechisseurs-poignet                | 0      | 1       | 0        | 0             | 0               | 2,9        | 70                | 184               | 70 / 12            |
| flexion-poignet-poids                         | 0      | 0       | 0        | 1,3           | 0               | 1,5        | 116               | 359               | 95 / 0             |
| extension-poignet-poids                       | 0      | 0       | 0        | 1,3           | 0               | 1,5        | 116               | 359               | 95 / 0             |
| flexion-extension-poignet-active              | 0      | 0       | 0        | 1,3           | 0,5             | 1,5        | 75                | 188               | 60 / 0             |
| inclinaisons-poignet-active                   | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 44                | 471               | 28 / 0             |
| glissement-nerf-median                        | 0      | 0       | 0        | 0             | 0               | 0          | 330               | 1618              | 319 / 0            |
| marche-rapide                                 | 5      | 4       | 0        | 0             | 44,8            | 0          | 477               | 16604             | 161 / 138          |
| marche-sur-place-dynamique                    | 3      | 0       | 0        | 0             | 17,7            | 0,3        | 379               | 3361              | 201 / 201          |
| montees-escalier                              | 4      | 2       | 0        | 3,1           | 23              | 0          | 122               | 1106              | 105 / 67           |
| montees-genoux-assis                          | 2      | 0       | 0        | 0,5           | 0,5             | 3,3        | 110               | 859               | 66 / 66            |
| boxe-assise                                   | 4      | 4       | 0        | 0,5           | 0               | 1,5        | 681               | 7097              | 250 / 250          |
| equilibre-pieds-joints                        | 3      | 2       | 0        | 2,6           | 4,5             | 0          | 170               | 4006              | 8 / 64             |
| transfert-poids-debout                        | 2      | 2       | 0,1      | 1,7           | 8               | 0          | 8                 | 277               | 11 / 11            |
| marche-laterale-appui                         | 2      | 6       | 0        | 1,8           | 21,7            | 0          | 134               | 6162              | 55 / 55            |
| marche-arriere-appui                          | 4      | 2       | 0        | 0             | 26,3            | 0          | 224               | 7414              | 123 / 106          |
| demi-tour-sur-place                           | 4      | 0       | 0        | 0             | 23,5            | 0          | 210               | 4259              | 66 / 52            |
| portee-avant-debout                           | 2      | 2       | 0,4      | 1,3           | 15,3            | 0          | 199               | 1190              | 89 / 179           |
| pompes-sur-les-genoux                         | 0      | 12      | 1        | 2,1           | 1,2             | 0,1        | 118               | 2162              | 224 / 224          |
| souleve-de-terre-jambes-tendues-poids         | 2      | 2       | 1,5      | 0             | 3,2             | 0,9        | 53                | 121               | 143 / 143          |
| respiration-abdominale                        | 1      | 1       | 0        | 0,5           | 0               | 3,6        | 2                 | 4                 | 4 / 0              |
| respiration-levres-pincees                    | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 2                 | 4                 | 2 / 2              |
| marche-avec-respiration-controlee             | 4      | 2       | 0        | 0             | 32,3            | 0          | 217               | 6250              | 129 / 114          |
| position-de-recuperation-essoufflement        | 0      | 2       | 0        | 0,5           | 0               | 1,6        | 59                | 241               | 55 / 55            |
| ouverture-thoracique-bras                     | 2      | 0       | 0        | 0,5           | 3,1             | 1,5        | 44                | 56                | 91 / 91            |
| expiration-forcee-huff                        | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 17                | 484               | 2 / 2              |
| pont-fessier@blender                          | 0      | 9       | 0,8      | 1,7           | 1,9             | 0          | 48                | 374               | 83 / 83            |
