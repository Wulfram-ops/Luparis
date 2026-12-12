# Luparis dans Foundry : playtest privé (0.2.0, règles v2)

Système autonome Foundry VTT **v14**, en français et en anglais, pour un **monde de test**. Ne pas convertir le monde habituel. Pas de compte Luparis, de synchronisation des PJ/PV, d’envoi de données au site, ni de déploiement automatique. L’archive remise au MJ inclut la carte du moulin ; elle n’est pas publiée dans le dépôt.

## Ce que fait la 0.2.0 (règles v2 du 10 décembre 2026)

Les règles sont celles du site (livre de règles, fiche de personnage, bestiaire), **sans rien recopier** :

- `scripts/site-rules.mjs` est **découpé dans la fiche du site** (`src/js/35-character.js`) par `python3 foundry/build_rules.py` : niveaux 1 à 30 en cinq paliers, neuf cases, Robustesse et PV (Robustesse × 10, + Robustesse × 2 par nouveau palier), Esquive (10 + Dextérité + Sagesse, armure intermédiaire Dex +2 au plus, lourde sans Dex, armure sans formation −2, petits boucliers en Esquive), armure par dé de dégâts (légère 0, intermédiaire 1, lourde 2, grand bouclier +1), Maîtrise = nombre de dés, Mana et Souffle (tables du site), touche grise, migration des anciennes fiches.
- Les chiffres des héros viennent de `rules.json › hero`, le **même fichier** que le site. Un flux plus récent publié sur luparis.fr est pris avant la séance, comme les dés de magie.
- Les monstres sont la **conversion v2 du site** (`srd-luparis.json`, faite par `tools/monster_v2.py`) : niveau, palier, rôle, Esquive, armure par dé, toucher, valeurs Physique / Mental / Social, DD, PA, PV. Foundry lit ces valeurs, il n’en calcule aucune. C’est la **proposition** du chapitre 10 des règles : l’équilibrage des monstres reste « à finir ».

Sur la fiche :

- **Attaquer** : d20 + la case de la Voie (martiale pour l’arme, d’incantation pour une école), ou une autre case au choix. Dégâts = Maîtrise × dé (de l’arme, ou de l’école) + la même case ; un 20 naturel double les dés. Le message rappelle la moitié en cas de touche grise, Point faible (estoc) et Balayage (taille). Case « deuxième attaque du tour » : −5 aux dégâts (décidé ; « moitié des dégâts » reste une proposition).
- **Appliquer une attaque** (sur la cible) : total, d20 naturel, dégâts lancés et **nombre de dés de dégâts**. 1 naturel = raté, 20 = critique, 1 à 3 sous l’Esquive = touche grise. Ordre retenu par Foundry, que les règles n’ont pas tranché : moitié pour une grise, puis l’armure (par dé), puis résistance ou vulnérabilité. À 0 PV, le MJ tranche (KO, mort et soins sont « à finir »).
- **Jet** : d20 + une case (ou une valeur de monstre), contre un DD facultatif : échec critique, échec, réussite grise, nette, brillante, exploit.
- **Profil et ressources** : toutes les valeurs de la fiche v2 ; le niveau est réservé au MJ. Les jetons ont des barres PV (et Mana, Souffle pour les héros) ; initiative = d20 + Dextérité (« à finir » dans les règles).
- Pas dans Foundry : talents, infusions, manœuvres, sorts détaillés, S’interposer (proposition : appliquer l’attaque à la fiche de celui qui s’interpose), PA. Les gérer à la table.

## Passage d’une 0.1.x à la 0.2.0

- Les anciennes fiches (six caractéristiques, seuils, cases) deviennent des fiches v2 **comme sur le site** : mêmes neuf cases, Maîtrise = ancien Tier, Robustesse 3 (à choisir), blessures soignées.
- À l’ouverture du monde, le MJ seul et hors combat termine le passage : un héros construit à l’XP (0.1.5 à 0.1.8) reprend ses rangs, son équipement et son niveau (XP ÷ 100) ; les acteurs du moulin et les créatures du bestiaire synchronisé reprennent leur profil v2, à PV pleins. L’ancien build reste dans les drapeaux de l’acteur. Une créature faite à la main sous l’ancien système est signalée « à revoir ».

## Installation locale (MJ, Foundry de bureau)

1. Ouvrir le dossier de données de Foundry, puis décompresser l’archive dans `Data/systems/`. Vérifier que le fichier est exactement à `Data/systems/luparis-playtest/system.json`.
2. Relancer Foundry. Créer un **nouveau** monde avec le système **Luparis • Playtest**, puis s’y connecter en MJ.
3. Dans les réglages du monde, ouvrir **Playtest Luparis** puis **Créer le moulin et les sept acteurs de test**. Activer la scène, puis attribuer chacun des trois héros à son joueur. Les héros de test sont niveau 3 : Sentinelle (Robustesse 4, chemise de mailles et grand bouclier, 40 PV, Esquive 11, armure 2/dé), Éclaireur (Robustesse 3, cuir et estoc, 30 PV, Esquive 13), Tisseur (Robustesse 2, Afflux rang 1, 20 PV, Esquive 12).
4. Si l’on installe depuis le dossier source GitHub plutôt que l’archive du MJ, ajouter le fond du moulin en configurant la scène.

## Bestiaire et mises à jour automatiques

**Luparis · Bestiaire synchronisé** contient les profils du SRD public convertis par le site (une attaque par monstre ; sorts, actions légendaires et capacités spéciales restent à la table). En ouvrant le monde, le MJ actif et seul déclenche une mise à jour hors combat ; **Vérifier luparis.fr** le fait aussi. Seules les entrées gérées du compendium changent : fiches du monde, jetons, cartes et entrées du MJ ne sont ni écrasés ni supprimés. Hors ligne, le paquet contient une copie du bestiaire au moment de la compilation.

Le bestiaire est lu depuis `/srd-monsters.json` et `/srd-luparis.json`, les règles depuis `/foundry/luparis-playtest/rules.json`. Les règles plus récentes ne s’appliquent automatiquement qu’à l’ouverture du monde, avant la partie.

Le bestiaire s’appuie sur le [System Reference Document 5.1 de Wizards of the Coast LLC](https://dnd.wizards.com/resources/systems-reference-document) sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les profils ont été adaptés à Luparis.

## Vérifications développeur

Depuis la racine du dépôt :

```
python3 foundry/build_rules.py --check     # le module de règles et le bestiaire sont ceux du site
node --test foundry/tests/*.test.mjs
python3 foundry/build_release.py --out /tmp/luparis-release
```

Après un changement de la fiche (`src/js/35-character.js`), du bestiaire (`srd-*.json`) ou de `rules.json`, lancer `python3 foundry/build_rules.py` puis reconstruire le paquet ; le paquet refuse un module ou un bestiaire en retard. Si la fiche du site change de forme, `build_rules.py` s’arrête et dit quelle découpe mettre à jour (`SPANS`). La dernière validation se fait dans un vrai monde Foundry v14 : ouvrir les deux types de fiches, attribuer un héros à un joueur, lancer une attaque puis l’appliquer, faire un jet contre un DD, rouvrir le menu.

## Installation par URL

La CI de la branche fabrique un **artefact de prévisualisation**, pas une release. Le ZIP distribué par manifeste a `system.json` à sa racine ; le paquet public n’embarque ni la carte du moulin, ni notes ou données de campagne. Publication : une PR vers `playtest/foundry-v0` avec le code et un workflow `foundry-publish-X.yml` (commit et empreintes épinglés) ; la fusion publie le ZIP puis remplace le manifeste stable (`foundry-manifest/system.json`). Dans Foundry : **Systèmes de jeu → Vérifier les mises à jour**.
