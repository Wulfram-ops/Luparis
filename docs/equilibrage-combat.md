# Équilibrage des attaques de base

> **30 novembre (WEB-R-001)** : les dégâts sont désormais dés de Maîtrise + la case de la Matrice lancée pour l'attaque (avant : + Tier). **1er décembre (WEB-001) : les simulations sont refaites avec la nouvelle formule** — le tableau « Attaques des personnages » ci-dessous donne la nouvelle valeur, l'ancienne (formule + Tier) entre parenthèses.

Les calculs partent des règles en vigueur et des données du Bestiaire. Ils couvrent les sections 0.1 et 0.2. Les variantes de Maîtrise restent des hypothèses à tester. [Feuille de route](../ROADMAP.md)

**Relancer les simulations :** `python3 tools/sim_combat.py` (graine fixe, 20 000 combats par cas ; les valeurs « ancien » entre parenthèses sont recalculées avec la même cible pour isoler l'effet de la formule).

## Attaques des personnages

Chaque personnage effectue une attaque de base par round contre le monstre indiqué (une attaque par tour). Les dégâts par tour incluent les échecs (comptés à 0) et les critiques (20 naturel : dés de Maîtrise doublés), avant la conversion en cases. « Tours pour mettre le monstre à terre » = nombre moyen de tours pour réduire la Vitalité de la cible à 0 case. Deux profils sont simulés : un combattant (arme de taille d12, case Puissance physique) et un mage (sort de base d8, case Puissance mentale). Le nombre de dés est le même dans les deux formules (le Tier de la discipline, « Maîtrise ») ; seul le bonus ajouté change : + Tier (ancien) → + case de la Matrice (nouveau).

| Niveau | Cible SRD | Esquive | Majeur / Sévère | Vitalité |
| ---: | --- | ---: | ---: | ---: |
| 1 | Dragonnet d’airain | 16 | 8 / 16 | 3 |
| 5 | Vétéran demi-dragon rouge | 18 | 12 / 24 | 7 |
| 10 | Jeune dragon rouge | 18 | 17 / 34 | 13 |
| 15 | Dragon vert adulte | 19 | 22 / 44 | 11 |
| 20 | Dragon blanc vénérable | 20 | 27 / 54 | 14 |

| Niveau | Profil | Cible | Chances de toucher | Dégâts bruts par tour | Tours pour mettre le monstre à terre | Tours pour faire tomber le héros |
| ---: | --- | --- | ---: | ---: | ---: | ---: |
| 1 | Combattant | Dragonnet d'airain | 40 % | 4,16 (3,29) | 5,03 (5,39) | 3,17 (3,36) |
| 1 | Mage | Dragonnet d'airain | 40 % | 3,20 (2,44) | 5,42 (6,18) | 2,80 (2,93) |
| 5 | Combattant | Vétéran demi-dragon rouge | 35 % | 9,18 (8,81) | 8,91 (9,01) | 9,12 (9,11) |
| 5 | Mage | Vétéran demi-dragon rouge | 35 % | 6,81 (6,40) | 10,31 (10,59) | 7,40 (7,39) |
| 10 | Combattant | Jeune dragon rouge | 45 % | 12,46 (11,11) | 14,25 (15,28) | 13,27 (14,65) |
| 10 | Mage | Jeune dragon rouge | 45 % | 9,33 (8,18) | 16,26 (18,75) | 11,25 (12,78) |
| 15 | Combattant | Dragon vert adulte | 45 % | 16,34 (14,84) | 12,21 (12,74) | 18,32 (19,56) |
| 15 | Mage | Dragon vert adulte | 40 % | 10,53 (9,71) | 16,04 (17,46) | 17,63 (18,97) |
| 20 | Combattant | Dragon blanc vénérable | 45 % | 20,16 (18,29) | 15,29 (15,82) | 18,95 (20,92) |
| 20 | Mage | Dragon blanc vénérable | 40 % | 12,76 (12,23) | 20,07 (21,61) | 18,24 (20,28) |

Valeurs entre parenthèses : ancienne formule (+ Tier), recalculée sur le même adversaire pour isoler l'effet du changement de bonus. « Tours pour faire tomber le héros » = nombre moyen de tours (attaques du dragon) pour réduire la Vitalité du héros à 0 case, avec la défense du héros (Esquive, seuils, Vitalité) dérivée de `derived()` du code, cuir clouté, sans bouclier (hypothèse — voir le script). Les profils « Archer » et « Bouclier » de l'ancien tableau ne sont plus simulés ici (la consigne WEB-001 porte sur un combattant et un mage) ; leur ancienne valeur restait : Archer 2,88 / 7,65 / 9,60 / 12,80 / 16,00 et Bouclier 2,15 / 3,75 / 6,45 / 7,50 / 10,75 dégâts par round aux niveaux 1 / 5 / 10 / 15 / 20.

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

## Constats pour Fred

Mesures de la simulation WEB-001 (nouvelle formule = dés de Maîtrise + case de la Matrice, contre l'ancienne = dés de Tier + Tier). À arbitrer, pas des faits établis.

1. **La nouvelle formule accélère le combat des deux côtés, d'une façon comparable.** Elle est plus forte pour les héros (plus de dégâts par tour, monstre à terre en moins de tours) ET pour les monstres (héros à terre en moins de tours). Les écarts relatifs sont du même ordre des deux côtés (en gros −3 % à −13 % de tours, selon le niveau et le profil) : ce n'est pas un camp qui y gagne nettement plus que l'autre. L'écart vient du bonus ajouté : la case de la Matrice (3 à 8 pour les héros, 2 à 8 pour les dragons) remplace le Tier (1 à 5).
2. **Le gain est surtout bas niveau.** Héros : +26 % de dégâts au niveau 1 (3,29 → 4,16) mais seulement +10 % au niveau 20 (18,29 → 20,16) pour le combattant ; +31 % / +4 % pour le mage. La formule rééquilibre vers le haut : elle rattrape les bas niveaux sans gonfler les hauts.
3. **En duel, le héros seul perd contre le dragon de son niveau jusqu'au niveau 10.** Tours pour abattre le dragon / pour tomber : niveau 1, combattant 5,03 / 3,17 et mage 5,42 / 2,80 ; niveau 5, combattant 8,91 / 9,12 (égalité) et mage 10,31 / 7,40 ; niveau 10, combattant 14,25 / 13,27 et mage 16,26 / 11,25. Le combattant prend l'avantage aux niveaux 15 (12,21 / 18,32) et 20 (15,29 / 18,95) ; le mage reste à égalité au 15 (16,04 / 17,63) et perd au 20 (20,07 / 18,24). **Attention :** c'est un duel un contre un ; une table de quatre héros contre un seul dragon change tout. **Point à arbitrer :** ces dragons sont-ils censés être des adversaires pour un héros seul, ou pour un groupe ?
4. **Le sort de base du mage est le plus lent en haut de la gamme, dans les deux sens.** Au niveau 20, le mage met 20,07 tours à abattre le dragon blanc vénérable contre 15,29 pour le combattant, et tombe en 18,24 tours contre 18,95. Le d8 + Puissance mentale (case 7) reste en retrait face aux Vitalités élevées des grands dragons ; si Fred veut que le sort de base tienne sa place à haut niveau, c'est ici qu'il faut regarder (plus de dés, une case plus forte, ou un sort de base dédié).

> Relecture de Claude (1er décembre) : la première version de ce constat utilisait pour le dragonnet une attaque recopiée à la main qui ne correspondait pas aux données (2d10 + 4 au lieu de 1d10 + 2) ; le script lit désormais les attaques dans `srd-luparis.json`, et la lecture du niveau 10 était inversée.
