"""Monsters on rules v2 (Fred, 10-12 December 2026): the numbers shared by tools/srd.py and tools/srd_luparis.py.

Everything here is the PROPOSAL of the rules book, chapter 10 (« Convertir un monstre de D&D », « Valeurs des
monstres »): Fred left the balance of monsters and defences « à finir ». The same numbers live in
src/js/25-bestiary.js (MON2, conv); tests/smoke.py checks that both give the same values.

- level = 1.5 × CR (1 to 30), tier = level ÷ 6 rounded up (Novice 1-6 … Myth 25-30);
- role: normal, mini-boss or boss (an SRD creature with legendary actions counts as a boss);
- HP and weapon dice unchanged; to hit = the tier's value (+3 / +3 / +4 / +4 / +5, +1 for a mini-boss or a boss),
  and that value is added to the damage, as for the heroes;
- Evasion from the table (13 / 14 / 16 / 17 / 19; mini-boss +1; agile boss +3, armoured boss +1);
- armour per damage die = AC − 10 − Dex: 0-2 none, 3-5 one, 6 and more two;
- Physical / Mental / Social = the best D&D modifier of each, at most the to-hit value; power DC = 8 + best value + tier;
- breaths, spells and healing: D&D dice × 1 (Novice), × ¾ (Adept), × ½ (Master and above);
- action points: normal 2, mini-boss 3, boss 4 (with 2 reactions).
"""
from __future__ import annotations

HIT = [3, 3, 4, 4, 5]
EVASION = [13, 14, 16, 17, 19]
RATIO = [1, 0.75, 0.5, 0.5, 0.5]
AP = {"n": 2, "m": 3, "b": 4}
REACTIONS = {"n": 1, "m": 1, "b": 2}


def rnd(x: float) -> int:
    """Round half up, like Math.round in the site."""
    return int(x + 0.5) if x >= 0 else -int(-x + 0.5)


def level(cr: float) -> int:
    return max(1, min(30, rnd(1.5 * cr)))


def tier_of(lv: int) -> int:
    return (lv - 1) // 6 + 1


def hit(tier: int, role: str) -> int:
    return HIT[tier - 1] + (0 if role == "n" else 1)


def armor(ac: int, dex: int) -> int:
    x = ac - 10 - dex
    return 0 if x <= 2 else 1 if x <= 5 else 2


def evasion(tier: int, role: str, arm: int) -> int:
    return EVASION[tier - 1] + {"n": 0, "m": 1, "b": 1 if arm >= 2 else 3}[role]


def scale_dice(n: int, tier: int) -> int:
    return max(1, rnd(n * RATIO[tier - 1]))


def summary(cr: float, ac: int, dex: int, role: str) -> dict:
    lv = level(cr)
    t = tier_of(lv)
    arm = armor(ac, dex)
    return {"lv": lv, "pal": t, "role": role, "arm": arm, "esq": evasion(t, role, arm), "att": hit(t, role),
            "pa": AP[role], "nrea": REACTIONS[role]}
