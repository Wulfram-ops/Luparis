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

import math
import random
import re

# ---------------------------------------------------------------------------
# Réglage de la simulation
# ---------------------------------------------------------------------------
SEED = 1                    # graine du sens héros → monstre (reproductible)
SEED_MON = 1000             # graine du sens monstre → héros (indépendante)
SEED_GRP = 2000             # graine du combat de groupe (indépendante)
SEED_LEV = 3000             # graine du balayage des leviers (indépendante)
COMBATS = 20000             # nombre de combats par cas (consigne : au moins 20 000)
COMBATS_SWEEP = 2000        # combats par cas pour le balayage des 81 combinaisons (vitesse)
MAX_ROUNDS = 100            # plafond de rounds d'un combat de groupe (consigne) ; au-delà : défaite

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
# Combat de groupe (objectif de Fred, 1er décembre) : 3-4 héros contre un monstre
# de même FP (CR). Trois monstres variés par FP, lus dans les données (jamais
# recopiés à la main) : noms dans srd-monsters.json, défense par conv() de
# src/js/25-bestiary.js (esq = ca, maj = arrondi(7 + FP), sev = 2 × maj,
# cases = max(1, arrondi(PV / (4 + FP)))), attaques du round par
# parse_multiattack (action « Multiattack » de srd-luparis.json) et mast.
# Non simulés : souffle, actions légendaires, sorts des monstres.
# ---------------------------------------------------------------------------
GROUP_MONSTERS = {
    1: ["Armure animée", "Ours brun", "Gobelours"],
    5: ["Bulette", "Gorgone", "Géant des collines"],
    10: ["Aboleth", "Golem de pierre", "Naga gardien"],
    15: ["Dragon de bronze adulte", "Seigneur momie", "Ver pourpre"],
    20: ["Dragon d'airain vénérable", "Dragon blanc vénérable", "Diantrefosse"],
}


WORD_NUMS = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5}


def _match_atk(name, atks):
    """Retrouve l'entrée d'atk (par son nom anglais n[0]) correspondant au nom cité
    dans le texte de Multiattack : égalité, puis sans le « s » final, puis inclusion
    (ex. « stinger » → « Tail Stinger »). Aucune correspondance unique : None."""
    name = name.lower().strip()
    for a in atks:
        if a["n"][0].lower() == name:
            return a
    for a in atks:
        if a["n"][0].lower().rstrip("s") == name.rstrip("s"):
            return a
    cands = [a for a in atks if name in a["n"][0].lower() or a["n"][0].lower() in name]
    return cands[0] if len(cands) == 1 else None


def parse_multiattack(block):
    """Attaques du round d'un monstre, lues dans l'action « Multiattack » (champ act,
    texte anglais) : liste d'entrées de block["atk"], ex. [bite, claw, claw].
    Sans action Multiattack : [atk[0]]. Cas non reconnu (sorts, « or », choix) :
    atk[0] répétée autant de fois que le nombre d'attaques annoncé s'il est lisible,
    sinon une fois. Retourne (liste d'attaques, reconnu)."""
    atks = block["atk"]
    acts = block.get("act") or []
    ma = next((a for a in acts if a[0] == "Multiattack"), None)
    if ma is None:
        return [atks[0]], True
    text = ma[2].lower()
    # « makes two attacks », « makes two melee attacks », « makes one attack with its X »
    m = re.search(r"makes\s+(one|two|three|four|five)(?:\s+[a-z\-]+)?\s+attacks?", text)
    if m is None:
        return [atks[0]], False  # nombre d'attaques non lisible : une attaque
    n = WORD_NUMS[m.group(1)]
    parts = re.findall(r"\b(one|two|three|four|five)\s+with\s+its\s+([a-z][a-z\- ]*?)\s*(?:and\b|,|\.|$)", text)
    if parts and sum(WORD_NUMS[p[0]] for p in parts) == n:
        out = []
        for cnt, name in parts:
            a = _match_atk(name, atks)
            if a is None:
                break
            out += [a] * WORD_NUMS[cnt]
        else:
            return out, True
    # « makes two melee attacks » (motif géré) : le nombre est lisible, l'arme est la
    # première attaque. Cas non reconnu (sorts, « or », choix) : même repli, compté.
    if " or " in text:
        return [atks[0]] * n, False
    return [atks[0]] * n, True


def _fp_num(fp):
    """fpNum de src/js/25-bestiary.js : « 1/8 » → 1/8, sinon la valeur."""
    fp = str(fp)
    return 1.0 / float(fp.split("/")[1]) if "/" in fp else float(fp)


def _load_group_monsters():
    """Monstres du combat de groupe : défense (conv) et attaque (atk[0], mast) lus
    dans srd-monsters.json et srd-luparis.json, retrouvés par leur nom français."""
    import json
    import os

    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    with open(os.path.join(root, "srd-monsters.json"), encoding="utf-8") as f:
        mons = json.load(f)
    with open(os.path.join(root, "srd-luparis.json"), encoding="utf-8") as f:
        blocks = json.load(f)
    out = {}
    for fp, names in GROUP_MONSTERS.items():
        row = []
        for name in names:
            m = next(x for x in mons if x["n"][1].lower() == name.lower())
            b = blocks[m["id"]]
            f = _fp_num(m["fp"])
            maj = round(7 + f)
            round_atks, ma_ok = parse_multiattack(b)
            row.append(
                {
                    "name": name,
                    "esq": int(m["ca"]),
                    "maj": maj,
                    "sev": 2 * maj,
                    "vit": max(1, round(m["pv"] / (4 + f))),
                    "round": round_atks,  # attaques du round (parse_multiattack)
                    "ma_ok": ma_ok,  # False = texte non reconnu, repli atk[0]
                    "mast": b["mast"],
                    "nb_atk": len(b["atk"]),
                }
            )
        out[fp] = row
    return out


GROUP_TARGETS = _load_group_monsters()


def group_heroes(level, n_mages):
    """Groupe de héros : 2 combattants + n_mages mages (consigne), profils et défense
    des duels (PROFILES, HERO_DEF)."""
    heroes = [(PROFILES["Combattant"][level], HERO_DEF["Combattant"][level]) for _ in range(2)]
    heroes += [(PROFILES["Mage"][level], HERO_DEF["Mage"][level]) for _ in range(n_mages)]
    return heroes


def group_fight_levers(heroes, monster, mage_die, kA, kV, kB, bonusV):
    """Combat de groupe avec les leviers d'équilibrage : mêmes règles que
    group_fight, mais la défense des héros est recalculée (hero_def avec kA, kV,
    bonusV) et les dés de dégâts des monstres sont Tier × kB arrondis au
    supérieur. Le reste (attaques des héros, cibles, seuils des monstres) est
    identique. Non simulés : souffle, actions légendaires, sorts des monstres."""
    h_def = [hero_def(pname, level, kA, kV, bonusV) for (pname, level) in heroes]
    h_vit = [d["vit"] for d in h_def]
    m_vit = monster["vit"]
    for rnd in range(1, MAX_ROUNDS + 1):
        for i, (pname, level) in enumerate(heroes):
            if h_vit[i] <= 0 or m_vit <= 0:
                continue
            prof = PROFILES[pname][level]
            die = mage_die if prof["die"] == 8 else prof["die"]
            dmg = one_attack(prof["case"], monster["esq"], prof["tier"], die, prof["case"])
            if dmg > 0:
                m_vit -= monster_cases_lost(dmg, monster["maj"], monster["sev"])
        if m_vit <= 0:
            return True, rnd, h_vit.count(0)
        for a in monster["round"]:
            alive = [i for i in range(len(heroes)) if h_vit[i] > 0]
            if not alive:
                return False, rnd, h_vit.count(0)
            i = random.choice(alive)
            nd = monster_dice(a, kB)
            dmg = one_attack(a["ab"], h_def[i]["esq"], nd, a["dd"], a["mod"])
            if dmg > 0:
                h_vit[i] -= hero_cases_lost(dmg, h_def[i]["min"], h_def[i]["maj"], h_def[i]["sev"])
        if all(v <= 0 for v in h_vit):
            return False, rnd, h_vit.count(0)
    return False, MAX_ROUNDS, h_vit.count(0)


def group_heroes_pn(level, n_mages):
    """Groupe de héros comme (profil, niveau) : 2 combattants + n_mages mages."""
    return [("Combattant", level)] * 2 + [("Mage", level)] * n_mages


def simulate_group_levers(level, n_mages, monster, kA, kV, kB, bonusV, combats):
    """Moyennes sur `combats` combats de groupe avec les leviers : % de victoires,
    rounds moyens, héros tombés par combat (mage en d8, la règle)."""
    heroes = group_heroes_pn(level, n_mages)
    wins = 0
    sum_rounds = 0
    sum_fallen = 0
    for _ in range(combats):
        victory, rounds, fallen = group_fight_levers(heroes, monster, 8, kA, kV, kB, bonusV)
        wins += 1 if victory else 0
        sum_rounds += rounds
        sum_fallen += fallen
    return wins / combats, sum_rounds / combats, sum_fallen / combats


def group_fight(heroes, monster, mage_die):
    """Un combat de groupe : chaque round, chaque héros vivant attaque le monstre
    (attaque de base), puis le monstre fait toutes les attaques de son round
    (parse_multiattack), chacune contre un héros vivant tiré au hasard.
    Victoire = le monstre tombe ; défaite = tous les héros tombent (ou le plafond
    MAX_ROUNDS est atteint). Retourne (victoire, rounds, héros tombés).
    mage_die : dé du sort de base du mage (8 = règle, 10 = variante à tester —
    simulation seulement, aucune règle ne change). Non simulés : souffle, actions
    légendaires, sorts des monstres."""
    h_vit = [defn["vit"] for _, defn in heroes]
    m_vit = monster["vit"]
    for rnd in range(1, MAX_ROUNDS + 1):
        for i, (prof, _) in enumerate(heroes):
            if h_vit[i] <= 0 or m_vit <= 0:
                continue
            die = mage_die if prof["die"] == 8 else prof["die"]  # variante d10 : le mage seul
            dmg = one_attack(prof["case"], monster["esq"], prof["tier"], die, prof["case"])
            if dmg > 0:
                m_vit -= monster_cases_lost(dmg, monster["maj"], monster["sev"])
        if m_vit <= 0:
            return True, rnd, h_vit.count(0)
        for a in monster["round"]:
            alive = [i for i in range(len(heroes)) if h_vit[i] > 0]
            if not alive:
                return False, rnd, h_vit.count(0)
            i = random.choice(alive)
            dmg = one_attack(a["ab"], heroes[i][1]["esq"], a["nd"], a["dd"], a["mod"])
            if dmg > 0:
                h_vit[i] -= hero_cases_lost(dmg, heroes[i][1]["min"], heroes[i][1]["maj"], heroes[i][1]["sev"])
        if all(v <= 0 for v in h_vit):
            return False, rnd, h_vit.count(0)
    return False, MAX_ROUNDS, h_vit.count(0)


def simulate_group(level, n_mages, monster, mage_die):
    """Moyennes sur COMBATS combats de groupe : % de victoires, rounds moyens,
    héros tombés par combat."""
    heroes = group_heroes(level, n_mages)
    wins = 0
    sum_rounds = 0
    sum_fallen = 0
    for _ in range(COMBATS):
        victory, rounds, fallen = group_fight(heroes, monster, mage_die)
        wins += 1 if victory else 0
        sum_rounds += rounds
        sum_fallen += fallen
    return wins / COMBATS, sum_rounds / COMBATS, sum_fallen / COMBATS


def mage_dps(level, monster, die):
    """Dégâts bruts par tour du mage (moyenne sur COMBATS attaques, échecs à 0,
    critiques compris) — sert à la ligne « dégâts par tour du mage » d8 contre d10."""
    prof = PROFILES["Mage"][level]
    total = 0
    for _ in range(COMBATS):
        total += one_attack(prof["case"], monster["esq"], prof["tier"], die, prof["case"])
    return total / COMBATS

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

# ---------------------------------------------------------------------------
# Leviers d'équilibrage (tests, option --leviers) — simulation seulement,
# aucune règle ni donnée ne change. Les valeurs de base (kA=kV=kB=1, bonusV=0)
# reproduisent exactement HERO_DEF et les dés des monstres des données.
#   kA : facteur sur la part du niveau dans le seuil Majeur (et donc Sévère)
#   kV : facteur sur la part du niveau dans la Vitalité
#   kB : dés de dégâts des monstres = Tier × kB, arrondi au supérieur (le bonus
#        de la case ne change pas)
#   bonusV : cases de Vitalité ajoutées aux héros de tous les niveaux
# ---------------------------------------------------------------------------
LEVER_KA = [1.0, 0.75, 0.5]
LEVER_KV = [1.0, 0.75, 0.5]
LEVER_KB = [1.0, 1.5, 2.0]
LEVER_BONUSV = [0, 1, 2]

# Stats des profils (docs/equilibrage-combat.md, table « Hypothèses de calcul ») :
# Puissance, Finesse, Résistance, Physique, Mental, Tier, dé de vie.
STATS = {
    "Combattant": {  # « Deux mains »
        1:  {"P": 1, "F": 0, "R": 0, "Phy": 2, "Men": 0, "tier": 1, "dv": 6},
        5:  {"P": 2, "F": 1, "R": 0, "Phy": 2, "Men": 0, "tier": 3, "dv": 8},
        10: {"P": 3, "F": 2, "R": 2, "Phy": 3, "Men": 0, "tier": 3, "dv": 10},
        15: {"P": 4, "F": 3, "R": 3, "Phy": 3, "Men": 0, "tier": 4, "dv": 10},
        20: {"P": 4, "F": 3, "R": 3, "Phy": 4, "Men": 0, "tier": 5, "dv": 10},
    },
    "Mage": {  # « Alchimie »
        1:  {"P": 1, "F": 0, "R": 0, "Phy": 1, "Men": 2, "tier": 1, "dv": 6},
        5:  {"P": 2, "F": 0, "R": 0, "Phy": 1, "Men": 2, "tier": 3, "dv": 8},
        10: {"P": 3, "F": 2, "R": 1, "Phy": 2, "Men": 3, "tier": 3, "dv": 10},
        15: {"P": 3, "F": 3, "R": 2, "Phy": 3, "Men": 3, "tier": 4, "dv": 10},
        20: {"P": 4, "F": 2, "R": 2, "Phy": 4, "Men": 3, "tier": 5, "dv": 10},
    },
}


def hero_def(profil, niveau, kA=1.0, kV=1.0, bonusV=0):
    """Défense d'un héros recalculée depuis derived() de 35-character.js (ne
    recopie pas HERO_DEF) : esq = 10 + min(Finesse physique, plafond 5) ;
    mineur = armure (2, cuir clouté, sans bouclier) ;
    majeur = dé de vie + kA × niveau + Résistance physique + armure ;
    sévère = 2 × (dé de vie + kA × niveau + Résistance physique) + armure ;
    vitalité = 1 + arrondi sup(kV × niveau × dé de vie / 12) + bonusV.
    kA=kV=1, bonusV=0 redonne exactement HERO_DEF (vérifié par _selftest)."""
    s = STATS[profil][niveau]
    rphy = s["R"] + s["Phy"]
    fphy = s["F"] + s["Phy"]
    av = 2  # cuir clouté, sans bouclier (Hypothèses de calcul du document)
    base = s["dv"] + kA * niveau + rphy
    return {
        "esq": 10 + min(fphy, 5),
        "min": av,
        "maj": base + av,
        "sev": 2 * base + av,
        "vit": 1 + math.ceil(kV * niveau * s["dv"] / 12) + bonusV,
    }


def monster_dice(atk, kB):
    """Dés de dégâts d'une attaque de monstre avec le levier kB : Tier × kB,
    arrondi au supérieur (le bonus de la case, a["mod"], ne change pas)."""
    return max(1, math.ceil(atk["nd"] * kB))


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


def _selftest():
    """Tests simples (missions WEB-001) :
    - parse_multiattack sur 3 monstres connus : Dragon de bronze adulte (morsure +
      2 griffes), Ours brun (morsure + griffes), Bulette (sans Multiattack : une
      seule attaque) ;
    - hero_def avec les leviers à leur valeur de base (kA=kV=1, bonusV=0) redonne
      exactement HERO_DEF, pour tous les profils et niveaux ;
    - monster_dice avec kB=1 redonne le nombre de dés des données."""
    import json
    import os

    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    with open(os.path.join(root, "srd-monsters.json"), encoding="utf-8") as f:
        mons = json.load(f)
    with open(os.path.join(root, "srd-luparis.json"), encoding="utf-8") as f:
        blocks = json.load(f)
    ids = {m["n"][1].lower(): m["id"] for m in mons}
    cases = [
        ("Dragon de bronze adulte", ["Bite", "Claw", "Claw"]),
        ("Ours brun", ["Bite", "Claws"]),
        ("Bulette", ["Bite"]),
    ]
    for name, expected in cases:
        atks, ok = parse_multiattack(blocks[ids[name.lower()]])
        got = [a["n"][0] for a in atks]
        assert ok, f"selftest {name} : texte Multiattack non reconnu"
        assert got == expected, f"selftest {name} : {got} != {expected}"
    for profil in ("Combattant", "Mage"):
        for lv in LEVELS:
            got = hero_def(profil, lv)
            want = HERO_DEF[profil][lv]
            assert got == want, f"selftest hero_def {profil} {lv} : {got} != {want}"
    for row in GROUP_TARGETS.values():
        for m in row:
            for a in m["round"]:
                assert monster_dice(a, 1.0) == a["nd"], f"selftest monster_dice {m['name']}"


# ---------------------------------------------------------------------------
# Cible « combat adapté » (proposition de Claude, à valider par Fred) —
# un cas (niveau × monstre × groupe) est adapté si les trois mesures sont
# dans les bornes, selon la taille du groupe.
# ---------------------------------------------------------------------------
TARGET_ADAPTED = {
    4: {"win": (0.85, 0.97), "fallen": (0.3, 1.2), "rounds": (3, 7)},   # groupe de 4
    3: {"win": (0.70, 0.95), "fallen": (0.4, 1.5), "rounds": (3, 8)},   # groupe de 3
}


def _case_status(w, r, f, n_heroes):
    """Statut d'un cas : True = adapté ; 'trop facile' / 'trop dur' sinon.
    Trop facile : victoires au-dessus du plafond OU héros tombés sous le plancher
    OU rounds sous le plancher. Trop dur : victoires sous le plancher OU héros
    tombés au-dessus du plafond OU rounds au-dessus du plafond."""
    t = TARGET_ADAPTED[n_heroes]
    if t["win"][0] <= w <= t["win"][1] and t["fallen"][0] <= f <= t["fallen"][1] and t["rounds"][0] <= r <= t["rounds"][1]:
        return True
    if w > t["win"][1] or f < t["fallen"][0] or r < t["rounds"][0]:
        return "trop facile"
    return "trop dur"


def sweep_levers(kA, kV, kB, bonusV, combats):
    """Résultats des 30 cas (5 niveaux × 3 monstres × 2 groupes) pour une
    combinaison de leviers : liste de (niveau, n_mages, monstre, w, r, f) et
    score = nombre de cas adaptés."""
    rows = []
    for lv in LEVELS:
        for n_mages in (1, 2):
            for monster in GROUP_TARGETS[lv]:
                w, r, f = simulate_group_levers(lv, n_mages, monster, kA, kV, kB, bonusV, combats)
                rows.append((lv, n_mages, monster, w, r, f))
    score = sum(1 for lv, n_mages, monster, w, r, f in rows if _case_status(w, r, f, 2 + n_mages) is True)
    return rows, score


def run_leviers():
    """Balayage des 81 combinaisons de leviers (option --leviers) :
    1) 2 000 combats/cas sur les 81 combinaisons, classement par score ;
    2) 20 000 combats/cas sur les 5 meilleures ;
    3) effet de chaque levier seul (les autres à leur valeur de base).
    Aucune règle ni donnée ne change : les leviers sont des paramètres de
    simulation. La cible est une proposition à valider par Fred."""
    random.seed(SEED_LEV)
    combos = [(ka, kv, kb, bv) for ka in LEVER_KA for kv in LEVER_KV for kb in LEVER_KB for bv in LEVER_BONUSV]
    assert len(combos) == 81
    results = []
    for c in combos:
        _, score = sweep_levers(*c, COMBATS_SWEEP)
        results.append((score, c))
    results.sort(key=lambda x: (-x[0], x[1]))
    top5 = [c for _, c in results[:5]]

    refined = []
    for c in top5:
        rows, score = sweep_levers(*c, COMBATS)
        refined.append((c, score, rows))
    # « Meilleure » = le score le plus haut à 20 000 combats (le balayage à 2 000
    # combats est trop bruité pour départager ; cas d'usage : le rang 2 du balayage
    # passe devant le rang 1 au raffinement).
    refined.sort(key=lambda x: (-x[1], x[0]))
    best_c, best_score, best_rows = refined[0]
    base_rows = {(r[0], r[1], r[2]["name"]): r for r in sweep_levers(1.0, 1.0, 1.0, 0, COMBATS)[0]}

    off_target = []
    for lv, n_mages, monster, w, r, f in best_rows:
        st = _case_status(w, r, f, 2 + n_mages)
        if st is not True:
            off_target.append((lv, n_mages, monster, w, r, f, st))

    # Effet de chaque levier seul (les autres à leur valeur de base), 2 000 combats/cas
    solo = []
    for name, values, kwargs in (
        ("kA", LEVER_KA, "kA"),
        ("kV", LEVER_KV, "kV"),
        ("kB", LEVER_KB, "kB"),
        ("bonusV", LEVER_BONUSV, "bonusV"),
    ):
        for v in values:
            kw = {"kA": 1.0, "kV": 1.0, "kB": 1.0, "bonusV": 0}
            kw[kwargs] = v
            rows, score = sweep_levers(combats=COMBATS_SWEEP, **kw)
            l1 = [r for r in rows if r[0] == 1]
            l20 = [r for r in rows if r[0] == 20]
            solo.append(
                (name, v, score,
                 sum(r[3] for r in l1) / len(l1), sum(r[5] for r in l1) / len(l1),
                 sum(r[3] for r in l20) / len(l20), sum(r[5] for r in l20) / len(l20))
            )
    return top5, results, refined, best_c, best_score, best_rows, base_rows, off_target, solo


def main():
    _selftest()  # échoue (assert) si le parseur ne lit plus les attaques attendues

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

    # Sens 3 : combat de groupe (graine SEED_GRP, indépendante) — objectif de Fred :
    # 3-4 héros d'un niveau donné contre un monstre de même FP. Variante mage en d10
    # (simulation seulement, aucune règle ne change).
    random.seed(SEED_GRP)
    grp_rows = []
    for lv in LEVELS:
        for n_mages in (1, 2):
            for monster in GROUP_TARGETS[lv]:
                w8, r8, f8 = simulate_group(lv, n_mages, monster, 8)
                w10, r10, f10 = simulate_group(lv, n_mages, monster, 10)
                d8 = mage_dps(lv, monster, 8)
                d10 = mage_dps(lv, monster, 10)
                grp_rows.append((lv, n_mages, monster, w8, r8, f8, w10, r10, f10, d8, d10))
    return rows, mon_rows, grp_rows


def fmt(x):
    return f"{x:.2f}"


def print_table(rows, mon_rows, grp_rows):
    print()
    print("Simulations WEB-001 — nouvelle formule de dégâts (dés de Maîtrise + case de la Matrice)")
    print(f"Graines {SEED} (héros vers monstre) / {SEED_MON} (monstre vers héros) / {SEED_GRP} (groupe), {COMBATS} combats par cas.")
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

    print()
    print("Combat de groupe (objectif de Fred) : 2 combattants + mages contre un monstre de même FP.")
    print(f"Plafond {MAX_ROUNDS} rounds (au-delà : défaite). [d10] = variante du sort de base du mage en d10 (simulation seulement).")
    print("Non simulés : souffle, actions légendaires, sorts des monstres.")
    print("| Niveau | Groupe | Monstre (FP) | Attaques / round du monstre | Victoires d8 [d10] | Rounds moyens d8 [d10] | Héros tombés / combat d8 [d10] | Dégâts par tour du mage d8 [d10] |")
    print("| ---: | --- | --- | ---: | ---: | ---: | ---: | ---: |")
    for lv, n_mages, monster, w8, r8, f8, w10, r10, f10, d8, d10 in grp_rows:
        print(
            f"| {lv} | 2C + {n_mages}M | {monster['name']} "
            f"| {len(monster['round'])} "
            f"| {w8 * 100:.0f} % [{w10 * 100:.0f} %] "
            f"| {fmt(r8)} [{fmt(r10)}] "
            f"| {fmt(f8)} [{fmt(f10)}] "
            f"| {fmt(d8)} [{fmt(d10)}] |"
        )


def print_leviers(top5, results, refined, best_c, best_score, best_rows, base_rows, off_target, solo):
    ka, kv, kb, bv = best_c
    print()
    print("Leviers d'équilibrage (tests) — proposition à valider par Fred")
    print("Cible « adapté » : groupe de 4 : 85-97 % de victoires, 0,3-1,2 tombés, 3-7 rounds ; groupe de 3 : 70-95 %, 0,4-1,5 tombés, 3-8 rounds.")
    print(f"Score = cas adaptés sur 30. Balayage : {len(results)} combinaisons à {COMBATS_SWEEP} combats/cas, top 5 à {COMBATS} combats/cas.")
    print()
    print("| Rang | kA | kV | kB | bonusV | Score (2 000 combats) | Score (20 000 combats) |")
    print("| ---: | ---: | ---: | ---: | ---: | ---: | ---: |")
    ref_idx = {c: s for c, s, _ in refined}
    base_score = next(s for s, c in results if c == (1.0, 1.0, 1.0, 0))
    for i, c in enumerate(top5, 1):
        s2 = next(s for s, cc in results if cc == c)
        print(f"| {i} | {c[0]:g} | {c[1]:g} | {c[2]:g} | {c[3]} | {s2}/30 | {ref_idx[c]}/30 |")
    print(f"\nValeur actuelle (kA=kV=kB=1, bonusV=0) : {base_score}/30")
    print()
    print(f"Meilleure combinaison : kA={ka:g}, kV={kv:g}, kB={kb:g}, bonusV={bv} — {best_score}/30")
    print("| Niveau | Groupe | Monstre (FP) | Victoires | Rounds moyens | Héros tombés / combat |")
    print("| ---: | --- | --- | ---: | ---: | ---: |")
    for lv, n_mages, monster, w, r, f in best_rows:
        bw, br, bf = base_rows[(lv, n_mages, monster["name"])][3:]
        print(
            f"| {lv} | 2C + {n_mages}M | {monster['name']} "
            f"| {w * 100:.0f} % ({bw * 100:.0f} %) "
            f"| {fmt(r)} ({fmt(br)}) "
            f"| {fmt(f)} ({fmt(bf)}) |"
        )
    print()
    if off_target:
        print("Cas hors cible avec la meilleure combinaison :")
        for lv, n_mages, monster, w, r, f, st in off_target:
            print(f"  - L{lv} 2C+{n_mages}M {monster['name']} : {st} ({w * 100:.0f} %, {fmt(r)} rounds, {fmt(f)} tombés)")
    else:
        print("Aucun cas hors cible avec la meilleure combinaison.")
    print()
    print("Effet de chaque levier seul (les autres à leur valeur de base, 2 000 combats/cas) :")
    print("| Levier | Valeur | Score | Victoires niv. 1 | Tombés niv. 1 | Victoires niv. 20 | Tombés niv. 20 |")
    print("| --- | ---: | ---: | ---: | ---: | ---: | ---: |")
    for name, v, score, w1, f1, w20, f20 in solo:
        print(f"| {name} | {v:g} | {score}/30 | {w1 * 100:.0f} % | {fmt(f1)} | {w20 * 100:.0f} % | {fmt(f20)} |")


if __name__ == "__main__":
    import sys

    _selftest()
    print("selftest : OK (parse_multiattack, hero_def, monster_dice)")
    if "--leviers" in sys.argv[1:]:
        top5, results, refined, best_c, best_score, best_rows, base_rows, off_target, solo = run_leviers()
        print_leviers(top5, results, refined, best_c, best_score, best_rows, base_rows, off_target, solo)
    else:
        rows, mon_rows, grp_rows = main()
        print_table(rows, mon_rows, grp_rows)
