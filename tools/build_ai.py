#!/usr/bin/env python3
"""Plain files for AI assistants (ChatGPT, Claude, Gemini, local models): https://luparis.fr/llms.txt
and the /ai/ folder. GitHub Pages only serves fixed files, so these are generated from the site's
public data, no JavaScript needed to read them:

    llms.txt            index in the llms.txt format (https://llmstxt.org)
    llms-full.txt       the whole rules (French) in one text file
    ai/rules.fr.md      rules, French (from rules/fr.html)
    ai/rules.en.md      rules, English (from rules/en.html)
    ai/talents.json     talents (from src/js/30-talents-data.js)
    ai/world.json       countries and places of the world map (from world-burgs.json)
    ai/world.md         the same, readable
    ai/bestiary.json    the bestiary converted to the Luparis rules (from srd-monsters.json + srd-luparis.json)
    robots.txt, sitemap.xml

Only public material: never GM notes, transcripts, journals, characters or anything from Supabase
or a browser. Run after changing the rules, the world or the bestiary:

    python3 tools/build_ai.py            # write the files
    python3 tools/build_ai.py --check    # exit 1 if one is out of date (the CI runs this)
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://luparis.fr"


class MD(HTMLParser):
    """A small HTML → Markdown converter for the rules pages (headings, paragraphs, lists, tables)."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out: list[str] = []
        self.buf = ""
        self.skip = 0
        self.inmain = False
        self.list: list[str] = []
        self.row: list[str] | None = None
        self.rows: list[list[str]] = []
        self.cell: str | None = None
        self.head_rows = 0
        self.spans: list[bool] = []

    def flush(self, prefix: str = ""):
        t = re.sub(r"\s+", " ", self.buf).strip()
        if t:
            self.out.append(prefix + t)
        self.buf = ""

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("script", "style", "nav", "button", "svg"):
            self.skip += 1
        if self.skip:
            return
        if tag in ("h1", "h2", "h3", "h4", "p", "li", "div", "section", "details", "summary"):
            self.flush(self.list[-1] if self.list else "")
        if tag in ("ul", "ol"):
            self.list.append("- " if tag == "ul" else "1. ")
        if tag == "br":
            self.buf += " "
        if tag == "table":
            self.rows = []
            self.head_rows = 0
        if tag == "tr":
            self.row = []
        if tag in ("td", "th"):
            self.cell = ""
            if tag == "th" and not self.rows:
                self.head_rows = 1
        if tag in ("b", "strong"):
            self._emit("**")
        if tag in ("i", "em"):
            self._emit("*")
        if tag == "span":  # status tags of the rules (proposal / to finish) become [tag]
            self.spans.append("st" in (a.get("class") or "").split())
            if self.spans[-1]:
                self._emit("[")
        if tag == "a" and a.get("href", "").startswith("http"):
            self._link = a["href"]

    def _emit(self, s):
        if self.cell is not None:
            self.cell += s
        else:
            self.buf += s

    def handle_endtag(self, tag):
        if tag in ("script", "style", "nav", "button", "svg"):
            self.skip = max(0, self.skip - 1)
            return
        if self.skip:
            return
        if tag in ("b", "strong"):
            self._emit("**")
        if tag in ("i", "em"):
            self._emit("*")
        if tag == "span" and self.spans and self.spans.pop():
            self._emit("]")
        if tag in ("td", "th") and self.row is not None and self.cell is not None:
            self.row.append(re.sub(r"\s+", " ", self.cell).strip().replace("|", "\\|"))
            self.cell = None
        if tag == "tr" and self.row is not None:
            if self.row:
                self.rows.append(self.row)
            self.row = None
        if tag == "table" and self.rows:
            n = max(len(r) for r in self.rows)
            rows = [r + [""] * (n - len(r)) for r in self.rows]
            lines = ["| " + " | ".join(rows[0]) + " |", "|" + "---|" * n]
            lines += ["| " + " | ".join(r) + " |" for r in rows[1:]]
            self.out.append("\n".join(lines))
            self.rows = []
        if tag in ("h1", "h2", "h3", "h4"):
            level = {"h1": "# ", "h2": "## ", "h3": "### ", "h4": "#### "}[tag]
            t = re.sub(r"\s+", " ", self.buf).strip().strip("*")
            if t:
                self.out.append(level + t)
            self.buf = ""
        if tag in ("p", "li", "div", "summary"):
            self.flush(self.list[-1] if self.list and tag == "li" else "")
        if tag in ("ul", "ol") and self.list:
            self.flush(self.list[-1])
            self.list.pop()

    def handle_data(self, data):
        if not self.skip:
            self._emit(data)


def rules_md(lang: str) -> str:
    html = (ROOT / f"rules/{lang}.html").read_text(encoding="utf-8")
    body = html.split("<body", 1)[-1]
    p = MD()
    p.feed(body)
    p.flush()
    text = "\n\n".join(x for x in p.out if x.strip())
    text = re.sub(r"\*\*\s*\*\*", "", text)
    head = (
        f"# Luparis — {'Règles du jeu' if lang == 'fr' else 'Game rules'}\n\n"
        f"Source : {SITE}/rules/{lang}.html — {'texte généré pour les assistants IA' if lang == 'fr' else 'text generated for AI assistants'}.\n\n"
    )
    return head + text.strip() + "\n"


def talents() -> dict:
    js = (ROOT / "src/js/30-talents-data.js").read_text(encoding="utf-8")
    token = "export const TAL="
    i = js.find(token)
    if i < 0:
        token = "const TAL="
        i = js.find(token)
    return json.JSONDecoder().raw_decode(js, i + len(token))[0] if i >= 0 else {}


def world() -> tuple[dict, str]:
    burgs = json.loads((ROOT / "world-burgs.json").read_text(encoding="utf-8"))
    places = [
        {k: b.get(k) for k in ("n", "s", "c", "pop", "port", "x", "y") if b.get(k) not in (None, "")}
        for b in burgs
        if b.get("n")
    ]
    by = Counter(b.get("s") or "" for b in burgs)
    caps = {b.get("s"): b["n"] for b in burgs if b.get("c") == "cap" and b.get("s")}
    data = {
        "source": f"{SITE}/world-burgs.json",
        "note": "Places of the Luparis world map. c = cap (capital), city, town, village; s = country ('' = independent); pop = inhabitants; x, y = map coordinates.",
        "countries": [
            {"name": s, "places": n, "capital": caps.get(s, "")} for s, n in sorted(by.items(), key=lambda x: -x[1]) if s
        ],
        "places": places,
    }
    lines = [
        "# Luparis — Monde / World",
        "",
        f"Source : {SITE}/ (carte du monde) · données : {SITE}/ai/world.json",
        "",
        "## Pays / Countries",
        "",
    ]
    for c in data["countries"]:
        lines.append(f"- **{c['name']}** — {c['places']} lieux" + (f", capitale {c['capital']}" if c["capital"] else ""))
    indep = [b["n"] for b in burgs if not b.get("s") and b.get("n")]
    if indep:
        lines.append(f"- *Indépendants* — {', '.join(indep)}")
    lines += ["", "## Lieux / Places", ""]
    for s in [c["name"] for c in data["countries"]]:
        items = sorted((b for b in burgs if b.get("s") == s), key=lambda b: -(b.get("pop") or 0))
        lines.append(f"### {s}")
        lines.append(
            ", ".join(
                f"{b['n']} ({b.get('c', '')}{', port' if b.get('port') else ''}{', ' + str(b['pop']) + ' hab.' if b.get('pop') else ''})"
                for b in items
            )
        )
        lines.append("")
    return data, "\n".join(lines).rstrip() + "\n"


def bestiary() -> dict:
    mons = json.loads((ROOT / "srd-monsters.json").read_text(encoding="utf-8"))
    lu = json.loads((ROOT / "srd-luparis.json").read_text(encoding="utf-8"))
    out = []
    for m in mons:
        d = lu.get(m["id"], {})
        e = {
            "id": m["id"],
            "name": {"en": m["n"][0], "fr": m["n"][1]},
            "type": m.get("type"),
            "size": m.get("sz"),
            "level": d.get("lv"),
            "tier": d.get("pal"),
            "role": {"n": "normal", "m": "mini-boss", "b": "boss"}.get(d.get("role")),
            "hp": m.get("pv"),
            "evasion": d.get("esq"),
            "armor_per_die": d.get("arm"),
            "to_hit": d.get("att"),
            "action_points": d.get("pa"),
            "power_dc": d.get("dc"),
            "srd_ac": m.get("ca"),
        }
        if d.get("v"):
            e["values"] = dict(zip(["physical", "mental", "social"], d["v"]))
        if d.get("atk"):
            e["attacks"] = [
                {
                    "name": a["n"][1] if isinstance(a.get("n"), list) else a.get("n"),
                    "bonus": a.get("ab"),
                    "damage": f"{a.get('nd')}d{a.get('dd')}+{a.get('mod')}" if a.get("nd") else None,
                }
                for a in d["atk"]
            ]
        if d.get("magic"):
            e["magic"] = {k: d["magic"][k] for k in ("tiers", "mana") if k in d["magic"]}
        out.append({k: v for k, v in e.items() if v not in (None, "", [], {})})
    return {
        "source": f"{SITE}/ (onglet Bestiaire)",
        "note": (
            "Creatures of the SRD 5.1 (CC-BY-4.0) converted to the Luparis rules v2, a PROPOSAL (monster balance "
            "still to finish): level = 1.5 x CR, tier = level / 6 rounded up (1 Novice to 5 Myth); role normal, "
            "mini-boss or boss (legendary creatures); hp as in D&D; evasion and to_hit from the tier; armor_per_die "
            "from the D&D AC - 10 - Dex; attacks keep their D&D dice + the to_hit value; values = Physical, Mental, "
            "Social for saves and checks (d20 + value); power_dc = 8 + best value + tier. srd_ac is the original D&D "
            "value, kept for reference. magic.tiers holds the school ranks (school ids listed in schools)."
        ),
        "schools": {
            "afflux": {"fr": "Afflux", "en": "Surge"},
            "creuset": {"fr": "Alchimie", "en": "Alchemy"},
            "egide": {"fr": "Égide", "en": "Aegis"},
            "eidolon": {"fr": "Eidolon", "en": "Eidolon"},
            "harmonie": {"fr": "Harmonie", "en": "Harmony"},
            "horizon": {"fr": "Horizon", "en": "Horizon"},
            "mirage": {"fr": "Mirage", "en": "Mirage"},
        },
        "monsters": out,
    }


def llms(files: dict) -> str:
    return f"""# Luparis

> Luparis est un monde de jeu de rôle et une table de jeu en ligne (VTT) gratuite, créés par Frédéric Scraigne : carte du monde, carte de bataille, fiches de personnage, bestiaire et règles maison (matrice des intentions : Puissance/Finesse/Résistance × Physique/Mental/Social). Luparis is a tabletop RPG world and a free browser VTT with its own rules.

Le site est une application JavaScript ; les fichiers ci-dessous sont du texte ou du JSON lisibles sans JavaScript, générés à partir des données publiques du site. Rien de privé n'y figure (notes du MJ, transcriptions, fiches des joueurs, comptes : jamais).

## Règles / Rules

- [Règles (français, Markdown)]({SITE}/ai/rules.fr.md): toutes les règles du jeu
- [Rules (English, Markdown)]({SITE}/ai/rules.en.md): the whole game rules
- [Talents (JSON)]({SITE}/ai/talents.json): talents, groups, costs and effects (EN/FR)
- [Règles complètes en un fichier]({SITE}/llms-full.txt): rules in one plain-text file

## Monde / World

- [Monde (Markdown)]({SITE}/ai/world.md): pays, capitales et lieux de la carte du monde
- [Monde (JSON)]({SITE}/ai/world.json): {files['places']} lieux avec pays, type, population et coordonnées

## Bestiaire / Bestiary

- [Bestiaire (JSON)]({SITE}/ai/bestiary.json): {files['monsters']} créatures converties aux règles de Luparis (6 caractéristiques, matrice, attaques, Tier, magie)

## Optional

- [Site]({SITE}/): l'application (JavaScript)
- [Confidentialité]({SITE}/confidentialite.html)
- [Code source](https://github.com/Wulfram-ops/Luparis)
"""


def generate() -> dict[str, str]:
    wdata, wmd = world()
    best = bestiary()
    fr = rules_md("fr")
    files = {
        "ai/rules.fr.md": fr,
        "ai/rules.en.md": rules_md("en"),
        "ai/talents.json": json.dumps(talents(), ensure_ascii=False, indent=1) + "\n",
        "ai/world.json": json.dumps(wdata, ensure_ascii=False, indent=1) + "\n",
        "ai/world.md": wmd,
        "ai/bestiary.json": json.dumps(best, ensure_ascii=False, separators=(",", ":")) + "\n",
        "llms-full.txt": fr,
    }
    files["llms.txt"] = llms({"places": len(wdata["places"]), "monsters": len(best["monsters"])})
    files["robots.txt"] = f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n"
    urls = ["/", "/rules/fr.html", "/rules/en.html", "/confidentialite.html", "/llms.txt", "/llms-full.txt"] + [
        "/" + k for k in files if k.startswith("ai/")
    ]
    files["sitemap.xml"] = (
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{SITE}{u}</loc></url>\n" for u in urls)
        + "</urlset>\n"
    )
    return files


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    stale = []
    for rel, text in generate().items():
        path = ROOT / rel
        if args.check:
            if not path.exists() or path.read_text(encoding="utf-8") != text:
                stale.append(rel)
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8", newline="\n")
    if stale:
        print("Out of date (run python3 tools/build_ai.py):", ", ".join(stale))
        return 1
    print("AI files are up to date." if args.check else "AI files written: llms.txt, llms-full.txt, ai/, robots.txt, sitemap.xml")
    return 0


if __name__ == "__main__":
    sys.exit(main())
