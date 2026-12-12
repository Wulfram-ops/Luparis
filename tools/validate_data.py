#!/usr/bin/env python3
"""Check that the data files the site reads have the shape the JavaScript expects.

    python3 tools/validate_data.py

Checks srd-monsters.json, srd-details.json, world-burgs.json, world.svg and the rules pages.
Exits 1 and lists the problems if anything is off.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from monster_v2 import hit  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SIZES = {"T", "S", "M", "L", "H", "G"}
CRS = {"0", "1/8", "1/4", "1/2", *map(str, range(1, 31))}
errors: list[str] = []


def err(msg: str) -> None:
    errors.append(msg)


def load(name: str):
    try:
        return json.loads((ROOT / name).read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        err(f"{name}: unreadable ({e})")
        return None


def check_monsters() -> set[str]:
    data = load("srd-monsters.json")
    ids: set[str] = set()
    if not isinstance(data, list) or not data:
        err("srd-monsters.json: expected a non-empty list")
        return ids
    for i, m in enumerate(data):
        where = f"srd-monsters.json[{i}]"
        if not isinstance(m, dict):
            err(f"{where}: not an object")
            continue
        if not isinstance(m.get("id"), str) or not m["id"]:
            err(f"{where}: missing id")
        elif m["id"] in ids:
            err(f"{where}: duplicate id {m['id']}")
        else:
            ids.add(m["id"])
        n = m.get("n")
        if not (isinstance(n, list) and len(n) == 2 and all(isinstance(x, str) and x for x in n)):
            err(f"{where}: n must be [english, french]")
        if m.get("fp") not in CRS:
            err(f"{where}: bad challenge rating {m.get('fp')!r}")
        if m.get("sz") not in SIZES:
            err(f"{where}: bad size {m.get('sz')!r}")
        for k in ("ca", "pv", "init"):
            if not isinstance(m.get(k), int):
                err(f"{where}: {k} must be an integer")
        if not isinstance(m.get("hab", []), list):
            err(f"{where}: hab must be a list")
        for a in m.get("atk", []) or []:
            if not all(isinstance(a.get(k), int) for k in ("k", "ab", "nd", "dd", "mod")):
                err(f"{where}: attack {a.get('n')!r} has non-integer fields")
    return ids


def check_details(ids: set[str]) -> None:
    data = load("srd-details.json")
    if not isinstance(data, dict):
        err("srd-details.json: expected an object keyed by monster id")
        return
    srd_ids = {i for i in ids if i.startswith("s-")}
    missing = srd_ids - data.keys()
    if missing:
        err(f"srd-details.json: no stat block for {len(missing)} SRD monsters, e.g. {sorted(missing)[:3]}")
    for k, v in data.items():
        if not isinstance(v, dict) or not isinstance(v.get("ab"), list) or len(v["ab"]) != 6:
            err(f"srd-details.json[{k}]: ab must hold the six ability scores")
        for sec in ("tr", "act", "leg", "rea"):
            if not all(isinstance(x, list) and len(x) == 2 for x in v.get(sec, [])):
                err(f"srd-details.json[{k}]: {sec} must be a list of [name, text]")


SCHOOLS = {"afflux", "creuset", "mirage", "horizon", "eidolon", "egide", "harmonie"}
MANA_BY_TIER = [0, 2, 6, 14, 24, 36]


def check_magic(k: str, v: dict) -> None:
    magic = v.get("magic")
    if magic is None:
        return
    vals = v.get("v")
    tiers = magic.get("tiers")
    if not isinstance(tiers, dict) or not tiers:
        err(f"srd-luparis.json[{k}]: magic.tiers must be a non-empty object")
        return
    for school, tier in tiers.items():
        if school not in SCHOOLS:
            err(f"srd-luparis.json[{k}]: magic school {school!r} is unknown")
        if not (isinstance(tier, int) and 1 <= tier <= 5):
            err(f"srd-luparis.json[{k}]: magic rank {school} = {tier!r} is out of range")
    mana = magic.get("mana")
    if not isinstance(mana, int) or mana < 0:
        err(f"srd-luparis.json[{k}]: magic.mana must be a non-negative integer")
    elif isinstance(vals, list) and len(vals) == 3:
        want = sum(MANA_BY_TIER[t] for t in tiers.values()) + max(0, vals[1]) * (max(tiers.values()) // 2)
        if mana != want:
            err(f"srd-luparis.json[{k}]: magic.mana is {mana}, expected {want}")
    spells = magic.get("spells")
    if not isinstance(spells, list) or not spells:
        err(f"srd-luparis.json[{k}]: magic.spells must be a non-empty list")
        return
    for s in spells:
        label = s.get("n") if isinstance(s, dict) else s
        if not all(isinstance(s.get(f), list) for f in ("n", "effect")):
            err(f"srd-luparis.json[{k}]: spell {label!r} needs [en, fr] name and effect")
            continue
        if not isinstance(s.get("cost"), int) or not (0 <= s["cost"] <= 5):
            err(f"srd-luparis.json[{k}]: spell {label!r} has a bad Mana cost {s.get('cost')!r}")
        if s.get("school") not in tiers:
            err(f"srd-luparis.json[{k}]: spell {label!r} uses school {s.get('school')!r} not in tiers")


def check_v2(k: str, v: dict) -> None:
    """Rules v2 (proposal, tools/monster_v2.py): the summary is consistent and every attack uses the tier's value."""
    if not all(isinstance(v.get(f), int) for f in ("lv", "pal", "arm", "esq", "att", "pa", "nrea", "dc")):
        err(f"srd-luparis.json[{k}]: the rules v2 summary (lv, pal, arm, esq, att, pa, nrea, dc) is incomplete")
        return
    if not (1 <= v["lv"] <= 30 and v["pal"] == (v["lv"] - 1) // 6 + 1):
        err(f"srd-luparis.json[{k}]: level {v['lv']} and tier {v['pal']} disagree")
    if v.get("role") not in ("n", "m", "b"):
        err(f"srd-luparis.json[{k}]: role {v.get('role')!r} is unknown")
    if v["att"] != hit(v["pal"], v.get("role", "n")):
        err(f"srd-luparis.json[{k}]: to hit {v['att']} is not the tier's value")
    vals = v.get("v")
    if not (isinstance(vals, list) and len(vals) == 3 and all(isinstance(x, int) and x <= v["att"] for x in vals)):
        err(f"srd-luparis.json[{k}]: v must hold Physical, Mental, Social, at most the to-hit value")
    elif v["dc"] != 8 + max(vals) + v["pal"]:
        err(f"srd-luparis.json[{k}]: DC {v['dc']} should be 8 + best value + tier")
    for a in v.get("atk", []):
        if a.get("ab") != v["att"] or (a.get("nd") and a.get("mod") != v["att"]):
            err(f"srd-luparis.json[{k}]: attack {a.get('n')} should hit with and add the tier's value ({v['att']})")


def check_luparis(ids: set[str]) -> None:
    data = load("srd-luparis.json")
    if not isinstance(data, dict):
        err("srd-luparis.json: expected an object keyed by monster id")
        return
    missing = {i for i in ids if i.startswith("s-")} - data.keys()
    if missing:
        err(f"srd-luparis.json: no Luparis stat block for {len(missing)} SRD monsters, e.g. {sorted(missing)[:3]}")
    for k, v in data.items():
        for sec in ("tr", "act", "leg", "rea"):
            if not all(isinstance(x, list) and len(x) in (4, 5) for x in v.get(sec, [])):
                err(f"srd-luparis.json[{k}]: {sec} entries must be [name en, name fr, text en, text fr, extra?]")
            for x in v.get(sec, []):
                rc = x[4].get("rc") if len(x) == 5 and isinstance(x[4], dict) else None
                if len(x) == 5 and not (rc and all(isinstance(rc.get(f), int) for f in ("n", "d", "r"))):
                    err(f"srd-luparis.json[{k}]: {x[0]} has a malformed recharge")
        for a in v.get("atk", []):
            if not all(isinstance(a.get(f), int) for f in ("ab", "nd", "dd", "mod")):
                err(f"srd-luparis.json[{k}]: attack {a.get('n')} has non-integer fields")
        check_magic(k, v)
        check_v2(k, v)


def check_world() -> None:
    burgs = load("world-burgs.json")
    if not isinstance(burgs, list) or not burgs:
        err("world-burgs.json: expected a non-empty list")
    else:
        seen = set()
        for b in burgs:
            if not all(k in b for k in ("i", "n", "x", "y", "c")):
                err(f"world-burgs.json: burg {b.get('n')!r} misses a field")
            elif b["c"] not in ("cap", "city", "town"):
                err(f"world-burgs.json: burg {b['n']!r} has class {b['c']!r}")
            if b.get("i") in seen:
                err(f"world-burgs.json: duplicate burg id {b.get('i')}")
            seen.add(b.get("i"))
            if not (0 <= b.get("x", -1) <= 1920 and 0 <= b.get("y", -1) <= 945):
                err(f"world-burgs.json: burg {b.get('n')!r} lies outside the map")
    svg = (ROOT / "world.svg").read_text(encoding="utf-8")
    for gid in ("w-borders", "w-burgs", "w-slabels"):
        if f'id="{gid}"' not in svg:
            err(f"world.svg: layer {gid} is missing")
    for img in ("world-lo.webp", "world-hi.webp"):
        if not (ROOT / img).is_file():
            err(f"{img} is missing")


def check_rules() -> None:
    ids = {}
    for lang in ("en", "fr"):
        page = (ROOT / "rules" / f"{lang}.html").read_text(encoding="utf-8")
        ids[lang] = re.findall(r'<h2 id="([^"]+)"', page)
        if not ids[lang]:
            err(f"rules/{lang}.html: no chapters")
    if ids.get("en") != ids.get("fr"):
        err("rules: the English and French chapters differ")


def main() -> int:
    ids = check_monsters()
    check_details(ids)
    check_luparis(ids)
    check_world()
    check_rules()
    if errors:
        print(f"{len(errors)} problem(s):")
        for e in errors[:50]:
            print("  - " + e)
        return 1
    print("Data files OK.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
