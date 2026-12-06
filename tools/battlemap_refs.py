"""Reference scenes of the battle map generator (WEB-024, docs/battlemaps-vision.md section 11).

Generates each scene from its sentence with a fixed seed (keywords only, no AI key) and saves the painted
watercolour layer as a PNG, to compare the generator before and after a change.

    python3 -m http.server 8765 &
    python3 tools/battlemap_refs.py OUT_DIR [--chrome /opt/pw-browsers/chromium] [--only ruines,camp]
"""

import argparse
import base64
import pathlib

from playwright.sync_api import sync_playwright

SCENES = {
    "route-forestiere": "Une route forestière bordée d'arbres denses, avec quelques rochers",
    "ruines": (
        "Une ancienne ruine de pierre au milieu d'une forêt tempérée, traversée par un chemin. "
        "Un feu de camp occupe le centre, plusieurs piliers offrent du couvert et une rivière longe le sud-est. "
        "La carte doit permettre une embuscade."
    ),
    "campement": "Un campement de bandits en forêt avec des tentes, un feu de camp et des caisses",
    "riviere-pont": "Une rivière traversée par un pont de bois, dans une prairie",
    "taverne": "L'intérieur d'une taverne avec des tables, des chaises, un comptoir et une cheminée",
    "donjon": "Un donjon souterrain avec une crypte et des sarcophages",
    "grotte": "Une grotte naturelle sous la montagne avec une mare et des cristaux",
    "village": "Un petit village avec une place, un puits, une forge et une chapelle",
    "salle-boss": "La salle du trône d'un seigneur nécromancien, avec des piliers et des braseros",
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--chrome", default=None)
    ap.add_argument("--url", default="http://localhost:8765/index.html?debug=1&lang=fr#carte")
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    out = pathlib.Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    only = {s for s in a.only.split(",") if s}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=a.chrome) if a.chrome else p.chromium.launch()
        pg = b.new_page(viewport={"width": 1440, "height": 900})
        pg.goto(a.url)
        pg.wait_for_timeout(2500)
        for name, text in SCENES.items():
            if only and name not in only:
                continue
            pg.evaluate(
                "([t, s]) => DBG(`mgBuild(mgParse(${JSON.stringify(t)}), ${s})`)",
                [text, a.seed],
            )
            pg.evaluate("DBG('drawNow()')")
            ms = pg.evaluate("DBG('(()=>{const t=performance.now();WC.k=\\'\\';wcGet();return performance.now()-t})()')")
            url = pg.evaluate(
                """async () => {
                  const c = DBG('WC.c'), b = await c.convertToBlob();
                  return await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
                }"""
            )
            (out / f"{name}.png").write_bytes(base64.b64decode(url.split(",", 1)[1]))
            info = pg.evaluate("DBG('N+\"x\"+N+\" \"+bio+\", \"+OBJS.length+\" objets\"')")
            print(f"{name}: {info}, peinte en {ms:.0f} ms")
        b.close()


if __name__ == "__main__":
    main()
