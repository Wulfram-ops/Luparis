"""Reference scenes of the battle map generator (WEB-024, docs/battlemaps-vision.md section 11).

Generates each scene from its sentence with a fixed seed (keywords only, no AI key) and saves the painted
watercolour layer as a PNG, to compare the generator before and after a change.

    python3 -m http.server 8765 &
    python3 tools/battlemap_refs.py OUT_DIR [--chrome /opt/pw-browsers/chromium] [--only ruines,camp] [--geo]

--geo (WEB-029 D) also saves NAME-geo.png, the walls, doors and lights deduced from the map drawn over it (red: wall,
pink: low wall, violet: rock, green: vegetation, blue: object, dashed: does not stop the sight), and what a token sees.
GEO_CHECK runs in every case and in tests/smoke.py: it lists what is wrong with the geometry of the open map.
"""

import argparse
import base64
import json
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


# in the page, on the open map: { bad: [what is wrong], lines, doors, lights, amb, see: { x, y, p: [[x, y], …] } }
GEO_CHECK = """(() => {
  const g = geoNow(), bad = [], open = (x, y) => ok(x, y) && H[x][y] >= 0 && H[x][y] < 2 && F[x][y] !== 4,
    shut = (x, y) => OBJS.some(o => o.k === 'door' && !o.o && o.x === x && o.y === y),
    wall = (x, y) => ok(x, y) && F[x][y] === 4 && H[x][y] > 1 && !OBJS.some(o => o.k === 'door' && o.x === x && o.y === y),
    inside = (p, x, y) => {
      let k = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++)
        if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) k = !k;
      return k;
    };
  // a deck has water beside one of its planks at least
  const over = (x, y, seen) => {
    if (!ok(x, y) || seen.has(x + ',' + y)) return false;
    if (H[x][y] < 0) return true;
    if (!OBJS.some(o => o.k === 'bridge' && o.x === x && o.y === y)) return false;
    seen.add(x + ',' + y);
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => over(x + i, y + j, seen));
  };
  // every light of the catalogue, and only those, is a light of the map, on its object
  const lit = OBJS.filter(o => ASSETS[o.k] && ASSETS[o.k].light).map(o => o.x + ',' + o.y).sort().join(' ');
  if (g.lights.map(l => l.obj).sort().join(' ') !== lit) bad.push('lights');
  // the obstacle of an object stays on its square
  for (const l of g.lines)
    if (l.k === 'object' && l.p.some(([x, y]) => Math.hypot(x - Math.floor(l.p[0][0]) - 0.5, y - Math.floor(l.p[0][1]) - 0.5) > 0.75)) bad.push('object ' + l.p[0]);
  // a door joins two walls, a bridge goes on or lands on a bank (`join` in the catalogue)
  for (const o of OBJS) {
    if (o.k === 'door') {
      const d = g.doors.find(d => d.obj === o.x + ',' + o.y), at = d && (d.a[1] === d.b[1] ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]]);
      if (!d || at.some(([i, j]) => !(ok(o.x + i, o.y + j) && (F[o.x + i][o.y + j] === 4 || H[o.x + i][o.y + j] > 1)))) bad.push('door ' + o.x + ',' + o.y);
    }
    if (o.k === 'bridge' && !over(o.x, o.y, new Set())) bad.push('dry bridge ' + o.x + ',' + o.y);
    if (o.k === 'bridge')
      for (const s of [-1, 1]) {
        const x = o.x + (o.r % 2 ? s : 0), y = o.y + (o.r % 2 ? 0 : s);
        if (ok(x, y) && H[x][y] < 0) bad.push('bridge ' + o.x + ',' + o.y);
      }
  }
  // from forty squares: what is seen is never behind two wall squares that touch, nor behind a shut door
  const links = g.doors.filter(d => d.st === 'shut').map(d => [...d.a, ...d.b]);
  for (let x = 0; x < N; x++)
    for (let y = 0; y < N; y++)
      for (const [i, j] of [[1, 0], [0, 1]]) if (wall(x, y) && wall(x + i, y + j)) links.push([x + 0.5, y + 0.5, x + i + 0.5, y + j + 0.5]);
  const from = [];
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (open(x, y) && !OBJS.some(o => o.x === x && o.y === y)) from.push([x, y]);
  const step = Math.max(1, Math.floor(from.length / 40));
  let see = null;
  for (let i = 0; i < from.length; i += step) {
    const [x, y] = from[i], X = x + 0.5, Y = y + 0.5,
      p = geoSee(X, Y, geoSegs(g, 'sight', { x: X, y: Y, z: H[x][y] }), N * 2);
    if (!see || Math.hypot(X - N / 2, Y - N / 2) < Math.hypot(see.x - N / 2, see.y - N / 2)) see = { x: X, y: Y, p };
    if (H[x][y]) continue;
    for (let a = 0; a < N; a++)
      for (let b = 0; b < N; b++) {
        if ((a === x && b === y) || wall(a, b) || shut(a, b) || !inside(p, a + 0.5, b + 0.5)) continue;
        const hit = links.find(([c, d, e, f]) => {
          const side = (px, py, qx, qy, rx, ry) => (qx - px) * (ry - py) - (qy - py) * (rx - px), A = a + 0.5, B = b + 0.5;
          return side(X, Y, A, B, c, d) * side(X, Y, A, B, e, f) < -0.01 && side(c, d, e, f, X, Y) * side(c, d, e, f, A, B) < -0.01;
        });
        if (hit) bad.push(`sight ${x},${y} > ${a},${b} through ${hit}`);
        if (bad.length > 20) return { bad };
      }
  }
  return { bad, N, lines: g.lines, doors: g.doors, lights: g.lights, amb: g.amb, see };
})()"""

COLOURS = {"wall": "#e02020", "low": "#e080e0", "fence": "#e02020", "rock": "#8030c0", "veg": "#109030", "object": "#1070e0"}


def overlay(png: str, g: dict, side: int = 900) -> str:
    """The painted map with its geometry, and next to it what is seen from the middle, as an HTML page."""
    k = side / g["N"]
    pts = lambda p: " ".join(f"{x * k:.1f},{y * k:.1f}" for x, y in p)  # noqa: E731
    svg = f'<svg width="{side}" height="{side}" style="background:url({png}) 0 0/{side}px {side}px">'
    lines = "".join(
        f'<polyline points="{pts(ln["p"])}" stroke="{COLOURS[ln["k"]]}" stroke-width="3" fill="none"'
        + ("/>" if ln["sight"] == 1 else ' stroke-dasharray="5"/>')
        for ln in g["lines"]
    )
    doors = "".join(f'<polyline points="{pts([d["a"], d["b"]])}" stroke="#f0b000" stroke-width="7"/>' for d in g["doors"])
    lights = "".join(
        f'<circle cx="{q["x"] * k}" cy="{q["y"] * k}" r="{r * k}" fill="{q["c"]}22" stroke="{q["c"]}"/>'
        for q in g["lights"]
        for r in (q["r"], q["core"])
    )
    s = g["see"]
    sight = (
        f'<mask id="m"><rect width="{side}" height="{side}" fill="#fff"/><polygon points="{pts(s["p"])}"/></mask>'
        f'<rect width="{side}" height="{side}" fill="rgba(20,16,12,.85)" mask="url(#m)"/>'
        f'<circle cx="{s["x"] * k}" cy="{s["y"] * k}" r="{k * 0.4}" fill="#33bb88" stroke="#fff" stroke-width="3"/>'
    )
    return f'<body style="margin:0;display:flex;gap:20px;background:#222">{svg}{lines}{doors}{lights}</svg>{svg}{sight}</svg>'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--chrome", default=None)
    ap.add_argument("--url", default="http://localhost:8765/index.html?debug=1&lang=fr#carte")
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--only", default="")
    ap.add_argument("--geo", action="store_true")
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
            g = json.loads(pg.evaluate("x => DBG(x)", f"JSON.stringify({GEO_CHECK})"))
            print(f"{name}: {info}, peinte en {ms:.0f} ms, géométrie {'juste' if not g['bad'] else g['bad'][:5]}")
            if a.geo and not g["bad"]:
                p2 = b.new_page(viewport={"width": 1820, "height": 900})
                p2.set_content(overlay(url, g))
                p2.screenshot(path=str(out / f"{name}-geo.png"))
                p2.close()
        b.close()


if __name__ == "__main__":
    main()
