#!/usr/bin/env python3
"""WEB-005 B: a full game session with real gestures, a GM and a player in two separate browsers.

    python tests/session_reelle.py                       # https://luparis.fr, real PeerJS
    python tests/session_reelle.py --url http://127.0.0.1:8000/

Only real gestures change the game (clicks, typing, mouse drags). `DBG` is used to READ state,
never to change it. Each step prints OK / ÉCHEC and the script goes on after a failure.
Screenshots go to tests/screenshots/ (ignored by git). It reports; it fixes nothing.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

SHOTS = Path(__file__).resolve().parent / "screenshots"
RESULTS: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    RESULTS.append((name, ok, detail))
    print(("OK     " if ok else "ÉCHEC  ") + name + ("" if ok else f" — {detail}"), flush=True)


def R(page, js: str):
    """Read-only look at the page state."""
    return page.evaluate("x => DBG(x)", js)


def until(page, js: str, ms: int = 15000) -> bool:
    try:
        page.wait_for_function("x => { try { return !!DBG(x) } catch (e) { return false } }", arg=js, timeout=ms)
        return True
    except Exception:
        return False


def cell_xy(page, x: int, y: int) -> tuple[float, float]:
    """Screen point at the centre of cell (x, y), computed by the page's own projection (read only)."""
    return tuple(R(page, f"""(() => {{
        const [vx, vy] = view({x}, {y}), [a, b] = scr(vx, vy, Math.max(H[{x}][{y}], 0)), r = cv.getBoundingClientRect();
        return [r.left + a + TW / 2, r.top + b + TW / 2];
    }})()"""))


def mine(page, cid: str):
    return json.loads(R(page, f"JSON.stringify(tokens.filter(k => k.cid === {json.dumps(cid)}).map(k => [k.id, k.x, k.y]))"))


def free_cell(page, avoid=()) -> tuple[int, int]:
    return tuple(R(page, f"""(() => {{
        const avoid = {json.dumps([list(a) for a in avoid])};
        for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 6; x++)
          if (H[x][y] > -2 && tokAt({{x, y}}) < 0 && !avoid.some(a => Math.abs(a[0] - x) < 5 && a[1] === y)
              && [1, 2, 3].every(d => H[x + d][y] > -2 && tokAt({{x: x + d, y}}) < 0)) return [x, y];
        return null;
    }})()"""))


def step(title: str, fn) -> None:
    print(f"\n== {title}", flush=True)
    try:
        fn()
    except Exception as e:  # noqa: BLE001 - report and go on
        check(title, False, f"exception : {str(e).splitlines()[0][:200]}")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="https://luparis.fr/")
    ap.add_argument("--chrome", default=None)
    args = ap.parse_args()
    base = args.url if args.url.endswith("/") else args.url + "/"
    SHOTS.mkdir(exist_ok=True)
    errors: dict[str, list[str]] = {"MJ": [], "joueur": []}
    S: dict = {}

    with sync_playwright() as p:
        browser = p.chromium.launch(**({"executable_path": args.chrome} if args.chrome else {}))
        gm_ctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        pl_ctx = browser.new_context(viewport={"width": 1400, "height": 900}, reduced_motion="reduce")
        gm, pl = gm_ctx.new_page(), pl_ctx.new_page()
        for who, page in (("MJ", gm), ("joueur", pl)):
            page.on("pageerror", lambda e, w=who: errors[w].append(str(e)))
            page.on("console", lambda m, w=who: errors[w].append(m.text) if m.type == "error" else None)

        def shot(page, name):
            page.screenshot(path=str(SHOTS / f"{name}.png"))

        def s1():
            gm.goto(base + "?debug=1")
            gm.wait_for_function("typeof DBG === 'function'")
            gm.click('.tabs a[data-v="multijoueur"]')
            gm.click("#mp_host")
            ok = until(gm, "MP.role === 'host' && MP.code && MP.peer && MP.peer.open", 20000)
            S["code"] = R(gm, "MP.code")
            shot(gm, "1_mj_ouvre")
            check("1. Le MJ ouvre une partie et obtient un code", ok and bool(S["code"]), f"code={S.get('code')!r}")

        def s2():
            # the invitation link the GM copies (debug=1 only lets the test read the state)
            pl.goto(f"{base}?debug=1&join={S['code']}#multijoueur")
            pl.wait_for_function("typeof DBG === 'function'")
            got = until(pl, "MP.got", 20000)
            check("2a. Le joueur reçoit la carte du MJ", got, R(pl, "document.getElementById('mp_box')?.innerText || ''")[:200])
            pl.wait_for_timeout(500)
            box = R(pl, "document.getElementById('mp_box')?.innerText || ''")
            check("2b. « Connexion… » a disparu", "Connexion…" not in box and "Connecting…" not in box, repr(box))
            shot(pl, "2_joueur_rejoint")
            # the player has no sheet in a fresh browser: create one, as a new player would
            if pl.locator("#mp_me option").count() <= 1:
                pl.click('.tabs a[data-v="fiche"]')
                nocamp = pl.locator('details[data-campfolder=""]')
                nocamp.locator("summary").click()
                nocamp.locator("form[data-newc] input").fill("Aelis")
                nocamp.locator("form[data-newc] button[type=submit]").click()
                until(pl, "CH.list.some(c => c.name === 'Aelis' && !MP.createPending)", 20000)
                pl.click('.tabs a[data-v="multijoueur"]')
            sel = pl.locator("#mp_me")
            if not R(pl, "MP.me"):
                values = [o.get_attribute("value") for o in sel.locator("option").all()]
                sel.select_option([v for v in values if v][0])
            ok = until(pl, "MP.me && document.getElementById('mp_place')", 15000)
            S["cid"] = R(pl, "MP.me")
            shot(pl, "2_joueur_perso")
            check("2c. Le joueur a un personnage et peut poser son pion", ok, R(pl, "document.getElementById('mp_box')?.innerText || ''")[:200])

        def s3():
            pl.click("#mp_place")
            pl.locator("#stage").wait_for(state="visible")
            x, y = free_cell(pl)
            S["cell"] = (x, y)
            pl.mouse.click(*cell_xy(pl, x, y))
            ok = until(gm, f"tokens.some(k => k.cid === {json.dumps(S['cid'])})", 15000) and until(
                pl, f"tokens.some(k => k.cid === {json.dumps(S['cid'])})", 15000)
            g, q = mine(gm, S["cid"]), mine(pl, S["cid"])
            shot(pl, "3_joueur_pion")
            check("3. Un seul pion, le même des deux côtés, à la case cliquée",
                  ok and len(g) == 1 and g == q and g[0][1:] == [x, y], f"MJ={g} joueur={q} case={x, y}")

        def s4():
            x, y = S["cell"]
            a, b = cell_xy(pl, x, y), cell_xy(pl, x + 3, y)
            pl.mouse.move(*a)
            pl.mouse.down()
            pl.mouse.move(*b, steps=12)
            pl.mouse.up()
            ok = until(gm, f"tokens.some(k => k.cid === {json.dumps(S['cid'])} && k.x === {x + 3} && k.y === {y})", 15000)
            shot(gm, "4_mj_voit_deplacement")
            check("4. Le joueur glisse son pion de 3 cases ; le MJ le voit", ok, f"MJ={mine(gm, S['cid'])} joueur={mine(pl, S['cid'])}")

        def s5():
            gm.evaluate("location.hash = '#carte'")
            if gm.locator('#tools button[data-t="up"]').count() == 0 or not gm.locator('#tools button[data-t="up"]').is_visible():
                edit = gm.locator("[data-mode='edit'], #mode_edit").first
                if edit.count():
                    edit.click()
            x, y = free_cell(gm, [S["cell"]])
            before = R(gm, f"H[{x}][{y}]")
            gm.locator('#tools button[data-t="up"]').click()
            gm.mouse.click(*cell_xy(gm, x, y))
            painted = until(gm, f"H[{x}][{y}] !== {before}", 5000)
            seen = painted and until(pl, f"H[{x}][{y}] === {R(gm, f'H[{x}][{y}]')}", 15000)
            check("5a. Le MJ relève une case ; le joueur la voit", painted and seen, f"MJ={R(gm, f'H[{x}][{y}]')} joueur={R(pl, f'H[{x}][{y}]')}")
            gm.click("#in_roll") if gm.locator("#in_roll").is_visible() else None
            ini = until(gm, "INI.o.length > 0", 5000) and until(pl, "INI.o.length > 0", 15000)
            check("5b. Le MJ lance l'initiative ; le joueur la voit", ini, f"MJ={R(gm, 'INI.o.length')} joueur={R(pl, 'INI.o.length')}")
            shot(pl, "5_joueur_relief_initiative")

        def s6():
            pl.click("#ch_tog") if pl.locator("#ch_x").is_hidden() else None
            pl.fill("#ch_x", "bonjour la table")
            pl.click("#ch_go")
            pl.select_option("#ch_to", "gm")
            pl.fill("#ch_x", "psst, MJ")
            pl.click("#ch_go")
            pub = until(gm, "CHT.some(m => (m.x || m.t || '').includes('bonjour la table'))", 10000)
            wh = until(gm, "CHT.some(m => (m.x || m.t || '').includes('psst, MJ'))", 10000)
            check("6. Le MJ reçoit le message public et le chuchotement", pub and wh, f"public={pub} chuchotement={wh}")

        def s7():
            before = mine(gm, S["cid"])
            pl.reload()
            pl.wait_for_function("typeof DBG === 'function'")
            ok = until(pl, f"MP.got && tokens.some(k => k.cid === {json.dumps(S['cid'])})", 30000)
            q = mine(pl, S["cid"])
            shot(pl, "7_joueur_recharge")
            check("7. Le joueur recharge : il revient avec le même pion, un seul", ok and q == before, f"avant={before} après={q} MP.got={R(pl, 'MP.got')}")

        def s8():
            pl.wait_for_timeout(1500)
            gm.reload()
            gm.wait_for_function("typeof DBG === 'function'")
            ok = until(gm, f"MP.role === 'host' && MP.code === {json.dumps(S['code'])}", 30000)
            back = until(pl, "MP.got && !MP.retrying", 45000)
            shot(gm, "8_mj_recharge")
            check("8. Le MJ recharge : même code, le joueur est de retour", ok and back,
                  f"code={R(gm, 'MP.code')!r} joueur={R(pl, 'document.getElementById(`mp_box`)?.innerText || ``')[:160]!r}")

        for title, fn in (("1. Ouvrir", s1), ("2. Rejoindre", s2), ("3. Poser", s3), ("4. Glisser", s4),
                          ("5. Relief et initiative", s5), ("6. Chat", s6), ("7. Le joueur recharge", s7),
                          ("8. Le MJ recharge", s8)):
            step(title, fn)
        browser.close()

    print("\n== Résumé")
    for name, ok, detail in RESULTS:
        print(("OK     " if ok else "ÉCHEC  ") + name)
    for who, errs in errors.items():
        uniq = list(dict.fromkeys(errs))[:8]
        print(f"Erreurs de console ({who}) : {len(errs)}" + "".join(f"\n  - {e[:200]}" for e in uniq))
    return sum(not ok for _, ok, _ in RESULTS)


if __name__ == "__main__":
    sys.exit(main())
