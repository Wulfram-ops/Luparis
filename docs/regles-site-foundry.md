# Luparis : les règles partagées avec Foundry

Depuis Foundry 0.2.0 (règles v2, 12 décembre 2026), le même fichier porte aussi `hero`, les chiffres de la fiche (PV, Esquive, armure par dé) : le site les intègre à `app.js`, Foundry les lit au démarrage avec les dés. Les formules elles-mêmes ne sont écrites qu’une fois, dans la fiche du site ; `foundry/build_rules.py` les découpe pour Foundry (voir `foundry/README.md`).

## Les dés de magie

Le fichier de référence est `foundry/luparis-playtest/rules.json`. Le site intègre ses `spellDice` lors de la génération d’`app.js` ; Foundry 0.1.3 lit le même fichier depuis luparis.fr au démarrage. La première publication du flux est la révision de données 0.1.2 (distincte de la version du système) et ne change aucun dé : Afflux et les six autres écoles restent en d8.

Pour un changement validé : modifier la valeur dans la source, augmenter la révision de données et régénérer le site. Vérifier la parité, puis publier ensemble le flux et le site. L’éditeur de règles n’est pas livré dans ce lot ; aucun changement d’équilibrage ne doit être publié à titre d’essai.

Foundry ignore une version identique ou plus ancienne ; une mise à jour compatible s’applique avant jeu en MJ seul, sinon elle reste en attente. En cas d’indisponibilité, Foundry garde la dernière version validée ou celle incluse dans le paquet. Le bestiaire reste sur son propre flux. Aucun changement de scènes, cartes, fiches, compendiums ou achats d’XP.

Recette : sur une copie de travail, faire varier uniquement Afflux de d8 à d10 et incrémenter la version. Vérifier le jet du site et le chargement du flux par Foundry ; ne jamais publier cette variation. Revenir aux valeurs actuelles avant publication. Pour revenir en arrière ensuite, publier les anciennes valeurs avec une révision plus récente.
