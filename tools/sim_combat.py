#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""WEB-001 — Simulations d'équilibrage avec la nouvelle formule de dégâts (WEB-R-001).

Nouvelle formule (décision de Fred, 30 novembre — règles FR §9 « Jets » et
src/js/35-character.js:367 « damage = Mastery dice + the Matrix cell ») :

    Dégâts = dés de Maîtrise (le Tier de la discipline) + le modificateur de la case
             de la Matrice lancée pour l'attaque (arme : la case du jet, ex. Puissance
             physique ; sort : d'habitude la Puissance mentale).

Ancienne formule (avant WEB-R-001, commit 4529597) :

    Dégâts = dés de Tier + Tier   (le bonus ajouté était la valeur du Tier).

Le nombre de dés est le même dans les deux formules (le Tier de la discipline, appelé
« Maîtrise ») ; seule la valeur ajoutée change : + Tier (ancien) → + case de la Matrice
(nouveau). Sur un 20 naturel, on double les dés de Maîtrise (le bonus n'est pas doublé).

Ce script recalcule les tableaux de docs/equilibrage-combat.md avec la nouvelle formule,
par simulation (graine fixe pour la reproductibilité), et affiche l'ancienne valeur entre
parenthèses pour comparer. Il ne change aucune règle : il mesure.

Relancer :  python3 tools/sim_combat.py

Sources des valeurs (voir les commentaires de chaque constante) :
  - règles FR : rules/fr.html (§ Attaque et DD, § Dégâts et cases, § Défense).
  - fiche / code des personnages : src/js/35-character.js (weaponDamage, derived, weaponCell).
  - bestiaire : srd-luparis.json (conv() de src/js/25-bestiary.js : Esquive = CA,
    Majeur = arrondi(7 + FP), Sévère = 2 × Majeur, cases = PV / (4 + FP)).
  - profils et cibles : docs/equilibrage-combat.md (tuples de stats et table des cibles).
"""

import random

# ---------------------------------------------------------------------------
# Réglage de la simulation
# ---------------------------------------------------------------------------
SEED = 1                    # graine fixe : résultats reproductibles (consigne WEB-001)
COMBATS = 20000             # nombre de combats par cas (consigne : au moins 20 000)

# ---------------------------------------------------------------------------
# Formule de dégâts — les deux versions
#   n_dés  : le Tier de la discipline (= « dés de Maîtrise »), invariable entre les deux.
#   bonus  : la valeur ajoutée aux dés.
#     ancien : bonus = Tier                       (commit 4529597, « + Tier »)
#     nouveau: bonus = modificateur de la case    (règles FR §9, 35-character.js:367)
#   20 naturel : les dés de Maîtrise sont doublés ; le bonus est ajouté une seule fois.
#   (src/js/35-character.js:367-372 : n = tier * (crit ? 2 : 1) ; total = somme(n dés) + mod)
# ---------------------------------------------------------------------------

# ---------------------------------------------------------------------------
# Profils (docs/equilibrage-combat.md, table « Hypothèses de calcul »)
#   Le tuple donne : Puissance, Finesse, Résistance, Physique, Mental, Tier, dé de vie.
#   case = intention + domaine (règles FR §1) :
#     Combattant « Deux mains » (arme de taille d12) → Puissance physique = Puissance + Physique
#     Mage « Alchimie » (sort de base d8)            → Puissance mentale  = Puissance + Mental
#   Le Tier (nombre de dés) vient de la 6e colonne du tuple.
# ---------------------------------------------------------------------------
PROFILES = {
    # niveau: (Tier = nb de dés, die, case_nouvelle, case_ancienne = Tier)
    "Combattant": {
        # d12 : arme de taille « Deux mains » (doc : « Le profil à deux mains utilise une arme de taille d12 »)
        1:  {"tier": 1, "die": 12, "case": 3},   # P=1, Phy=2 → P_phy=3
        5:  {"tier": 3, "die": 12, "case": 4},   # P=2, Phy=2 → P_phy=4
        10: {"tier": 3, "die": 12, "case": 6},   # P=3, Phy=3 → P_phy=6
        15: {"tier": 4, "die": 12, "case": 7},   # P=4, Phy=3 → P_phy=7
        20: {"tier": 5, "die": 12, "case": 8},   # P=4, Phy=4 → P_phy=8
    },
    "Mage": {
        # d8 : « toutes les écoles lancent le d8 » (ROADMAP §0.2) ; case = Puissance mentale (P_men)
        1:  {"tier": 1, "die": 8, "case": 3},    # P=1, Men=2 → P_men=3
        5:  {"tier": 3, "die": 8, "case": 4},    # P=2, Men=2 → P_men=4
        10: {"tier": 3, "die": 8, "case": 6},    # P=3, Men=3 → P_men=6
        15: {"tier": 4, "die": 8, "case": 6},    # P=3, Men=3 → P_men=6
        20: {"tier": 5, "die": 8, "case": 7},    # P=4, Men=3 → P_men=7
    },
}

# ---------------------------------------------------------------------------
# Cibles (docs/equilibrage-combat.md, table « Attaques des personnages »)
#   Esquive, Majeur, Sévère, Vitalité (cases) viennent de conv() (25-bestiary.js)
#   appliquée au monstre SRD indiqué, armure 0.
#   Dégâts → cases d'une cible (2 seuils, cf. conv) :
#     D < Majeur            → 1 case
#     Majeur ≤ D < Sévère   → 2 cases
#     D ≥ Sévère            → 3 cases
#   (règles FR § « Dégâts et cases » : « Du Mineur au Majeur : 1. Majeur : 2. Sévère : 3. »)
# ---------------------------------------------------------------------------
TARGETS = {
    1:  {"name": "Dragonnet d'airain",        "esq": 16, "maj": 8,  "sev": 16, "vit": 3},
    5:  {"name": "Vétéran demi-dragon rouge", "esq": 18, "maj": 12, "sev": 24, "vit": 7},
    10: {"name": "Jeune dragon rouge",        "esq": 18, "maj": 17, "sev": 34, "vit": 13},
    15: {"name": "Dragon vert adulte",        "esq": 19, "maj": 22, "sev": 44, "vit": 11},
    20: {"name": "Dragon blanc vénérable",    "esq": 20, "maj": 27, "sev": 54, "vit": 14},
}

LEVELS = [1, 5, 10, 15, 20]


def roll_die(sides):
    return random.randint(1, sides)


def damage(tier, die, bonus, crit):
    """Dégâts d'un coup qui touche. crit = 20 naturel (les dés de Maîtrise sont doublés)."""
    n = tier * (2 if crit else 1)
    total = sum(roll_die(die) for _ in range(n)) + bonus
    return max(0, total)  # « jamais négatifs » (commit 4529597)


def cases_lost(dmg, maj, sev):
    """Cases de Vitalité retirées à la cible par un coup qui touche (2 seuils)."""
    if dmg >= sev:
        return 3
    if dmg >= maj:
        return 2
    return 1  # tout coup qui touche retire au moins 1 case (le Souffle/usure est exclu ici)


def one_attack(profile, target, bonus):
    """Une attaque (un tour) : retourne les dégâts bruts infligés (0 si le coup rate)."""
    d20 = roll_die(20)
    if d20 == 1:
        return 0  # 1 naturel : rate toujours
    crit = d20 == 20
    hit = crit or (d20 + profile["case"] >= target["esq"])  # d20 + case de la Matrice ≥ Esquive
    if not hit:
        return 0
    return damage(profile["tier"], profile["die"], bonus, crit)


def turns_to_kill(profile, target, bonus):
    """Nombre de tours (attaques) pour mettre le monstre à 0 case."""
    vit = target["vit"]
    turns = 0
    while vit > 0:
        turns += 1
        dmg = one_attack(profile, target, bonus)
        if dmg > 0:
            vit -= cases_lost(dmg, target["maj"], target["sev"])
    return turns


def simulate(profile, target, bonus):
    """Moyennes sur COMBATS tirages :
       - dégâts bruts par tour  : moyenne sur COMBATS attaques indépendantes (échecs = 0, critiques compris) ;
       - tours pour mettre à terre : moyenne sur COMBATS combats complets.
    """
    sum_dmg = 0
    for _ in range(COMBATS):
        sum_dmg += one_attack(profile, target, bonus)
    avg_dmg_per_turn = sum_dmg / COMBATS

    sum_turns = 0
    for _ in range(COMBATS):
        sum_turns += turns_to_kill(profile, target, bonus)
    avg_turns = sum_turns / COMBATS

    return avg_dmg_per_turn, avg_turns


def main():
    random.seed(SEED)
    rows = []
    for lv in LEVELS:
        target = TARGETS[lv]
        for pname in ("Combattant", "Mage"):
            prof = PROFILES[pname][lv]
            new_dmg, new_turns = simulate(prof, target, prof["case"])   # nouvelle formule : + case
            old_dmg, old_turns = simulate(prof, target, prof["tier"])   # ancienne formule : + Tier
            rows.append((lv, pname, target, prof, new_dmg, new_turns, old_dmg, old_turns))
    return rows


def fmt(x):
    return f"{x:.2f}"


def print_table(rows):
    print()
    print("Simulations WEB-001 — nouvelle formule de dégâts (dés de Maîtrise + case de la Matrice)")
    print(f"Graine {SEED}, {COMBATS} combats par cas. « (ancien) » = formule + Tier, même cible.")
    print()
    print("| Niveau | Profil | Cible | Dégâts bruts par tour | Tours pour mettre le monstre à terre |")
    print("| ---: | --- | --- | ---: | ---: |")
    for lv, pname, target, prof, new_dmg, new_turns, old_dmg, old_turns in rows:
        print(
            f"| {lv} | {pname} | {target['name']} "
            f"| {fmt(new_dmg)} ({fmt(old_dmg)}) "
            f"| {fmt(new_turns)} ({fmt(old_turns)}) |"
        )


if __name__ == "__main__":
    print_table(main())
