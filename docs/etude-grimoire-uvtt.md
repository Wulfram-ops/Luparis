# Étude : Grimoire, Universal VTT et la géométrie tactique des cartes (WEB-029)

Demande de Fred, 22 décembre 2026. Étude rédigée par Claude le même jour, sur `main` c96f321. **Rien n'est construit et rien n'est décidé** : ce document compare, propose et chiffre. Les choix qui reviennent à Fred sont au §11.

## 1. L'essentiel

- **Luparis a déjà les données, il lui manque la géométrie.** Une carte générée sait où sont ses murs, ses portes et ses feux, mais seulement en cases et en objets. Rien n'en tire de lignes de vue, et le site ne connaît ni mur importé, ni lumière, ni vision.
- **La production automatique est faisable et légère.** Un essai jetable sur cinq cartes générées par le site actuel a tracé murs, portes, piliers et lumières en 3 ms au plus par carte. Il a aussi écrit un fichier `.uvtt` que le lecteur de Grimoire relit sans perte (§6).
- **Universal VTT est un petit format.** Il porte une image, une grille, des murs, des portes, des lumières et une ambiance. Porte secrète, serrure, hauteur, animation et état de jeu n'y existent pas : le format natif reste donc à part, et l'UVTT n'est qu'une entrée et une sortie.
- **`.uvtt`, `.dd2vtt` et `.df2vtt` sont le même format** sous trois noms. Un seul lecteur suffit.
- **Aucun code de Grimoire à reprendre.** Sa licence GPL v3 imposerait d'ouvrir Luparis sous la même licence, et son code (React, TypeScript, serveur Python) ne correspond pas au nôtre. On garde les idées.
- **Taille du chantier** : sept lots. Les trois premiers (socle, import et export, éditeur) couvrent la priorité 1 et la priorité 3.

## 2. Ce qui a été étudié

| Source | Ce qui a été fait |
|---|---|
| Grimoire, dépôt `hunter-read/grimoire`, commit `7b09af6` du 21 décembre 2026 (après la 1.12.1) | Lecture du code de l'éditeur VTT, de l'export, de l'éditeur de tokens, de l'OCR et des variantes ; documentation du dépôt et page de l'éditeur sur docs.grimoirecodex.org. L'application n'a pas été installée. |
| Universal VTT | Page de référence d'Arkenforge, aide de Roll20, code du module Foundry `dd-import` (licence MIT). |
| Luparis | `10-render`, `11-watercolor`, `57b`, `57c`, `57d`, `57l`, `58-mapgen`, `60-session-multiplayer`, `map-catalogue`, `map-state` ; `docs/battlemaps-*.md`, `docs/architecture-mcp.md`. |
| Essai jetable | Script hors dépôt, sur le site actuel : cinq des scènes de `tools/battlemap_refs.py`, graine 42. |

**Non vérifié** : aucun vrai fichier `.dd2vtt` ou `.df2vtt` n'a été ouvert. Il en faudra au moins un de Dungeondraft et un de DungeonFog avant de déclarer l'import terminé.

## 3. Licence de Grimoire

Grimoire est sous **GNU GPL v3**. En pratique :

- **Copier ou traduire son code dans Luparis** placerait l'ensemble sous GPL v3 (article 5c). Le site envoie son JavaScript à chaque visiteur, ce qui revient à en distribuer une copie. Le dépôt Luparis ne déclare aucune licence aujourd'hui : ce serait une décision de Fred, pas un détail technique.
- **S'inspirer des fonctions, de l'ergonomie et du format** ne pose pas ce problème. Un format de fichier et une méthode de calcul se réécrivent librement.
- **À ne pas reprendre non plus** : ses cadres de tokens (SVG), ses textes, ses captures et sa table de préréglages de lumières.
- **`dd-import`** est sous licence MIT : réutilisable avec sa mention de copyright, si besoin.

Règle proposée pour la suite : écrire le code de Luparis à partir de ce document et de la référence du format, sans garder le code de Grimoire ouvert à côté. Ceci est une lecture technique, pas un avis juridique.

## 4. Le format Universal VTT

Un fichier JSON, coordonnées **en cases** (décimales admises), image incluse en base64.

| Champ | Contenu | Piège relevé |
|---|---|---|
| `format` | Version ; 0.3 en pratique | — |
| `resolution.map_origin` | Coin de l'image, en cases | Presque toujours 0. `dd-import` le soustrait à chaque point ; Grimoire l'ignore à la lecture. |
| `resolution.map_size` | Largeur et hauteur en cases | Peut être décimal si l'image déborde de la grille. |
| `resolution.pixels_per_grid` | Pixels par case | Parfois écrit en texte. |
| `line_of_sight` | Murs : listes de points | Une pièce fermée répète son premier point. |
| `objects_line_of_sight` | Contours de meubles et piliers | **Pas d'accord entre logiciels** : Roll20 bloque le passage mais laisse voir ; Grimoire bloque la vue ; `dd-import` laisse choisir. |
| `portals` | Portes et fenêtres : `bounds` (deux points), `position`, `rotation`, `closed`, `freestanding` | `closed: true` = porte, `false` = fenêtre. Ce n'est pas « ouverte ou fermée ». `bounds` fait foi. |
| `lights` | `position`, `range` (cases), `intensity`, `color`, `shadows` | Couleur en **ARGB** (transparence d'abord). Intensité sans échelle commune. |
| `environment` | `ambient_light`, `baked_lighting` | Si la lumière est déjà peinte dans l'image, ajouter les lumières l'éclaire deux fois. |
| `image` | PNG ou WebP en base64 | Type non déclaré : lire les premiers octets. Préfixe `data:` parfois présent. |

Noms de champs : la casse varie d'un logiciel à l'autre ; certains fichiers commencent par un BOM. Le lecteur doit tolérer les deux.

**Ce que l'UVTT ne porte pas** : porte secrète ou verrouillée, état ouvert, mur à sens unique, hauteur, épaisseur, terrain, objets, pions, brouillard, animation de lumière, plusieurs étages.

## 5. Audit de Grimoire et comparaison

### 5.1 Universal VTT et éditeur de cartes

| Fonction | Grimoire | Luparis aujourd'hui | À retenir |
|---|---|---|---|
| Lire un UVTT | `.uvtt`, `.dd2vtt`. **`.df2vtt` n'est pas reconnu.** | Aucun | Accepter les trois extensions, lecture tolérante, élément illisible ignoré et **compté à l'écran** |
| Écrire un UVTT | Image WebP, grille, géométrie dessinée | Aucun ; fichier `.luparis-carte.json` seulement | Position et rotation des portes recalculées depuis les deux extrémités |
| Image d'origine | Jamais modifiée ; géométrie rangée à part | **Recompressée en JPEG, 3072 px au plus**, l'original n'est pas gardé | Garder l'original à côté de la copie de jeu |
| Calage de la grille | Nombre de cases, ou taille et décalage au pixel près, avec contrôle de vraisemblance | Nombre de cases en largeur seulement, **pas de décalage** | Ajouter le décalage et l'alerte de vraisemblance |
| Dessiner | Mur, mur d'objet, porte, fenêtre, lumière ; aimantation case, demi-case ou libre ; Alt pour un point libre | Relief, surfaces, objets, zones, crayon | Mêmes outils, même aimantation |
| Sélectionner, supprimer | Oui ; zone de clic constante à l'écran quel que soit le zoom | Oui pour objets et images | Même règle de clic |
| **Déplacer** un mur ou un point | **Non** : un clic sélectionne, on supprime et on redessine | Objets et images : oui | Luparis doit faire mieux : la demande de Fred inclut le déplacement |
| Annuler, Rétablir | 100 étapes, document entier | 60 étapes, carte entière | Réutiliser celui de Luparis |
| Aide | Panneau « comment se servir de l'outil » selon l'outil actif | Aide repliée | Bonne idée, en version courte |
| Aperçu joueur | Pion d'essai : vue, vision nocturne, torche ; ombres réelles ; porte fermée opaque | « Vue des joueurs » du brouillard | Reprendre l'idée avec un vrai héros de la table |

**Un défaut de Grimoire à ne pas reproduire.** Quand la grille ne commence pas au bord de l'image, son éditeur mémorise le décalage mais l'export ne l'écrit pas. Vérifié sur sa fonction d'export du navigateur : un mur dessiné au pixel 150 ressort au pixel 100. La lecture de l'export côté serveur montre la même absence. À l'export, Luparis devra **recadrer l'image sur des cases entières** et laisser `map_origin` à 0, seul cas que tous les logiciels lisent pareil.

### 5.2 Bibliothèque de ressources

| Mécanisme de Grimoire | Équivalent Luparis | À retenir |
|---|---|---|
| Étiquettes communes à tous les types, forme interne et nom affiché séparés | `ASSETS[k].t`, en anglais seulement | Étiquettes avec clé stable et noms FR/EN |
| Recherche par champ (`tag:forest`, `title:…`) | `assetFind` (famille, biome, étiquette, rôle), Ctrl+K | Étendre `assetFind`, pas de syntaxe à apprendre |
| **Variantes** : plusieurs fichiers d'une même chose, un seul affiché, type de variante fermé (avec grille, sans grille…) | `v` : nombre de variantes dessinées | Une vignette par asset, variantes au choix à la sélection |
| Vignettes et aperçus réduits, original intact | Vignette de 240 px des cartes | Trois tailles : source, jeu, vignette |
| Doublons par empreinte du fichier et par nom, jamais de suppression automatique | Aucun | Empreinte `sha256`, déjà prévue au manifeste de WEB-027 |
| Favoris, préréglages de filtres | Favoris d'actions seulement | Favoris d'assets, plus tard |

### 5.3 Éditeur de tokens

Grimoire place l'image (glisser, zoom, rotation), pose un cadre et une couleur de fond, exporte un PNG de 140 à 1024 px. Deux idées fortes : la découpe **suit l'ouverture réelle du cadre**, et la **recette** (image source, cadre, position, taille) est gardée avec le token pour le rouvrir tel quel.

Luparis recadre automatiquement au centre, en carré de 128 px, sans réglage. Un visage excentré est donc coupé. La recette est l'idée la plus utile à reprendre, avec des cadres originaux Nordic Autumn.

### 5.4 Documents et OCR (ATLAS)

Grimoire indexe le texte de chaque page, et ne lance l'OCR (Tesseract) que sur les PDF scannés, en arrière-plan. Points à retenir : le texte natif passe d'abord ; l'OCR avance page par page et reprend après une coupure ; une page trop lente est abandonnée et **signalée** ; un échantillon évite de lire les recueils d'images ; la langue de chaque livre est prise en compte.

Pour Luparis, ce serait une **aide à la recherche de sources**, dans le Studio et sur l'ordinateur du MJ :

- l'index renvoie à un fichier et à une page, comme source d'un article (`lore_sources`, déjà prévue dans WEB-027) ;
- un extrait n'entre dans l'encyclopédie que comme brouillon, validé par Fred ;
- les PDF du commerce restent en local, jamais dans le dépôt ni en ligne ;
- l'encyclopédie native reste l'endroit où l'on lit le monde.

## 6. L'essai sur les cartes actuelles

Le script lit les cases et les objets d'une carte générée et en déduit la géométrie, sans changer le site.

| Scène | Tronçons de mur | Piliers et statues | Portes | Lumières | Calcul de la géométrie | Calcul d'une vue |
|---|---|---|---|---|---|---|
| Donjon, 24×24 | 12 | 6 | 1 | 2 | 2,2 ms | 1,9 ms |
| Salle du trône, 24×24 | 12 | 12 | 1 | 2 | 1,3 ms | 2,7 ms |
| Taverne, 24×24 | 12 | 0 | 2 | 1 | 0,3 ms | 0,1 ms |
| Ruines, 24×24 | 8 | 4 | 0 | 1 | 0,2 ms | 0,3 ms |
| Village, 32×32 | 10 | 4 | 2 | 5 | 0,6 ms | 0,5 ms |

Les cinq fichiers `.uvtt` produits ont été relus par le lecteur de Grimoire avec le même nombre de murs, d'objets, de portes et de lumières. Ils n'ont pas été ouverts dans Foundry ni Roll20.

Ce que l'essai a appris :

1. **Les murs passent au milieu des cases de pierre.** Vu de l'intérieur, la moitié intérieure du mur reste éclairée et la pièce se lit bien. Un tracé au bord cacherait le mur lui-même.
2. **Les bouts de mur libres s'arrêtent une demi-case trop tôt** (visible sur les ruines) : il faut les prolonger jusqu'au bord de la case.
3. **Les blocs de roche pleins** demandent un contour, pas une ligne médiane.
4. **Les arbres du décor sont oubliés.** Ils sont du relief (`H`), pas des objets : leur blocage de la vue doit venir du terrain, sinon une forêt ne cache rien.
5. **La résolution d'export doit être fixe.** Le lavis est peint à la taille de l'écran (24 pixels par case dans l'essai). L'export doit repeindre la carte exprès. Les plafonds actuels (2400 px de côté, 96 px par case) donnent 96 px par case en 24×24, mais 37 en 64×64.
6. **Sur une très grande carte importée, le calcul naïf ne suffit pas** : 9 ms avec 200 segments, 36 ms avec 500, 700 ms avec 2000, portée illimitée. Il faut trier les murs par zone, ou borner la portée (1 ms avec 2000 segments et 12 cases de portée).

## 7. Modèle de données natif proposé

### 7.1 Principes

- **Pour une carte générée, les cases font foi.** La géométrie en est déduite et recalculée quand la carte change. Seules les retouches du MJ sont enregistrées.
- **Pour une carte importée**, la géométrie du fichier est enregistrée telle quelle.
- **Unité : la case**, origine au coin de la case (0, 0), comme `PROPS`. Aucun pixel.
- **La couche est facultative.** Une carte sans `geo` s'ouvre et se joue exactement comme aujourd'hui ; un ancien fichier `.luparis-carte.json` reste lisible.
- **Une collision informe, elle n'interdit pas.** `move` décrit l'obstacle ; la carte décide de l'effet, « aucun » par défaut.

### 7.2 La couche `geo` d'une carte

```jsonc
"geo": {
  "v": 1,
  "lines": [{
    "id": "uuid",
    "k": "wall",              // wall, low (muret), fence (grille), rock, veg, object
    "p": [[4.5, 2.5], [20.5, 2.5]],
    "sight": 1,               // 1 bloque, 0 laisse voir, "half" gêne la vue
    "light": 1,
    "move": 1,                // indication, jamais une interdiction en soi
    "side": 0,                // 0 = deux sens ; 1 ou -1 = un seul
    "h": null,                // hauteur en cases, si utile
    "src": "hand"             // hand, uvtt (les lignes déduites ne sont pas enregistrées)
  }],
  "doors": [{
    "id": "uuid",
    "k": "door",              // door, gate (herse), window, curtain
    "a": [12, 20.5], "b": [13, 20.5],
    "st": "shut",             // shut, open, locked, broken
    "secret": 0,              // 1 = vu du MJ seulement
    "obj": null               // objet de la carte lié : ouvrir l'un ouvre l'autre
  }],
  "lights": [{
    "id": "uuid", "x": 10.5, "y": 5.5,
    "r": 6, "core": 3,        // portée totale, partie vive
    "c": "#ffb060", "i": 1,
    "shadow": 1, "on": 1,
    "fx": "fire",             // none, fire, pulse
    "obj": null               // éteindre le brasero éteint sa lumière
  }],
  "amb": { "l": 1, "c": "#404860", "baked": 0 },  // l : 1 = plein jour, 0 = noir
  "cut": ["12,20"],           // cases dont le MJ a retiré la géométrie déduite
  "moveRule": "off",          // off, hint (signaler), block (choix explicite du MJ)
  "ext": { "uvtt": {} }       // champs inconnus du fichier d'origine, rendus à l'export
}
```

L'état de base d'une carte et son état de jeu doivent rester séparables : un lieu revisité ne retrouve pas ses portes refermées (déjà écrit dans `docs/battlemaps-vision.md` §9). `st` et `on` sont donc les seuls champs qui changent pendant une partie.

**Précisions du lot A (22 déc.)** : `cut` désigne des cases plutôt que des lignes, car une ligne déduite change dès que le mur s'allonge. Les contours déduits (arbres, rochers, piliers) n'arrêtent que le regard venu du dehors (`side: -1`) : qui se tient dans le bois ou sur le rocher voit au-delà. Une ligne avec une hauteur `h` n'arrête pas qui se tient plus haut. Le calcul de la vue trie les murs par case : 15 ms avec 2000 segments sans limite de portée, contre 700 ms dans l'essai.

### 7.3 L'image importée

`MIMG` garde `{ id, c, r, g, n }` et reçoit trois champs facultatifs : `ox` et `oy` (décalage de la grille, en cases) et `src` (identifiant du fichier d'origine, intact, dans IndexedDB). La copie allégée continue de servir à l'affichage et à l'envoi aux joueurs.

**Réalisé au lot B (22 déc.)** : `MIMG` porte `ox`, `oy` (début de l'image dans la première case) et `w`, `h` (taille en cases), seulement si l'image ne tombe pas sur des cases entières. L'original n'a pas besoin de champ `src` : il porte le même identifiant que la copie allégée, dans une base à part du navigateur (`luparis-originals`), hors sauvegarde et hors fichier de carte.

### 7.4 Correspondance avec l'UVTT

| Natif | Import | Export |
|---|---|---|
| `lines` | `line_of_sight` → `wall` ; `objects_line_of_sight` → `object`, effet au choix du MJ (« bloque la vue » ou « laisse voir ») | `object`, `veg` et murets → `objects_line_of_sight` ; le reste → `line_of_sight` |
| `doors` | `closed: true` → porte fermée ; `false` → fenêtre | Porte ouverte ou verrouillée : exportée en porte simple |
| Porte secrète | — | **Exportée en mur**, avec un avertissement (choix inverse possible) |
| `lights` | ARGB → couleur ; `core` = moitié de `range` | `range` = `r` ; lumière éteinte : omise |
| `amb` | Tel quel ; si `baked`, lumières importées éteintes | Tel quel |
| Terrain, objets | — | Peints dans l'image ; objets cachés du MJ exclus |
| Pions, brouillard, initiative, notes, animation, hauteur | — | Non exportés ; la liste des pertes est affichée avant le téléchargement |

L'export UVTT perd donc des informations. Le fichier `.luparis-carte.json` reste la sauvegarde complète.

### 7.5 Métadonnées des assets

Elles prolongent le catalogue `ASSETS` actuel et le manifeste prévu dans `docs/architecture-mcp.md` §4.5. Un même schéma sert aux assets dessinés en code et aux images.

```jsonc
{
  "id": "pillar_broken", "v": 1,
  "n": ["Broken pillar", "Pilier brisé"],
  "fam": "ruin", "tags": ["pillar", "ruins"], "biomes": "*",
  "size": [1, 1],                       // dimensions visuelles, en cases
  "foot": { "cells": [[0, 0]], "anchor": [0.5, 0.5], "rot": 90 },
  "cover": "half",
  "geo": {                              // coordonnées depuis l'ancre
    "lines": [{ "k": "object", "p": [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3], [-0.3, -0.3]],
                "sight": 0, "light": 0, "move": 1 }],
    "doors": [], "lights": []
  },
  "states": { "default": {}, "fallen": { "cover": 0, "geo": null, "art": "b" } },
  "join": [{ "at": [0.5, 0], "dir": 0, "type": "wall" }],   // points de raccordement
  "art": { "a": { "code": "pillar_broken", "seeds": 4 },
           "b": { "png": "…", "webp": "…", "thumb": "…", "ppc": 128, "sha256": "…" } },
  "by": "…", "lic": "…"
}
```

- `states` remplace `move: 'shut'` : une porte ouverte change sa géométrie **et** son dessin.
- `join` permet d'aligner deux murs, un pont sur ses berges ou un escalier sur une porte sans deviner.
- Le champ actuel `fp` ne dit ni l'ancre ni l'effet d'une rotation : `foot` le remplace, avec lecture de l'ancien.

**Réalisé au lot D**, plus court que ce modèle : tous les dessins actuels tiennent sur une case (l'ancien `fp` annonçait 2 × 1 pour l'autel, la charrette, l'étal et le tronc, à tort) et tournent autour de son milieu. Le catalogue garde donc `size` (dessin), `body` (obstacle, s'il diffère), `round`, `move`, `vis`, `cover`, `light`, `states.open`, `join`. L'emprise sur plusieurs cases, l'ancre et les fichiers d'image viendront avec la bibliothèque (lot F).

## 8. Générateur : produire l'art et la tactique ensemble

La géométrie se calcule **après** la composition, à partir des mêmes cases et objets que le lavis. L'image et les obstacles ne peuvent donc pas diverger, et l'IA n'a rien de plus à fournir.

| Source dans la carte | Produit |
|---|---|
| Case de mur (`F = 4`, `H > 0`) | Ligne médiane ; contour pour un bloc plein |
| Végétation et rochers du relief | Contour arrondi ; les buissons gênent la vue sans la couper |
| Objet du catalogue | Géométrie de l'asset, tournée et placée |
| Objet `door` | Porte liée à l'objet, dans l'axe du mur voisin |
| Asset avec `light` | Lumière liée à l'objet |
| Biome ou recette (« la nuit », « crypte ») | Ambiance proposée, modifiable |

Le rendu natif reste **Nordic Autumn, lavis et aquarelle**, sans sélecteur de style. L'éclairage est un voile posé au-dessus de la peinture : pas de halo photoréaliste, teintes prises dans la palette de la charte.

**Liberté de déplacement.** Aujourd'hui, un pion n'est arrêté que par le bord de la carte, un autre pion ou un gouffre profond. Cela ne change pas. Avec `hint`, le tracé du déplacement signale « traverse un mur » et le MJ tranche. `block` n'existe que si le MJ le choisit pour une carte.

## 9. Vision, lumière et secrets

Point le plus sensible, car la recette de WEB-005 interdit toute fuite.

- **`mpView` recopie tous les champs de la carte** (`...st`) avant d'en filtrer quelques-uns. Un champ `geo` ajouté sans précaution partirait donc chez les joueurs, portes secrètes comprises. **La toute première PR doit le retirer**, avec un test.
- **L'hôte calcule la vue**, les joueurs ne reçoivent que le résultat. Le plus simple est de réutiliser le brouillard existant, qui cache déjà pions, objets et relief à la source : les cases vues par les héros se révèlent.
- **Limite connue** : l'image d'une battlemap importée part entière chez les joueurs, brouillard ou non. La vision automatique ne corrige pas cela.
- La révélation automatique du brouillard attend la réponse de Fred depuis le 6 décembre (WEB-008). L'**aperçu** pour le MJ, lui, n'en dépend pas.

## 10. Lots, complexité et ordre

Tailles relatives : **S** = une petite PR ; **M** = une PR normale ; **L** = deux ou trois PR ; **XL** = un chantier à découper.

| Lot | Contenu | Priorité de Fred | Taille | Risque principal |
|---|---|---|---|---|
| **A. Socle** | Modules purs `geometry.js` (déduction, visibilité) et `uvtt.js` (lecture, écriture) avec tests ; `geo` dans l'état, l'annulation et le fichier de carte ; retrait dans `mpView` | 1 et 2 | M | Faible : rien de visible |
| **B. Import et export UVTT** | Trois extensions, original conservé, décalage de grille, choix pour les objets, bilan d'import, export à résolution fixe avec liste des pertes | 1 | L | Diversité des vrais fichiers ; taille des images |
| **C. Éditeur** | Murs, portes, lumières : dessiner, sélectionner, **déplacer** (élément ou point), supprimer ; aimantation ; aperçu depuis un héros ; dans le mode Édition existant | 3 | L | Ergonomie tactile ; ne pas alourdir la barre d'outils |
| **D. Générateur** | Géométrie des assets et du relief, portes et lumières liées, ambiance de la recette, bancs d'essai des 9 scènes | 2 | M | Assets et relief à harmoniser |
| **E. Vision en jeu** | Vue des héros calculée par l'hôte, lumières actives, brouillard révélé, portes qui ouvrent la vue | — (WEB-008) | L | Fuites, performance, choix de règle |
| **F. Bibliothèque et tokens** | Manifeste, images de ChatGPT, recherche, vignettes, variantes ; éditeur de tokens avec recette | 4 | L | Poids des images ; cohérence du style |
| **G. Sources documentaires** | Recherche dans les PDF, puis OCR local | 5 | XL | Bénéfice à confirmer ; lourd sur téléphone |

**Ordre proposé** : A → B → C → D, puis E après l'accord de Fred. F suit l'arrivée de la bibliothèque et l'étape 8 de WEB-027. G reste une idée tant que l'encyclopédie n'est pas en ligne.

**Place par rapport aux chantiers en cours.** Rien n'est interrompu. A n'ajoute que des modules purs, conformes aux règles de WEB-027. C attend de préférence la fin de la refonte des outils de la Scène (WEB-028), pour ne pas dessiner deux fois la barre d'outils.

**Coût : zéro service payant.** Tout s'exécute dans le navigateur. Attention à deux limites actuelles : le fichier de carte est refusé au-delà de 12 Mo, alors qu'un UVTT est gonflé d'un tiers par le base64 ; et l'image de jeu est plafonnée à 4 millions de caractères pour l'envoi aux joueurs. L'original ne part donc jamais sur le réseau.

### Consigne à donner à ChatGPT pour la bibliothèque

Pour que les images soient utilisables sans reprise (propositions, à ajuster) :

- PNG transparent, vue de dessus stricte, sans sol ni grille peints dedans ;
- 256 px par case, dimensions en nombre entier de cases, marge transparente comprise ;
- lumière venant du même côté partout, ombre courte ; pas de halo autour des feux (le site le pose) ;
- un fichier par variante et par état : `famille_nom_etat_variante.png`, par exemple `arch_porte-bois_ouverte_01.png` ;
- une ligne de description par asset : nom FR et EN, largeur × hauteur en cases, bloque la vue, bloque le passage, couvert, lumière.

## 11. Choix qui reviennent à Fred

1. **Ouvrir le chantier** WEB-029 avec les lots A à D dans cet ordre, ou le garder en réserve.
2. **Avant le lot E** : la vision des héros révèle-t-elle le brouillard toute seule, ou le MJ garde-t-il la main case par case ?
3. **Avant le lot B** : fournir si possible un vrai fichier Dungeondraft et un DungeonFog, pour les tests.

## 12. Recette proposée

- Importer un `.uvtt`, `.dd2vtt` ou `.df2vtt` puis le réexporter garde l'image, la grille, les murs, les portes, les lumières et l'ambiance (écart sous un centième de case).
- Une image dont la grille ne commence pas au bord ressort alignée dans un autre logiciel.
- L'image d'origine reste identique à l'octet près.
- Une carte générée possède ses murs, portes et lumières sans aucun geste du MJ.
- Aucun mur, aucune porte secrète et aucune lumière cachée ne figure dans ce que reçoit un joueur.
- Aucun déplacement n'est refusé tant que le MJ ne l'a pas choisi.
- Une carte enregistrée avant ce chantier s'ouvre sans différence.

## Sources

- Grimoire : <https://github.com/hunter-read/grimoire>, <https://docs.grimoirecodex.org/guide/vtt-editor>
- Référence Universal VTT (Arkenforge) : <https://arkenforge.com/universal-vtt-files/>
- Roll20, prise en charge de l'UVTT : <https://help.roll20.net/hc/en-us/articles/41643201127831-Universal-Virtual-Tabletop-UVTT-Support>, <https://wiki.roll20.net/Uvtt>
- Foundry, module `dd-import` (MIT) : <https://github.com/moo-man/FVTT-DD-Import>
- GNU GPL v3 : fichier `LICENSE` du dépôt Grimoire
