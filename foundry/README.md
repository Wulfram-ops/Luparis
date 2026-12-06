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

## Lien avec luparis.fr

Le MJ vérifie le flux public à l’ouverture du monde ou via **Vérifier luparis.fr**. Les deux fichiers publics du bestiaire alimentent **les nouveaux acteurs de test** et le compendium **Luparis · Bestiaire synchronisé** (gobelin et hobgobelin pour la v0), jamais les acteurs déjà importés ou placés. Le compendium de synchronisation reste verrouillé et ne modifie aucun autre compendium. Hors ligne, la copie livrée suffit. Les données sont filtrées et les calculs des fiches de test restent locaux.

Le menu reconnaît une version compatible de `https://luparis.fr/foundry/luparis-playtest/rules.json`. Ce flux de règles reste **non publié sur la branche de production** ; le système utilise donc la version livrée. Quand un futur déploiement sera approuvé, publier d’abord le fichier à cette adresse, puis incrémenter explicitement sa version à chaque modification. Foundry applique la dernière version de règles valide automatiquement à la première ouverture du MJ s’il est seul et hors combat. Sinon le changement est reporté : relancer avant la séance pour le prendre automatiquement. La partie ne change pas de règles en arrière-plan. Le fichier ne contient que des paramètres de calcul bornés, pas de JavaScript. Les dés des sept écoles sont partagés : le site les embarque lors du build, Foundry les lit dans la version active. Pour un essai d’Afflux, choisir **Afflux** comme source, une Maîtrise dans le profil et **Puissance mentale** dans la Matrice. Cette tranche ne synchronise ni scènes, ni jetons, ni fiches de PJ. L’éditeur web, la publication contrôlée du flux et la mise à jour des autres mécanismes restent à faire.

Pour les mises à jour **du système** par URL Foundry, publier ultérieurement un ZIP par version avec `system.json` à sa racine et un manifeste stable portant ses URL `manifest` et `download`. L’installation et les mises à jour manuelles depuis Foundry ne sont pas activées sur cette branche. Pas de lien d’installation public ni d’inscription au catalogue à ce stade.

## Vérifications développeur

Depuis la racine du dépôt : `node --test foundry/tests/*.test.mjs`. Tests du calcul, de la version et du mode hors ligne, de l’inscription des fiches, et du parcours de création du moulin avec une simulation de l’API Foundry. La dernière validation doit se faire dans un vrai monde Foundry v14 : ouvrir les deux types de fiches, attribuer un héros à un joueur, lancer une attaque puis appliquer ses dégâts, et rouvrir le menu pour vérifier que la scène n’est pas recréée.

## Installation par URL : préparation du canal de test

La CI de la branche fabrique un **artefact de prévisualisation**, pas une release. Localement :
`python3 foundry/build_release.py --out /tmp/luparis-release`.
Le ZIP distribué par manifeste a `system.json` à sa racine ; c’est différent du ZIP privé à extraire dans le dossier `systems/`. Le paquet public n’embarque ni la carte du moulin, ni les notes ou données de campagne.

Après accord sur la première publication :

1. Publier le ZIP exact comme asset de la prérelease au tag de version indiqué dans `download`.
2. Publier ensuite `system.json` comme asset de la prérelease dédiée `foundry-manifest`. Garder cette URL stable ; ne pas utiliser la dernière release générale du dépôt. Vérifier les deux liens depuis une session sans connexion GitHub.
3. Dans **Systèmes de jeu → Installer un système**, coller l’URL stable de `system.json`. Tester l'installation dans un environnement Foundry v14 isolé. Si la v0 manuelle est déjà installée, ne pas la désinstaller à l’aveugle : préserver ses mondes et vérifier que le manifeste a été rattaché.
4. Pour une nouvelle version du code, publier d’abord le ZIP immuable, puis mettre le manifeste à jour. Foundry le consulte depuis **Vérifier les mises à jour** ; il ne remplace pas le code en cours de partie. Un futur module aurait son propre `module.json` et son propre ZIP. Le flux de règles reste distinct.

Ne pas publier le lien d’installation comme fonctionnel tant que les deux assets ne sont pas réellement accessibles.
