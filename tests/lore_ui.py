#!/usr/bin/env python3
"""The encyclopedia's screen (WEB-027, src/js/39a-lore.js) in a browser, in front of the real database rules.

The page talks to tests/supabase/bridge.mjs (PostgreSQL in WebAssembly with every migration), not to a stand-in:
what a role sees here is what the rules give it. Needs `npm ci` in tests/supabase.

    python3 tests/lore_ui.py [--shots DIR]
"""

from __future__ import annotations

import argparse
import functools
import http.server
import json
import subprocess
import sys
import tempfile
import threading
import zipfile
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
FAILS: list[str] = []
N = 0
FRED, GINA, LEA, TOM = (f"00000000-0000-0000-0000-0000000000{x}" for x in ("f0", "a1", "c1", "c2"))

# the few calls the site makes to supabase-js, sent to the bridge as this account
SB = """uid => {
  const go = q => window.__db(JSON.stringify({ uid, ...q })).then(JSON.parse);
  const from = table => {
    let q = { table, op: 'select' };
    const f = [];
    const run = async () => {
      if (['upsert', 'update', 'delete'].includes(q.op)) return { data: [], error: null };
      const r = await go(q);
      if (r.data) r.data = r.data.filter(x => f.every(([k, v]) => x[k] === v));
      return r;
    };
    const one = async () => { const r = await run(); return { data: (r.data || [])[0] || null, error: r.error }; };
    const b = { select: () => b, eq: (k, v) => (f.push([k, v]), b), order: () => b, limit: () => b,
      insert: values => ((q = { table, op: 'insert', values }), b), upsert: () => ((q = { op: 'upsert' }), b),
      update: () => ((q = { op: 'update' }), b), delete: () => ((q = { op: 'delete' }), b),
      single: one, maybeSingle: one, then: (a, e) => run().then(a, e) };
    return b;
  };
  return { from, rpc: (rpc, args) => go({ rpc, args }), auth: { signOut: async () => {}, getSession: async () => ({ data: { session: null } }) } };
}"""


def check(name: str, ok: bool, extra="") -> None:
    global N
    N += 1
    print(("OK  " if ok else "FAIL"), name, "" if ok else str(extra)[:600])
    if not ok:
        FAILS.append(name)


class Db:
    def __init__(self) -> None:
        self.p = subprocess.Popen(["node", "bridge.mjs"], cwd=ROOT / "tests" / "supabase", stdin=subprocess.PIPE,
                                  stdout=subprocess.PIPE, text=True, encoding="utf-8")
        assert self.p.stdout.readline().strip() == "ready"

    def raw(self, line: str) -> str:
        self.p.stdin.write(line.replace("\n", " ") + "\n")
        self.p.stdin.flush()
        return self.p.stdout.readline()

    def __call__(self, **q):
        r = json.loads(self.raw(json.dumps(q)))
        assert not r["error"], r["error"]
        return r["data"]


def run(shots: Path | None) -> None:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a) -> None:
            pass

    handler = functools.partial(Quiet, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_address[1]}/index.html?debug=1"
    db = Db()
    for u, n in ((FRED, "Fred"), (GINA, "Gina"), (LEA, "Léa"), (TOM, "Tom")):
        db(sql="insert into auth.users values ($1)", params=[u])
        db(sql="insert into profiles (id, name) values ($1, $2)", params=[u, n])
    db(sql="insert into owners values ($1)", params=[FRED])
    camp = db(sql="insert into campaigns (name, created_by, owner_id) values ('Tyranny', $1, $1) returning id", params=[FRED])[0]["id"]
    for u, r in ((FRED, "gm"), (GINA, "gm"), (LEA, "player"), (TOM, "player")):
        db(sql="insert into members values ($1, $2, $3)", params=[camp, u, r])

    with sync_playwright() as p:
        try:
            browser = p.chromium.launch()
        except Exception:  # noqa: BLE001 - the workspace may only have the system's Chrome
            browser = p.chromium.launch(channel="chrome")
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True, locale="fr-FR")
        ctx.add_init_script("""if (!localStorage.getItem('luparis-prefs')) localStorage.setItem('luparis-prefs', '{"lang":"fr","unit":"m"}')""")
        page = ctx.new_page()
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("dialog", lambda d: d.accept())
        page.expose_function("__db", db.raw)
        page.goto(url + "#monde")
        page.wait_for_function("typeof DBG === 'function'")
        box = page.locator("#lore_box")

        def idle() -> None:
            page.wait_for_timeout(60)
            page.wait_for_function("!DBG('LO.busy')")
            page.wait_for_timeout(40)

        def sign(uid: str | None, target=page) -> None:
            target.evaluate(f"""u => {{ const mk = {SB};
              return DBG('(sb, u) => (CLOUD.sb = sb, CLOUD.user = u && {{ id: u }}, CLOUD.owner = u === "{FRED}", campLoad())')(u ? mk(u) : null, u); }}""", uid)
            target.wait_for_timeout(250)

        def act(k: str) -> None:
            box.locator(f'[data-lo="{k}"]').click()
            idle()

        def shot(name: str) -> None:
            if shots:
                box.scroll_into_view_if_needed()
                page.evaluate("document.getElementById('lore_box').scrollIntoView({block:'start'})")
                page.screenshot(path=str(shots / f"{name}.png"))

        def row(title: str) -> dict:
            return db(sql="select * from lore_articles where title = $1 order by created_at desc limit 1", params=[title])[0]

        check("without an account the encyclopedia is not there", box.is_hidden() and page.locator("#w_lore").is_hidden())
        # a database that does not have it yet (site published before the migration)
        page.evaluate("""() => DBG('sb => (CLOUD.sb = sb, CLOUD.user = { id: "x" }, campLoad())')({ from: () => { const b = { select: () => b, eq: () => b, then: f => f({ data: [], error: null }) }; return b; },
          rpc: async () => ({ data: null, error: { code: 'PGRST202', message: 'no function' } }) })""")
        page.wait_for_timeout(150)
        check("before the migration it stays hidden, the rest of the site works", box.is_hidden() and page.locator("#jr_box").is_visible())

        sign(FRED)
        check("the owner sees it, in the World view, above the group wiki", box.is_visible()
              and page.evaluate("document.getElementById('lore_box').nextElementSibling.id") == "jr_box")
        # ---- write
        act("new")
        box.locator("[name=title]").fill("Sanctoria")
        box.locator("[name=folder]").fill("Lieux/Batheolia")
        box.locator("[name=kind]").select_option("lieu")
        box.locator("[name=summary]").fill("Capitale de Batheolia")
        box.locator("[name=body]").fill("# La ville\n\nVoir [[Le Mur|le mur]]. <img src=x onerror=\"window.__pwn=1\"> **gras**\n\n| a | b |\n|---|---|\n| 1 | [[Le Mur]] |")
        check("the preview follows, links to unwritten pages are dotted", page.locator("#lo_prev .wk-missing").count() == 2
              and page.locator("#lo_prev strong").inner_text() == "gras" and page.locator("#lo_prev td").count() == 2)
        shot("1-edition")
        box.locator("#lo_form [type=submit]").click()
        idle()
        a = row("Sanctoria")
        check("saved as a hidden draft", a["review"] == "brouillon" and a["audience"] == "proprietaire" and "Brouillon" in box.locator(".lo-badges").inner_text(), box.inner_text())
        check("a page never carries HTML of its own", page.evaluate("!window.__pwn") and box.locator(".jr-body img").count() == 0 and "<img" in box.locator(".jr-body").inner_text())
        # ---- links
        box.locator(".jr-main .wk-missing").first.click()
        idle()
        check("a link to a page not written yet starts it, in the same folder", box.locator("[name=title]").input_value() == "Le Mur" and box.locator("[name=folder]").input_value() == "Lieux/Batheolia")
        box.locator("[name=body]").fill("Un mur énorme.")
        box.locator("[name=body]").press("Control+s")
        idle()
        check("Ctrl+S saves; the page says who links to it", box.locator(".wk-back [data-losel]").inner_text() == "Sanctoria")
        box.locator(".wk-back [data-losel]").click()
        idle()
        check("the link is now alive", box.locator(".jr-main .wk-missing").count() == 0 and box.locator(".jr-main .wk-link").count() == 2)
        # ---- two people at once
        act("edit")
        box.locator("[name=body]").fill("Mon texte")
        db(rpc="lore_update", uid=FRED, args={"p_id": a["id"], "p_rev": 1, "p": {"body": "Autre onglet"}})
        box.locator("#lo_form [type=submit]").click()
        idle()
        check("a change made meanwhile is not overwritten silently, the text stays", box.locator("[name=body]").input_value() == "Mon texte" and "pendant que tu écrivais" in box.locator(".jr-msg").inner_text())
        box.locator("#lo_form [type=submit]").click()
        idle()
        act("hist")
        check("history: three versions", box.locator(".jr-hist > li").count() == 3)
        box.locator(".jr-hist summary").nth(2).click()
        shot("2-historique")
        act("back:1")
        check("an earlier text is taken back as a new version", row("Sanctoria")["rev"] == 4 and "La ville" in row("Sanctoria")["body"])
        # ---- states, reveal
        st = box.locator("#lo_status")
        check("nothing to reveal while it is a draft", box.locator('[data-lo^="rev:"]').count() == 0)
        st.locator("[name=review]").select_option("valide")
        st.locator("[name=nature]").select_option("canon")
        st.locator("button").click()
        idle()
        a = row("Sanctoria")
        check("the three choices are separate: validated, canon, still secret", (a["review"], a["nature"], a["audience"]) == ("valide", "canon", "proprietaire"), a)
        if not box.locator('[data-logroup] [name=n]').is_visible():
            if not box.locator(".lo-rev").first.is_visible():
                box.locator(".lo-panel > summary").first.click()
            box.locator("[data-logroup] summary").click()
        box.locator("[data-logroup] [name=n]").fill("Éclaireurs")
        box.locator("[data-logroup] .lo-check", has_text="Léa").locator("input").check()
        box.locator("[data-logroup] button").click()
        idle()
        gid = db(sql="select id from campaign_groups")[0]["id"]
        if not box.locator(f'[data-lo="rev:{camp}:{gid}"]').is_visible():
            box.locator(".lo-panel > summary").first.click()
        act(f"rev:{camp}:{gid}")
        check("one click reveals nothing: it asks", not db(sql="select 1 from reveals"))
        act(f"rev:{camp}:{gid}")
        check("the second reveals to that group only", db(sql="select group_id from reveals") == [{"group_id": gid}])
        shot("3-page-canon-revelee")
        # ---- what the players see
        sign(LEA)
        box.locator("#lo_camp").select_option(camp)
        idle()
        check("a player of the group sees the page, without any tool", box.locator(".wk-tree [data-losel]").count() == 1 and box.locator('[data-lo="new"], [data-lo="import"]').count() == 0)
        box.locator(".wk-tree [data-losel]").click()
        idle()
        check("she reads it; the hidden page it links to looks like one nobody wrote", box.locator(".jr-main .wk-missing").count() == 2
              and box.locator('#lo_status, [data-lo="edit"], [data-lo="hist"], [data-lo^="rev:"]').count() == 0, box.inner_text())
        check("she is not told what the page is worth, nor that others do not see it", box.locator(".lo-b").count() == 0
              and page.evaluate("DBG('LO.art.nature === null && !LO.list.some(a => a.nature)')"))
        shot("4-joueuse")
        sign(TOM)
        check("another player sees nothing, and nothing of the previous account stays in the page",
              "Sanctoria" not in box.inner_html() and page.evaluate("DBG('LO.list.length + (LO.art ? 1 : 0)')") == 0 and "Rien ne t’a encore été révélé" in box.inner_text(), box.inner_text())
        # ---- a GM proposes, the owner accepts
        db(sql="update lore_articles set audience = 'mj' where id = $1", params=[a["id"]])
        r = row("Sanctoria")["rev"]
        db(rpc="lore_propose", uid=GINA, args={"p_id": a["id"], "p_rev": r, "p": {"body": row("Sanctoria")["body"] + "\nUn port."}, "p_reason": "il manque le port"})
        sign(GINA)
        box.locator("#lo_camp").select_option("")
        idle()
        check("a GM reads the validated world, cannot write it", box.locator(".wk-tree [data-losel]").count() == 1 and box.locator('[data-lo="new"]').count() == 0)
        box.locator("#lo_camp").select_option(camp)
        idle()
        check("but writes in her campaign", box.locator('[data-lo="new"]').count() == 1)
        sign(FRED)
        box.locator("#lo_camp").select_option("")
        idle()
        box.locator("[data-losel]", has_text="Sanctoria").click()
        idle()
        box.locator(".lo-props summary").click()
        check("the owner sees what the proposal changes, and nothing else", box.locator(".lo-diff ins").inner_text() == "Un port." and box.locator(".lo-diff del").count() == 0)
        box.locator('[data-lo^="yes:"]').click()
        idle()
        check("accepted: applied, the state unchanged", row("Sanctoria")["body"].endswith("Un port.") and row("Sanctoria")["review"] == "valide")
        # ---- search
        page.locator("#lo_q").fill("énorme")
        page.wait_for_timeout(500)
        check("search looks in the texts and keeps the focus", box.locator(".wk-found [data-losel]").count() == 1 and page.evaluate("document.activeElement.id") == "lo_q")
        page.locator("#lo_q").fill("")
        page.wait_for_timeout(400)
        # ---- import
        with tempfile.TemporaryDirectory() as t:
            d = Path(t) / "99_LUPARIS"
            for n, s in {"01_MEMOIRE/Dragons.md": "---\nstatut: VALIDÉ\nnature: canon\n---\nVoir [le mur](../Lieux/Le%20Mur.md).",
                         "01_MEMOIRE/Le Mur.md": "Un tout autre mur.", "08_BRAINSTORMING/Idee.md": "Et si ?", "carte.png": "x"}.items():
                (d / n).parent.mkdir(parents=True, exist_ok=True)
                (d / n).write_text(s, encoding="utf-8")
            before = {f: f.read_bytes() for f in d.rglob("*") if f.is_file()}
            act("import")
            page.locator("#lo_dir").set_input_files(str(d))
            idle()
            check("import: files are read, the brainstorm is not ticked, the possible duplicate is named, nothing is written",
                  box.locator("[data-lofile]").count() == 3 and box.locator("[data-lofile]:checked").count() == 2
                  and "une page de ce nom existe" in box.inner_text() and not db(sql="select 1 from lore_imports"), box.inner_text())
            box.locator(".lo-files li", has_text="Idee").locator("input").check()
            shot("5-import")
            with page.expect_download() as dl:
                box.locator('[data-lo="imprun"]').click()
            page.wait_for_function("DBG('LO.imp.step') === 'settle'")
            idle()
            with zipfile.ZipFile(dl.value.path()) as z:
                names = z.namelist()
                check("import: the backup came first, complete", "Lieux/Batheolia/Sanctoria.md" in names and "_luparis-encyclopedie.json" in names
                      and "Un port." in z.read("Lieux/Batheolia/Sanctoria.md").decode(), names)
            dr, idea = row("Dragons"), row("Idee")
            check("import: drafts only; « validated canon » stays a claim, the brainstorm a hypothesis",
                  (dr["review"], dr["nature"], dr["audience"], idea["nature"]) == ("brouillon", "canon", "proprietaire", "hypothese"), [dr, idea])
            check("import: the link between files became a link", "[[Le Mur|le mur]]" in dr["body"])
            check("import: the duplicate waits for a decision, the page is intact", row("Le Mur")["body"] == "Un mur énorme." and box.locator('[data-lo="impend"]').count() == 0)
            shot("6-import-doublon")
            box.locator('[data-lo^="set:update:"]').click()
            idle()
            check("import: replacing is his choice, the old text stays in the history", row("Le Mur")["body"] == "Un tout autre mur." and row("Le Mur")["rev"] == 2)
            act("impend")
            check("import: verified", db(sql="select status from lore_imports") == [{"status": "verifie"}] and "Vérifié" in box.inner_text())
            undo = box.locator('[data-lo^="undo:"]')
            undo.click()
            idle()
            check("import: undoing asks first", db(sql="select status from lore_imports") == [{"status": "verifie"}])
            box.locator('[data-lo^="undo:"]').click()
            idle()
            check("import: undone, the page has its text back, the new ones are in the bin", row("Le Mur")["body"] == "Un mur énorme." and row("Dragons")["deleted_at"] and row("Idee")["deleted_at"])
            check("import: the files on the computer did not move", before == {f: f.read_bytes() for f in d.rglob("*") if f.is_file()})
        act("impclose")
        with page.expect_download() as dl:
            act("export")
        with zipfile.ZipFile(dl.value.path()) as z:
            check("export: Markdown with its front matter", "nature: canon" in z.read("Lieux/Batheolia/Sanctoria.md").decode() and z.testzip() is None)
        # ---- bin
        box.locator("[data-losel]", has_text="Le Mur").click()
        idle()
        act("trash")
        act("trash")
        check("bin: two clicks, then it waits there", row("Le Mur")["deleted_at"] is not None and box.locator(".wk-tree [data-losel]", has_text="Le Mur").count() == 0)
        act("untrash")
        check("bin: and back", row("Le Mur")["deleted_at"] is None)
        # ---- the rest
        page.evaluate("DBG('langSet(\"en\"), applyLang()')")
        page.wait_for_timeout(100)
        check("in English too", "Encyclopedia" in box.inner_text() and "+ New page" in box.inner_text())
        page.evaluate("DBG('langSet(\"fr\"), applyLang()')")
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(150)
        check("on a phone nothing overflows", page.evaluate("document.getElementById('lore_box').scrollWidth <= document.getElementById('lore_box').clientWidth + 1"))
        shot("7-telephone")
        sign(None)
        check("signed out: hidden and emptied", box.is_hidden() and box.inner_html() == "" and page.evaluate("DBG('LO.list.length')") == 0)
        check("nothing of it is kept in the browser", page.evaluate("!Object.values({...localStorage}).join().includes('Sanctoria')"))
        check("no script error", not errors, errors)
        browser.close()
    db.p.kill()
    srv.shutdown()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", type=Path, help="folder for screenshots")
    args = ap.parse_args()
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)
    run(args.shots)
    print(f"\n{len(FAILS)} failure(s)" if FAILS else f"\nAll {N} encyclopedia screen checks passed.")
    sys.exit(1 if FAILS else 0)
