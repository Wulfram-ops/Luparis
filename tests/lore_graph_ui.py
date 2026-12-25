#!/usr/bin/env python3
"""The encyclopedia as a graph (src/js/39b-lore-graph.js) in a browser, in front of the real database rules.

    python3 tests/lore_graph_ui.py [--shots DIR]

Same bridge as lore_ui.py: what each role sees is what the rules give it. Invented pages only.
"""

from __future__ import annotations

import argparse
import functools
import http.server
import json
import random
import sys
import threading
from pathlib import Path

import lore_ui as base
from lore_ui import FRED, GINA, LEA, ROOT, SB, TOM, Db, check
from playwright.sync_api import sync_playwright

# title: (kind, review, nature, audience, revealed to the group, links)
PAGES = {
    "Port-Brume": ("lieu", "valide", "canon", "public", 0, ["La Baleine grise", "Phare du Nord", "Guilde des passeurs", "Maître Orlan"]),
    "Phare du Nord": ("lieu", "valide", "canon", "public", 0, ["Port-Brume", "Le Gardien sans nom"]),
    "La Baleine grise": ("lieu", "valide", "canon", "public", 0, ["Maître Orlan", "Fête des lanternes"]),
    "Maître Orlan": ("personnage", "valide", "canon", "public", 0, ["Guilde des passeurs", "Culte du Kraken"]),
    "Guilde des passeurs": ("faction", "valide", "canon", "public", 0, ["Port-Brume", "Carte des hauts-fonds"]),
    "Fête des lanternes": ("evenement", "valide", "croyance", "public", 0, ["Port-Brume", "Déesse des marées"]),
    "Déesse des marées": ("divinite", "valide", "mythe", "public", 0, ["Phare du Nord"]),
    "Carte des hauts-fonds": ("objet", "valide", "canon", "public", 0, ["Récif des cloches"]),
    "Récif des cloches": ("lieu", "valide", "rumeur", "proprietaire", 1, ["Phare du Nord", "Culte du Kraken", "Sirènes de verre"]),
    "Sirènes de verre": ("creature", "valide", "rumeur", "proprietaire", 1, ["Déesse des marées"]),
    "Culte du Kraken": ("faction", "valide", "canon", "proprietaire", 0, ["Récif des cloches", "Maître Orlan", "Le Gardien sans nom"]),
    "Le Gardien sans nom": ("personnage", "a_verifier", "hypothese", "proprietaire", 0, ["Phare du Nord"]),
    "École des vents": ("ecole", "brouillon", "hypothese", "proprietaire", 0, ["Port-Brume"]),
    "Peuple des dunes": ("peuple", "valide", "canon", "public", 0, []),
}
HIDDEN = ("Kraken", "Gardien", "École des vents")


def run(shots: Path | None) -> None:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a) -> None:
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_address[1]}/index.html?debug=1#monde"
    db = Db()
    for u, n in ((FRED, "Fred"), (GINA, "Gina"), (LEA, "Léa"), (TOM, "Tom")):
        db(sql="insert into auth.users values ($1)", params=[u])
        db(sql="insert into profiles (id, name) values ($1, $2)", params=[u, n])
    db(sql="insert into owners values ($1)", params=[FRED])
    camp = db(sql="insert into campaigns (name, created_by, owner_id) values ('Tyranny', $1, $1) returning id", params=[FRED])[0]["id"]
    for u, r in ((FRED, "gm"), (GINA, "gm"), (LEA, "player"), (TOM, "player")):
        db(sql="insert into members values ($1, $2, $3)", params=[camp, u, r])
    grp = db(uid=FRED, table="campaign_groups", op="insert", values={"campaign_id": camp, "name": "Éclaireurs"})[0]["id"]
    db(uid=FRED, table="campaign_group_members", op="insert", values={"group_id": grp, "campaign_id": camp, "user_id": LEA})
    ids = {}
    for t, (kind, review, nature, audience, shown, links) in PAGES.items():
        a = db(rpc="lore_create", uid=FRED, args={"p_campaign": None, "p": {"title": t, "kind": kind, "summary": f"Résumé de {t}", "body": " ".join(f"[[{x}]]" for x in links)}})
        db(rpc="lore_set_status", uid=FRED, args={"p_id": a["id"], "p_rev": a["rev"], "p_review": review, "p_nature": nature, "p_audience": audience})
        ids[t] = a["id"]
        if shown:
            db(rpc="lore_reveal", uid=FRED, args={"p_id": a["id"], "p_campaign": camp, "p_group": grp})

    with sync_playwright() as p:
        try:
            browser = p.chromium.launch()
        except Exception:  # noqa: BLE001 - the workspace may only have the system's Chrome
            browser = p.chromium.launch(channel="chrome")
        calls: list[dict] = []

        def bridge(line: str) -> str:
            calls.append(json.loads(line))
            return db.raw(line)

        def new_page(**kw):
            ctx = browser.new_context(locale="fr-FR", **kw)
            ctx.add_init_script("""if (!localStorage.getItem('luparis-prefs')) localStorage.setItem('luparis-prefs', '{"lang":"fr","unit":"m"}')""")
            pg = ctx.new_page()
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.expose_function("__db", bridge)
            pg.goto(url)
            pg.wait_for_function("typeof DBG === 'function'")
            return pg

        errors: list[str] = []
        page = new_page(viewport={"width": 1440, "height": 900})

        def idle(pg=page) -> None:
            pg.wait_for_timeout(60)
            pg.wait_for_function("!DBG('LO.busy')")
            pg.wait_for_timeout(40)

        def sign(uid: str | None, pg=page, c: str = "") -> None:
            pg.evaluate(f"""u => {{ const mk = {SB};
              return DBG('(sb, u) => (CLOUD.sb = sb, CLOUD.user = u && {{ id: u }}, CLOUD.owner = u === "{FRED}", campLoad())')(u ? mk(u) : null, u); }}""", uid)
            pg.wait_for_timeout(250)
            if uid:
                pg.locator("#lo_camp").select_option(c)
                idle(pg)

        def open_graph(pg=page) -> None:
            pg.locator('[data-lo="graph"]').click()
            idle(pg)
            pg.wait_for_function("DBG('!LG.g || LG.g.heat === 0')", timeout=15000)
            pg.wait_for_timeout(120)

        titles = lambda pg=page: set(pg.evaluate("DBG('LG.nodes.map(n => n.title)')"))  # noqa: E731
        links = lambda pg=page: {frozenset(x) for x in pg.evaluate("DBG('LG.g.links.map(([a, b]) => [LG.nodes[a].title, LG.nodes[b].title])')")}  # noqa: E731
        spot = lambda t, pg=page: pg.evaluate("t => { const c = document.getElementById('lg_canvas'); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(), i = DBG('LG.nodes').findIndex(n => n.title === t), [x, y] = DBG('lgToScreen')(i); return [r.left + x, r.top + y]; }", t)  # noqa: E731
        painted = lambda pg=page: pg.evaluate("() => { const c = document.getElementById('lg_canvas'); if (!c || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; return n; }")  # noqa: E731
        box = page.locator("#lore_box")

        def shot(name: str, pg=page) -> None:
            if shots:
                pg.evaluate("document.getElementById('lore_box').scrollIntoView({block:'start'})")
                pg.evaluate("scrollBy(0, -70)")
                pg.wait_for_timeout(150)
                pg.screenshot(path=str(shots / f"{name}.png"))

        # ---- the owner
        sign(FRED)
        open_graph()
        check("owner: every page, drafts too", titles() == set(PAGES), titles() ^ set(PAGES))
        check("owner: a page alone is there too, and something is painted", "Peuple des dunes" in titles() and painted() > 5000)
        check("the canvas says what it is without the picture", "14 pages" in page.locator("#lg_canvas").get_attribute("aria-label"))
        check("the picture sits in its place, under the search and above the legend", page.evaluate("() => { const r = s => document.querySelector(s).getBoundingClientRect(), c = r('#lg_canvas'); return c.top >= r('.lg-bar').bottom && c.bottom <= r('.lg-kinds').top && c.left >= r('.lg').left - 1 && c.height > 300; }"))
        shot("graphe-1-proprietaire")
        # ---- it rests
        n0 = page.evaluate("() => { const o = DBG('lgDraw'); window.__f = 0; const r = window.requestAnimationFrame; window.requestAnimationFrame = f => (window.__f++, r(f)); return 1; }")
        c0 = len(calls)
        page.wait_for_timeout(900)
        check("still: nothing is drawn, computed or asked any more", n0 and page.evaluate("DBG('lgFrame')") == 0 and page.evaluate("DBG('LG.g.heat')") == 0 and len(calls) == c0)
        # ---- filters
        page.locator("#lg_nature").select_option("rumeur")
        check("filter by nature", page.evaluate("DBG('LG.nodes.filter((n, i) => LG.show[i]).map(n => n.title)')") == ["Récif des cloches", "Sirènes de verre"])
        page.locator("#lg_nature").select_option("")
        page.locator("#lg_review").select_option("brouillon")
        check("filter by state", page.evaluate("DBG('LG.nodes.filter((n, i) => LG.show[i]).map(n => n.title)')") == ["École des vents"])
        page.locator("#lg_review").select_option("")
        page.locator('[data-lgkind="lieu"]').click()
        check("a kind is taken out and put back", page.evaluate("DBG('LG.show.filter(Boolean).length')") == 10 and page.locator('[data-lgkind="lieu"]').get_attribute("aria-pressed") == "false")
        page.locator('[data-lgkind="lieu"]').click()
        # ---- search
        page.locator("#lg_q").fill("krak")
        check("search proposes the page", page.locator("#lg_found button").all_inner_texts() == ["Culte du Kraken"])
        page.locator("#lg_q").press("Enter")
        page.wait_for_timeout(600)
        x, y = spot("Culte du Kraken")
        r = page.locator("#lg_canvas").bounding_box()
        check("Enter centres on it", abs(x - r["x"] - r["width"] / 2) < 3 and abs(y - r["y"] - r["height"] / 2) < 3, [x, y, r])
        check("its card names what it is linked to", "Maître Orlan" in page.locator("#lg_card").inner_text() and "Récif des cloches" in page.locator("#lg_card").inner_text())
        shot("graphe-2-recherche")
        page.locator("#lg_card [data-lggo]", has_text="Maître Orlan").click()
        page.wait_for_timeout(600)
        check("from one page to the next", page.evaluate("DBG('LG.nodes[LG.pick].title')") == "Maître Orlan")
        page.locator("#lg_q").fill("zzz")
        check("nothing found is said", "Aucune page" in page.locator("#lg_found").inner_text())
        page.locator("#lg_q").fill("")
        # ---- zoom, move, keyboard
        page.locator('[data-lg="fit"]').click()
        page.wait_for_timeout(600)
        k = page.evaluate("DBG('LG.view.k')")
        x, y = spot("Port-Brume")
        sy = page.evaluate("scrollY")
        page.mouse.move(x, y)
        page.mouse.wheel(0, -240)
        page.wait_for_timeout(120)
        x2, y2 = spot("Port-Brume")
        check("the wheel zooms on the point under the mouse, the page does not scroll", page.evaluate("DBG('LG.view.k')") > k * 1.2 and abs(x - x2) < 2 and abs(y - y2) < 2 and page.evaluate("scrollY") == sy, [x, y, x2, y2])
        r = page.locator("#lg_canvas").bounding_box()
        page.mouse.move(r["x"] + 8, r["y"] + 8)
        vx = page.evaluate("DBG('LG.view.x')")
        page.mouse.down()
        page.mouse.move(r["x"] + 90, r["y"] + 40, steps=4)
        page.mouse.up()
        check("dragging moves the picture and opens nothing", page.evaluate("DBG('LG.view.x')") < vx and page.locator("#lg_canvas").count() == 1)
        page.locator("#lg_canvas").focus()
        page.keyboard.press("0")
        page.wait_for_timeout(600)
        page.keyboard.press("+")
        check("keyboard: 0 shows everything, + zooms", abs(page.evaluate("DBG('LG.view.k')") / k - 1.25) < 0.05)
        # ---- a page dragged keeps its place, a click opens it
        page.keyboard.press("0")
        page.wait_for_timeout(600)
        x, y = spot("Peuple des dunes")
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 60, y + 30, steps=5)
        page.mouse.up()
        check("a page can be dragged without opening", page.locator("#lg_canvas").count() == 1)
        page.wait_for_function("DBG('LG.g.heat') === 0", timeout=15000)
        page.wait_for_timeout(100)
        x, y = spot("Récif des cloches")
        page.mouse.move(x, y)
        page.wait_for_timeout(80)
        check("under the pointer: that page and its neighbours stand out", page.evaluate("DBG('LG.nodes[LG.hot].title')") == "Récif des cloches")
        page.mouse.click(x, y)
        idle()
        check("a click opens the page", box.locator("h3").inner_text() == "Récif des cloches" and page.locator("#lg_canvas").count() == 0)
        pos = page.evaluate("DBG('[LG.g.x[0], LG.g.y[0]]')")
        open_graph()
        check("back to the graph: same places, the page just read is marked", page.evaluate("DBG('[LG.g.x[0], LG.g.y[0]]')") == pos and page.evaluate("DBG('LG.nodes[LG.pick].title')") == "Récif des cloches")

        # ---- the player of the group
        sign(LEA, c=camp)
        check("another account: the graph of the previous one is gone", page.evaluate("DBG('LG.nodes.length')") == 0 and page.locator("#lg_canvas").count() == 0)
        calls.clear()
        open_graph()
        want = {t for t, v in PAGES.items() if v[1] == "valide" and (v[3] == "public" or v[4])}
        check("player of the group: public and revealed pages only", titles() == want, titles() ^ want)
        pairs = {frozenset((t, x)) for t in want for x in PAGES[t][5] if x in want}
        check("…linked among themselves only", links() == pairs, links() ^ pairs)
        text = box.inner_html() + page.evaluate("DBG('JSON.stringify([LG.nodes, LG.g.links, LO.list, LO.art])')") + (page.locator("#lg_canvas").get_attribute("aria-label") or "")
        check("…no name of a hidden page anywhere in the page", not any(h in text for h in HIDDEN), [h for h in HIDDEN if h in text])
        check("…and it does not say what a page is worth: no filter by nature or state", page.locator("#lg_nature, #lg_review").count() == 0)
        page.locator("#lg_q").fill("kraken")
        check("…a search for a hidden name is a search for nothing", "Aucune page" in page.locator("#lg_found").inner_text())
        page.locator("#lg_q").fill("")
        check("the graph is one request, not one per page", [c["rpc"] for c in calls if c.get("rpc")] == ["lore_graph"], calls)
        shot("graphe-3-joueuse-du-groupe")
        # hidden again while she looks at it
        db(rpc="lore_reveal", uid=FRED, args={"p_id": ids["Sirènes de verre"], "p_campaign": camp, "p_group": grp, "p_on": False})
        x, y = spot("Sirènes de verre")
        page.mouse.click(x, y)
        idle()
        check("a page hidden meanwhile does not open", "Inconnu" in box.locator(".jr-msg").inner_text() and "Résumé de Sirènes" not in box.locator(".jr-main").inner_text(), box.inner_text())
        page.locator('[data-lo="reload"]').click()
        idle()
        open_graph()
        check("…and has left the graph", "Sirènes de verre" not in titles())
        db(rpc="lore_reveal", uid=FRED, args={"p_id": ids["Sirènes de verre"], "p_campaign": camp, "p_group": grp})
        # ---- the other player
        sign(TOM, c=camp)
        open_graph()
        pub = {t for t, v in PAGES.items() if v[1] == "valide" and v[3] == "public"}
        check("other player: public pages only, nothing of what the group was shown", titles() == pub and "Récif" not in box.inner_html(), titles() ^ pub)
        shot("graphe-4-autre-joueur")
        # ---- closed when in doubt
        page.evaluate("""() => DBG('f => { const o = CLOUD.sb.rpc; CLOUD.sb.rpc = (n, a) => n === "lore_graph" ? Promise.resolve(f) : o(n, a); }')({ data: null, error: { code: 'PGRST202', message: 'x' } })""")
        page.locator('[data-lo="reload"]').click()
        idle()
        check("the database refuses: no picture, not the previous one either", page.locator("#lg_canvas").count() == 0 and page.evaluate("DBG('LG.nodes.length')") == 0 and "ne peut pas être affiché" in box.inner_text())
        page.evaluate("""() => DBG('f => { const o = CLOUD.sb.rpc; CLOUD.sb.rpc = (n, a) => n === "lore_graph" ? Promise.resolve(f) : o(n, a); }')({ data: { nodes: [{ id: 1 }], links: [] }, error: null })""")
        page.locator('[data-lo="reload"]').click()
        idle()
        check("an answer of another shape: nothing is drawn", page.locator("#lg_canvas").count() == 0 and page.evaluate("DBG('LG.nodes.length')") == 0)
        # ---- visitor
        sign(None)
        check("visitor: no encyclopedia, no graph, no picture left", box.is_hidden() and box.inner_html() == "" and page.evaluate("DBG('LG.nodes.length + lgCanvas.width')") == 0)
        check("nothing of it is kept in the browser", page.evaluate("!Object.values({...localStorage}).join().includes('Port-Brume')"))

        # ---- the rest of the screen still works around it
        sign(FRED)
        open_graph()
        box.locator('[data-lo="new"]').click()
        idle()
        check("a new page leaves the graph for the editor", box.locator("#lo_form").count() == 1 and page.locator("#lg_canvas").count() == 0)
        box.locator('[data-lo="graph"]').click()
        idle()
        check("the graph does not throw away a page being written", box.locator("#lo_form").count() == 1 and "Enregistre ou annule" in box.inner_text())
        box.locator('[data-lo="cancel"]').click()
        idle()
        open_graph()
        page.evaluate("document.documentElement.dataset.theme = 'light'")
        page.wait_for_timeout(200)
        check("the light theme: other inks, at once", page.evaluate("DBG('lgInks().paper')") == page.evaluate("getComputedStyle(document.getElementById('lg_canvas')).backgroundColor") == "rgb(244, 234, 212)")
        shot("graphe-5-theme-clair")
        page.evaluate("DBG('langSet(\"en\"), applyLang()')")
        page.wait_for_timeout(100)
        check("in English too", "See all" in box.inner_text() and "Graph of" in page.locator("#lg_canvas").get_attribute("aria-label"))
        sign(None)

        # ---- hundreds of pages
        rnd = random.Random(7)
        db(sql="select set_config('request.jwt.claim.sub', $1, false)", params=[FRED])
        for i in range(400):
            ks = list(base_kinds)
            to = " ".join(f"[[Lieu-dit {rnd.randrange(max(1, i // 3 + 1))}]]" for _ in range(rnd.choice((1, 1, 2, 3))))
            db(rpc="lore_create", uid=FRED, args={"p_campaign": None, "p": {"title": f"Lieu-dit {i}", "kind": rnd.choice(ks), "body": to}})
        page.evaluate("document.documentElement.dataset.theme = 'dark'; DBG('langSet(\"fr\"), applyLang()')")
        sign(FRED)
        page.locator('[data-lo="graph"]').click()
        idle()
        page.wait_for_function("DBG('LG.g && LG.g.heat === 0')", timeout=40000)
        page.wait_for_timeout(200)
        ms = page.evaluate("() => { const d = DBG('lgDraw'), t = performance.now(); for (let i = 0; i < 20; i++) d(); document.getElementById('lg_canvas').getContext('2d').getImageData(0, 0, 1, 1); return (performance.now() - t) / 20; }")
        print(f"     {page.evaluate('DBG(`LG.nodes.length`)')} pages, {page.evaluate('DBG(`LG.g.links.length`)')} links: {ms:.1f} ms a picture (no graphics card)")
        check("414 pages: a picture costs less than a frame at 30 per second, even without a graphics card", ms < 33, ms)
        shot("graphe-6-414-pages")

        # ---- a phone, with fingers
        ph = new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, device_scale_factor=2)
        db(sql="update lore_articles set deleted_at = now() where title like 'Lieu-dit%'")
        sign(LEA, ph, camp)
        open_graph(ph)
        check("phone: nothing overflows, the picture is there", ph.evaluate("document.getElementById('lore_box').scrollWidth <= document.getElementById('lore_box').clientWidth + 1") and painted(ph) > 3000)
        cv = ph.locator("#lg_canvas").bounding_box()
        check("phone: it leaves room to scroll the page", cv["height"] < 844 * 0.65)
        ph.locator("#lg_canvas").scroll_into_view_if_needed()
        k = ph.evaluate("DBG('LG.view.k')")
        # two fingers going apart
        ph.evaluate("""() => { const c = document.getElementById('lg_canvas'), r = c.getBoundingClientRect(), e = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: r.left + x, clientY: r.top + y, bubbles: true, button: 0 }));
          e('pointerdown', 11, 150, 200); e('pointerdown', 12, 210, 200); for (let i = 1; i < 7; i++) { e('pointermove', 11, 150 - i * 8, 200); e('pointermove', 12, 210 + i * 8, 200); } e('pointerup', 11, 102, 200); e('pointerup', 12, 258, 200); }""")
        check("phone: two fingers zoom, and open nothing", ph.evaluate("DBG('LG.view.k')") > k * 1.8 and ph.locator("#lg_canvas").count() == 1, [k, ph.evaluate("DBG('LG.view.k')")])
        ph.locator('[data-lg="fit"]').click()
        ph.wait_for_timeout(600)
        shot("graphe-7-telephone", ph)
        ph.locator("#lg_canvas").scroll_into_view_if_needed()
        x, y = spot("Port-Brume", ph)
        ph.touchscreen.tap(x, y)
        idle(ph)
        check("phone: a tap opens the page", ph.locator("#lore_box h3").inner_text() == "Port-Brume")

        # ---- someone who asked for no animation
        still = new_page(viewport={"width": 1000, "height": 800}, reduced_motion="reduce")
        sign(LEA, still, camp)
        still.locator('[data-lo="graph"]').click()
        idle(still)
        check("no animation asked: the picture is still from the start", still.evaluate("DBG('LG.g.heat')") == 0 and painted(still) > 3000)
        check("no script error", not errors, errors)
        browser.close()
    db.p.kill()
    srv.shutdown()


base_kinds = ("lieu", "personnage", "faction", "peuple", "divinite", "evenement", "ecole", "creature", "objet")

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", type=Path, help="folder for screenshots")
    args = ap.parse_args()
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)
    run(args.shots)
    print(f"\n{len(base.FAILS)} failure(s)" if base.FAILS else f"\nAll {base.N} graph screen checks passed.")
    sys.exit(1 if base.FAILS else 0)
