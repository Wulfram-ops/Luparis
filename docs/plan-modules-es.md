# WEB-014 : plan des modules ES (version résumée)

Contrainte de départ : `tools/build_site.py` enferme tous les fichiers après `00-prelude.js` dans un seul bloc `{ … }`. Un module natif ne voit donc rien de ce bloc ; il ne peut utiliser que ce qu'il importe.

**Étape 1 — fait (4 déc. 2026)** : `app.js` est généré en mode strict (`"use strict";` ajouté par `build_site.py` après le commentaire d'en-tête). Seuls les tests dépendaient de l'ancien comportement : `out` non déclaré dans l'aide `xplog`, et `chPost` appelé hors de `DBG` (en mode strict, une fonction déclarée dans le bloc n'est plus une globale de `window`).

**Étape 2 — fait (4 déc. 2026)** : `index.html` charge `app.js` en `type="module"` : `stamp_index` (`tools/build_site.py`) réécrit toute la balise, avec l'empreinte `?v=`. Aucune correction du site ni des tests n'a été nécessaire ; `DBG` reste accessible par `window.DBG`.

**Étape 3** : premier module feuille, `30-talents-data.js` (données pures). `build_site.py` l'exclut de la concaténation et ajoute en tête de `app.js` : `import { TAL } from './src/js/30-talents-data.js?v=<empreinte>'` (empreinte calculée comme celle de `app.js`, pour que GitHub Pages ne serve jamais un module périmé).

Règles :
- Un module n'utilise que ce qu'il importe.
- Une fonction réécrite par un autre fichier (`f = wrapper(f)`) ne sort pas en module tant que le wrapper n'est pas déplacé.
- Le multijoueur est en dernier.
