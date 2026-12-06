# Générateur de battlemaps — plan de la phase 2 (WEB-024)

6 décembre 2026, lancée par Fred (« passe en phase 2 »). Spécification : `docs/battlemaps-vision.md` §10 ; phase 1 : `docs/battlemaps-phase1.md` (fusionnée le 6 décembre, PR 27 à 31).

Même méthode : une PR par chantier, fusion avec l'accord de Fred, aucun service payant, rien du canon.

| PR | Chantier | Contenu |
|---|---|---|
| A | Rendu plus proche de la référence | Taches de couleur (ocre, vert profond, papier réservé) sur les lavis de terrain, pointillés d'encre au pied des murs et des rochers, herbes plus nombreuses, grille plus lisible, murs en pierres sèches irrégulières, conifères en couronne ombrée, arbres plus grands, piliers plus gros avec ombre portée, halo du feu de camp, terre battue des ruines au centre et dans les passages (herbe dans les coins). |
| B | Paramètres avancés et contexte | Volet « Avancé » facultatif dans le générateur (taille, biome, type de lieu, végétation, eau et son côté, relief, accès, couverts, éléments obligatoires et exclus) qui complète la phrase ; aucun sélecteur de style. Génération depuis un lieu épinglé de la carte du monde : biome et description du lieu repris automatiquement. |
| C | Corriger sans tout régénérer | La recette est gardée avec la carte ; une phrase de correction (« ajoute un pont », « retire les arbres au centre », « des ruines au nord-est ») modifie seulement ce qu'elle nomme. Régénération d'une zone choisie, éléments verrouillés épargnés. |
| D | Bibliothèque et connaissances | Assets v2 (arches, murs effondrés, cascade, gué, cercle rituel, runes, portail, tables de taverne, établi, sacs, lit de camp, chaînes, grilles) et règles de composition données à l'IA (circulation, couverts, cohérence des accès), toujours filtrées par biome. |

Critère : les 9 scènes de référence (`tools/battlemap_refs.py`) se rapprochent de l'image de référence à chaque PR, sans perte de jouabilité ni de performance.

## Avancement

- A : PR 32 (rendu plus riche).
- B : volet « Avancé » (`mgAdvApply`) et carte d'un lieu épinglé (`mgFromPin`, `mgPinCommit`). La taille reste sous l'aperçu. Les champs remplis l'emportent sur la phrase et redessinent l'aperçu aussitôt, avec la même graine, sans redemander à l'IA.
- C : « Corriger la carte actuelle » (`mgFix`) et « Régénérer cette zone » (`mgZoneAgain`), recette gardée par carte (`luparis-mg-recipes`), verrou d'objet `o.lk`.
- Proposé à Fred après C (générations encore approximatives) : meilleure de plusieurs graines avec score de fidélité et liste de ce qui n'est pas compris, puis blueprint v2 (l'IA place sur un quadrillage grossier et trace eau et chemins).
