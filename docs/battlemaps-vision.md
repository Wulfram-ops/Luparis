# Luparis — Vision et évolution du générateur de battlemaps

**Date :** 6 décembre 2026
**Auteur :** Fred (propriétaire et MJ), spécification remise à Claude
**Importance :** fonctionnalité majeure et prioritaire du Studio (chantier WEB-024 de `ROADMAP.md`).

> Texte de Fred, conservé tel quel. L'audit de l'existant et le plan de la phase 1 sont dans `docs/battlemaps-phase1.md`.

## 1. Objectif et décisions validées

Le générateur de battlemaps doit devenir l'un des outils les plus puissants de Luparis. Il représente potentiellement le plus important gain de temps pour le MJ, aussi bien pendant la préparation des sessions que lors de l'improvisation.

### Direction artistique obligatoire

Le **lavis et aquarelle** constitue l'identité graphique native des battlemaps générées par Luparis.

- Ce n'est pas un preset graphique.
- Ce n'est pas une option dans un menu déroulant.
- Ce n'est pas un style parmi plusieurs.
- Toutes les battlemaps générées par Luparis doivent adopter cette direction artistique, indépendamment du biome, du lieu ou de l'ambiance.

Les cartes importées depuis des sources externes peuvent néanmoins conserver leur propre style.

L'image de référence fournie par le MJ doit servir de cible qualitative.

### Ambition à long terme

Le MJ souhaite pouvoir créer ses battlemaps de A à Z directement sur Luparis, sans dépendre systématiquement d'outils externes comme Dungeon Alchemist.

Le générateur doit progressivement être capable de produire des scènes complètes, incluant :

- Le rendu artistique.
- La grille tactique.
- Les terrains et obstacles.
- Les murs et portes.
- Les éléments interactifs.
- Le brouillard de guerre.
- La vision des personnages.
- L'éclairage dynamique.
- L'exploration et la révélation progressive.

Le brouillard manuel reste la priorité immédiate concernant la gestion de la visibilité.

## 2. Cahier des charges artistique

### Style : Luparis Ink Wash & Watercolor

Le rendu doit évoquer une carte de jeu de rôle dessinée à la main, mêlant encre, lavis et aquarelle sur papier.

| Élément | Direction artistique |
|---|---|
| Perspective | Vue orthographique de dessus |
| Contours | Encre noire, traits fins et légèrement irréguliers |
| Couleurs | Aquarelle naturelle, douce et nuancée |
| Texture | Papier légèrement granuleux |
| Ombres | Lavis, hachures et variations d'encre |
| Végétation | Organique, illustrée et lisible |
| Architecture | Pierres et structures dessinées à la main |
| Eau | Aquarelle bleue, contours organiques |
| Sols | Pigments irréguliers, variations naturelles |
| Grille | Discrète, lisible et indépendante du rendu |
| Composition | Priorité à la jouabilité sans sacrifier l'esthétique |

### Éléments à éviter

- Rendu 3D ou isométrique.
- Photoréalisme.
- Textures numériques trop propres ou répétitives.
- Couleurs excessivement saturées.
- Aspect pixel art.
- Objets disproportionnés.
- Accumulation excessive de détails nuisant à la lisibilité.
- Rendu ressemblant à un assemblage de formes géométriques basiques.
- Bordures décoratives, titres et légendes intégrés à l'image jouable.

La direction artistique doit être intégrée au moteur de rendu, et non uniquement à un prompt envoyé au modèle.

Le résultat final doit ressembler à une illustration cohérente, même lorsqu'il est composé à partir d'assets individuels.

## 3. Architecture de génération proposée

### Principe fondamental

Séparer la logique spatiale de la représentation graphique.

L'IA doit agir comme un concepteur de scènes, tandis que le moteur de Luparis assure leur construction, leur rendu et leur jouabilité.

```text
Description du MJ
        |
        v
Analyse de l'intention par l'IA
        |
        v
Blueprint structuré de la scène
        |
        v
Validation de la cohérence spatiale
        |
        v
Composition procédurale + assets
        |
        v
Rendu natif lavis et aquarelle
        |
        v
Édition et corrections par le MJ
        |
        v
Battlemap jouable et sauvegardée
```

### Responsabilités de l'IA

L'IA devrait pouvoir déterminer :

- La structure générale du lieu.
- Les dimensions pertinentes.
- La disposition des chemins.
- La répartition des terrains.
- Les éléments architecturaux.
- Les entrées et sorties.
- Les points d'intérêt.
- La distribution de la végétation.
- Les obstacles et couverts.
- Les positions tactiquement intéressantes.
- Les éléments narratifs demandés.
- Les assets nécessaires à la composition.
- Les éventuelles sources de lumière.

L'IA ne devrait pas être obligée de déterminer manuellement chaque pixel ou chaque cellule de la carte. Elle peut déléguer les détails au moteur procédural.

### Responsabilités du moteur procédural

- Construire les géométries.
- Générer les variations naturelles.
- Placer les assets.
- Gérer leur orientation et leur échelle.
- Éviter les superpositions incohérentes.
- Générer les textures et transitions de terrain.
- Vérifier les accès et la navigabilité.
- Assurer la cohérence graphique.
- Produire les données techniques nécessaires au VTT.

Une IA spécialisée dans la génération d'images pourrait éventuellement compléter ce pipeline, notamment pour produire de nouveaux assets ou enrichir le rendu. Elle ne doit cependant pas être indispensable au fonctionnement du générateur.

## 4. Bibliothèque d'assets

Créer une bibliothèque d'assets native, exclusivement conçue pour la direction artistique lavis et aquarelle.

### Familles d'assets prioritaires

| Famille | Assets |
|---|---|
| Végétation | Arbres, buissons, racines, souches, fleurs, herbes |
| Géologie | Rochers, falaises, éboulis, formations rocheuses |
| Architecture | Murs, angles, portes, fenêtres, colonnes, escaliers |
| Ruines | Murs effondrés, gravats, piliers brisés, arches |
| Hydrologie | Rivières, berges, mares, cascades, marécages |
| Circulation | Chemins, routes, ponts, gués, pavés |
| Campements | Tentes, feux de camp, lits, sacs, caisses |
| Mobilier | Tables, chaises, bibliothèques, lits, établis |
| Interactions | Coffres, leviers, portes, pièges, autels |
| Donjons | Sarcophages, cellules, grilles, chaînes |
| Magie | Cristaux, runes, portails, cercles rituels |
| Combat | Barricades, fortifications, obstacles, couverts |
| Ambiance | Bougies, torches, braseros, lanternes |

### Variations visuelles

Chaque asset important devrait disposer de plusieurs variantes afin d'éviter l'impression de répétition.

Le moteur devrait également pouvoir appliquer des variations contrôlées :

- Rotation.
- Échelle.
- Teinte.
- Intensité du lavis.
- Opacité.
- Répartition.
- Irrégularités des contours.

Ces variations doivent rester cohérentes avec la direction artistique.

### Métadonnées des assets

Les assets ne doivent pas être uniquement des images. Ils doivent également disposer de propriétés exploitables par l'IA et le moteur.

Exemple conceptuel :

```json
{
  "id": "stone_ruin_wall_01",
  "category": "architecture",
  "tags": ["stone", "ruins", "wall", "cover"],
  "biomes": ["temperate", "forest", "mountain"],
  "footprint": {
    "width": 2,
    "height": 1
  },
  "rotation_allowed": true,
  "blocks_movement": true,
  "blocks_vision": true,
  "provides_cover": true,
  "interactive": false,
  "variants": 6
}
```

Ce schéma est illustratif et doit être adapté à l'architecture existante.

L'IA doit pouvoir rechercher les assets disponibles par catégorie, fonction, biome et caractéristiques tactiques, sans devoir recevoir l'intégralité de la bibliothèque dans son contexte.

## 5. Enrichissement des connaissances accessibles à l'IA

L'IA chargée de la génération doit disposer d'une véritable connaissance de la construction de battlemaps.

### Connaissances à fournir

- Catalogue des assets disponibles.
- Règles de composition spatiale.
- Règles de cohérence architecturale.
- Règles de génération des terrains.
- Caractéristiques des biomes.
- Principes de lisibilité tactique.
- Types de lieux et leurs caractéristiques.
- Règles de circulation.
- Principes de couverture et de lignes de vue.
- Contraintes du système de jeu de Luparis.
- Direction artistique obligatoire.
- Contexte géographique et culturel du lieu, lorsque disponible.

### Exemples de règles de composition

- Une rivière doit suivre un tracé naturel.
- Une route doit relier des destinations plausibles.
- Les bâtiments doivent disposer d'accès cohérents.
- Les portes doivent correspondre à des ouvertures dans les murs.
- Les arbres ne doivent pas bloquer arbitrairement toutes les voies de circulation.
- Un lieu habité doit contenir des éléments correspondant à sa fonction.
- Un champ de bataille doit offrir des possibilités tactiques intéressantes.
- Les zones dégagées et encombrées doivent être réparties intentionnellement.
- Les éléments demandés explicitement par le MJ doivent être présents.
- Une carte ne doit pas obligatoirement être conçue pour un combat : elle peut également servir à l'exploration ou au roleplay.

Ces règles sont des aides à la génération, pas des restrictions absolues. Le MJ doit pouvoir demander volontairement des exceptions.

## 6. Interface de génération

L'outil doit être puissant sans imposer une longue configuration à chaque génération.

### Mode rapide

Une description libre doit suffire pour générer une battlemap.

Exemple :

> Une ancienne ruine de pierre au milieu d'une forêt tempérée, traversée par un chemin. Un feu de camp occupe le centre, plusieurs piliers offrent du couvert et une rivière longe le sud-est. La carte doit permettre une embuscade.

L'IA déduit les paramètres secondaires et propose une scène cohérente.

### Paramètres avancés facultatifs

- Dimensions et échelle.
- Biome.
- Type de lieu.
- Ambiance.
- Densité de végétation.
- Densité architecturale.
- Relief.
- Présence d'eau.
- Nombre d'accès.
- Quantité de couverts.
- Espaces ouverts.
- Degré de symétrie.
- Éléments obligatoires.
- Éléments à exclure.
- Orientation tactique.
- Importance narrative.
- Conditions lumineuses, à terme.

Aucun sélecteur de style graphique : le lavis et aquarelle reste obligatoire.

### Contexte automatique

Lorsqu'une battlemap est générée depuis un lieu épinglé sur la carte du monde, le générateur devrait pouvoir récupérer automatiquement les informations pertinentes :

- Biome.
- Géographie.
- Culture locale.
- Architecture.
- Description du lieu.
- Éléments du lore.
- Notes du MJ.

Le but est d'éviter de répéter des informations déjà enregistrées dans Luparis.

## 7. Édition intelligente après génération

Il est essentiel de pouvoir corriger une carte sans devoir la régénérer entièrement.

### Édition manuelle

- Déplacer, ajouter ou supprimer des assets.
- Modifier les terrains.
- Tracer ou supprimer des murs.
- Ajouter des portes.
- Modifier les chemins.
- Ajouter des objets interactifs.
- Ajuster la grille.
- Placer des tokens.
- Ajouter du butin.
- Annuler et rétablir les modifications.

### Édition assistée par IA

Le MJ devrait idéalement pouvoir demander des modifications en langage naturel.

Exemples :

- « Ajoute un pont au-dessus de la rivière. »
- « Élargis le chemin principal. »
- « Retire les arbres au centre de la carte. »
- « Ajoute des ruines dans le coin nord-est. »
- « Transforme cette pièce en salle du trône. »
- « Agrandis la carte vers l'ouest. »
- « Ajoute davantage de couvert autour du boss. »

L'IA modifie uniquement les éléments concernés, en conservant le reste de la scène.

### Régénération partielle

Prévoir, à terme, la possibilité de sélectionner une zone et de la régénérer indépendamment.

Les éléments satisfaisants doivent pouvoir être verrouillés pour éviter leur modification accidentelle.

Prévoir également des seeds reproductibles et un historique des modifications lorsque cela est pertinent.

## 8. Couches techniques et éclairage dynamique

Le format interne d'une battlemap devrait anticiper les différentes couches nécessaires à son évolution.

| Couche | Fonction |
|---|---|
| Terrain | Nature et géométrie des surfaces |
| Décoration | Assets visuels |
| Architecture | Murs et structures |
| Grille | Mesures et coordonnées tactiques |
| Collision | Obstacles physiques |
| Vision | Éléments bloquant les lignes de vue |
| Lumière | Sources lumineuses et propriétés |
| Fog | Zones cachées ou révélées |
| Exploration | Mémoire des zones découvertes |
| Interactions | Portes, coffres et autres éléments |
| Tokens | Personnages et créatures |

La séparation de ces couches doit permettre de générer automatiquement les données techniques à partir de la structure de la scène.

Par exemple :

- Un mur de pierre peut bloquer la vision et le déplacement.
- Une porte peut modifier la visibilité selon son état.
- Un feu de camp peut produire une source lumineuse.
- Une colonne peut fournir du couvert.
- Une rivière peut constituer un terrain particulier.

Le moteur ne doit pas imposer automatiquement toutes les restrictions de déplacement : le MJ conserve son autorité narrative et les joueurs disposent de déplacements libres conformément aux décisions précédentes.

L'objectif final est que les battlemaps générées par IA puissent bénéficier nativement de l'éclairage dynamique et de l'exploration progressive, sans nécessiter un long travail manuel supplémentaire.

## 9. Intégration au Studio

Une battlemap générée doit pouvoir être directement :

- Utilisée pendant une session.
- Sauvegardée dans la bibliothèque du MJ.
- Épinglée à un lieu de la carte du monde.
- Associée à une scène.
- Complétée par des monstres préplacés.
- Associée à des PNJ.
- Complétée par des notes et une narration.
- Associée à des illustrations.
- Complétée par des inventaires et du butin.
- Réutilisée lorsque les joueurs reviennent dans ce lieu.

Il convient de distinguer la carte de référence de son état dans une campagne : un lieu revisité ne doit pas automatiquement retrouver ses monstres éliminés, ses coffres vidés ou ses portes fermées.

## 10. Priorités de développement proposées

### Phase 1 — Fondations et gain de temps immédiat

- Auditer le générateur existant.
- Améliorer la logique de composition.
- Définir et implémenter la direction artistique native.
- Constituer un premier pack d'assets lavis et aquarelle.
- Améliorer le rendu final.
- Intégrer le fog manuel.
- Permettre l'édition simple après génération.
- Sauvegarder et épingler les battlemaps.

### Phase 2 — Générateur puissant

- Enrichir considérablement la bibliothèque d'assets.
- Améliorer les connaissances accessibles à l'IA.
- Générer des scènes plus complexes.
- Introduire les paramètres avancés.
- Exploiter automatiquement le contexte du lore.
- Permettre les corrections en langage naturel.
- Ajouter la régénération partielle.
- Enrichir les outils d'édition.

### Phase 3 — Battlemaps intelligentes

- Génération des murs et portes.
- Génération des données de collision et de vision.
- Éclairage dynamique.
- Exploration progressive.
- Sources lumineuses interactives.
- Génération de scènes entièrement jouables.
- Outils de préparation avancés pour les combats de boss et les lieux emblématiques.

## 11. Critères de réussite

Le générateur doit être évalué selon plusieurs critères, et pas seulement selon la beauté de ses résultats.

| Critère | Résultat attendu |
|---|---|
| Fidélité artistique | Toutes les cartes générées respectent le lavis et aquarelle |
| Cohérence | Les lieux sont crédibles et correctement structurés |
| Jouabilité | Les espaces et obstacles sont lisibles |
| Variété | Les cartes ne donnent pas l'impression d'être des copies |
| Rapidité | L'improvisation reste possible pendant une session |
| Éditabilité | Une erreur peut être corrigée sans tout régénérer |
| Persistance | Les lieux préparés restent disponibles |
| Performances | Compatible avec les ordinateurs modestes |
| Évolutivité | Compatible avec les futures couches de gameplay |
| Coût | Aucun nouveau service payant sans autorisation du propriétaire |

Prévoir des scènes de référence pour tester régulièrement le générateur :

- Route forestière.
- Ruines extérieures.
- Campement.
- Rivière et pont.
- Taverne.
- Donjon.
- Grotte.
- Village.
- Salle de combat de boss.

## 12. Questions ouvertes et précautions

Les choix techniques suivants ne sont pas encore validés :

- Format définitif des blueprints.
- Technologie de rendu : SVG, Canvas, WebGL ou approche hybride.
- Format graphique des assets.
- Utilisation éventuelle d'une IA de génération d'images.
- Méthode de création et d'enrichissement des assets.
- Modèles IA les plus adaptés à la composition.
- Méthodes de validation procédurale.
- Organisation définitive des paramètres avancés.

Claude doit auditer l'architecture actuelle avant de choisir une implémentation, réutiliser les composants existants lorsque cela est pertinent et éviter une réécriture inutile.

Les anciennes propositions consistant à présenter le lavis et aquarelle comme un preset sélectionnable sont désormais caduques.

Aucun nouveau coût, aucune dépendance payante et aucune modification du canon ne doivent être introduits sans validation du propriétaire.

Aucune nouvelle information narrative réservée au MJ n'est introduite dans cette spécification.

## Conclusion

Le générateur de battlemaps n'est pas une fonctionnalité secondaire de Luparis. Il constitue un pilier de l'expérience du MJ.

La vision finale est celle d'un outil réunissant :

**La rapidité d'une IA générative, la cohérence d'un moteur procédural, la liberté d'un éditeur de cartes spécialisé et la jouabilité d'un VTT moderne, dans une direction artistique unique : le lavis et aquarelle.**

Principe directeur :

**Puissant dans ses possibilités, simple dans son utilisation.**

Le MJ doit pouvoir obtenir une carte satisfaisante à partir d'une simple phrase, tout en conservant la possibilité de contrôler chaque détail lorsqu'il prépare une scène importante.
