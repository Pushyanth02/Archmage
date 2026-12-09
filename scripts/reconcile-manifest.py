#!/usr/bin/env python3
"""Inventory shipped Moonlit Grove artwork and refresh byte counts and credits."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "public" / "assets"
manifest_path = root / "manifests/assets.json"
manifest = json.loads(manifest_path.read_text())
pack = manifest["packs"][0]
license = {key: value for key, value in pack.items() if key not in ("id", "pack", "files")}
assets = []
for directory in ("particles", "v31"):
    for image in sorted((root / directory).rglob("*")):
        if image.suffix not in (".png", ".webp"):
            continue
        uri = image.relative_to(root)
        kind = "sprite" if directory == "particles" else "icon"
        name = image.stem if kind == "sprite" else ".".join(uri.with_suffix("").parts)
        assets.append({"id": f"{kind}.{name}", "uri": uri.as_posix(), "kind": kind,
                       "format": image.suffix[1:], "byteSize": image.stat().st_size, "license": license})
manifest["assets"] = assets
pack["files"] = [entry["uri"] for entry in assets]
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
