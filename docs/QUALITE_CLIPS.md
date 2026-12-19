# Contrôle qualité des clips 3D

> Fichier généré par `cd web && npm run qc:clips` (module `web/src/lib/viewer/qc/`). Ne pas
> modifier à la main. Mesures image par image (30 images/s) sur le mannequin de référence.

**149 clips** — 76 sans défaut — **22 défaut(s) grave(s)**, 199 modéré(s).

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

Sources : Norkin CC, White DJ. Measurement of Joint Motion: A Guide to Goniometry. 5e éd. F.A. Davis ; 2016. Annexe A (valeurs normatives AAOS). — American Academy of Orthopaedic Surgeons. Joint Motion: Method of Measuring and Recording. Chicago : AAOS ; 1965. — Soucie JM et al. Range of motion measurements: reference values and a database for comparison studies. Haemophilia. 2011;17(3):500-7. https://pubmed.ncbi.nlm.nih.gov/21070485/ — Gajdosik RL, Bohannon RW. Clinical measurement of range of motion. Review of goniometry emphasizing reliability and validity. Phys Ther. 1987;67(12):1867-72. doi:10.1093/ptj/67.12.1867 — Bennell KL et al. Intra-rater and inter-rater reliability of a weight-bearing lunge measure of ankle dorsiflexion. Aust J Physiother. 1998;44(3):175-80. https://pubmed.ncbi.nlm.nih.gov/11676731/ — Wu G et al. ISB recommendation on definitions of joint coordinate systems of various joints for the reporting of human joint motion — Part II: shoulder, elbow, wrist and hand. J Biomech. 2005;38(5):981-92. https://pubmed.ncbi.nlm.nih.gov/15844264/ — Mullerpatan RP, Agarwal BM, Shetty T, Nehete GR, Narasipura OS. Kinematics of Suryanamaskar using three-dimensional motion capture. Int J Yoga. 2019;12(2):124-31. doi:10.4103/ijoy.IJOY_26_18. PMID 31143020, PMC6521759 (texte intégral libre, tableau 1 : poignet 85,4° ± 13,4° d’extension en appui « huit points », paumes à plat au sol). — Kovar L, Schreiner J, Gleicher M. Footskate cleanup for motion capture editing. ACM SIGGRAPH/Eurographics Symposium on Computer Animation (SCA) 2002. https://research.cs.wisc.edu/graphics/Gallery/kovar.vol/Cleanup/

## Défauts par gravité

### Graves (22)

| Clip                            | Contrôle                  | Détail                                                    | Valeur  | Seuil  | Instant |
| ------------------------------- | ------------------------- | --------------------------------------------------------- | ------- | ------ | ------- |
| dos-rond-dos-creux              | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 3.6 cm             | 3,6 cm  | 1,5 cm | 4,5 s   |
| dos-rond-dos-creux              | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 3.6 cm             | 3,6 cm  | 1,5 cm | 4,5 s   |
| etirement-ischio-jambiers-assis | Glissement d'un appui     | pelvis glisse de 3.4 cm sur : chaise, pendant l'appui     | 3,4 cm  | 1 cm   | 1,5 s   |
| etirement-ischio-jambiers-assis | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 3.3 cm             | 3,3 cm  | 1,5 cm | 1,5 s   |
| genou-poitrine                  | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 3.5 cm             | 3,5 cm  | 1,5 cm | 1,27 s  |
| deux-genoux-poitrine            | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 3.5 cm             | 3,5 cm  | 1,5 cm | 1,1 s   |
| deux-genoux-poitrine            | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 3.5 cm             | 3,5 cm  | 1,5 cm | 2 s     |
| posture-enfant                  | Amplitude hors normes     | Hanche — flexion gauche : 168° (borne en charge 140°)     | 168 °   | 140 °  | 2,1 s   |
| posture-enfant                  | Amplitude hors normes     | Hanche — flexion droit(e) : 168° (borne en charge 140°)   | 168 °   | 140 °  | 2,1 s   |
| posture-enfant                  | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 6.9 cm             | 6,9 cm  | 1,5 cm | 5,3 s   |
| posture-enfant                  | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 6.9 cm             | 6,9 cm  | 1,5 cm | 5,3 s   |
| posture-enfant                  | Interpénétration du corps | spine_02 / thigh_l s'interpénètrent de 6.7 cm             | 6,7 cm  | 1,5 cm | 2,03 s  |
| posture-enfant                  | Interpénétration du corps | spine_02 / thigh_r s'interpénètrent de 6.7 cm             | 6,7 cm  | 1,5 cm | 2,03 s  |
| posture-enfant                  | Interpénétration du corps | spine_03 / thigh_l s'interpénètrent de 5.8 cm             | 5,8 cm  | 1,5 cm | 2,1 s   |
| posture-enfant                  | Interpénétration du corps | spine_03 / thigh_r s'interpénètrent de 5.8 cm             | 5,8 cm  | 1,5 cm | 2,1 s   |
| posture-enfant                  | Interpénétration du corps | calf_l / spine_03 s'interpénètrent de 4.8 cm              | 4,8 cm  | 1,5 cm | 2,1 s   |
| posture-enfant                  | Interpénétration du corps | calf_r / spine_03 s'interpénètrent de 4.8 cm              | 4,8 cm  | 1,5 cm | 2,1 s   |
| glissement-table-epaule         | Glissement d'un appui     | spine_02 glisse de 4.8 cm sur : table, pendant l'appui    | 4,8 cm  | 1 cm   | 2 s     |
| glissement-table-epaule         | Glissement d'un appui     | upperarm_l glisse de 10.2 cm sur : table, pendant l'appui | 10,2 cm | 1 cm   | 2 s     |
| etirement-bras-croise           | Interpénétration du corps | lowerarm_l / lowerarm_r s'interpénètrent de 3.1 cm        | 3,1 cm  | 1,5 cm | 0 s     |
| montees-genoux-assis            | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 3.3 cm             | 3,3 cm  | 1,5 cm | 0,4 s   |
| montees-genoux-assis            | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 3.3 cm             | 3,3 cm  | 1,5 cm | 1,2 s   |

### Modérés (199)

| Clip                                       | Contrôle                  | Détail                                                            | Valeur    | Seuil     | Instant |
| ------------------------------------------ | ------------------------- | ----------------------------------------------------------------- | --------- | --------- | ------- |
| pont-fessier                               | Glissement d'un appui     | head glisse de 1.2 cm sur : tapis, pendant l'appui                | 1,2 cm    | 1 cm      | 1,27 s  |
| assis-debout-chaise                        | Glissement d'un appui     | pelvis glisse de 2 cm sur : chaise, pendant l'appui               | 2 cm      | 1 cm      | 3,73 s  |
| assis-debout-chaise                        | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 2.2 cm                     | 2,2 cm    | 1,5 cm    | 0,5 s   |
| assis-debout-chaise                        | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 2.2 cm                     | 2,2 cm    | 1,5 cm    | 0,5 s   |
| quadrupedie-bras-jambe-opposes             | Saut / à-coup             | hand_l tourne à 404 °/s                                           | 404 °/s   | 400 °/s   | 2,83 s  |
| quadrupedie-bras-jambe-opposes             | Saut / à-coup             | à-coup sur hand_l : 9783 °/s²                                     | 9783 °/s² | 6000 °/s² | 0,1 s   |
| quadrupedie-bras-jambe-opposes             | Saut / à-coup             | à-coup sur calf_l : 9443 °/s²                                     | 9443 °/s² | 6000 °/s² | 5,8 s   |
| quadrupedie-bras-jambe-opposes             | Saut / à-coup             | à-coup sur foot_l : 9804 °/s²                                     | 9804 °/s² | 6000 °/s² | 3,6 s   |
| quadrupedie-bras-jambe-opposes             | Saut / à-coup             | hand_r tourne à 404 °/s                                           | 404 °/s   | 400 °/s   | 6,33 s  |
| quadrupedie-bras-jambe-opposes             | Saut / à-coup             | à-coup sur hand_r : 9783 °/s²                                     | 9783 °/s² | 6000 °/s² | 3,6 s   |
| quadrupedie-bras-jambe-opposes             | Saut / à-coup             | à-coup sur calf_r : 9443 °/s²                                     | 9443 °/s² | 6000 °/s² | 2,3 s   |
| quadrupedie-bras-jambe-opposes             | Saut / à-coup             | à-coup sur foot_r : 9804 °/s²                                     | 9804 °/s² | 6000 °/s² | 0,1 s   |
| quadrupedie-bras-jambe-opposes             | Amplitude hors normes     | Poignet — extension gauche : 90° (borne en charge 85°)            | 90 °      | 85 °      | 0 s     |
| quadrupedie-bras-jambe-opposes             | Amplitude hors normes     | Poignet — extension droit(e) : 90° (borne en charge 85°)          | 90 °      | 85 °      | 0 s     |
| quadrupedie-bras-jambe-opposes             | Glissement d'un appui     | calf_l glisse de 2.4 cm sur : tapis, pendant l'appui              | 2,4 cm    | 1 cm      | 3,7 s   |
| quadrupedie-bras-jambe-opposes             | Glissement d'un appui     | calf_r glisse de 2.4 cm sur : tapis, pendant l'appui              | 2,4 cm    | 1 cm      | 0,2 s   |
| quadrupedie-bras-jambe-opposes             | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.9 cm                     | 1,9 cm    | 1,5 cm    | 0 s     |
| quadrupedie-bras-jambe-opposes             | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.9 cm                     | 1,9 cm    | 1,5 cm    | 0 s     |
| quadrupedie-bras-jambe-opposes             | Pénétration du matériel   | foot_r entre de 1.5 cm dans : tapis                               | 1,5 cm    | 1,5 cm    | 0,1 s   |
| quadrupedie-bras-jambe-opposes             | Pénétration du matériel   | foot_l entre de 1.5 cm dans : tapis                               | 1,5 cm    | 1,5 cm    | 3,6 s   |
| dos-rond-dos-creux                         | Amplitude hors normes     | Cheville — flexion plantaire gauche : 71° (borne en charge 70°)   | 71 °      | 70 °      | 4,5 s   |
| dos-rond-dos-creux                         | Amplitude hors normes     | Poignet — extension gauche : 90° (borne en charge 85°)            | 90 °      | 85 °      | 0 s     |
| dos-rond-dos-creux                         | Amplitude hors normes     | Cheville — flexion plantaire droit(e) : 71° (borne en charge 70°) | 71 °      | 70 °      | 4,5 s   |
| dos-rond-dos-creux                         | Amplitude hors normes     | Poignet — extension droit(e) : 90° (borne en charge 85°)          | 90 °      | 85 °      | 0 s     |
| pendulaire-epaule                          | Pénétration du matériel   | hand_r entre de 1.6 cm dans : chaise                              | 1,6 cm    | 1,5 cm    | 1,7 s   |
| squat-dos-au-mur                           | Glissement d'un appui     | foot_l glisse de 1.7 cm sur : sol, pendant l'appui                | 1,7 cm    | 1 cm      | 1,5 s   |
| squat-dos-au-mur                           | Glissement d'un appui     | foot_r glisse de 1.7 cm sur : sol, pendant l'appui                | 1,7 cm    | 1 cm      | 1,5 s   |
| squat-poids-du-corps                       | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 2.5 cm                     | 2,5 cm    | 1,5 cm    | 1,33 s  |
| squat-poids-du-corps                       | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 2.5 cm                     | 2,5 cm    | 1,5 cm    | 1,33 s  |
| fente-avant                                | Glissement d'un appui     | foot_l glisse de 1.9 cm sur : sol, pendant l'appui                | 1,9 cm    | 1 cm      | 0,37 s  |
| fente-arriere                              | Glissement d'un appui     | foot_l glisse de 1.1 cm sur : sol, pendant l'appui                | 1,1 cm    | 1 cm      | 2,33 s  |
| montee-marche-avant                        | Pénétration du matériel   | foot_l entre de 2.6 cm dans : marche                              | 2,6 cm    | 1,5 cm    | 1,5 s   |
| montee-marche-avant                        | Pénétration du matériel   | foot_r entre de 2.3 cm dans : marche                              | 2,3 cm    | 1,5 cm    | 3,57 s  |
| montee-marche-laterale                     | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 25° (borne 20°)             | 25 °      | 20 °      | 2,3 s   |
| montee-marche-laterale                     | Pénétration du matériel   | foot_l entre de 2.3 cm dans : marche                              | 2,3 cm    | 1,5 cm    | 3,57 s  |
| descente-marche-controlee                  | Glissement d'un appui     | foot_l glisse de 1.2 cm sur : marche, pendant l'appui             | 1,2 cm    | 1 cm      | 2,77 s  |
| extension-genou-assis-elastique            | Glissement d'un appui     | foot_l glisse de 1.3 cm sur : sol, pendant l'appui                | 1,3 cm    | 1 cm      | 0,27 s  |
| extension-genou-assis-elastique            | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.7 cm                     | 1,7 cm    | 1,5 cm    | 0,4 s   |
| flexion-genou-debout-elastique             | Geste parasite            | calf_l se déplace de 7 cm (doit rester en place)                  | 7 cm      | 5 cm      | 0,33 s  |
| flexion-genou-sur-le-ventre                | Amplitude hors normes     | Cheville — flexion plantaire gauche : 55° (borne 50°)             | 55 °      | 50 °      | 0 s     |
| flexion-genou-sur-le-ventre                | Interpénétration du corps | hand_l / hand_r s'interpénètrent de 2.2 cm                        | 2,2 cm    | 1,5 cm    | 0 s     |
| extension-passive-genou-talon-sureleve     | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.8 cm                     | 1,8 cm    | 1,5 cm    | 0 s     |
| presse-jambe-elastique-couche              | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 2.5 cm                     | 2,5 cm    | 1,5 cm    | 0 s     |
| pont-ischio-pieds-sur-chaise               | Amplitude hors normes     | Cheville — flexion dorsale gauche : 22° (borne 20°)               | 22 °      | 20 °      | 1,4 s   |
| pont-ischio-pieds-sur-chaise               | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 22° (borne 20°)             | 22 °      | 20 °      | 1,4 s   |
| pont-ischio-pieds-sur-chaise               | Glissement d'un appui     | spine_02 glisse de 1.2 cm sur : tapis, pendant l'appui            | 1,2 cm    | 1 cm      | 4,87 s  |
| pont-ischio-pieds-sur-chaise               | Glissement d'un appui     | spine_03 glisse de 2.4 cm sur : sol, pendant l'appui              | 2,4 cm    | 1 cm      | 1,4 s   |
| pont-ischio-pieds-sur-chaise               | Glissement d'un appui     | spine_03 glisse de 2.3 cm sur : tapis, pendant l'appui            | 2,3 cm    | 1 cm      | 1,4 s   |
| pont-ischio-pieds-sur-chaise               | Glissement d'un appui     | head glisse de 1.2 cm sur : tapis, pendant l'appui                | 1,2 cm    | 1 cm      | 1,33 s  |
| pont-ischio-pieds-sur-chaise               | Glissement d'un appui     | calf_l glisse de 1.5 cm sur : chaise, pendant l'appui             | 1,5 cm    | 1 cm      | 5 s     |
| pont-ischio-pieds-sur-chaise               | Glissement d'un appui     | calf_r glisse de 1.5 cm sur : chaise, pendant l'appui             | 1,5 cm    | 1 cm      | 5 s     |
| pont-ischio-pieds-sur-chaise               | Glissement d'un appui     | neck_01 glisse de 1.1 cm sur : tapis, pendant l'appui             | 1,1 cm    | 1 cm      | 1,4 s   |
| pont-ischio-pieds-sur-chaise               | Pénétration du matériel   | head entre de 2.1 cm dans : tapis                                 | 2,1 cm    | 1,5 cm    | 1,4 s   |
| etirement-ischio-jambiers-assis            | Glissement d'un appui     | foot_l glisse de 1.5 cm sur : sol, pendant l'appui                | 1,5 cm    | 1 cm      | 1,5 s   |
| etirement-ischio-jambiers-assis            | Glissement d'un appui     | foot_r glisse de 1.5 cm sur : sol, pendant l'appui                | 1,5 cm    | 1 cm      | 1,5 s   |
| etirement-ischio-jambiers-assis            | Pénétration du matériel   | pelvis entre de 2 cm dans : chaise                                | 2 cm      | 1,5 cm    | 4,93 s  |
| etirement-quadriceps-debout                | Geste parasite            | calf_l se déplace de 7.4 cm (doit rester en place)                | 7,4 cm    | 5 cm      | 0,43 s  |
| pont-fessier-unipodal                      | Glissement d'un appui     | head glisse de 1.2 cm sur : tapis, pendant l'appui                | 1,2 cm    | 1 cm      | 1,27 s  |
| marche-laterale-elastique                  | Amplitude hors normes     | Cheville — flexion dorsale gauche : 24° (borne 20°)               | 24 °      | 20 °      | 4,57 s  |
| marche-laterale-elastique                  | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 23° (borne 20°)             | 23 °      | 20 °      | 2,03 s  |
| marche-laterale-elastique                  | Glissement d'un appui     | foot_l glisse de 1.7 cm sur : sol, pendant l'appui                | 1,7 cm    | 1 cm      | 1 s     |
| marche-laterale-elastique                  | Glissement d'un appui     | foot_r glisse de 2.1 cm sur : sol, pendant l'appui                | 2,1 cm    | 1 cm      | 2,27 s  |
| extension-hanche-sur-le-ventre             | Interpénétration du corps | hand_l / hand_r s'interpénètrent de 2.2 cm                        | 2,2 cm    | 1,5 cm    | 0 s     |
| souleve-de-terre-unipodal                  | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.8 cm                     | 1,8 cm    | 1,5 cm    | 2 s     |
| fente-laterale                             | Glissement d'un appui     | foot_l glisse de 1.6 cm sur : sol, pendant l'appui                | 1,6 cm    | 1 cm      | 2,1 s   |
| fente-laterale                             | Glissement d'un appui     | foot_r glisse de 2.4 cm sur : sol, pendant l'appui                | 2,4 cm    | 1 cm      | 2,1 s   |
| adduction-hanche-couche-cote               | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 0 s     |
| marche-sur-place-genoux-hauts              | Glissement d'un appui     | foot_l glisse de 1.8 cm sur : sol, pendant l'appui                | 1,8 cm    | 1 cm      | 0,27 s  |
| marche-sur-place-genoux-hauts              | Glissement d'un appui     | foot_r glisse de 1.8 cm sur : sol, pendant l'appui                | 1,8 cm    | 1 cm      | 2,77 s  |
| etirement-flechisseurs-hanche-genou-au-sol | Glissement d'un appui     | foot_r glisse de 1.6 cm sur : tapis, pendant l'appui              | 1,6 cm    | 1 cm      | 1,5 s   |
| etirement-flechisseurs-hanche-genou-au-sol | Glissement d'un appui     | foot_r glisse de 1.6 cm sur : sol, pendant l'appui                | 1,6 cm    | 1 cm      | 1,5 s   |
| etirement-flechisseurs-hanche-genou-au-sol | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.5 cm                     | 1,5 cm    | 1,5 cm    | 0 s     |
| etirement-fessier-figure-4                 | Glissement d'un appui     | foot_r glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 5,67 s  |
| etirement-fessier-figure-4                 | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.9 cm                     | 1,9 cm    | 1,5 cm    | 1,7 s   |
| etirement-adducteurs-papillon              | Interpénétration du corps | foot_l / foot_r s'interpénètrent de 2.8 cm                        | 2,8 cm    | 1,5 cm    | 1,7 s   |
| genou-au-mur-flexion-dorsale               | Glissement d'un appui     | foot_l glisse de 2.1 cm sur : sol, pendant l'appui                | 2,1 cm    | 1 cm      | 1,4 s   |
| genou-au-mur-flexion-dorsale               | Pénétration du matériel   | hand_l entre de 1.9 cm dans : mur                                 | 1,9 cm    | 1,5 cm    | 2,43 s  |
| genou-au-mur-flexion-dorsale               | Pénétration du matériel   | hand_r entre de 1.9 cm dans : mur                                 | 1,9 cm    | 1,5 cm    | 2,43 s  |
| equilibre-unipodal-yeux-fermes             | Glissement d'un appui     | foot_r glisse de 1.5 cm sur : sol, pendant l'appui                | 1,5 cm    | 1 cm      | 0,23 s  |
| equilibre-pieds-en-tandem                  | Amplitude hors normes     | Poignet — extension gauche : 88° (borne en charge 85°)            | 88 °      | 85 °      | 1,2 s   |
| equilibre-pieds-en-tandem                  | Glissement d'un appui     | foot_l glisse de 3 cm sur : sol, pendant l'appui                  | 3 cm      | 1 cm      | 1,2 s   |
| marche-sur-les-talons                      | Amplitude hors normes     | Cheville — flexion dorsale gauche : 23° (borne 20°)               | 23 °      | 20 °      | 2,43 s  |
| marche-sur-les-talons                      | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 23° (borne 20°)             | 23 °      | 20 °      | 1,13 s  |
| excentrique-mollet-marche-genou-tendu      | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 21° (borne 20°)             | 21 °      | 20 °      | 4,63 s  |
| excentrique-mollet-marche-genou-tendu      | Glissement d'un appui     | foot_l glisse de 2.2 cm sur : marche, pendant l'appui             | 2,2 cm    | 1 cm      | 4,33 s  |
| excentrique-mollet-marche-genou-tendu      | Glissement d'un appui     | foot_r glisse de 2.2 cm sur : marche, pendant l'appui             | 2,2 cm    | 1 cm      | 5,17 s  |
| excentrique-mollet-marche-genou-plie       | Glissement d'un appui     | foot_l glisse de 2.2 cm sur : marche, pendant l'appui             | 2,2 cm    | 1 cm      | 4,33 s  |
| excentrique-mollet-marche-genou-plie       | Glissement d'un appui     | foot_r glisse de 2.1 cm sur : marche, pendant l'appui             | 2,1 cm    | 1 cm      | 5,17 s  |
| etirement-soleaire-mur                     | Glissement d'un appui     | foot_r glisse de 1.4 cm sur : sol, pendant l'appui                | 1,4 cm    | 1 cm      | 1,5 s   |
| etirement-soleaire-mur                     | Glissement d'un appui     | foot_l glisse de 1.7 cm sur : sol, pendant l'appui                | 1,7 cm    | 1 cm      | 1,5 s   |
| etirement-fascia-plantaire-assis           | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 2.7 cm                     | 2,7 cm    | 1,5 cm    | 0 s     |
| etirement-fascia-plantaire-assis           | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 0 s     |
| etirement-fascia-plantaire-assis           | Interpénétration du corps | foot_l / thigh_r s'interpénètrent de 2.7 cm                       | 2,7 cm    | 1,5 cm    | 0 s     |
| genou-poitrine                             | Glissement d'un appui     | foot_l glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 4,5 s   |
| deux-genoux-poitrine                       | Glissement d'un appui     | foot_l glisse de 1 cm sur : tapis, pendant l'appui                | 1 cm      | 1 cm      | 0,1 s   |
| deux-genoux-poitrine                       | Glissement d'un appui     | foot_r glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 1,1 s   |
| bascule-bassin-couche                      | Corps qui flotte          | hand_l flotte à 2.8 cm au-dessus de : pelvis, spine_01, spine_02  | 2,8 cm    | 1,5 cm    | 0 s     |
| bascule-bassin-couche                      | Corps qui flotte          | hand_r flotte à 2.8 cm au-dessus de : pelvis, spine_01, spine_02  | 2,8 cm    | 1,5 cm    | 0 s     |
| extension-lombaire-sur-coudes              | Glissement d'un appui     | spine_01 glisse de 1 cm sur : tapis, pendant l'appui              | 1 cm      | 1 cm      | 1,33 s  |
| extension-lombaire-bras-tendus             | Glissement d'un appui     | spine_01 glisse de 1.7 cm sur : tapis, pendant l'appui            | 1,7 cm    | 1 cm      | 3,83 s  |
| extension-lombaire-bras-tendus             | Glissement d'un appui     | head glisse de 1.1 cm sur : tapis, pendant l'appui                | 1,1 cm    | 1 cm      | 0,17 s  |
| extension-lombaire-bras-tendus             | Glissement d'un appui     | hand_l glisse de 1.2 cm sur : tapis, pendant l'appui              | 1,2 cm    | 1 cm      | 0,4 s   |
| extension-lombaire-bras-tendus             | Glissement d'un appui     | hand_r glisse de 1.2 cm sur : tapis, pendant l'appui              | 1,2 cm    | 1 cm      | 0,4 s   |
| extension-lombaire-bras-tendus             | Interpénétration du corps | lowerarm_l / spine_03 s'interpénètrent de 1.9 cm                  | 1,9 cm    | 1,5 cm    | 0 s     |
| extension-lombaire-bras-tendus             | Interpénétration du corps | lowerarm_r / spine_03 s'interpénètrent de 1.9 cm                  | 1,9 cm    | 1,5 cm    | 0 s     |
| gainage-ventral-genoux                     | Glissement d'un appui     | thigh_l glisse de 1.2 cm sur : tapis, pendant l'appui             | 1,2 cm    | 1 cm      | 0,67 s  |
| gainage-ventral-genoux                     | Glissement d'un appui     | thigh_r glisse de 1.2 cm sur : tapis, pendant l'appui             | 1,2 cm    | 1 cm      | 0,67 s  |
| gainage-lateral-genoux                     | Glissement d'un appui     | calf_l glisse de 1.2 cm sur : tapis, pendant l'appui              | 1,2 cm    | 1 cm      | 1,2 s   |
| pont-fessier-marche                        | Glissement d'un appui     | head glisse de 1.2 cm sur : tapis, pendant l'appui                | 1,2 cm    | 1 cm      | 6,37 s  |
| posture-enfant                             | Saut / à-coup             | à-coup sur lowerarm_l : 6070 °/s²                                 | 6070 °/s² | 6000 °/s² | 1,93 s  |
| posture-enfant                             | Saut / à-coup             | à-coup sur lowerarm_r : 6070 °/s²                                 | 6070 °/s² | 6000 °/s² | 1,93 s  |
| posture-enfant                             | Amplitude hors normes     | Cheville — flexion plantaire gauche : 73° (borne en charge 70°)   | 73 °      | 70 °      | 2,1 s   |
| posture-enfant                             | Amplitude hors normes     | Cheville — flexion plantaire droit(e) : 73° (borne en charge 70°) | 73 °      | 70 °      | 2,1 s   |
| posture-enfant                             | Glissement d'un appui     | calf_l glisse de 1.3 cm sur : tapis, pendant l'appui              | 1,3 cm    | 1 cm      | 2,07 s  |
| posture-enfant                             | Glissement d'un appui     | calf_r glisse de 1.3 cm sur : tapis, pendant l'appui              | 1,3 cm    | 1 cm      | 2,07 s  |
| posture-enfant                             | Glissement d'un appui     | lowerarm_l glisse de 2 cm sur : tapis, pendant l'appui            | 2 cm      | 1 cm      | 5,63 s  |
| posture-enfant                             | Glissement d'un appui     | lowerarm_r glisse de 2 cm sur : tapis, pendant l'appui            | 2 cm      | 1 cm      | 5,63 s  |
| posture-enfant                             | Pénétration du matériel   | calf_l entre de 2.2 cm dans : tapis                               | 2,2 cm    | 1,5 cm    | 1,17 s  |
| posture-enfant                             | Pénétration du matériel   | calf_r entre de 2.2 cm dans : tapis                               | 2,2 cm    | 1,5 cm    | 1,17 s  |
| inclinaison-laterale-tronc-debout          | Interpénétration du corps | lowerarm_r / spine_02 s'interpénètrent de 2 cm                    | 2 cm      | 1,5 cm    | 1,07 s  |
| inclinaison-laterale-tronc-debout          | Interpénétration du corps | lowerarm_l / spine_02 s'interpénètrent de 2 cm                    | 2 cm      | 1,5 cm    | 4,07 s  |
| rotation-thoracique-assis                  | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.7 cm                     | 1,7 cm    | 1,5 cm    | 4,07 s  |
| rotation-thoracique-assis                  | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.7 cm                     | 1,7 cm    | 1,5 cm    | 1,07 s  |
| rotation-thoracique-assis                  | Interpénétration du corps | lowerarm_r / spine_03 s'interpénètrent de 2.2 cm                  | 2,2 cm    | 1,5 cm    | 3,3 s   |
| livre-ouvert-couche-cote                   | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.7 cm                     | 1,7 cm    | 1,5 cm    | 0 s     |
| rotation-interne-elastique                 | Interpénétration du corps | lowerarm_l / spine_02 s'interpénètrent de 1.5 cm                  | 1,5 cm    | 1,5 cm    | 1,27 s  |
| rotation-externe-baton                     | Interpénétration du corps | lowerarm_r / spine_02 s'interpénètrent de 2.3 cm                  | 2,3 cm    | 1,5 cm    | 1,6 s   |
| glissement-table-epaule                    | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 3,37 s  |
| glissement-table-epaule                    | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 3,37 s  |
| glissement-table-epaule                    | Interpénétration du corps | lowerarm_r / thigh_r s'interpénètrent de 1.5 cm                   | 1,5 cm    | 1,5 cm    | 2 s     |
| glissement-table-epaule                    | Pénétration du matériel   | spine_02 entre de 1.7 cm dans : table                             | 1,7 cm    | 1,5 cm    | 4,03 s  |
| glissement-table-epaule                    | Pénétration du matériel   | lowerarm_l entre de 2.8 cm dans : table                           | 2,8 cm    | 1,5 cm    | 1,3 s   |
| glissement-table-epaule                    | Pénétration du matériel   | upperarm_l entre de 2.7 cm dans : table                           | 2,7 cm    | 1,5 cm    | 2 s     |
| etirement-bras-croise                      | Interpénétration du corps | lowerarm_r / upperarm_l s'interpénètrent de 1.7 cm                | 1,7 cm    | 1,5 cm    | 4,93 s  |
| rotation-interne-serviette-dos             | Interpénétration du corps | hand_l / spine_03 s'interpénètrent de 2.2 cm                      | 2,2 cm    | 1,5 cm    | 1,77 s  |
| etirement-pectoraux-porte                  | Glissement d'un appui     | upperarm_l glisse de 1.2 cm sur : mur, pendant l'appui            | 1,2 cm    | 1 cm      | 1,5 s   |
| etirement-pectoraux-porte                  | Glissement d'un appui     | upperarm_r glisse de 1.2 cm sur : mur, pendant l'appui            | 1,2 cm    | 1 cm      | 1,5 s   |
| etirement-extenseurs-poignet               | Interpénétration du corps | hand_r / lowerarm_l s'interpénètrent de 2.9 cm                    | 2,9 cm    | 1,5 cm    | 1,5 s   |
| etirement-flechisseurs-poignet             | Interpénétration du corps | hand_r / lowerarm_l s'interpénètrent de 2.9 cm                    | 2,9 cm    | 1,5 cm    | 1,5 s   |
| marche-rapide                              | Saut / à-coup             | à-coup sur calf_r : 7975 °/s²                                     | 7975 °/s² | 6000 °/s² | 2,53 s  |
| marche-sur-place-dynamique                 | Saut / à-coup             | calf_l tourne à 403 °/s                                           | 403 °/s   | 400 °/s   | 1,47 s  |
| marche-sur-place-dynamique                 | Saut / à-coup             | à-coup sur calf_l : 7803 °/s²                                     | 7803 °/s² | 6000 °/s² | 1,4 s   |
| marche-sur-place-dynamique                 | Saut / à-coup             | calf_r tourne à 403 °/s                                           | 403 °/s   | 400 °/s   | 2,17 s  |
| marche-sur-place-dynamique                 | Saut / à-coup             | à-coup sur calf_r : 7803 °/s²                                     | 7803 °/s² | 6000 °/s² | 1,4 s   |
| montees-escalier                           | Pénétration du matériel   | foot_l entre de 2.6 cm dans : marche                              | 2,6 cm    | 1,5 cm    | 1,5 s   |
| montees-escalier                           | Pénétration du matériel   | foot_r entre de 2.3 cm dans : marche                              | 2,3 cm    | 1,5 cm    | 3,57 s  |
| boxe-assise                                | Saut / à-coup             | upperarm_l tourne à 455 °/s                                       | 455 °/s   | 400 °/s   | 2 s     |
| boxe-assise                                | Saut / à-coup             | lowerarm_l tourne à 417 °/s                                       | 417 °/s   | 400 °/s   | 2 s     |
| boxe-assise                                | Saut / à-coup             | upperarm_r tourne à 455 °/s                                       | 455 °/s   | 400 °/s   | 2,9 s   |
| boxe-assise                                | Saut / à-coup             | lowerarm_r tourne à 417 °/s                                       | 417 °/s   | 400 °/s   | 1,1 s   |
| equilibre-pieds-joints                     | Glissement d'un appui     | foot_r glisse de 1.1 cm sur : sol, pendant l'appui                | 1,1 cm    | 1 cm      | 1,63 s  |
| transfert-poids-debout                     | Glissement d'un appui     | hand_l glisse de 1.2 cm sur : chaise, pendant l'appui             | 1,2 cm    | 1 cm      | 6,13 s  |
| transfert-poids-debout                     | Glissement d'un appui     | hand_r glisse de 1.2 cm sur : chaise, pendant l'appui             | 1,2 cm    | 1 cm      | 6,13 s  |
| marche-laterale-appui                      | Saut / à-coup             | à-coup sur calf_l : 6162 °/s²                                     | 6162 °/s² | 6000 °/s² | 5 s     |
| marche-laterale-appui                      | Saut / à-coup             | à-coup sur calf_r : 6162 °/s²                                     | 6162 °/s² | 6000 °/s² | 2,5 s   |
| marche-laterale-appui                      | Amplitude hors normes     | Cheville — flexion dorsale gauche : 25° (borne 20°)               | 25 °      | 20 °      | 4,4 s   |
| marche-laterale-appui                      | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 25° (borne 20°)             | 25 °      | 20 °      | 3,13 s  |
| marche-laterale-appui                      | Pénétration du matériel   | hand_l entre de 1.8 cm dans : table                               | 1,8 cm    | 1,5 cm    | 1,63 s  |
| marche-laterale-appui                      | Pénétration du matériel   | hand_r entre de 1.8 cm dans : table                               | 1,8 cm    | 1,5 cm    | 0,2 s   |
| marche-arriere-appui                       | Saut / à-coup             | à-coup sur calf_l : 7952 °/s²                                     | 7952 °/s² | 6000 °/s² | 1,9 s   |
| marche-arriere-appui                       | Saut / à-coup             | à-coup sur calf_r : 7952 °/s²                                     | 7952 °/s² | 6000 °/s² | 0,4 s   |
| demi-tour-sur-place                        | Saut / à-coup             | thigh_l tourne à 517 °/s                                          | 517 °/s   | 400 °/s   | 1,8 s   |
| demi-tour-sur-place                        | Saut / à-coup             | à-coup sur thigh_l : 8314 °/s²                                    | 8314 °/s² | 6000 °/s² | 1,73 s  |
| demi-tour-sur-place                        | Saut / à-coup             | à-coup sur foot_l : 6219 °/s²                                     | 6219 °/s² | 6000 °/s² | 1,9 s   |
| demi-tour-sur-place                        | Saut / à-coup             | thigh_r tourne à 517 °/s                                          | 517 °/s   | 400 °/s   | 5,3 s   |
| demi-tour-sur-place                        | Saut / à-coup             | à-coup sur thigh_r : 8313 °/s²                                    | 8313 °/s² | 6000 °/s² | 5,23 s  |
| demi-tour-sur-place                        | Saut / à-coup             | à-coup sur foot_r : 6088 °/s²                                     | 6088 °/s² | 6000 °/s² | 5,4 s   |
| demi-tour-sur-place                        | Amplitude hors normes     | Cheville — flexion dorsale gauche : 24° (borne 20°)               | 24 °      | 20 °      | 0,93 s  |
| demi-tour-sur-place                        | Amplitude hors normes     | Cheville — flexion dorsale droit(e) : 24° (borne 20°)             | 24 °      | 20 °      | 4,43 s  |
| demi-tour-sur-place                        | Glissement d'un appui     | foot_l glisse de 1.6 cm sur : sol, pendant l'appui                | 1,6 cm    | 1 cm      | 1,6 s   |
| demi-tour-sur-place                        | Glissement d'un appui     | foot_r glisse de 1.6 cm sur : sol, pendant l'appui                | 1,6 cm    | 1 cm      | 5,1 s   |
| portee-avant-debout                        | Glissement d'un appui     | foot_l glisse de 1.3 cm sur : sol, pendant l'appui                | 1,3 cm    | 1 cm      | 2,4 s   |
| portee-avant-debout                        | Glissement d'un appui     | foot_r glisse de 1.3 cm sur : sol, pendant l'appui                | 1,3 cm    | 1 cm      | 2,4 s   |
| pompes-sur-les-genoux                      | Amplitude hors normes     | Poignet — extension gauche : 89° (borne en charge 85°)            | 89 °      | 85 °      | 0 s     |
| pompes-sur-les-genoux                      | Amplitude hors normes     | Poignet — extension droit(e) : 89° (borne en charge 85°)          | 89 °      | 85 °      | 0 s     |
| pompes-sur-les-genoux                      | Glissement d'un appui     | calf_l glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 1,8 s   |
| pompes-sur-les-genoux                      | Glissement d'un appui     | foot_l glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 1,8 s   |
| pompes-sur-les-genoux                      | Glissement d'un appui     | calf_r glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 1,8 s   |
| pompes-sur-les-genoux                      | Glissement d'un appui     | foot_r glisse de 1.1 cm sur : tapis, pendant l'appui              | 1,1 cm    | 1 cm      | 1,8 s   |
| pompes-sur-les-genoux                      | Glissement d'un appui     | thigh_l glisse de 1.2 cm sur : tapis, pendant l'appui             | 1,2 cm    | 1 cm      | 2,9 s   |
| pompes-sur-les-genoux                      | Glissement d'un appui     | thigh_r glisse de 1.2 cm sur : tapis, pendant l'appui             | 1,2 cm    | 1 cm      | 2,9 s   |
| pompes-sur-les-genoux                      | Pénétration du matériel   | calf_l entre de 2.1 cm dans : tapis                               | 2,1 cm    | 1,5 cm    | 1,8 s   |
| pompes-sur-les-genoux                      | Pénétration du matériel   | foot_l entre de 1.9 cm dans : tapis                               | 1,9 cm    | 1,5 cm    | 1,8 s   |
| pompes-sur-les-genoux                      | Pénétration du matériel   | calf_r entre de 2.1 cm dans : tapis                               | 2,1 cm    | 1,5 cm    | 1,8 s   |
| pompes-sur-les-genoux                      | Pénétration du matériel   | foot_r entre de 1.9 cm dans : tapis                               | 1,9 cm    | 1,5 cm    | 1,8 s   |
| pompes-sur-les-genoux                      | Pénétration du matériel   | thigh_l entre de 1.7 cm dans : tapis                              | 1,7 cm    | 1,5 cm    | 1,8 s   |
| pompes-sur-les-genoux                      | Pénétration du matériel   | thigh_r entre de 1.7 cm dans : tapis                              | 1,7 cm    | 1,5 cm    | 1,8 s   |
| respiration-abdominale                     | Amplitude hors normes     | Épaule — rotation interne droit(e) : 71° (borne 70°)              | 71 °      | 70 °      | 2,4 s   |
| position-de-recuperation-essoufflement     | Interpénétration du corps | spine_01 / thigh_l s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 1,2 s   |
| position-de-recuperation-essoufflement     | Interpénétration du corps | spine_01 / thigh_r s'interpénètrent de 1.6 cm                     | 1,6 cm    | 1,5 cm    | 1,2 s   |
| pont-fessier@blender                       | Glissement d'un appui     | spine_03 glisse de 1.9 cm sur : tapis, pendant l'appui            | 1,9 cm    | 1 cm      | 5 s     |
| pont-fessier@blender                       | Glissement d'un appui     | head glisse de 1.5 cm sur : tapis, pendant l'appui                | 1,5 cm    | 1 cm      | 1,23 s  |
| pont-fessier@blender                       | Glissement d'un appui     | upperarm_l glisse de 1.5 cm sur : tapis, pendant l'appui          | 1,5 cm    | 1 cm      | 3,4 s   |
| pont-fessier@blender                       | Glissement d'un appui     | lowerarm_l glisse de 1.6 cm sur : tapis, pendant l'appui          | 1,6 cm    | 1 cm      | 3,4 s   |
| pont-fessier@blender                       | Glissement d'un appui     | lowerarm_l glisse de 1.6 cm sur : sol, pendant l'appui            | 1,6 cm    | 1 cm      | 3,4 s   |
| pont-fessier@blender                       | Glissement d'un appui     | upperarm_r glisse de 1.5 cm sur : tapis, pendant l'appui          | 1,5 cm    | 1 cm      | 3,4 s   |
| pont-fessier@blender                       | Glissement d'un appui     | lowerarm_r glisse de 1.6 cm sur : tapis, pendant l'appui          | 1,6 cm    | 1 cm      | 3,4 s   |
| pont-fessier@blender                       | Glissement d'un appui     | lowerarm_r glisse de 1.6 cm sur : sol, pendant l'appui            | 1,6 cm    | 1 cm      | 3,4 s   |
| pont-fessier@blender                       | Pénétration du matériel   | head entre de 1.7 cm dans : tapis                                 | 1,7 cm    | 1,5 cm    | 0 s     |

## Exceptions déclarées

Écrites dans le clip (`qc`) ou déduites d’un appui que le clip déplace exprès ; chacune
a sa raison. À relire : une exception injustifiée cache un défaut.

| Clip                                   | Exception                                                                                                                                                                                                                                                                              |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| flexion-extension-genou-assis          | glissement voulu (foot_l, ball_l) : le pied glisse au sol pour replier le genou sous la chaise (fiche)                                                                                                                                                                                 |
| glissement-talon                       | glissement voulu (foot_l, ball_l) : appui déplacé volontairement par le clip (décalage de `lock`)                                                                                                                                                                                      |
| equilibre-unipodal                     | côté droit qui bouge : équilibre sur la jambe GAUCHE (côté travaillé, miroir si le kiné prescrit la droite) : c'est le pied droit qui se lève                                                                                                                                          |
| quadrupedie-bras-jambe-opposes         | glissement voulu (foot_r, ball_r, hand_l, foot_l, ball_l, hand_r) : appui déplacé volontairement par le clip (décalage de `lock`)                                                                                                                                                      |
| fente-avant                            | glissement voulu (foot_r, ball_r) : appui déplacé volontairement par le clip (décalage de `lock`)                                                                                                                                                                                      |
| fente-arriere                          | glissement voulu (foot_r, ball_r) : appui déplacé volontairement par le clip (décalage de `lock`)                                                                                                                                                                                      |
| montee-marche-avant                    | glissement voulu (foot_l, ball_l, foot_r, ball_r) : appui déplacé volontairement par le clip (décalage de `lock`)                                                                                                                                                                      |
| montee-marche-laterale                 | glissement voulu (foot_l, ball_l, foot_r, ball_r) : appui déplacé volontairement par le clip (décalage de `lock`)                                                                                                                                                                      |
| flexion-genou-debout-elastique         | immobile à 5 cm près (calf_l) : talon vers la fesse, cuisse verticale : le genou reste sous la hanche                                                                                                                                                                                  |
| flexion-genou-assis-glisse             | glissement voulu (foot_l) : le pied glisse vers l’arrière sur le sol (serviette ou chaussette sur sol lisse, fiche) ; le talon ne se lève qu’en fin de course                                                                                                                          |
| extension-passive-genou-talon-sureleve | glissement voulu (foot_l, ball_l) : appui déplacé volontairement par le clip (décalage de `lock`)                                                                                                                                                                                      |
| etirement-quadriceps-debout            | immobile à 5 cm près (calf_l) : talon vers la fesse, cuisse verticale : le genou reste sous la hanche                                                                                                                                                                                  |
| rotations-hanche-couche-essuie-glace   | glissement voulu (thigh_l, thigh_r) : la jambe tourne sur son axe, posée sur le tapis : chez un vrai patient la peau et les muscles restent sur place pendant que le fémur tourne ; la cuisse rigide du mannequin (7,5 cm de rayon) frotte forcément                                   |
| equilibre-unipodal-yeux-fermes         | côté droit qui bouge : appui sur la jambe gauche : la jambe droite se lève                                                                                                                                                                                                             |
| marche-talon-pointe                    | glissement voulu (foot_l, ball_l, foot_r, ball_r) : marche sur place, comme sur un tapis roulant : le pied d’appui recule au sol                                                                                                                                                       |
| marche-sur-les-talons                  | glissement voulu (foot_l, ball_l, foot_r, ball_r) : marche sur place, comme sur un tapis roulant : le pied d’appui recule au sol                                                                                                                                                       |
| marche-sur-la-pointe-des-pieds         | glissement voulu (foot_l, ball_l, foot_r, ball_r) : marche sur place, comme sur un tapis roulant : le pied d’appui recule au sol                                                                                                                                                       |
| excentrique-mollet-marche-genou-tendu  | côté droit qui bouge : jambe droite levée : le mollet gauche travaille seul                                                                                                                                                                                                            |
| excentrique-mollet-marche-genou-plie   | côté droit qui bouge : jambe droite levée : le mollet gauche travaille seul                                                                                                                                                                                                            |
| bascule-bassin-couche                  | au contact du corps (hand_l, hand_r) : fiche : mains posées sur le ventre                                                                                                                                                                                                              |
| extension-lombaire-sur-coudes          | amplitude passive (trunk.extension) : extension du dos portée par les avant-bras, dos et fesses détendus (fiche)                                                                                                                                                                       |
| extension-lombaire-bras-tendus         | amplitude passive (trunk.extension) : extension du dos poussée par les bras, dos détendu (fiche, méthode McKenzie)                                                                                                                                                                     |
| pont-fessier-marche                    | glissement voulu (foot_l, ball_l, foot_r, ball_r) : appui déplacé volontairement par le clip (décalage de `lock`)                                                                                                                                                                      |
| posture-enfant                         | glissement voulu (hand_l, hand_r) : appui déplacé volontairement par le clip (décalage de `lock`)                                                                                                                                                                                      |
| etirement-trapeze-superieur            | côté droit qui bouge : étirement du trapèze GAUCHE (côté prescrit, miroir si le kiné choisit la droite) : la main gauche tient la chaise pour garder l’épaule basse, c’est la main droite qui se pose sur la tête (fiche)                                                              |
| livre-ouvert-couche-cote               | au contact du sol ou du matériel (thigh_r, calf_r, upperarm_r, hand_r) : couché sur le côté droit : hanche, jambe, bras et main du dessous posés sur le tapis                                                                                                                          |
| marche-des-doigts-mur                  | glissement voulu (hand_l) : appui déplacé volontairement par le clip (décalage de `lock`)                                                                                                                                                                                              |
| glissement-table-epaule                | glissement voulu (lowerarm_l, hand_l) : l’avant-bras glisse vers l’avant sur la table (exercice de glissement, fiche)                                                                                                                                                                  |
| glissement-table-epaule                | glissement voulu (hand_l) : appui déplacé volontairement par le clip (décalage de `lock`)                                                                                                                                                                                              |
| etirement-bras-croise                  | côté droit qui bouge : étirement du bras GAUCHE (côté prescrit, miroir si le kiné choisit la droite) : c’est la main droite qui le ramène vers l’épaule opposée (fiche)                                                                                                                |
| prono-supination-marteau               | glissement voulu (lowerarm_l) : l’avant-bras tourne sur son axe, posé sur la table : chez un vrai patient la peau reste sur place pendant que le radius tourne autour du cubitus ; l’avant-bras rigide du mannequin frotte forcément                                                   |
| marche-rapide                          | glissement voulu (foot_l, ball_l, foot_r, ball_r) : marche sur place, comme sur un tapis roulant : le pied d’appui recule au sol                                                                                                                                                       |
| montees-escalier                       | glissement voulu (foot_l, ball_l, foot_r, ball_r) : appui déplacé volontairement par le clip (décalage de `lock`)                                                                                                                                                                      |
| montees-genoux-assis                   | glissement voulu (thigh_l, thigh_r) : la cuisse pivote autour de la hanche, posée sur l’assise : chez un vrai patient les muscles sous la cuisse restent sur la chaise pendant que le fémur tourne ; la cuisse rigide du mannequin (axe 7,5 cm au-dessus de l’assise) frotte forcément |
| transfert-poids-debout                 | au contact du sol ou du matériel (hand_l, hand_r) : fiche : mains posées sur le dossier de la chaise                                                                                                                                                                                   |
| marche-laterale-appui                  | glissement voulu (hand_l, hand_r) : les mains posées sur le plan de travail glissent le long du bord pendant les pas de côté (fiche : mains posées dessus, marche le long du plan)                                                                                                     |
| marche-arriere-appui                   | glissement voulu (foot_l, ball_l, foot_r, ball_r) : marche sur place, comme sur un tapis roulant : le pied d’appui recule au sol                                                                                                                                                       |
| marche-avec-respiration-controlee      | glissement voulu (foot_l, ball_l, foot_r, ball_r) : marche sur place, comme sur un tapis roulant : le pied d’appui recule au sol                                                                                                                                                       |

## Mesures par clip

| Clip                                          | Graves | Modérés | Sol (cm) | Matériel (cm) | Glissement (cm) | Corps (cm) | Vitesse max (°/s) | Accél. max (°/s²) | Activité G / D (°) |
| --------------------------------------------- | ------ | ------- | -------- | ------------- | --------------- | ---------- | ----------------- | ----------------- | ------------------ |
| pont-fessier                                  | 0      | 1       | 0        | 1,3           | 1,2             | 0          | 52                | 153               | 86 / 86            |
| assis-debout-chaise                           | 0      | 3       | 0        | 0,5           | 2               | 2,2        | 144               | 1094              | 150 / 150          |
| elevation-jambe-tendue                        | 0      | 0       | 0        | 1,3           | 0               | 0          | 35                | 110               | 28 / 0             |
| flexion-extension-genou-assis                 | 0      | 0       | 0,7      | 0,5           | 0               | 1,5        | 192               | 5287              | 100 / 0            |
| rotation-externe-epaule-elastique             | 0      | 0       | 0        | 0             | 0               | 1          | 133               | 401               | 112 / 0            |
| contraction-statique-quadriceps               | 0      | 0       | 0,1      | 1,3           | 1               | 0          | 45                | 267               | 28 / 0             |
| glissement-talon                              | 0      | 0       | 0,1      | 1,3           | 0,8             | 0          | 125               | 3079              | 196 / 0            |
| elevation-talons-debout                       | 0      | 0       | 0        | 0             | 0,7             | 0          | 57                | 280               | 74 / 74            |
| equilibre-unipodal                            | 0      | 0       | 0        | 0,1           | 0,8             | 0          | 298               | 5318              | 73 / 120           |
| abduction-hanche-couche-cote                  | 0      | 0       | 0        | 0             | 0               | 0          | 28                | 78                | 25 / 0             |
| quadrupedie-bras-jambe-opposes                | 0      | 16      | 0,8      | 1,5           | 2,4             | 1,9        | 404               | 9804              | 453 / 453          |
| dos-rond-dos-creux                            | 2      | 4       | 0        | 1,1           | 0,3             | 3,6        | 93                | 4488              | 108 / 108          |
| pendulaire-epaule                             | 0      | 1       | 0        | 1,6           | 0               | 0,1        | 28                | 89                | 23 / 21            |
| rentree-menton                                | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 30                | 137               | 0 / 0              |
| etirement-mollet-mur                          | 0      | 0       | 0        | 0,7           | 0               | 0          | 66                | 415               | 125 / 140          |
| extension-terminale-genou-serviette           | 0      | 0       | 0        | 1,3           | 0               | 0          | 48                | 179               | 57 / 0             |
| squat-dos-au-mur                              | 0      | 2       | 0,3      | 0             | 1,7             | 0          | 46                | 255               | 90 / 90            |
| mini-squat-appui-chaise                       | 0      | 0       | 0        | 1,4           | 0,3             | 0          | 88                | 899               | 227 / 227          |
| squat-poids-du-corps                          | 0      | 2       | 0,5      | 0             | 0,8             | 2,5        | 106               | 1797              | 212 / 212          |
| fente-avant                                   | 0      | 1       | 0,5      | 0             | 1,9             | 1          | 174               | 3829              | 159 / 130          |
| fente-arriere                                 | 0      | 1       | 0,5      | 0             | 1,1             | 1          | 204               | 3949              | 153 / 139          |
| montee-marche-avant                           | 0      | 2       | 0        | 2,6           | 0               | 0,2        | 221               | 2995              | 148 / 86           |
| montee-marche-laterale                        | 0      | 2       | 0,1      | 2,3           | 0               | 0          | 220               | 2569              | 126 / 89           |
| descente-marche-controlee                     | 0      | 1       | 0        | 0,1           | 1,2             | 0          | 66                | 1842              | 112 / 20           |
| squat-unipodal-assiste                        | 0      | 0       | 0        | 0,5           | 0,4             | 0,2        | 68                | 1829              | 193 / 49           |
| extension-genou-assis-elastique               | 0      | 2       | 0        | 0,5           | 1,3             | 1,7        | 179               | 633               | 107 / 0            |
| flexion-genou-debout-elastique                | 0      | 1       | 0        | 1,4           | 0,7             | 0          | 157               | 1582              | 120 / 0            |
| flexion-genou-sur-le-ventre                   | 0      | 2       | 0        | 1,2           | 0               | 2,2        | 101               | 227               | 155 / 0            |
| flexion-genou-assis-glisse                    | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 25                | 174               | 39 / 0             |
| extension-passive-genou-talon-sureleve        | 0      | 1       | 0        | 0,8           | 0               | 1,8        | 15                | 68                | 24 / 0             |
| presse-jambe-elastique-couche                 | 0      | 1       | 0        | 1,3           | 0               | 2,5        | 131               | 376               | 177 / 0            |
| pont-ischio-pieds-sur-chaise                  | 0      | 10      | 1,2      | 2,1           | 2,4             | 0          | 24                | 108               | 66 / 66            |
| etirement-ischio-jambiers-assis               | 2      | 3       | 0,3      | 2             | 3,4             | 3,3        | 28                | 71                | 36 / 36            |
| etirement-ischio-jambiers-couche-serviette    | 0      | 0       | 0        | 1,3           | 0               | 0,3        | 52                | 133               | 95 / 35            |
| etirement-quadriceps-debout                   | 0      | 1       | 0        | 0,5           | 0,8             | 0,6        | 189               | 3048              | 224 / 27           |
| clam-coquillage                               | 0      | 0       | 0        | 0             | 0               | 0          | 50                | 157               | 40 / 0             |
| clam-elastique                                | 0      | 0       | 0        | 0             | 0               | 0          | 50                | 157               | 40 / 0             |
| pont-fessier-unipodal                         | 0      | 1       | 0        | 1,3           | 1,2             | 0          | 48                | 142               | 80 / 39            |
| marche-laterale-elastique                     | 0      | 4       | 0        | 0             | 2,1             | 0          | 66                | 2002              | 34 / 34            |
| abduction-hanche-debout                       | 0      | 0       | 0        | 1,4           | 0,9             | 0          | 146               | 2171              | 91 / 16            |
| abduction-hanche-debout-elastique             | 0      | 0       | 0        | 1,4           | 0,9             | 0          | 146               | 2171              | 89 / 16            |
| extension-hanche-debout                       | 0      | 0       | 0        | 1,4           | 0,9             | 0          | 146               | 2171              | 66 / 4             |
| extension-hanche-sur-le-ventre                | 0      | 1       | 0        | 1,2           | 0               | 2,2        | 19                | 62                | 14 / 0             |
| souleve-de-terre-unipodal                     | 0      | 1       | 0        | 0,5           | 0               | 1,8        | 61                | 211               | 255 / 107          |
| fente-laterale                                | 0      | 2       | 0,3      | 0             | 2,4             | 0          | 191               | 2762              | 127 / 103          |
| adduction-hanche-couche-cote                  | 0      | 1       | 0        | 0             | 0               | 1,6        | 17                | 50                | 14 / 0             |
| marche-sur-place-genoux-hauts                 | 0      | 2       | 0,1      | 0,5           | 1,8             | 1,3        | 233               | 4844              | 218 / 183          |
| etirement-flechisseurs-hanche-genou-au-sol    | 0      | 3       | 0,1      | 1,3           | 1,6             | 1,5        | 21                | 56                | 37 / 39            |
| etirement-fessier-figure-4                    | 0      | 2       | 0        | 1,3           | 1,1             | 1,9        | 30                | 76                | 50 / 50            |
| etirement-adducteurs-papillon                 | 0      | 1       | 0        | 0,8           | 0               | 2,8        | 6                 | 14                | 6 / 6              |
| rotations-hanche-couche-essuie-glace          | 0      | 0       | 0,1      | 1,3           | 0               | 0          | 44                | 69                | 28 / 28            |
| flexion-dorsale-cheville-elastique            | 0      | 0       | 0        | 0             | 0               | 0,6        | 57                | 204               | 40 / 0             |
| flexion-plantaire-cheville-elastique          | 0      | 0       | 0        | 0             | 0               | 1,5        | 64                | 229               | 45 / 0             |
| eversion-cheville-elastique                   | 0      | 0       | 0        | 0             | 0               | 0,6        | 21                | 76                | 15 / 0             |
| inversion-cheville-elastique                  | 0      | 0       | 0        | 0             | 0               | 0,6        | 40                | 143               | 28 / 0             |
| mobilisation-cheville-cercles                 | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 46                | 1011              | 20 / 0             |
| genou-au-mur-flexion-dorsale                  | 0      | 3       | 0        | 1,9           | 2,1             | 0          | 67                | 1311              | 193 / 149          |
| equilibre-unipodal-yeux-fermes                | 0      | 1       | 0        | 0,5           | 1,5             | 0          | 251               | 3929              | 16 / 131           |
| equilibre-pieds-en-tandem                     | 0      | 2       | 0        | 0,5           | 3               | 0          | 180               | 5409              | 103 / 37           |
| marche-talon-pointe                           | 0      | 0       | 0        | 0             | 0               | 0          | 117               | 2902              | 117 / 105          |
| marche-sur-les-talons                         | 0      | 2       | 0        | 0             | 0               | 0          | 140               | 2472              | 109 / 117          |
| marche-sur-la-pointe-des-pieds                | 0      | 0       | 0        | 0             | 0               | 0          | 117               | 1592              | 109 / 89           |
| elevation-talons-unipodale                    | 0      | 0       | 0        | 0             | 0,7             | 0          | 45                | 171               | 72 / 42            |
| excentrique-mollet-marche-genou-tendu         | 0      | 3       | 0        | 1,2           | 2,2             | 0          | 337               | 4403              | 33 / 122           |
| excentrique-mollet-marche-genou-plie          | 0      | 2       | 0        | 1,2           | 2,2             | 0          | 300               | 4165              | 32 / 109           |
| etirement-soleaire-mur                        | 0      | 2       | 0,1      | 0,6           | 1,7             | 0          | 151               | 4522              | 86 / 86            |
| etirement-fascia-plantaire-assis              | 0      | 3       | 0        | 0,5           | 0               | 2,7        | 20                | 51                | 20 / 5             |
| genou-poitrine                                | 1      | 1       | 0        | 1,3           | 1,1             | 3,5        | 90                | 273               | 195 / 98           |
| deux-genoux-poitrine                          | 2      | 2       | 0,1      | 1,3           | 1,1             | 3,5        | 144               | 676               | 200 / 200          |
| rotation-lombaire-couche                      | 0      | 0       | 0        | 1,3           | 0               | 0          | 32                | 100               | 37 / 37            |
| bascule-bassin-couche                         | 0      | 2       | 0        | 1,3           | 0               | 0          | 15                | 19                | 15 / 15            |
| extension-lombaire-sur-coudes                 | 0      | 1       | 0        | 1,2           | 1               | 0          | 17                | 138               | 12 / 12            |
| extension-lombaire-bras-tendus                | 0      | 6       | 0        | 1             | 1,7             | 1,9        | 38                | 106               | 36 / 36            |
| gainage-ventral-genoux                        | 0      | 2       | 0,2      | 1,4           | 1,2             | 0          | 23                | 74                | 37 / 37            |
| gainage-ventral                               | 0      | 0       | 0        | 1,2           | 0,5             | 0          | 30                | 96                | 39 / 39            |
| gainage-lateral-genoux                        | 0      | 1       | 0        | 1             | 1,2             | 0          | 37                | 145               | 37 / 28            |
| gainage-lateral                               | 0      | 0       | 0        | 1             | 0,9             | 0          | 40                | 176               | 45 / 28            |
| curl-up-modifie                               | 0      | 0       | 0        | 1,3           | 0               | 0          | 10                | 39                | 0 / 0              |
| insecte-mort-dead-bug                         | 0      | 0       | 0,1      | 1,3           | 0               | 1,5        | 108               | 333               | 233 / 233          |
| superman-alterne-ventre                       | 0      | 0       | 0        | 0,7           | 0               | 0          | 28                | 136               | 26 / 26            |
| pont-fessier-marche                           | 0      | 1       | 0        | 1,3           | 1,2             | 0          | 64                | 239               | 80 / 80            |
| posture-enfant                                | 10     | 10      | 1        | 2,2           | 2               | 6,9        | 202               | 6070              | 361 / 361          |
| inclinaison-laterale-tronc-debout             | 0      | 2       | 0        | 0             | 0               | 2          | 16                | 57                | 11 / 11            |
| retroversion-bassin-debout-mur                | 0      | 0       | 0,1      | 0             | 0,6             | 0          | 12                | 37                | 11 / 11            |
| flechisseurs-profonds-cou-couche              | 0      | 0       | 0        | 1,3           | 0               | 0          | 18                | 67                | 0 / 0              |
| rotation-cou-active                           | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 50                | 177               | 0 / 0              |
| inclinaison-cou-active                        | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 30                | 107               | 0 / 0              |
| flexion-extension-cou-active                  | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 43                | 153               | 0 / 0              |
| isometrique-cou-flexion                       | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 102               | 323               | 167 / 0            |
| isometrique-cou-lateral                       | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 127               | 401               | 189 / 0            |
| isometrique-cou-extension                     | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 151               | 485               | 211 / 211          |
| etirement-trapeze-superieur                   | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 100               | 255               | 0 / 178            |
| etirement-elevateur-scapula                   | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 46                | 196               | 0 / 0              |
| enroulements-epaules                          | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 25                | 1507              | 15 / 15            |
| serrage-omoplates-assis                       | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 25                | 92                | 16 / 16            |
| rotation-thoracique-assis                     | 0      | 3       | 0        | 0,5           | 0               | 2,2        | 23                | 82                | 0 / 0              |
| livre-ouvert-couche-cote                      | 0      | 1       | 0        | 1,1           | 1               | 1,7        | 82                | 152               | 114 / 65           |
| rotation-externe-couche-cote                  | 0      | 0       | 0        | 1,1           | 0               | 0,1        | 94                | 225               | 100 / 0            |
| rotation-interne-elastique                    | 0      | 1       | 0        | 0             | 0               | 1,5        | 125               | 376               | 105 / 0            |
| abduction-horizontale-ventre-rotation-externe | 0      | 0       | 0        | 1,2           | 0               | 0,5        | 59                | 141               | 72 / 0             |
| elevation-bras-ventre-en-y                    | 0      | 0       | 0        | 0,7           | 0               | 0          | 52                | 163               | 50 / 50            |
| extension-bras-sur-le-ventre                  | 0      | 0       | 0        | 1,2           | 0               | 0,5        | 30                | 72                | 42 / 0             |
| flexion-bras-couche-cote                      | 0      | 0       | 0        | 1,1           | 0               | 0          | 120               | 232               | 160 / 0            |
| elevation-plan-omoplate-pouce-haut            | 0      | 0       | 0        | 0             | 0               | 0          | 79                | 189               | 84 / 0             |
| tirage-elastique-rowing                       | 0      | 0       | 0        | 0             | 0               | 0          | 94                | 225               | 209 / 209          |
| pompes-mur-plus                               | 0      | 0       | 0        | 0             | 0,1             | 0          | 83                | 465               | 191 / 191          |
| coup-de-poing-plafond-couche                  | 0      | 0       | 0        | 1,3           | 0               | 0          | 26                | 92                | 18 / 0             |
| elevation-laterale-bras                       | 0      | 0       | 0        | 0             | 0               | 0          | 77                | 184               | 82 / 82            |
| elevation-frontale-bras                       | 0      | 0       | 0        | 0             | 0               | 0          | 84                | 202               | 90 / 0             |
| haussement-epaules-poids                      | 0      | 0       | 0        | 0             | 0               | 0          | 24                | 101               | 28 / 28            |
| rotation-externe-90-elastique                 | 0      | 0       | 0        | 0             | 0               | 0          | 82                | 198               | 88 / 0             |
| marche-des-doigts-mur                         | 0      | 0       | 0        | 0             | 0               | 0          | 75                | 765               | 117 / 0            |
| flexion-epaule-baton-couche                   | 0      | 0       | 0        | 1,3           | 0               | 0          | 60                | 116               | 80 / 80            |
| rotation-externe-baton                        | 0      | 1       | 0        | 0             | 0               | 2,3        | 47                | 112               | 50 / 50            |
| glissement-table-epaule                       | 2      | 6       | 0        | 2,8           | 10,2            | 1,6        | 33                | 84                | 77 / 0             |
| etirement-bras-croise                         | 1      | 1       | 0        | 0             | 0               | 3,1        | 146               | 3600              | 48 / 157           |
| rotation-interne-serviette-dos                | 0      | 1       | 0        | 0             | 0               | 2,2        | 39                | 87                | 50 / 35            |
| etirement-pectoraux-porte                     | 0      | 2       | 0        | 0,1           | 1,2             | 0          | 78                | 1170              | 48 / 42            |
| flexion-coude-poids                           | 0      | 0       | 0        | 0             | 0               | 0          | 152               | 469               | 132 / 0            |
| extension-coude-poids-au-dessus-tete          | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 117               | 281               | 125 / 0            |
| extension-poignet-excentrique                 | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 106               | 334               | 85 / 0             |
| prono-supination-marteau                      | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 88                | 110               | 70 / 0             |
| etirement-extenseurs-poignet                  | 0      | 1       | 0        | 0             | 0               | 2,9        | 70                | 184               | 70 / 12            |
| etirement-flechisseurs-poignet                | 0      | 1       | 0        | 0             | 0               | 2,9        | 70                | 184               | 70 / 12            |
| flexion-poignet-poids                         | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 116               | 359               | 95 / 0             |
| extension-poignet-poids                       | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 116               | 359               | 95 / 0             |
| flexion-extension-poignet-active              | 0      | 0       | 0        | 0,5           | 0,5             | 1,5        | 75                | 188               | 60 / 0             |
| inclinaisons-poignet-active                   | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 44                | 471               | 28 / 0             |
| glissement-nerf-median                        | 0      | 0       | 0        | 0             | 0               | 0          | 330               | 1618              | 319 / 0            |
| marche-rapide                                 | 0      | 1       | 0        | 0             | 0               | 0          | 302               | 7975              | 159 / 138          |
| marche-sur-place-dynamique                    | 0      | 4       | 0        | 0             | 0,4             | 0,1        | 403               | 7803              | 198 / 198          |
| montees-escalier                              | 0      | 2       | 0        | 2,6           | 0               | 0,2        | 221               | 2995              | 148 / 86           |
| montees-genoux-assis                          | 2      | 0       | 0        | 0,5           | 0,5             | 3,3        | 110               | 859               | 66 / 66            |
| boxe-assise                                   | 0      | 4       | 0        | 0,5           | 0               | 1,5        | 455               | 3151              | 250 / 250          |
| equilibre-pieds-joints                        | 0      | 1       | 0        | 0,5           | 1,1             | 0          | 170               | 4006              | 45 / 64            |
| transfert-poids-debout                        | 0      | 2       | 0,1      | 0,9           | 1,2             | 0          | 197               | 5907              | 67 / 67            |
| marche-laterale-appui                         | 0      | 6       | 0        | 1,8           | 0,9             | 0          | 134               | 6162              | 55 / 55            |
| marche-arriere-appui                          | 0      | 2       | 0        | 0             | 0               | 0          | 265               | 7952              | 128 / 99           |
| demi-tour-sur-place                           | 0      | 10      | 0        | 0             | 1,6             | 0          | 517               | 8314              | 107 / 84           |
| portee-avant-debout                           | 0      | 2       | 0,4      | 0,5           | 1,3             | 0          | 199               | 1190              | 130 / 179          |
| pompes-sur-les-genoux                         | 0      | 14      | 1        | 2,1           | 1,2             | 0,1        | 118               | 2162              | 224 / 224          |
| souleve-de-terre-jambes-tendues-poids         | 0      | 0       | 0        | 0             | 0               | 1,1        | 55                | 118               | 147 / 147          |
| respiration-abdominale                        | 0      | 1       | 0        | 0,5           | 0               | 1,5        | 1                 | 2                 | 4 / 2              |
| respiration-levres-pincees                    | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 2                 | 4                 | 2 / 2              |
| marche-avec-respiration-controlee             | 0      | 0       | 0        | 0             | 0               | 0          | 150               | 1647              | 126 / 114          |
| position-de-recuperation-essoufflement        | 0      | 2       | 0        | 0,5           | 0               | 1,6        | 59                | 241               | 55 / 55            |
| ouverture-thoracique-bras                     | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 42                | 54                | 87 / 87            |
| expiration-forcee-huff                        | 0      | 0       | 0        | 0,5           | 0               | 1,5        | 17                | 484               | 2 / 2              |
| pont-fessier@blender                          | 0      | 9       | 0,8      | 1,7           | 1,9             | 0          | 48                | 374               | 83 / 83            |
