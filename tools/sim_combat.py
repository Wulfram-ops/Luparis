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

Deux sens sont simulés :
  1. héros → monstre : le personnage attaque le dragon SRD (tableau « Attaques des
     personnages ») ;
  2. monstre → héros : le dragon SRD attaque le personnage (colonne « Tours pour faire
     tomber le héros »). L'attaque du monstre vient de srd-luparis.json (atk[0]) ; la
     défense du héros (Esquive, seuils, Vitalité) vient de derived() du code, avec les
     stats et l'armure des profils du document.

Ce script recalcule les tableaux de docs/equilibrage-combat.md avec la nouvelle formule,
par simulation (graine fixe pour la reproductibilité), et affiche l'ancienne valeur entre
parenthèses pour comparer. Il ne change aucune règle : il mesure.

Relancer :  python3 tools/sim_combat.py

HYPOTHÈSES (valeurs non fixées par le document, à arbitrer par Fred) :
  - Le héros « tombe » quand sa Vitalité (cases) atteint 0. Les coups sous le seuil
    Mineur retirent 0 case (ils usent le Souffle, qui n'est pas compté ici) : ils ne
    font pas tomber le héros. En pratique le seuil Mineur (2, cuir clouté) est toujours
    sous les dégâts minimaux des dragons (≥ 4), donc tout coup qui touche retire ≥ 1 case.
  - Les deux profils portent du cuir clouté (valeur d'armure 2, légère, plafond de
    Finesse +5) et aucun bouclier — d'après « Les autres profils portent du cuir clouté »
    (Hypothèses de calcul du document).
  - Le 20 naturel double les dés de Maîtrise des deux côtés (règle générale ; code
    40-table.js:1493 « a.nd * 2 » pour les monstres).

Sources des valeurs (voir les commentaires de chaque constante) :
  - règles FR : rules/fr.html (§ Attaque et DD, § Dégâts et cases, § Défense).
  - fiche / code des personnages : src/js/35-character.js (weaponDamage, derived, weaponCell).
  - bestiaire : srd-luparis.json (conv() de src/js/25-bestiary.js : Esquive = CA,
    Majeur = arrondi(7 + FP), Sévère = 2 × Majeur, cases = PV / (4 + FP)) ; attaque et
    Tier du monstre : champs atk[0] (ab, nd, dd, mod) et mast de srd-luparis.json.
  - profils et cibles : docs/equilibrage-combat.md (tuples de stats et table des cibles).
"""

import random

# ---------------------------------------------------------------------------
# Réglage de la simulation
# ---------------------------------------------------------------------------
SEED = 1                    # graine du sens héros → monstre (reproductible)
SEED_MON = 1000             # graine du sens monstre → héros (indépendante)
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
# Défense des héros (sens monstre → héros) — derived() de 35-character.js
#   Esquive = 10 + min(Finesse physique, plafond d'armure) + bouclier (0 ici)
#   Mineur = valeur d'armure (2, cuir clouté) ; Majeur = base + armure ; Sévère = 2×base + armure
#   base = dé de vie + niveau + Résistance physique ; Vitalité = 1 + arrondi sup(niveau × dé / 12)
#   Finesse physique = Finesse + Physique ; Résistance physique = Résistance + Physique
#   (tuples de stats du document, cuir clouté, sans bouclier — voir HYPOTHÈSES)
# ---------------------------------------------------------------------------
HERO_DEF = {
    "Combattant": {
        1:  {"esq": 12, "min": 2, "maj": 11, "sev": 20, "vit": 2},
        5:  {"esq": 13, "min": 2, "maj": 17, "sev": 32, "vit": 5},
        10: {"esq": 15, "min": 2, "maj": 27, "sev": 52, "vit": 10},
        15: {"esq": 15, "min": 2, "maj": 33, "sev": 64, "vit": 14},
        20: {"esq": 15, "min": 2, "maj": 39, "sev": 76, "vit": 18},
    },
    "Mage": {
        1:  {"esq": 11, "min": 2, "maj": 10, "sev": 18, "vit": 2},
        5:  {"esq": 11, "min": 2, "maj": 16, "sev": 30, "vit": 5},
        10: {"esq": 14, "min": 2, "maj": 25, "sev": 48, "vit": 10},
        15: {"esq": 15, "min": 2, "maj": 32, "sev": 62, "vit": 14},
        20: {"esq": 15, "min": 2, "maj": 38, "sev": 74, "vit": 18},
    },
}

# ---------------------------------------------------------------------------
# Attaques des monstres (sens monstre → héros) — srd-luparis.json, atk[0]
#   ab = bonus au jet ; nd = nombre de dés ; dd = dé ; mod = bonus aux dégâts (nouvelle
#   formule, déjà « case d'attaque ») ; mast = Tier du monstre (bonus de l'ancienne formule).
#   (srd_luparis.py:396-397 : a["mod"] = a["ab"] ; 632 : "mast": cx.t)
# ---------------------------------------------------------------------------
def _load_monsters():
    """Attaque (atk[0]) et Tier (mast) de chaque dragon, lus dans srd-luparis.json et retrouvés
    par leur nom français dans srd-monsters.json : jamais recopiés à la main (relecture Claude)."""
    import json
    import os

    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    with open(os.path.join(root, "srd-luparis.json"), encoding="utf-8") as f:
        blocks = json.load(f)
    with open(os.path.join(root, "srd-monsters.json"), encoding="utf-8") as f:
        ids = {m["n"][1].lower(): m["id"] for m in json.load(f)}
    out = {}
    for lv, name in MONSTER_NAMES.items():
        b = blocks[ids[name.lower()]]
        a = b["atk"][0]
        out[lv] = {"name": name, "ab": a["ab"], "nd": a["nd"], "dd": a["dd"], "mod": a["mod"], "mast": b["mast"]}
    return out


MONSTER_NAMES = {
    1: "Dragonnet d'airain",
    5: "Vétéran demi-dragon rouge",
    10: "Jeune dragon rouge",
    15: "Dragon vert adulte",
    20: "Dragon blanc vénérable",
}
MONSTERS = _load_monsters()

# ---------------------------------------------------------------------------
# Cibles (sens héros → monstre, docs/equilibrage-combat.md, table « Attaques des personnages »)
#   Esquive, Majeur, Sévère, Vitalité (cases) viennent de conv() (25-bestiary.js)
#   appliquée au monstre SRD indiqué, armure 0.
#   Dégâts → cases d'un monstre (2 seuils, cf. conv) :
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


def damage(nd, die, bonus, crit):
    """Dégâts d'un coup qui touche. crit = 20 naturel (les dés de Maîtrise sont doublés)."""
    n = nd * (2 if crit else 1)
    total = sum(roll_die(die) for _ in range(n)) + bonus
    return max(0, total)  # « jamais négatifs » (commit 4529597)


def monster_cases_lost(dmg, maj, sev):
    """Cases de Vitalité retirées à un monstre par un coup qui touche (2 seuils, conv)."""
    if dmg >= sev:
        return 3
    if dmg >= maj:
        return 2
    return 1  # tout coup qui touche retire au moins 1 case (le Souffle/usure est exclu ici)


def hero_cases_lost(dmg, minor, maj, sev):
    """Cases de Vitalité retirées à un héros par un coup qui touche (3 seuils, règles FR).
    Sous le Mineur : 0 case (usure du Souffle, non comptée ici) — voir HYPOTHÈSES."""
    if dmg >= sev:
        return 3
    if dmg >= maj:
        return 2
    if dmg >= minor:
        return 1
    return 0


def one_attack(atk_case, esq, nd, die, bonus):
    """Une attaque (un tour) : retourne les dégâts bruts infligés (0 si le coup rate).
    atk_case = bonus au jet (case de la Matrice pour un héros, ab pour un monstre)."""
    d20 = roll_die(20)
    if d20 == 1:
        return 0  # 1 naturel : rate toujours
    crit = d20 == 20
    hit = crit or (d20 + atk_case >= esq)  # d20 + bonus au jet ≥ Esquive
    if not hit:
        return 0
    return damage(nd, die, bonus, crit)


def turns_to_kill(atk_case, nd, die, bonus, target):
    """Nombre de tours (attaques) pour mettre le monstre à 0 case."""
    vit = target["vit"]
    turns = 0
    while vit > 0:
        turns += 1
        dmg = one_attack(atk_case, target["esq"], nd, die, bonus)
        if dmg > 0:
            vit -= monster_cases_lost(dmg, target["maj"], target["sev"])
    return turns


def turns_to_fall(atk_case, nd, die, bonus, hero):
    """Nombre de tours (attaques du monstre) pour faire tomber le héros (Vitalité → 0)."""
    vit = hero["vit"]
    turns = 0
    while vit > 0:
        turns += 1
        dmg = one_attack(atk_case, hero["esq"], nd, die, bonus)
        if dmg > 0:
            vit -= hero_cases_lost(dmg, hero["min"], hero["maj"], hero["sev"])
    return turns


def simulate_hero_to_monster(profile, target, bonus):
    """Moyennes sur COMBATS tirages (sens héros → monstre) :
       - dégâts bruts par tour  : moyenne sur COMBATS attaques indépendantes (échecs = 0, critiques compris) ;
       - tours pour mettre à terre : moyenne sur COMBATS combats complets.
    """
    sum_dmg = 0
    for _ in range(COMBATS):
        sum_dmg += one_attack(profile["case"], target["esq"], profile["tier"], profile["die"], bonus)
    avg_dmg_per_turn = sum_dmg / COMBATS

    sum_turns = 0
    for _ in range(COMBATS):
        sum_turns += turns_to_kill(profile["case"], profile["tier"], profile["die"], bonus, target)
    avg_turns = sum_turns / COMBATS

    return avg_dmg_per_turn, avg_turns


def simulate_monster_to_hero(monster, hero, bonus):
    """Moyenne sur COMBATS combats (sens monstre → héros) : tours pour faire tomber le héros."""
    sum_turns = 0
    for _ in range(COMBATS):
        sum_turns += turns_to_fall(monster["ab"], monster["nd"], monster["dd"], bonus, hero)
    return sum_turns / COMBATS


def main():
    # Sens 1 : héros → monstre (graine SEED, identique à la version précédente du script)
    random.seed(SEED)
    rows = []
    for lv in LEVELS:
        target = TARGETS[lv]
        for pname in ("Combattant", "Mage"):
            prof = PROFILES[pname][lv]
            new_dmg, new_turns = simulate_hero_to_monster(prof, target, prof["case"])   # nouvelle formule : + case
            old_dmg, old_turns = simulate_hero_to_monster(prof, target, prof["tier"])   # ancienne formule : + Tier
            rows.append((lv, pname, target, prof, new_dmg, new_turns, old_dmg, old_turns))

    # Sens 2 : monstre → héros (graine SEED_MON, indépendante)
    random.seed(SEED_MON)
    mon_rows = []
    for lv in LEVELS:
        monster = MONSTERS[lv]
        for pname in ("Combattant", "Mage"):
            hero = HERO_DEF[pname][lv]
            new_turns = simulate_monster_to_hero(monster, hero, monster["mod"])   # nouvelle formule : + case
            old_turns = simulate_monster_to_hero(monster, hero, monster["mast"])  # ancienne formule : + Tier
            mon_rows.append((lv, pname, monster, hero, new_turns, old_turns))
    return rows, mon_rows


def fmt(x):
    return f"{x:.2f}"


def print_table(rows, mon_rows):
    print()
    print("Simulations WEB-001 — nouvelle formule de dégâts (dés de Maîtrise + case de la Matrice)")
    print(f"Graines {SEED} (héros vers monstre) / {SEED_MON} (monstre vers héros), {COMBATS} combats par cas.")
    print("« (ancien) » = formule + Tier, même adversaire.")
    print()
    print("| Niveau | Profil | Cible | Dégâts bruts par tour | Tours pour mettre le monstre à terre | Tours pour faire tomber le héros |")
    print("| ---: | --- | --- | ---: | ---: | ---: |")
    # index des lignes monstre → héros par (niveau, profil)
    mon_idx = {(r[0], r[1]): r for r in mon_rows}
    for lv, pname, target, prof, new_dmg, new_turns, old_dmg, old_turns in rows:
        mnew, mold = mon_idx[(lv, pname)][4], mon_idx[(lv, pname)][5]
        print(
            f"| {lv} | {pname} | {target['name']} "
            f"| {fmt(new_dmg)} ({fmt(old_dmg)}) "
            f"| {fmt(new_turns)} ({fmt(old_turns)}) "
            f"| {fmt(mnew)} ({fmt(mold)}) |"
        )


if __name__ == "__main__":
    rows, mon_rows = main()
    print_table(rows, mon_rows)
