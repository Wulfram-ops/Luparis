# WEB-014 : plan des modules ES (version résumée)

Contrainte de départ : `tools/build_site.py` enferme tous les fichiers après `00-prelude.js` dans un seul bloc `{ … }`. Un module natif ne voit donc rien de ce bloc ; il ne peut utiliser que ce qu'il importe.

**Étape 1 — fait (4 déc. 2026)** : `app.js` est généré en mode strict (`"use strict";` ajouté par `build_site.py` après le commentaire d'en-tête). Seuls les tests dépendaient de l'ancien comportement : `out` non déclaré dans l'aide `xplog`, et `chPost` appelé hors de `DBG` (en mode strict, une fonction déclarée dans le bloc n'est plus une globale de `window`).

**Étape 2 — fait (4 déc. 2026)** : `index.html` charge `app.js` en `type="module"` : `stamp_index` (`tools/build_site.py`) réécrit toute la balise, avec l'empreinte `?v=`. Aucune correction du site ni des tests n'a été nécessaire ; `DBG` reste accessible par `window.DBG`.

**Étape 3 — fait (4 déc. 2026)** : `30-talents-data.js` est le premier module feuille. `tools/talents.py` génère `export const TAL=…,TALG=…,STANCES=…,SFC=…,PATR=…;` ; `tools/build_ai.py` accepte `export const TAL=` ; `tools/build_site.py` exclut le fichier de la concaténation et écrit en tête de `app.js` (après `"use strict";`, avant `00-prelude.js`) :
`import { TAL, TALG, STANCES, SFC, PATR } from './src/js/30-talents-data.js?v=<empreinte>';`
où `<empreinte>` = hash court du contenu du module. Le second `build_site.py` ne change rien (`git status` identique), `--check` reste vert, `node --check app.js` passe, smoke test = **All checks passed.** (254 OK).

**Pause (4 → 11 déc. 2026, choix de Fred)** pendant les tests de jeu. Reprise le 11 déc. à la demande de Fred.

**Lot 1 — fait (11 déc. 2026)** : la mécanique générale et trois modules feuilles.
- Tout fichier de `src/js/modules/` est un module. `tools/build_site.py` lit ce qu'il exporte et écrit `import { … } from './src/js/modules/x.js';` en tête de `app.js` : le reste du site appelle ces noms comme avant.
- Les versions anti-cache passent par une **import map** dans `index.html` (`"./src/js/modules/x.js": "./src/js/modules/x.js?v=<empreinte>"`). Ainsi `app.js` et les modules qui s'importent entre eux demandent tous la même adresse : une seule copie de chaque module, rechargée quand il change. `30-talents-data.js` passe aussi par elle.
- Garde-fou `tools/js_modules.py`, lancé par `build_site.py` (donc aussi par la CI avec `--check`) : refuse un module qui utilise un nom du bloc sans l'importer, un module qui exporte un nom que le bloc déclare encore, et toute réaffectation dans le bloc d'un nom venu d'un module (un import est en lecture seule). Lecture légère du code (commentaires et chaînes retirés), pas un vrai analyseur : une fausse alerte se règle en renommant la variable locale.
- Modules : `storage.js` (`lsGet`, `lsSet`, `TABLE_DISPLAY`, `LS_SCHEMA`, migration du stockage), `dom.js` (`$`, `esc`), `random.js` (`rnd`, `mulberry`, `seedOf`). Smoke test : 622 OK comme `main`, `session_reelle.py` 22 OK.

**Lot 2 — fait (11 déc. 2026)** : les données pures de la carte.
- `map-catalogue.js` : ce qui peut se trouver sur une carte, objets (`OBJT`, `OBJ_WC`), catalogue WEB-024 (`ASSETS`, `ASSET_FAM`, `assetFind`, `assetBrief` ; l'ancien `12-assets.js` a disparu) et dangers (`ENVT`).
- `map-presets.js` : les modèles de cartes (`MAP_PRESETS`).
- `mapgen-words.js` : le vocabulaire du générateur (`MG_WORDS`, directions, nombres, zones, corrections…), qui importe `OBJT` et `ENVT` du catalogue : premier module qui en importe un autre.
- Garde-fou renforcé : un module doit aussi importer ce qui vient d'un autre module ; les `${…}` des gabarits sont bien lus comme du code.

**Lot 3 — fait (11 déc. 2026)** : la langue.
- `i18n.js` : `lang` et `unit` (lus en direct partout), `L2`, `t` et sa table `T`, `tr`, `LI`, `num`, `TY`, `tyName`. Seuls `langSet()` et `unitSet()` les changent (Options, préférences en ligne) ; les tests passent par `langSet('fr')`.
- Garde-fou : une variable locale du même nom qu'un import (`t`, `T`…) n'est plus prise pour une réaffectation. Vérification complémentaire faite avec une vraie analyse de portée (eslint-scope) : aucune écriture du bloc sur un nom importé.

**Lot 4, partie 1 — fait (12 déc. 2026)** : la carte à l'écran.
- `map-state.js` : `N`, `H`, `F`, `scene`, `bio`, `rot`, `tokens`, `MARKS`, `OBJS`, `TPLS`, `ENV`, `INI`, `MIMG`, `FOG`, `CTX`, `CTXN`. Tout le site les lit comme avant ; seul `mapSet({ nom: valeur, … })` leur donne une nouvelle valeur (144 affectations dans 12 fichiers, réécrites par script avec une vraie analyse de portée, en regroupant les affectations voisines seulement quand l'ordre ne compte pas). Modifier l'intérieur (`tokens.push`, `H[x][y] = 2`) ne demande rien.
- Même principe que la langue : des liaisons vivantes plutôt qu'un gros objet, pour ne pas réécrire les milliers de lectures.
- Les tests changent la carte avec `mapSet` (9 endroits de `tests/smoke.py`), aucune vérification retirée.

**Lot 4, partie 2 — fait (12 déc. 2026)** : ce que la personne fait sur la carte.
- `ui-state.js` : `tool`, `placing`, `selTok`, `selMark`, `meas`, `drag`, `painting`, `hover`, `lastPainted`, `TPLA`, `tplSel`, `HOLD`, `INK`, `inkLive`, `FOGPV`, `FOGC`, plus les constantes des gabarits `TPLK` et `TPLC` (avant : `null` puis remplies au chargement). Seul `uiSet({ … })` les change (65 affectations dans 11 fichiers, même script que la partie 1).
- Les tests passent par `uiSet` (19 endroits de `tests/smoke.py`), aucune vérification retirée.

**Lot 4, partie 3 — fait (12 déc. 2026)** : la table.
- `table-state.js` : `MP` (la partie multijoueur), `INIP` (initiatives lancées depuis les fiches), `FOLD` et `foldSave` (volets repliés). Ces objets ne sont jamais remplacés, seulement modifiés de l'intérieur : pas besoin de fonction `…Set`.
- `00-prelude.js` est désormais vide : tout ce qu'il contenait vit dans des modules.

**Lot 5, partie 1 — fait (12 déc. 2026)** : les « enveloppes » hors multijoueur.
- `hooks.js` : `wrap(nom, (next, ...args) => …)` ajoute une enveloppe, `hooked(nom, base, this, args)` l'appelle. Les enveloppes s'emboîtent dans l'ordre où elles sont ajoutées (la dernière à l'extérieur), exactement comme les anciennes réaffectations `f = wrapper(f)`.
- 18 fonctions passent par là : `cloudSet`, `ctxBar`, `openMem`, `openTown`, `leaveTown`, `saveCNow`, `saveC`, `renderSheet`, `pushRoll`, `campLoad`, `renderIni`, `renderHand`, `renderTok`, `applyLang`, `sceneApply`, `journalView`, `journalSetCampaign`, `journalBusy`. Chacune garde son nom (`function f(...args) { return hooked('f', fBase, this, args); }`) et son corps d'origine s'appelle `fBase`. 37 enveloppes dans 13 fichiers réécrites en `wrap('f', …)` ; plus aucun fichier ne réaffecte la fonction d'un autre.
- `ccSaveRaw` (l'enregistrement local sans l'envoi au nuage) devient `saveCNowBase` (tests compris).
- Une fonction passée par référence avant ses enveloppes (`addEventListener('change', renderSheet)`) reçoit désormais toutes ses enveloppes : seul cas, le changement de famille d'arme redessine aussi la campagne de la fiche.

**Lot 5, partie 2 — fait (12 déc. 2026)** : les enveloppes du multijoueur.
- 8 fonctions de plus passent par `hooked` : `snMd`, `mpState`, `mpSendRev`, `mpHostMsg`, `mpClientMsg`, `mpStop`, `mpHost`, `mpRender` ; leurs 14 enveloppes (image de la carte, objets, groupe, discussion, parties en direct) sont en `wrap`. Plus aucun fichier du site ne réaffecte la fonction d'un autre.
- Les tests peuvent encore remplacer `mpClientMsg` / `mpHostMsg` par un espion (via `DBG`) : l'espion garde l'original, enveloppes comprises.

## Suite prévue (une PR par lot, comportement visible inchangé, tests verts à chaque fois)

Carte des dépendances du 11 déc. : presque chaque fichier utilise des noms de 5 à 15 autres fichiers, et l'état partagé de `05-state.js` (`tokens`, `H`, `F`, `N`, `INI`…) est réécrit depuis une dizaine de fichiers. On ne peut donc pas sortir les fichiers entiers tout de suite : on monte par couches, du bas vers le haut.

1. **Lot 4, fin** : les fiches (`C`, `CH`), après leur passage aux règles v2.
2. **Lots 6 et suivants — les fichiers entiers**, des feuilles vers le centre : Compendium et règles, monde, scène, fiche ; **le multijoueur en dernier**.

Règles :
- Un module n'utilise que ce qu'il importe.
- Une fonction enveloppée par un autre fichier passe par `wrap`/`hooked` ; elle ne sort en module qu'avec `hooks.js` importé des deux côtés.
- Le multijoueur est en dernier.
- Copie de relecture (artifact) : à chaque republication, copier aussi `src/js/modules/` et garder l'import map de `index.html` (ou retirer ses `?v=`).

**WEB-027, étape 1 (22 déc. 2026)** : `ids.js` (`newId`, `isUuid`, `idOk`), `domain-map.js` (`stateGrid`, `stateOk`, `mimgValid`, `propR`, `propsValid`) et `domain-bestiary.js` (`bestiaryClean`) : fonctions pures déplacées telles quelles (seule différence : les identifiants d'images acceptent aussi un UUID), réutilisables plus tard par le serveur. Voir `docs/architecture-mcp.md`.
