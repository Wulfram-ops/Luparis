# Générateur de battlemaps — audit de l'existant et plan de la phase 1 (WEB-024)

6 décembre 2026. Spécification de Fred : `docs/battlemaps-vision.md`. Image de référence de style : gardée hors du dépôt (dossier privé du projet, « aquarelle-gemini »).

## 1. Audit : ce qui existe déjà

Le pipeline demandé par la spec existe déjà dans ses grandes lignes. On le garde et on l'améliore ; aucune réécriture.

| Étape de la spec | Existant | Fichier |
|---|---|---|
| Description du MJ → intention | Mots-clés FR/EN (`MG_WORDS`, `mgParse`) ou IA avec les clés du MJ (Gemini, Groq, Cerebras, OpenRouter, Mistral, Claude, OpenAI, IA locale d'abord) | `58-mapgen.js` |
| Blueprint structuré | La « recette » JSON : `bio`, `scene`, `add` (bâtiments, salles w/h/entrée/sol), `links`, `ruin`, `terrain` (eau, relief, végétation, route), `objs`, `env`, `foes`, `marks`, `size`, `plan` | `mgPrompt`, `mgClean` |
| Validation de cohérence | `mgClean` (valeurs bornées), `mgAccess` (tout lieu accessible), `mgTidy` (groupes, pas d'éléments isolés), `mgCover` (couverts, point haut), `mgFixDoors` (portes dans de vraies ouvertures), `MG.missing` (éléments demandés absents) | `58-mapgen.js` |
| Composition procédurale | `mgBuild` (graine reproductible `MG.seed`), lieux `MG_PLACES`, bâtiments `PREF`, scènes `SCN` | `58-mapgen.js`, `20-scenes.js`, `10-render.js` |
| Rendu lavis et aquarelle | Moteur Canvas 2D dans un canevas hors écran : papier procédural, lavis par terrain (granulation, bord séché), contours à l'encre lissés, murs en pierres, toits, frondaisons, tampons d'objets, grille à l'encre. Déjà le seul rendu (aucun sélecteur de style) | `11-watercolor.js` |
| Aperçu, Annuler | Aperçu avant de remplacer la carte, Annuler restaure | `mgPreview`, `mgCommit` |
| Édition manuelle | Relief +/−, aplanir, surfaces, objets, zones, déplacement d'assets, préfabriqués, repères, Annuler | `15-tokens-input.js`, `55-tools.js` |
| Brouillard manuel | Fait (PR 14) | `57d-fog.js` |
| Sauvegarde, épinglage, cartes dans les cartes, fichier par carte | Fait (PR 12, 13, 17) | `20-scenes.js`, `45-world.js`, `57c-map-files.js`, `57d-map-links.js` |

Modèle de données d'une carte : grille `N×N` (16 à 128) avec relief `H` (−2 à 3), surface `F` (codes `FL` : chemin, pavés, plancher, mur, herbe, roche, neige, sable…), objets `OBJS` `{x, y, k, r, o}` (27 types `OBJT`), zones `ENV`, repères, brouillard. La grille fait foi pour le jeu ; le rendu n'en est qu'une peinture. Ce modèle est déjà la séparation « logique spatiale / représentation » voulue par la spec.

### Constats (captures « avant » : dossier privé du projet, `site/battlemaps/audit-avant-*.png`)

Scène d'exemple de la spec (« ruine de pierre en forêt, chemin, feu de camp au centre, piliers, rivière au sud-est, embuscade »), sans IA :

1. **Composition** : le mode mots-clés rate l'essentiel. Carte 16×16, un seul objet (le feu), ni ruine, ni piliers, rivière au milieu au lieu du sud-est, chemin à peine visible. « Ruine », « pilier », « colonne », « pont », « grotte », « taverne » (intérieur) et les côtés (« longe le sud-est ») ne sont pas compris. « Taverne » donne un village vu de loin.
2. **Rendu trop « cases »** : chaque lavis part de carrés à peine déformés ; les sols, l'herbe, l'eau et les chemins gardent un contour en escalier. Les cases de végétation laissent des carrés blancs autour des arbres. Les rivières sont des rectangles aux coins arrondis.
3. **Assets trop géométriques** : objets petits (tente = triangle, feu = cercle de points, pins = étoiles), sans variantes, sans ombre lavée ; piliers absents du catalogue (un pilier = une case de mur).
4. **Murs** : blocs de pierre carrés réguliers ; pas de ruine en pierres éparses, pas d'ombre hachurée comme sur la référence.
5. **Grille** peinte dans la même image que le terrain : elle n'est pas une couche indépendante.
6. **Métadonnées** : `OBJT` n'a qu'un nom (et un état pour portes, coffres, leviers). Rien sur le couvert, la vision, la lumière, les biomes, l'empreinte. L'IA reçoit la liste entière.
7. **Édition** : pas de Rétablir ; la palette d'objets n'est pas rangée par famille.
8. **Performances** : construction d'une grande carte ≈ 2 s en 64×64 (ancienne ROADMAP §2, voir `archives/roadmap/ROADMAP-2026-12-11.md`) ; la peinture se fait une fois, puis la carte est réutilisée : bonne base pour les ordinateurs modestes.

## 2. Choix techniques ouverts et recommandation

| Question | Recommandation | Pourquoi | Alternatives |
|---|---|---|---|
| Technologie de rendu | **Garder Canvas 2D** (le moteur actuel, peint une fois hors écran) | Déjà en place, rapide une fois peint, marche partout, se combine avec le brouillard et les pions. | SVG : trop lourd à 64×64 (des milliers de traits). WebGL : utile plus tard pour l'éclairage dynamique (phase 3), en couche par-dessus, sans changer la peinture. |
| Format des assets | **Dessinés en code** (tracés à l'encre + lavis, avec graine pour les variantes), décrits par un catalogue de métadonnées | Gratuit, cohérent avec le style par construction, variantes illimitées, rien à télécharger, chaque joueur repeint à l'identique depuis l'identifiant. Le dépôt n'a aujourd'hui aucune image de carte. | Images peintes (PNG/WebP) : il faut un peintre ou une IA d'images (coût, cohérence) ; le catalogue pourra accepter un champ image plus tard (hybride). |
| Format du blueprint | **Étendre la recette existante** (version `v: 1`, graine, éléments obligatoires/exclus, côtés, assets par identifiant du catalogue), gardée avec la carte enregistrée | Évite un second format ; `mgClean` reste le seul point d'entrée validé ; regénérer à l'identique devient possible. | Nouveau format de scène complet : à envisager seulement si la phase 2 (édition en langage naturel) le demande. |
| IA de génération d'images | **Pas en phase 1** | Coût et dépendance ; la spec la veut facultative. | À rediscuter pour enrichir le pack d'assets. |

## 3. Plan de la phase 1 (une PR par étape, fusion seulement avec l'accord de Fred)

Ce qui est déjà fait et reste tel quel : brouillard manuel, sauvegarde, épinglage, fichier par carte, cartes dans les cartes.

1. **Spec et plan** (cette PR) : `docs/battlemaps-vision.md`, ce document, ligne WEB-024 de `ROADMAP.md`, règle « lavis natif, aucun sélecteur de style » dans `AGENTS.md`.
2. **Rendu organique** (`11-watercolor.js`) : bords de lavis déformés par un bruit (plus d'escaliers), transitions douces entre terrains, lavis vert sous la végétation (plus de carrés blancs), berges et chemins sinueux, ombres lavées et hachurées au pied des murs, ruines en pierres éparses, grille dessinée en couche séparée au-dessus de la peinture, discrète. Même modèle de données : cartes enregistrées, multijoueur et brouillard inchangés. Banc d'essai `tools/battlemap_refs.py` : les 9 scènes de référence de la spec, graines fixes, captures avant/après.
3. **Pack d'assets v1 et catalogue** (`12-assets.js`) : métadonnées par asset (famille, étiquettes, biomes, empreinte, rotation, bloque déplacement/vision, couvert, interactif, lumière, variantes), adaptées de l'exemple de la spec ; objets actuels redessinés avec 3 variantes et plus ; nouveaux assets prioritaires pour les scènes de référence : pilier, pilier brisé, gravats, mur effondré, souche, rochers, pont, torche, lanterne, barricade, escalier. L'IA ne reçoit que la partie du catalogue utile au biome et au lieu.
4. **Composition** (`58-mapgen.js`) : ruines extérieures, piliers, eau sur un côté demandé, pont sur la rivière, intérieur de taverne, grotte, salle de boss ; recette v1 (graine, obligatoires/exclus) gardée avec la carte ; liste « demandé mais absent » affichée dans l'aperçu.
5. **Édition simple** : Rétablir (Ctrl+Y), palette d'assets par famille dans le mode Édition, tourner / supprimer un asset au clic droit.

Critère de fin de phase 1 : les 9 scènes de référence se lisent comme la référence (encre, lavis, organique), contiennent ce que la phrase demande, restent jouables, et une carte de 32×32 se peint en moins d'une seconde sur un ordinateur modeste.
