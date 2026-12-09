"""Talent data for Luparis: the single source for the talent table of the site and its rules chapter.

    python3 tools/talents.py           # write src/js/30-talents-data.js and the Talents chapter of rules/*.html
    python3 tools/talents.py --check   # exit 1 if those files no longer match this data
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JS_OUT = ROOT / "src" / "js" / "30-talents-data.js"

S = [40, 80, 160]
TAL = [
 # ---- martial
 dict(k='sneak', g='mar', c=S, n=('Sneak strike', 'Coup en traître'),
  r=[('Once per turn, when you hit with Physical Finesse a target you have advantage against, or that an ally threatens in melee: +1 Mastery die.',
      'Une fois par tour, quand tu touches en Finesse physique une cible contre qui tu as l\'avantage, ou qu\'un allié menace au contact : +1 dé de Maîtrise.'),
     ('+2 Mastery dice instead.', '+2 dés de Maîtrise à la place.'),
     ('+3 Mastery dice instead.', '+3 dés de Maîtrise à la place.')]),
 dict(k='second', g='mar', c=S[:2], n=('Second wind', 'Second souffle'), req=('Resilience +3', 'Résistance +3'), rq={'st': 'R', 'v': 3},
  r=[('Bonus action, once per short rest: regain 1 box and 2 Stamina.', 'Action bonus, une fois par repos court : tu regagnes 1 case et 2 Souffle.'),
     ('2 boxes and 4 Stamina, twice per short rest.', '2 cases et 4 Souffle, deux fois par repos court.')]),
 dict(k='dodge', g='mar', c=[80], n=('Uncanny dodge', 'Esquive instinctive'), req=('Finesse +3', 'Finesse +3'), rq={'st': 'F', 'v': 3},
  r=[('Reaction when a hit you can see lands, 2 Stamina: its damage is halved before the thresholds. Once per round.',
      'Réaction quand un coup que tu vois venir te touche, 2 Souffle : ses dégâts sont divisés par deux avant les seuils. Une fois par round.')]),
 dict(k='pas', g='mar', c=[40, 40], n=('Fleet-footed', 'Pas rapide'),
  r=[('+2 tiles of movement.', '+2 cases de déplacement.'), ('+4 tiles of movement in total.', '+4 cases de déplacement au total.')]),
  dict(k='beast', g='pac', c=S, n=('Companion', 'Compagnon'),
  r=[('A beast bound to you (Bestiary, CR 1/4 or less). It acts on your initiative when you command it (bonus action); otherwise it only defends itself. If it dies, a new one answers an 8-hour ritual.',
      'Une bête liée à toi (Bestiaire, FP 1/4 au plus). Elle agit à ton initiative sur ton ordre (action bonus) ; sinon elle se défend seulement. Si elle meurt, une autre répond à un rituel de 8 heures.'),
     ('CR 1 or less; you share its senses as an action.', 'FP 1 au plus ; tu partages ses sens par une action.'),
     ('CR 3 or less; it acts on its own without a command.', 'FP 3 au plus ; elle agit seule, sans ordre.')]),
  dict(k='pact', g='pac', c=S, n=('Pact', 'Pacte'),
  r=[('You are bound to an entity met in the story. Favors: rank + 1 per long rest. Spend a Favor to pay 2 Mana or 2 Stamina of a cost, to gain +1 Mastery on a roll (before rolling), or to call on a gift of your entity. Each Favor spent adds 1 Debt. Rank 1 gift of your entity.',
      'Tu es lié à une entité rencontrée dans le récit. Faveurs : rang + 1 par repos long. Une Faveur paie 2 Mana ou 2 Souffle d\'un coût, donne +1 Maîtrise à un jet (avant de lancer) ou appelle un don de ton entité. Chaque Faveur dépensée ajoute 1 Dette. Don de rang 1 de ton entité.'),
     ('Rank 2 gift of your entity.', 'Don de rang 2 de ton entité.'),
     ('Rank 3 gift of your entity; your Debt threshold rises by 2.', 'Don de rang 3 de ton entité ; ton seuil de Dette monte de 2.')]),
]
SF = [20, 40, 80]
PATRONS = [
 ('fiend', ('Fiend', 'Fiélon'), ('Infernal bargains, fire and ambition.', 'Marchés infernaux, feu et ambition.'),
  [('When you drop an enemy to 0 boxes, regain 2 Stamina or 2 Mana.', 'Quand tu fais tomber un ennemi à 0 case, tu regagnes 2 Souffle ou 2 Mana.'),
   ('Resistance to fire.', 'Résistance au feu.'),
   ('1 Favor when you hit: the blow costs 1 more box (once per round).', '1 Faveur quand tu touches : le coup coûte 1 case de plus (une fois par round).')]),
 ('fey', ('Archfey', 'Fée'), ('Whims, glamour and old oaths.', 'Caprices, enchantements et vieux serments.'),
  [('1 Favor: light control (pushed or slowed) on a creature you see, no roll to hit, Mental save against your DC.', '1 Faveur : contrôle léger (repoussé ou ralenti) sur une créature visible, sans jet d\'attaque, sauvegarde mentale contre ton DD.'),
   ('Advantage against charmed; you cannot be put to sleep by magic.', 'Avantage contre l\'état charmé ; la magie ne peut pas t\'endormir.'),
   ('Reaction, 1 Favor, when you lose a box: you become invisible until the end of your next turn.', 'Réaction, 1 Faveur, quand tu perds une case : tu deviens invisible jusqu\'à la fin de ton prochain tour.')]),
 ('abyss', ('Great Old One', 'Grand Ancien'), ('Whispers from beyond the stars.', 'Murmures venus d\'au-delà des étoiles.'),
  [('Telepathy with any creature within 30 ft that speaks a language.', 'Télépathie avec toute créature à 30 pieds qui parle une langue.'),
   ('Advantage against charmed and frightened; resistance to psychic damage.', 'Avantage contre charmé et effrayé ; résistance aux dégâts psychiques.'),
   ('1 Favor: a creature you see is frightened or charmed until the end of its next turn (Mental Resilience against your DC).', '1 Faveur : une créature visible est effrayée ou charmée jusqu\'à la fin de son prochain tour (Résistance mentale contre ton DD).')]),
 ('celestial', ('Celestial', 'Céleste'), ('A bright and demanding light.', 'Une lumière éclatante et exigeante.'),
  [('1 Favor, bonus action: an ally within 30 ft regains 1 box.', '1 Faveur, action bonus : un allié à 30 pieds regagne 1 case.'),
   ('Resistance to radiant damage; you shed light at will.', 'Résistance aux dégâts radiants ; tu émets de la lumière à volonté.'),
   ('2 Favors, action: an ally at 0 boxes within 30 ft gets up with 2 boxes.', '2 Faveurs, action : un allié à 0 case à 30 pieds se relève avec 2 cases.')]),
 ('dead', ('The Dead', 'Les Morts'), ('Ghosts, liches and forgotten tombs.', 'Spectres, liches et tombeaux oubliés.'),
  [('You see spirits and can ask a corpse three questions once per long rest.', 'Tu vois les esprits et peux poser trois questions à un cadavre une fois par repos long.'),
   ('Resistance to necrotic damage; advantage against poisoned.', 'Résistance aux dégâts nécrotiques ; avantage contre l\'état empoisonné.'),
   ('Once per long rest, when you drop to 0 boxes, you stay up with 1 box until the end of your next turn, then fall.', 'Une fois par repos long, quand tu tombes à 0 case, tu restes debout avec 1 case jusqu\'à la fin de ton prochain tour, puis tu tombes.')]),
 ('dragon', ('Elder dragon', 'Dragon ancien'), ('A wyrm older than kingdoms.', 'Un dragon plus vieux que les royaumes.'),
  [('Draconic scales: natural armor 2 (keep the better of natural and worn armor).', 'Écailles draconiques : armure naturelle 2 (on garde la meilleure entre armure naturelle et portée).'),
   ('1 Favor, action: breath in a 15 ft cone, your rank × d8 damage of your dragon\'s element, Physical Finesse save for half.', '1 Faveur, action : souffle en cône de 15 pieds, ton rang × d8 dégâts de l\'élément de ton dragon, Finesse physique pour moitié.'),
   ('2 Favors, bonus action: wings for 1 minute (flight at your speed).', '2 Faveurs, action bonus : des ailes pour 1 minute (vol à ta vitesse).')]),
]
STANCES = []
G = {'mar': ('Martial', 'Martiaux'), 'pac': ('Bonds and pacts', 'Liens et pactes')}

def js():
    """The JS declaration of TAL, TALG, STANCES, SFC and PATR."""
    o = {t['k']: {'g': t['g'], 'c': t['c'], 'n': list(t['n']), 'r': [list(x) for x in t['r']], **({'q': list(t['req'])} if t.get('req') else {}), **({'rq': t['rq']} if t.get('rq') else {})} for t in TAL}
    return ('export const TAL=' + json.dumps(o, ensure_ascii=False, separators=(',', ':')) + ',TALG=' + json.dumps({k: list(v) for k, v in G.items()}, ensure_ascii=False) +
            ',STANCES=' + json.dumps([list(s) for s in STANCES], ensure_ascii=False, separators=(',', ':')) + ',SFC=' + json.dumps(SF) + ',PATR=' + json.dumps({k: {'n': list(n), 'd': list(d), 'g': [list(x) for x in g]} for k, n, d, g in PATRONS}, ensure_ascii=False, separators=(',', ':')) + ';')

def esc(s): return s.replace('&', '&amp;').replace('<', '&lt;')

def html(L):
    i = 0 if L == 'en' else 1
    T = lambda en, fr: en if L == 'en' else fr
    h = [f'<h2 id="r-talents">{T("7. Talents", "7. Talents")}</h2>',
         T('<p>Talents are the class features of D&D, sold à la carte. Buy them with XP like everything else, as many as you like, as long as the story follows: a Rage needs a reason to rage, a Companion needs to be met. Rank 2 is open from level 5, rank 3 from level 11. Unless noted, a talent costs 40, 80 then 160 XP per rank.</p>',
           '<p>Les talents sont les capacités de classe de D&D, à la carte. On les achète en XP comme le reste, autant qu\'on veut, tant que le récit suit : une Rage a besoin d\'une raison de se mettre en rage, un Compagnon d\'une rencontre. Le rang 2 s\'ouvre au niveau 5, le rang 3 au niveau 11. Sauf mention, un talent coûte 40, 80 puis 160 XP par rang.</p>')]
    for g, gn in G.items():
        h.append(f'<h3>{gn[i]}</h3><table><thead><tr><th>{T("Talent", "Talent")}</th><th>{T("Effect", "Effet")}</th><th>{T("XP per rank", "XP par rang")}</th></tr></thead><tbody>')
        for t in TAL:
            if t['g'] != g: continue
            rk = '<br>'.join((f'<b>Rang {j+1} :</b> ' if L == 'fr' else f'<b>Rank {j+1}:</b> ') + esc(x[i]) for j, x in enumerate(t['r'])) if len(t['r']) > 1 else esc(t['r'][0][i])
            rq = f'<br><i>{T("Requires", "Prérequis")}{" :" if L == "fr" else ":"} {esc(t["req"][i])}</i>' if t.get('req') else ''
            h.append(f'<tr><td><b>{t["n"][i]}</b></td><td>{rk}{rq}</td><td>{", ".join(map(str, t["c"]))}</td></tr>')
        h.append('</tbody></table>')
        if g == 'mar' and STANCES:
            h.append(f'<p><b>{T("Stances", "Postures")}</b></p><table><thead><tr><th>{T("Stance", "Posture")}</th><th>{T("Effect", "Effet")}</th></tr></thead><tbody>' +
                     ''.join(f'<tr><td>{s[i]}</td><td>{esc(s[2+i])}</td></tr>' for s in STANCES) + '</tbody></table>')
    h.append(T('<p><b>Debt.</b> Each Favor spent adds 1 Debt. The GM may spend 1 Debt at any time for a complication: a vision, an order, a visible mark, a rival who smells the pact. When Debt reaches 3 × your rank (+2 at rank 3), the entity calls it in: a service to perform. Until it is done, you have no Favors; once it is done, Debt goes back to 0. Refusing breaks the pact: the talent is lost, the XP with it, and the entity remembers.</p>',
               '<p><b>Dette.</b> Chaque Faveur dépensée ajoute 1 Dette. Le MJ peut dépenser 1 Dette à tout moment pour une complication : une vision, un ordre, une marque visible, un rival qui flaire le pacte. Quand la Dette atteint 3 × ton rang (+2 au rang 3), l\'entité la réclame : un service à rendre. Tant qu\'il n\'est pas rendu, tu n\'as plus de Faveurs ; une fois rendu, la Dette retombe à 0. Refuser rompt le pacte : le talent est perdu, l\'XP avec, et l\'entité s\'en souvient.</p>'))
    h.append(f'<table><thead><tr><th>{T("Entity", "Entité")}</th><th>{T("Rank 1", "Rang 1")}</th><th>{T("Rank 2", "Rang 2")}</th><th>{T("Rank 3", "Rang 3")}</th></tr></thead><tbody>' +
             ''.join(f'<tr><td><b>{n[i]}</b><br><i>{esc(d[i])}</i></td>' + ''.join(f'<td>{esc(x[i])}</td>' for x in g) + '</tr>' for k, n, d, g in PATRONS) + '</tbody></table>')
    h.append(T('<p>The entity is yours to name: Asmodeus, the Queen of Thorns, a drowned god of Luparis. The table gives its kind.</p>', '<p>Le nom de l\'entité est à toi : Asmodée, la Reine des ronces, un dieu noyé de Luparis. Le tableau en donne la nature.</p>'))
    h.append(T('<h3>Expertise</h3><p>Pick a precise field: lockpicking, tracking, herbalism, the history of Luparis, sailing… Your checks in that field add +2, +4 then +6 (ranks 1 to 3, for 20, 40 then 80 XP). Buy it for as many fields as you like. It is the answer to "how good is my character at this", outside combat. <b>At creation, two Expertise fields at rank 1 are free</b> (like the two skills of a D&amp;D background): their 40 XP are not counted.</p>',
               '<h3>Savoir-faire</h3><p>Choisis un domaine précis : crochetage, pistage, herboristerie, histoire de Luparis, navigation… Tes tests dans ce domaine ajoutent +2, +4 puis +6 (rangs 1 à 3, pour 20, 40 puis 80 XP). Achetable pour autant de domaines que tu veux. C\'est la réponse à « mon personnage sait-il faire ça ? » hors combat. <b>À la création, deux Savoir-faire au rang 1 sont offerts</b> (comme les deux compétences d\'un historique de D&D) : leurs 40 XP ne sont pas décomptés.</p>'))
    return '\n'.join(h)


def js_file() -> str:
    return "// Generated by tools/talents.py — edit the talent data there, then run it.\n" + js() + "\n"


def with_chapter(page: str, lang: str) -> str:
    """Replace the Talents chapter (from its <h2> to the next <h2>) of a rules page."""
    a = page.find('<h2 id="r-talents">')
    b = page.find("<h2", a + 5)
    if a < 0 or b < 0:
        sys.exit(f"rules/{lang}.html: Talents chapter not found")
    return page[:a] + html(lang) + "\n" + page[b:]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true", help="only verify that the generated files are up to date")
    args = ap.parse_args()
    targets = {JS_OUT: js_file()}
    for lang in ("en", "fr"):
        page = ROOT / "rules" / f"{lang}.html"
        targets[page] = with_chapter(page.read_text(encoding="utf-8"), lang)
    stale = [p for p, text in targets.items() if not p.exists() or p.read_text(encoding="utf-8") != text]
    if args.check:
        for p in stale:
            print(f"Out of date: {p.relative_to(ROOT)} — run python3 tools/talents.py")
        return 1 if stale else 0
    for p in stale:
        p.write_text(targets[p], encoding="utf-8", newline="\n")
        print(f"written: {p.relative_to(ROOT)}")
    if not stale:
        print("Talents already up to date.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
