# Équilibrage des attaques de base

> **30 novembre (WEB-R-001)** : les dégâts sont désormais dés de Maîtrise + la case de la Matrice lancée pour l'attaque (avant : + Tier). Les tableaux ci-dessous datent de l'ancienne formule ; les simulations sont à refaire (WEB-001).

Les calculs du 28 novembre 2026 partent des règles en vigueur et des données du Bestiaire. Ils couvrent les sections 0.1 et 0.2. Les variantes de Maîtrise restent des hypothèses à tester. [Feuille de route](../ROADMAP.md)

## Attaques des personnages

Chaque personnage effectue une attaque de base par round contre le monstre indiqué. En retour, le monstre répète sa première attaque convertie, avec ses seuls dégâts de base. Les deux séries sont calculées séparément, à Vitalité et Souffle pleins. Les dégâts par round incluent les échecs et les critiques, avant la conversion en cases. Les coups pour tomber comptent les attaques qui touchent, y compris celles arrêtées par une armure qui dispose encore de Souffle.

| Niveau | Cible SRD | Esquive | Majeur / Sévère | Vitalité |
| ---: | --- | ---: | ---: | ---: |
| 1 | Dragonnet d’airain | 16 | 8 / 16 | 3 |
| 5 | Vétéran demi-dragon rouge | 18 | 12 / 24 | 7 |
| 10 | Jeune dragon rouge | 18 | 17 / 34 | 13 |
| 15 | Dragon vert adulte | 19 | 22 / 44 | 11 |
| 20 | Dragon blanc vénérable | 20 | 27 / 54 | 14 |

| Niveau | Profil | Chances de toucher | Dégâts par round | Cases prises à la cible par round¹ | Coups donnés pour mettre le monstre à terre | Coups reçus pour tomber |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | Deux mains | 40 % | 3,32 | 0,64 | 2,16 | 1,85 |
| 1 | Archer | 40 % | 2,88 | 0,59 | 2,27 | 1,85 |
| 1 | Bouclier | 35 % | 2,15 | 0,47 | 2,45 | 1,75 |
| 1 | Alchimie | 40 % | 2,42 | 0,53 | 2,46 | 1,76 |
| 5 | Deux mains | 35 % | 8,85 | 0,87 | 3,15 | 4,56 |
| 5 | Archer | 35 % | 7,65 | 0,80 | 3,37 | 4,53 |
| 5 | Bouclier | 30 % | 3,75 | 0,47 | 4,72 | 5,63 |
| 5 | Alchimie | 35 % | 6,45 | 0,72 | 3,70 | 4,44 |
| 10 | Deux mains | 45 % | 11,10 | 0,89 | 6,87 | 8,78 |
| 10 | Archer | 45 % | 9,60 | 0,82 | 7,42 | 8,78 |
| 10 | Bouclier | 35 % | 6,45 | 0,56 | 8,33 | 9,57 |
| 10 | Alchimie | 45 % | 8,10 | 0,71 | 8,45 | 8,29 |
| 15 | Deux mains | 45 % | 14,80 | 0,91 | 5,74 | 11,75 |
| 15 | Archer | 45 % | 12,80 | 0,85 | 6,13 | 11,75 |
| 15 | Bouclier | 30 % | 7,50 | 0,50 | 6,85 | 14,99 |
| 15 | Alchimie | 40 % | 9,70 | 0,65 | 6,97 | 11,39 |
| 20 | Deux mains | 45 % | 18,50 | 0,92 | 7,10 | 14,66 |
| 20 | Archer | 45 % | 16,00 | 0,87 | 7,55 | 14,66 |
| 20 | Bouclier | 35 % | 10,75 | 0,59 | 8,59 | 19,48 |
| 20 | Alchimie | 40 % | 12,12 | 0,67 | 8,65 | 14,20 |

¹ Sur une cible encore debout, avant de plafonner la perte aux cases restantes.

- **Bonus de Puissance mentale.** Sur le sort de base de l’Alchimie, ajouter la valeur de la case Puissance mentale aux dégâts augmente les pertes moyennes de Vitalité de 0,53 à 0,68 au niveau 1, de 0,71 à 0,91 au niveau 10 et de 0,67 à 0,81 au niveau 20. Le profil à deux mains est respectivement à 0,64, 0,89 et 0,92. Tester ce bonus au-delà du sort de base demanderait de compter les effets et les ressources sur plusieurs rounds.
- **Maîtrise gratuite.** Aux niveaux sondés, l’Alchimie achète déjà autant de dés que lui donnerait le nouveau barème, sauf au niveau 5 où il achète le Tier 3. Avec 2 dés au lieu de 3 et le même bonus fixe, il passe de 0,72 à 0,58 case par round. Un premier dé acheté au niveau 5 rétablit ici 0,72. Il reste à recalculer le prix des disciplines et des dés achetés, les effets à 10 dés et les seuils. Garder le bonus au toucher actuel comme référence permet d’isoler l’effet du nombre de dés.
- **Défense et talents.** Au niveau 10, le porteur de bouclier encaisse 9,57 coups de base en moyenne contre 8,78 pour le profil à deux mains. Le harnois relève les seuils. Malgré le bonus du grand bouclier, le plafond de Finesse du harnois ramène son Esquive de 15 à 14 dans cette comparaison. La Parade est absente des règles courantes. Au même niveau, l’archer a 80 XP disponibles. Le rang 1 de Coup en traître coûte 40 XP et fait passer ses pertes infligées de 0,82 à 0,94 case par round si sa condition est remplie à chaque attaque, avec l’hypothèse que le dé supplémentaire ne double pas sur critique. En cas d’activation une attaque sur deux, la moyenne est de 0,88.
- **Pacte du Dragon ancien.** Au niveau 1, le profil à deux mains peut échanger l’entraînement d’armure légère (20 XP) contre le pacte de rang 1 (40 XP). Il dépense alors 140 XP sur 150, garde une armure naturelle de 2 en retirant son cuir clouté et gagne deux Faveurs par repos long. C’est une comparaison de coût et de défense passive. La valeur des Faveurs, de la Dette et des autres dons reste à mesurer en rencontre.

## Souffles à recharge

Les cinq capacités converties donnent des dés par tour de recharge. Sur des cycles complets, la moyenne de dégâts bruts par round reste constante. Les pertes de Vitalité ci-dessous tiennent compte de la sauvegarde et des seuils du profil à deux mains. Le premier souffle est disponible, puis il est utilisé dès qu’il est prêt. Les autres actions, l’usure et le nombre de cibles dans la zone sont exclus de ce tableau.

| Niveau | Dés par tour de recharge | DD | Échec à la sauvegarde | Dégâts bruts par round | Cases par round, recharge 1 | Recharge 2 | Recharge 3 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1d6 | 10 | 35 % | 3,5 | 0,62 | 0,49 | 0,39 |
| 5 | 2d6 | 14 | 55 % | 7 | 0,96 | 0,57 | 0,49 |
| 10 | 3d6 | 16 | 50 % | 10,5 | 1,00 | 0,52 | 0,47 |
| 15 | 4d6 | 17 | 50 % | 14 | 1,00 | 0,54 | 0,49 |
| 20 | 5d8 | 21 | 65 % | 22,5 | 1,00 | 0,76 | 0,61 |

À trois tours, le souffle cause davantage de pertes par déclenchement, mais moins par round. La perte est plafonnée à trois cases par souffle. Avant d’ajuster le barème, comparer les recharges dans des rencontres où le monstre alterne souffle et attaques, et mesurer le nombre de personnages exposés par déclenchement.

## Hypothèses de calcul

Les valeurs de fiche viennent de `spent`, `stCap`, `GATE` et `derived` du code des personnages. Les cibles utilisent `conv` avec une armure de 0. Les premières attaques ainsi que les DD et dés de souffle viennent des fiches converties. Les achats respectent leurs budgets de 150, 500, 1 000, 1 500 ou 2 000 XP et leurs plafonds. Le domaine Social vaut −1 dans les quatre profils. [Code des personnages](../src/js/35-character.js) · [Bestiaire](../src/js/25-bestiary.js) · [Fiches converties](../srd-luparis.json)

Chaque tuple donne Puissance, Finesse, Résistance, Physique, Mental, Tier et dé de vie, dans cet ordre. Le profil à deux mains utilise une arme de taille d12. L’archer utilise une arme de tir d10. Le porteur d’un bouclier utilise une arme contondante d8 à une main, un écu au niveau 1 et un grand bouclier ensuite. Il porte du cuir clouté au niveau 1, puis un harnois. Les autres profils portent du cuir clouté. Le sort de base de l’Alchimie utilise le d8.

| Niveau | Deux mains | Archer | Bouclier | Alchimie |
| ---: | --- | --- | --- | --- |
| 1 | 1, 0, 0, 2, 0, 1, d6 | 0, 1, 0, 2, 0, 1, d6 | 1, 0, 0, 1, 0, 1, d6 | 1, 0, 0, 1, 2, 1, d6 |
| 5 | 2, 1, 0, 2, 0, 3, d8 | 1, 2, 0, 2, 0, 3, d8 | 2, 0, 1, 1, 0, 2, d8 | 2, 0, 0, 1, 2, 3, d8 |
| 10 | 3, 2, 2, 3, 0, 3, d10 | 2, 3, 2, 3, 0, 3, d10 | 2, 0, 3, 2, 0, 3, d10 | 3, 2, 1, 2, 3, 3, d10 |
| 15 | 4, 3, 3, 3, 0, 4, d10 | 3, 4, 3, 3, 0, 4, d10 | 2, 0, 3, 2, 0, 4, d12 | 3, 3, 2, 3, 3, 4, d10 |
| 20 | 4, 3, 3, 4, 0, 5, d10 | 3, 4, 3, 4, 0, 5, d10 | 3, 0, 3, 3, 0, 5, d12 | 4, 2, 2, 4, 3, 5, d10 |

Les vingt résultats du d20 et la distribution des sommes de dés sont énumérés. Un 1 naturel manque et un 20 naturel touche avec deux fois les dés de base. Pour les sauvegardes, on ajoute la Résistance physique au d20. Une sauvegarde réussie divise les dégâts par deux, arrondis à l’inférieur. Pour calculer les coups restant avant la mise à terre, on part de zéro coup à zéro Vitalité. Pour chaque coup qui touche, on enlève les cases ou le Souffle correspondant à sa tranche de dégâts, puis on ajoute un coup à la moyenne pondérée des états atteints.

Il reste à tester les répartitions optimisées, les disciplines secondaires, les profils de soutien, les dégâts annexes et les attaques multiples des monstres. Les FP servent ici à choisir des cibles à cinq paliers. Ce relevé ne constitue pas un barème de rencontres pour un personnage seul.
