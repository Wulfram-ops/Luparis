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

## Combat de groupe (objectif de Fred)

**Objectif fixé par Fred (1er décembre) : 3 à 4 héros d'un niveau donné doivent être un adversaire adapté pour un monstre de même FP (CR).** Repère de jugement (repère, pas une règle) : un combat « adapté » se gagne le plus souvent, dure quelques rounds et coûte des ressources, parfois un héros à terre.

Format simulé (`tools/sim_combat.py`, graine 2000, 20 000 combats par cas) : 2 combattants + 1 ou 2 mages (profils et défense des duels ci-dessus) contre un monstre de même FP, 3 monstres variés par FP. Chaque round : chaque héros vivant attaque (attaque de base), puis le monstre attaque une seule fois un héros vivant tiré au hasard (sa première attaque). Victoire = le monstre tombe ; défaite = tous les héros tombent ; plafond de 100 rounds (au-delà : défaite). Le d10 entre crochets [d10] est la variante du sort de base du mage en d10 (même case, même nombre de dés) — simulation seulement, aucune règle ne change.

Monstres utilisés (défense par `conv()` du bestiaire, armure 0 ; attaque = première attaque `atk[0]` de `srd-luparis.json`) :

| FP | Monstres | Esquive | Majeur / Sévère | Vitalité (cases) | Attaque (dé + bonus) |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | Armure animée | 18 | 8 / 16 | 7 | 1d6 + 2 |
| 1 | Ours brun | 11 | 8 / 16 | 7 | 1d8 + 3 |
| 1 | Gobelours | 16 | 8 / 16 | 5 | 1d8 + 2 |
| 5 | Bulette | 17 | 12 / 24 | 10 | 2d12 + 4 |
| 5 | Gorgone | 19 | 12 / 24 | 13 | 2d12 + 5 |
| 5 | Géant des collines | 13 | 12 / 24 | 12 | 2d8 + 5 |
| 10 | Aboleth | 17 | 17 / 34 | 10 | 3d6 + 5 |
| 10 | Golem de pierre | 17 | 17 / 34 | 13 | 3d8 + 5 |
| 10 | Naga gardien | 18 | 17 / 34 | 9 | 3d8 + 4 |
| 15 | Dragon de bronze adulte | 19 | 22 / 44 | 11 | 4d10 + 7 |
| 15 | Seigneur momie | 17 | 22 / 44 | 5 | 4d6 + 4 |
| 15 | Ver pourpre | 18 | 22 / 44 | 13 | 4d8 + 2 |
| 20 | Dragon d'airain vénérable | 20 | 27 / 54 | 12 | 5d10 + 8 |
| 20 | Dragon blanc vénérable | 20 | 27 / 54 | 14 | 5d10 + 8 |
| 20 | Diantrefosse | 19 | 27 / 54 | 12 | 5d6 + 8 |

Hypothèses : le groupe est 2 combattants + 1 mage (3 héros) ou 2 combattants + 2 mages (4 héros) ; le monstre attaque une seule fois par round, sa première attaque (les monstres à plusieurs attaques par tour — Ours brun, Gobelours, Gorgone, Géant des collines, Aboleth, Naga gardien, Ver pourpre, dragons, Diantrefosse — ne sont simulés qu'avec celle-là : limite, pas une règle inventée) ; la cible du monstre est un héros vivant tiré au hasard ; les héros n'utilisent que leur attaque de base (ni sorts utilitaires, ni soins, ni recharges) ; le plafond de 100 rounds compte comme défaite.

| Niveau | Groupe | Monstre (FP) | Victoires d8 [d10] | Rounds moyens d8 [d10] | Héros tombés / combat d8 [d10] |
| ---: | --- | --- | ---: | ---: | ---: |
| 1 | 2C + 1M | Armure animée | 86 % [87 %] | 5,42 [5,34] | 0,80 [0,78] |
| 1 | 2C + 1M | Ours brun | 99 % [99 %] | 2,75 [2,69] | 0,28 [0,27] |
| 1 | 2C + 1M | Gobelours | 98 % [98 %] | 3,13 [3,09] | 0,26 [0,26] |
| 1 | 2C + 2M | Armure animée | 99 % [99 %] | 4,18 [4,07] | 0,36 [0,34] |
| 1 | 2C + 2M | Ours brun | 100 % [100 %] | 2,17 [2,11] | 0,18 [0,17] |
| 1 | 2C + 2M | Gobelours | 100 % [100 %] | 2,46 [2,39] | 0,14 [0,13] |
| 5 | 2C + 1M | Bulette | 100 % [100 %] | 4,09 [3,99] | 0,05 [0,04] |
| 5 | 2C + 1M | Gorgone | 93 % [94 %] | 6,95 [6,73] | 0,31 [0,29] |
| 5 | 2C + 1M | Géant des collines | 100 % [100 %] | 3,32 [3,22] | 0,01 [0,00] |
| 5 | 2C + 2M | Bulette | 100 % [100 %] | 3,25 [3,13] | 0,01 [0,01] |
| 5 | 2C + 2M | Gorgone | 100 % [100 %] | 5,32 [5,09] | 0,10 [0,09] |
| 5 | 2C + 2M | Géant des collines | 100 % [100 %] | 2,68 [2,58] | 0,00 [0,00] |
| 10 | 2C + 1M | Aboleth | 100 % [100 %] | 3,80 [3,73] | 0,00 [0,00] |
| 10 | 2C + 1M | Golem de pierre | 100 % [100 %] | 4,83 [4,72] | 0,00 [0,00] |
| 10 | 2C + 1M | Naga gardien | 100 % [100 %] | 3,83 [3,77] | 0,00 [0,00] |
| 10 | 2C + 2M | Aboleth | 100 % [100 %] | 3,04 [2,95] | 0,00 [0,00] |
| 10 | 2C + 2M | Golem de pierre | 100 % [100 %] | 3,81 [3,70] | 0,00 [0,00] |
| 10 | 2C + 2M | Naga gardien | 100 % [100 %] | 3,06 [2,97] | 0,00 [0,00] |
| 15 | 2C + 1M | Dragon de bronze adulte | 100 % [100 %] | 4,75 [4,63] | 0,00 [0,00] |
| 15 | 2C + 1M | Seigneur momie | 100 % [100 %] | 2,10 [2,06] | 0,00 [0,00] |
| 15 | 2C + 1M | Ver pourpre | 100 % [100 %] | 4,99 [4,86] | 0,00 [0,00] |
| 15 | 2C + 2M | Dragon de bronze adulte | 100 % [100 %] | 3,84 [3,69] | 0,00 [0,00] |
| 15 | 2C + 2M | Seigneur momie | 100 % [100 %] | 1,73 [1,70] | 0,00 [0,00] |
| 15 | 2C + 2M | Ver pourpre | 100 % [100 %] | 4,02 [3,87] | 0,00 [0,00] |
| 20 | 2C + 1M | Dragon d'airain vénérable | 100 % [100 %] | 5,11 [4,96] | 0,00 [0,00] |
| 20 | 2C + 1M | Dragon blanc vénérable | 100 % [100 %] | 5,89 [5,72] | 0,00 [0,00] |
| 20 | 2C + 1M | Diantrefosse | 100 % [100 %] | 4,64 [4,49] | 0,00 [0,00] |
| 20 | 2C + 2M | Dragon d'airain vénérable | 100 % [100 %] | 4,11 [3,94] | 0,00 [0,00] |
| 20 | 2C + 2M | Dragon blanc vénérable | 100 % [100 %] | 4,72 [4,53] | 0,00 [0,00] |
| 20 | 2C + 2M | Diantrefosse | 100 % [100 %] | 3,74 [3,59] | 0,00 [0,00] |

Dégâts par tour du mage (dégâts bruts, échecs comptés à 0, critiques compris) : d8 contre d10.

| Niveau | Monstre | d8 | d10 |
| ---: | --- | ---: | ---: |
| 1 | Armure animée | 2,48 / 2,50 | 2,81 / 2,84 |
| 1 | Ours brun | 5,05 / 5,12 | 5,84 / 5,82 |
| 1 | Gobelours | 3,22 / 3,24 | 3,66 / 3,71 |
| 5 | Bulette | 7,66 / 7,62 | 9,11 / 9,07 |
| 5 | Gorgone | 5,96 / 6,00 | 6,90 / 6,87 |
| 5 | Géant des collines | 11,15 / 11,16 | 13,20 / 13,12 |
| 10 | Aboleth | 10,40 / 10,55 | 12,13 / 11,78 |
| 10 | Golem de pierre | 10,44 / 10,39 | 12,06 / 12,20 |
| 10 | Naga gardien | 9,56 / 9,58 | 10,89 / 10,94 |
| 15 | Dragon de bronze adulte | 10,56 / 10,52 | 12,35 / 12,28 |
| 15 | Seigneur momie | 12,96 / 12,72 | 15,04 / 15,09 |
| 15 | Ver pourpre | 11,75 / 11,78 | 13,56 / 13,81 |
| 20 | Dragon d'airain vénérable | 12,90 / 12,84 | 15,16 / 15,15 |
| 20 | Dragon blanc vénérable | 12,97 / 12,77 | 15,11 / 15,02 |
| 20 | Diantrefosse | 14,34 / 14,30 | 16,91 / 17,00 |

### Constats pour Fred (combat de groupe)

> **⚠️ Relecture de Claude (1er décembre) : ces constats sous-estiment fortement les monstres.** Chaque monstre n'attaque ici qu'**une fois par round** (`atk[0]`), alors que les données donnent à la plupart d'entre eux des **attaques multiples** (un dragon adulte : morsure + deux griffes), un souffle et des actions légendaires (`act`, `leg` dans `srd-luparis.json`). Le constat n° 2 (« 100 % de victoires sans perte dès le niveau 10 ») est donc un effet de cette limite, pas une conclusion. À refaire avant d'arbitrer : WEB-001, simulation de groupe avec attaques multiples.

Mesures de la simulation du 1er décembre (20 000 combats par cas, graine 2000). À arbitrer, pas des faits établis.

1. **Le groupe perd des héros seulement aux bas niveaux, et seulement contre les plus durs.** Niveau 1 : l'Armure animée est le seul vrai danger (2C + 1M : 86 % de victoires, 0,80 héros tombé par combat ; 2C + 2M : 99 %, 0,36) ; l'Ours brun et le Gobelours tombent presque sans perte (99 % / 98 %, 0,28 / 0,26 tombés). Niveau 5 : la Gorgone reste dangereuse pour 3 héros (93 %, 0,31 tombés) ; Bulette et Géant des collines tombent sans perte. Dès le niveau 10, **aucun des 15 cas ne coûte un héros** (0,00 tombé partout).
2. **À partir du niveau 10, le groupe de 3 héros gagne toujours contre un monstre de même FP, sans perte — c'est plus facile que le repère.** 100 % de victoires en 1,7 à 5,9 rounds aux niveaux 10, 15 et 20, y compris contre les dragons de même FP (bronze adulte, blancs vénérables). Le duel (constat 3 ci-dessus) montre le contraire : le héros seul perd contre le dragon de son niveau jusqu'au niveau 10. L'écart vient du format : le monstre ne frappe qu'une fois par round et la cible est diluée entre 3 ou 4 héros, tandis que les héros concentrent leurs attaques. **Point à arbitrer :** si l'objectif est « un adversaire adapté » (gagné le plus souvent, quelques rounds, coûte des ressources, parfois un héros à terre), les FP actuels sous-estiment la difficulté d'un groupe de 3 dès le niveau 10 — soit les FP des monstres, soit la puissance des héros, doivent bouger.
3. **Le d10 du mage change peu le résultat du groupe, mais augmente nettement sa contribution.** Dégâts par tour du mage : +13 % environ à tous les niveaux (ex. niveau 10, Aboleth : 10,40 → 12,13 ; niveau 20, Diantrefosse : 14,34 → 16,91). Sur le groupe : +1 point de victoire contre l'Armure animée au niveau 1 (86 % → 87 %) et moins de héros tombés (0,80 → 0,78) ; au niveau 5, +1 point contre la Gorgone (93 % → 94 %) ; au-delà, aucun effet visible (100 % partout). Le d10 renforce le mage sans déséquilibrer le groupe.

Limites de la simulation : sorts utilitaires, soins, recharges et effets de zone non comptés ; les monstres à plusieurs attaques par tour ne frappent qu'une fois (première attaque) ; la cible du monstre est un héros vivant tiré au hasard (pas de choix tactique) ; le plafond de 100 rounds compte comme défaite (aucun combat ne l'atteint en pratique).
