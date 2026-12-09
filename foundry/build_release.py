"""Build the public Foundry assets. This command never publishes nor modifies a world."""
import argparse
import hashlib
import json
from pathlib import Path

from build_progression import generate
import re
import zipfile

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "luparis-playtest"
RELEASES = "https://github.com/Wulfram-ops/Luparis/releases/download"
PAYLOAD = (
    "rules.json", "licenses/SRD-5.1.txt", "lang/en.json",
    "lang/fr.json", "scripts/compendium.mjs", "scripts/engine.mjs", "scripts/feed.mjs", "scripts/foundry.mjs",
    "scripts/progression.mjs", "scripts/xp-rules.mjs", "scripts/xp-talents.mjs",
    "styles/playtest.css", "templates/actor.hbs", "templates/setup.hbs",
)


def bundled_bestiary() -> dict[str, bytes]:
    """Package only the public SRD fields consumed by Foundry; no local world data."""
    catalogue = json.loads((ROOT.parent / "srd-monsters.json").read_text(encoding="utf-8"))
    details = json.loads((ROOT.parent / "srd-luparis.json").read_text(encoding="utf-8"))
    rows = []
    attacks = {}
    for entry in catalogue:
        key = entry["id"]
        if entry.get("src") != "srd" or not re.fullmatch(r"s-[a-z0-9][a-z0-9-]{0,78}", key) or key not in details:
            continue
        rows.append({field: entry[field] for field in ("id", "n", "src", "fp", "ca", "pv")})
        attacks[key] = {"atk": [
            {field: attack.get(field) for field in ("n", "nd", "dd", "mod")}
            for attack in details[key].get("atk", [])[:32]
        ]}
    if len(rows) < 150 or len(rows) != len(attacks) or not {"s-goblin", "s-hobgoblin"} <= set(attacks):
        raise SystemExit("Incomplete or duplicate public SRD bestiary")
    def encode(value: object) -> bytes:
        return (json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    return {"data/monsters.json": encode(rows), "data/bestiary.json": encode(attacks)}


def build(out: Path) -> None:
    for name, body in generate().items():
        if (SOURCE / "scripts" / name).read_text(encoding="utf-8") != body:
            raise SystemExit("Rebuild the Foundry XP sources: python foundry/build_progression.py")
    pkg = json.loads((SOURCE / "system.json").read_text(encoding="utf-8"))
    version = pkg["version"]
    if pkg["id"] != "luparis-playtest" or not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version):
        raise SystemExit("Unexpected system manifest")
    if not pkg["compatibility"].get("verified"):
        raise SystemExit("Foundry 14 World Create requires a verified compatibility value")
    files = set(PAYLOAD)
    if not set(pkg["esmodules"] + pkg["styles"] + [entry["path"] for entry in pkg["languages"]]) <= files:
        raise SystemExit("A manifest resource is missing from the release allowlist")
    tag = f"foundry-v{version}"
    filename = f"luparis-playtest-{version}.zip"
    pkg["manifest"] = f"{RELEASES}/foundry-manifest/system.json"
    pkg["download"] = f"{RELEASES}/{tag}/{filename}"
    manifest = (json.dumps(pkg, ensure_ascii=False, indent=2) + "\n").encode()
    out.mkdir(parents=True, exist_ok=True)
    (out / "system.json").write_bytes(manifest)
    archive = out / filename
    payload = {"system.json": manifest, **{name: (SOURCE / name).read_bytes() for name in PAYLOAD}, **bundled_bestiary()}
    with zipfile.ZipFile(archive, "w") as handle:
        for name, data in sorted(payload.items()):
            entry = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            handle.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(archive) as handle:
        if handle.testzip() is not None or set(handle.namelist()) != set(payload) or handle.read("system.json") != manifest:
            raise SystemExit("Invalid release archive")
    (out / "SHA256SUMS").write_text(
        "".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}\n" for p in (out / "system.json", archive)),
        encoding="utf-8",
    )
    print(f"Built {filename} and system.json; no assets were published.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    build(parser.parse_args().out)
