# Refonte UX/UI « Nordic Autumn » — Lot 0 : audit et fondations

17 décembre 2026. Chantier **WEB-027**, demandé par Fred le 17 décembre (brief « Refonte UX/UI et Design System V1 », gardé dans son Drive privé avec les décisions).
Ce document dit ce qui existe, ce qui manque, ce qui est incohérent et dans quel ordre avancer. Il ne change rien au site.

## 1. Point de restauration

- **Code** : `main` = `4c90080` (PR 90, site v0.90). Tout le chantier se fait sur des branches et des PR ; `main` ne bouge qu'avec le feu vert de Fred.
- **Étiquette** à poser (le cloud n'a pas le droit de pousser d'étiquette) : `git tag -a avant-refonte-nordic-2026-12-17 4c90080 -m "Avant la refonte Nordic Autumn" && git push origin refs/tags/avant-refonte-nordic-2026-12-17`. Revenir en arrière : `git revert` des PR de la refonte, ou repartir de l'étiquette.
- **Données** : le Lot 0 ne touche ni au stockage du navigateur ni à Supabase. Avant de mettre en ligne un lot qui change une clé `luparis-*` ou une table, faire une sauvegarde complète (Options › Sauvegarde, qui emporte aussi les images d'IndexedDB) ; toute migration sera additive et non destructive.
- **Tests de référence sur `4c90080`** : `tests/smoke.py` → « All checks passed. », **691 OK**, 0 échec.

## 2. Sources relues

`AGENTS.md`, `ROADMAP.md`, `docs/*.md`, `css/luparis.css`, `index.html`, `src/js/*` ; charte de Fred dans son Drive (CHARTE-ACTUELLE, NORDIC-AUTUMN.tokens.json, index des références) ; mémoire du projet. Le lien ChatGPT du brief n'est pas lisible depuis le cloud (page sans contenu) : la charte du Drive en tient lieu.

## 3. Inventaire : le brief face à l'existant

| § du brief | Existe | Où | Écart principal |
|---|---|---|---|
| 4–5 Palette, typo | Non | `css/luparis.css` (7 variables, `light-dark`) | Vert olive `#6b7a3c` comme accent, Alegreya Sans + IM Fell English, pas de Lato ; Cinzel 600 au lieu de Cinzel Medium |
| 6 Design System | Partiel | classes `.grp`, `.card`, `.hc`, `.wswitch`, `details.help` | Pas de bibliothèque de composants ; chaque module refait ses boutons |
| 7 Navigation | Oui, autre forme | `header.rail` (bandeau en haut par défaut, rail à gauche en option), runes SVG | 4 onglets (Monde, Personnage, Compendium, Options) au lieu de 6 ; recherche Ctrl+K existe |
| 8 Atlas | Partiel | `45-world.js`, `45a-atlas.js`, `57e-world-scene.js` | Cadre crème épais autour de la carte ; panneaux sous la carte, pas de panneau latéral escamotable ; pas de fil d'Ariane ; calques en dur ; une seule carte du monde |
| 9 Espace Jeu | Partiel, éclaté | Scène (`#carte`), Personnage › En jeu (`57-layout.js`), HUD (`57m-hud.js`) | Le jeu est réparti entre deux onglets ; la battlemap n'est pas un module |
| 9 Moteur de disposition | **Trois moteurs** | `57-layout.js` (grille 12 colonnes, presets), `57j-square-grids.js` (panneaux de Scène et Monde), `57m-hud.js` (modules flottants) | À unifier ; seul le premier a des presets, seul le premier est synchronisé en ligne |
| 10 Presets A–F | Partiel | Table, Combat, Exploration | Manquent Combat intégré, deux écrans, immersif, Combat MJ |
| 11 Initiative | Oui | frise sous la carte, MJ seul aux commandes | Pas encore un module ; pas de portraits |
| 12 Matrice, favoris | Oui | `pfSheet`, `42-play-cards.js` (favoris = rejeu des boutons de la fiche, pas de copie) | Favoris seulement dans ce navigateur (`luparis-favs`) |
| 13 Fiche complète | Oui | `35-character.js` (fiche v2) | Formulaires empilés ; consultation et édition mêlées |
| 14 Encyclopédie | Partiel | Compendium (Règles, Bestiaire) ; Wiki (`39-journal.js`) liens `[[ ]]`, rétroliens | Pas de 3 zones, pas d'aperçu au survol, pas de graphe, pas de niveaux public / groupe / MJ |
| 15 Bestiaire | Oui | `25-bestiary.js` (v2) | Liste et détail à réorganiser ; ne pas toucher aux valeurs |
| 16 Journal | Oui (= Wiki) | table `journal` (historique, corbeille, révisions) | Accès direct dans la navigation à créer |
| 17 Studio | Partiel, deux choses | Studio du Compendium (`50b-studio-markdown.js`, Fred seul) ; Studio MJ dans le journal de campagne (`64-gm-studio.js`) ; bascule « Jeu/Studio » (WEB-016) | Pas d'espace Studio unique à navigation latérale |
| 18 Préparation | Partiel | Mes cartes, cartes liées aux lieux, Coulisse | Pas de scène préparée complète (PNJ, loot, notes) épinglée à un lieu |
| 19 Battlemaps | Oui | lavis natif (`11-watercolor.js`), import rapide, brouillard manuel | Rien à changer dans ce chantier |
| 20 Paramètres | Partiel | Options (langue, unités, thème, onglets, HUD, multijoueur, comptes) | Pas de catégories ; pas d'échelle, densité, opacité |
| 21 Persistance | Partiel | `profiles.prefs` (Supabase) synchronise langue, rail, grille En jeu | Favoris, HUD, grilles de Scène et Monde restent locaux |
| 22 Accessibilité | Partiel | `:focus-visible`, `prefers-reduced-motion` (2 règles), raccourcis | États désactivés et contrastes à vérifier sur la nouvelle palette ; nombreux emoji comme icônes |

## 4. Composants réutilisables

- **Moteur de grille** de `57-layout.js` : presets, disposition par rôle et par preset, sauvegarde automatique, prévisualisation des déplacements, Échap annule, synchronisation en ligne. C'est la meilleure base pour le moteur commun du Lot 3.
- **sqGrid** (`57j-square-grids.js`) : même logique de carrés, plus simple ; à fondre dans le moteur commun.
- **HUD** (`57m-hud.js`) : mode édition à la WoW, réglages par module ; ses idées (édition explicite, ⟲ par module) rejoignent le moteur commun.
- **Cartes `.hc`** (famille, titre, contenu, boutons) : base du composant Panel / ModuleHeader.
- **Bascules `.wswitch` / `.fswitch` / `.cswitch`** : un seul composant SegmentedControl.
- **Wiki** : Markdown sûr (`wkMd`), liens et rétroliens, historique et corbeille en base : socle du Journal et de l'Encyclopédie.
- **Recherche universelle** (Ctrl+K), **i18n** (`L2`, `t`), **hooks** (`wrap` / `hooked`) : à garder tels quels.

## 5. Incohérences graphiques mesurées

- **93 couleurs hexadécimales** différentes dans la CSS (et 29 `rgba`), aucune ne vient de la charte ; seules 7 variables. Le JS en contient d'autres, surtout dans le dessin de la carte (`10-render.js`, `11-watercolor.js`) : celles-là restent, les cartes gardent leur palette.
- **15 rayons d'angle** différents (de 3 à 999 px) ; la charte veut des angles droits pour les composants fonctionnels.
- **28 `box-shadow`, 13 dégradés** : à retirer des composants (pas de halo, pas de relief).
- **22 tailles de texte** (11 à 24 px, avec des demi-pixels) ; boutons de 40 px de haut.
- **Polices** : Alegreya Sans, IM Fell English (2 styles), Cinzel 600 ; Lato absente.
- **Thème clair parchemin** (`light-dark()` partout) : à retirer (décision de Fred du 16 décembre).
- **Icônes** : une vingtaine d'emoji (👁 ✏ 🎲 🗑 🌫 ⚔ 🔍…) à côté des runes SVG ; à remplacer par un jeu d'icônes monochromes (la planche `icons.svg` du kit de Fred est une source possible, licence à vérifier).
- **Cadre crème** autour de la carte du monde (`.wframe`) ; panneaux sous la carte qui poussent la page.
- La couleur fonctionnelle et la décoration se confondent : l'accent olive sert aussi à « appuyé », « sélectionné », barres de PV des monstres.

## 6. Dette technique utile à ce chantier

- Une feuille de style unique de 107 Ko, lignes très longues, sélecteurs liés à des id : la découper en couches (`tokens`, `base`, `components`, puis une par espace) facilite chaque lot.
- Styles écrits depuis le JS (`.style.` dans `57-layout.js`, `45-world.js`, `57m-hud.js`, `57j-square-grids.js`) : seulement positions et tailles, à garder ; pas de couleurs à déplacer.
- Trois moteurs de disposition et trois clés de stockage ; un seul synchronisé en ligne.
- `ISO()` et ses branches mortes (vue isométrique retirée) ; classes `c4` / `rh` à vérifier (déjà notées dans la dette).

## 7. Ce que le brief change dans les décisions déjà inscrites

Le brief de Fred est la décision la plus récente ; ces points de `AGENTS.md` seront réécrits au lot qui les touche, pas avant :

1. **Onglet Jeu** : `AGENTS.md` et la recette WEB-006 disent « pas de retour à l'onglet Jeu » (Fred, 5 décembre). Le brief demande un espace Jeu distinct de la fiche. Lecture retenue : le nouvel espace Jeu réunit la Scène et « En jeu » sur un seul moteur ; la fiche complète reste dans Personnage. Pas de fenêtre ouverte par le site (le bouton « Ouvrir la vue Carte » ouvre un onglet sur demande).
2. **Journal** : le Wiki des joueurs (dans Monde depuis le 12 décembre) devient l'espace Journal, avec accès direct.
3. **Compendium → Encyclopédie** (Règles, Bestiaire, puis lore avec niveaux public / groupe / MJ).
4. **Studio** : WEB-016 le réserve à Fred ; le brief dit « MJ uniquement ». À trancher par Fred : Studio pour tout MJ de campagne, avec la partie Administration réservée au propriétaire ?
5. **Nom « Jeu »** : la bascule WEB-016 s'appelle déjà « Jeu / Studio » ; elle sera renommée pour éviter la confusion.
6. **Runes des onglets** (Fred, 9 décembre) : de vraies runes du Futhark, donc compatibles avec « pas de fausses runes ». Elles restent, mais les contrôles ordinaires passent aux icônes fonctionnelles.
7. **Échelle des tailles** : la charte V1 (WoW) donne 13 px / 28–32 px ; le brief web donne 14–16 px / 32–36 px. Le brief, propre au site, est retenu.

## 8. Plan des lots (une PR par lot ou demi-lot, rien en ligne sans le go de Fred)

- **Lot 1 — Design System** : fichier de jetons (`css/tokens.css`) avec les 14 couleurs exactes, les couleurs fonctionnelles séparées (PV, Mana, Souffle, conditions : proposition à valider), Lato + Cinzel Medium, échelle d'espacement 4–32, rayons 0 ; anciennes variables branchées sur les jetons pour ne rien casser ; retrait du thème clair ; composants de base (Button, IconButton, Input, Select, Toggle, SegmentedControl, Panel, ModuleHeader, Tooltip) appliqués aux écrans existants sans changer leur structure. Page de démonstration des composants (`?ds=1`).
- **Lot 2 — Structure** : navigation Monde · Jeu · Personnage · Encyclopédie · Journal · Studio (MJ), recherche, profil, campagne active, paramètres, état de synchro ; retour à la dernière activité.
- **Lot 3 — Espace Jeu** : moteur de disposition commun (né de `57-layout.js`), battlemap en module facultatif, mode édition verrouillable, presets A à F, vue Carte dédiée qui suit la scène active, initiative en module, favoris synchronisés.
- **Lot 4 — Fiche** : modes consultation / édition, en-tête d'identité, sections compactes.
- **Lot 5 — Monde** : carte plein cadre, panneau latéral escamotable, fil d'Ariane, calques ; modèle de données prêt pour plusieurs cartes et versions.
- **Lot 6 — Encyclopédie et Journal** ; **Lot 7 — Studio** ; **Lot 8 — Finitions**.
- Les fonctionnalités nouvelles non indispensables (graphe global, ATLAS, éclairage dynamique…) vont dans la roadmap, pas dans la refonte.

## 9. À valider par Fred

- Le point 4 (Studio : MJ de campagne ou Fred seul).
- Les couleurs fonctionnelles proposées au Lot 1 (PV, Mana, Souffle, conditions, réussite des dés).
- Le logo : `Luparis Logo.png` du Drive (2025) ou un des SVG du kit d'Ulf ; rien ne sera redessiné.
- Vérification en vrai, à chaque lot : 1920×1080, 2560×1440, portable, téléphone, avec et sans compte, vrai PeerJS.
