# Luparis dans Foundry : v0 privée

Système autonome Foundry VTT **v14**, en français et en anglais, pour un **nouveau monde de test**. Ne pas convertir le monde habituel. Pas de compte Luparis, de synchronisation des PJ/PV, d’envoi de données au site, d’installation automatique de code ni de déploiement. L’archive remise au MJ inclut la carte du moulin ; elle n’est pas publiée dans le dépôt.

## Installation locale (MJ, Foundry de bureau)

1. Ouvrir le dossier de données de Foundry, puis décompresser l’archive dans `Data/systems/`. Vérifier que le fichier est exactement à `Data/systems/luparis-playtest/system.json`.
2. Relancer Foundry. Créer un **nouveau** monde avec le système **Luparis • Playtest**, puis s’y connecter en MJ.
3. Dans les réglages du monde, ouvrir **Playtest Luparis** puis **Créer le moulin et les sept acteurs de test**. Activer la scène, puis attribuer chacun des trois héros à son joueur (clic droit dans Acteurs → permissions). Les fiches sont fictives, niveau 3 par défaut, configurables. Ne pas écraser les fiches de la campagne.
4. Si l’on installe depuis le dossier source GitHub plutôt que l’archive du MJ, ajouter le fond du moulin en configurant la scène. Dans l’archive, l’image préquadrillée est incluse et la grille native est masquée mais utilisable.

## Rejouer le moulin en vingt à trente minutes

- Sentinelle, Éclaireur et Tisseur contre trois gobelins et un chef utilisant le profil public du hobgobelin. Pas le combat D&D 2024 avec le Veteran : c’est un test **Luparis**, pas une conversion du résultat précédent ni un équilibrage validé.
- Dans la fiche attaquante, choisir la case de Matrice et l’avantage éventuel, puis **Attaquer**. Le chat affiche le total d’attaque, le d20 naturel et les dégâts potentiels. Le MJ ouvre la cible et choisit **Appliquer une attaque** : il reporte les valeurs et le couvert ou l’ajustement de défense. La fiche juge l’Esquive, puis soustrait les cases ou le Souffle selon les seuils.
- L’**Interception** est une réaction, pas un jet de Parade. Le joueur vérifie l’adjacence et déclare s’il a déjà intercepté ce round. Tester le premier usage gratuit puis le second, qui coûte un Souffle. Appliquer les dégâts à l’intercepteur à la place de l’allié.
- Faire un essai avec les trois PJ, puis noter : version des règles, cases perdues au premier round, Souffle dépensé, durée et ambiguïtés. Les effets de sorts, les états, l’initiative de la Matrice et les jets de mort ne sont pas automatisés dans la v0 ; gérer ces points à la table.

## Bestiaire et mises à jour automatiques

La version 0.1.3 étend **Luparis · Bestiaire synchronisé** aux profils compatibles du SRD public déjà convertis sur Luparis. Le menu et la démonstration du moulin conservent leurs deux profils et sept acteurs. Les nouveaux profils sont des fiches de playtest : une attaque exploitable par monstre, avec les statistiques du système ; sorts, actions légendaires et autres capacités spéciales restent à gérer à la table.

En ouvrant le monde, le MJ actif et seul déclenche une mise à jour automatique hors combat. **Vérifier luparis.fr** permet aussi de vérifier et d’actualiser le compendium avant de jouer. Les changements ne concernent que les entrées gérées du compendium. Les fiches importées dans le monde, les jetons, les cartes et les entrées créées par le MJ ne sont ni écrasés ni supprimés. Une entrée absente du flux n’est pas effacée automatiquement. Hors ligne, le paquet contient une copie du bestiaire public au moment de la compilation.

Le bestiaire est lu depuis `/srd-monsters.json` et `/srd-luparis.json`. Le flux des règles `/foundry/luparis-playtest/rules.json` est indépendant et n’est pas encore en production : sa mise en ligne doit passer par la branche de production. Aucun changement de dés ou d’équilibrage ne fait partie de cette mise à jour. Les règles plus récentes ne sont appliquées automatiquement qu’à l’ouverture du monde avant la partie.

Après publication du paquet, effectuer une fois la mise à jour de **Luparis · Playtest** dans les systèmes de jeu de Foundry. Le lien du manifeste reste le même ; aucun module séparé à installer. Les mises à jour de données suivantes ne nécessitent pas de nouvelle installation tant que le format reste compatible.

Le bestiaire s’appuie sur le [System Reference Document 5.1 de Wizards of the Coast LLC](https://dnd.wizards.com/resources/systems-reference-document) sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les profils ont été adaptés à Luparis.

## Vérifications développeur

Depuis la racine du dépôt : `node --test foundry/tests/*.test.mjs`. Tests du calcul, de la version et du mode hors ligne, de l’inscription des fiches, et du parcours de création du moulin avec une simulation de l’API Foundry. La dernière validation doit se faire dans un vrai monde Foundry v14 : ouvrir les deux types de fiches, attribuer un héros à un joueur, lancer une attaque puis appliquer ses dégâts, et rouvrir le menu pour vérifier que la scène n’est pas recréée.

## Installation par URL : préparation du canal de test

La CI de la branche fabrique un **artefact de prévisualisation**, pas une release. Localement :
`python3 foundry/build_release.py --out /tmp/luparis-release`.
Le ZIP distribué par manifeste a `system.json` à sa racine ; c’est différent du ZIP privé à extraire dans le dossier `systems/`. Le paquet public n’embarque ni la carte du moulin, ni les notes ou données de campagne.

La v0.1.2 a déjà été publiée. Pour remplacer cette version de distribution après validation :

1. Publier le ZIP exact comme asset de la prérelease au tag de version indiqué dans `download`.
2. Publier ensuite `system.json` comme asset de la prérelease dédiée `foundry-manifest`. Garder cette URL stable ; ne pas utiliser la dernière release générale du dépôt. Vérifier les deux liens depuis une session sans connexion GitHub.
3. Dans **Systèmes de jeu → Installer un système**, coller l’URL stable de `system.json`. Tester l'installation dans un environnement Foundry v14 isolé. Si la v0 manuelle est déjà installée, ne pas la désinstaller à l’aveugle : préserver ses mondes et vérifier que le manifeste a été rattaché.
4. Pour une nouvelle version du code, publier d’abord le ZIP immuable, puis mettre le manifeste à jour. Foundry le consulte depuis **Vérifier les mises à jour** ; il ne remplace pas le code en cours de partie. Ce système ne nécessite pas de module séparé. Le flux de règles reste distinct.

Ne pas publier le lien d’installation comme fonctionnel tant que les deux assets ne sont pas réellement accessibles.


## 0.1.5 : dépenses d’XP (issu de l’aperçu 0.1.4 local) (ne pas installer par-dessus un monde habituel)

Dans un monde de test Foundry 14, créer un acteur « Héros ». Le MJ ouvre « Construire le héros (XP) » pour lui allouer un budget et activer le mode XP, puis attribue les droits du héros à son joueur. Préférer un nouveau héros ou un duplicata : l’activation explicite remplace les valeurs de test de cet acteur ; aucune conversion globale n’est lancée. Les héros non activés gardent leur fonctionnement 0.1.3.

Choisir les caractéristiques, écoles, familles martiales et Apex, dé de vie, entraînements, talents et savoir-faire. Le formulaire présente le total avant validation ; un dépassement ou un prérequis manquant ne change rien. Le joueur peut redistribuer son budget, sans augmenter l’XP totale. Les changements sont refusés en combat. Sur un acteur déjà activé, ils ne rendent pas de ressources ; régler les ressources dans « Profil et ressources » pour préparer un nouveau combat. La fiche ne lance des attaques magiques que pour les écoles achetées, en utilisant le rang acheté. Les textes de talents et bonus de savoir-faire sont consultables ; les effets spéciaux, capacités de pacte, passifs d’armes, coûts des actions et choix narratifs restent manuels.

Les calculs et le catalogue d’XP sont générés depuis les sources du site, sans republier le site et sans recopier manuellement les tarifs. Après une règle XP validée, régénérer avec python foundry/build_progression.py puis reconstruire le paquet. Les achats ne sont pas envoyés au site ; les fiches et les mondes restent indépendants. Le flux des dés de magie reste distinct et conserve les d8.
