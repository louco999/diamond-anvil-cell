#!/usr/bin/env python3
"""
Write CAD parameters + a minimal ASCII STL (no FreeCAD required).

Produces:
  cad/exports/parameters.json
  public/cad/parameters.json
  public/cad/DiamondAnvilCell_placeholder.stl  (simple cylinder pair for smoke test)

Full B-rep: run build_dac.py with freecadcmd.
"""

from __future__ import annotations

import json
import math
import os
import struct
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))

PARAMS = {
    "cell_type": "symmetric",
    "units": "mm",
    "note": "Teaching proportions — not a vendor drawing",
    "barrel_od": 64.0,
    "barrel_id": 44.0,
    "barrel_h": 72.0,
    "flange_od": 76.0,
    "flange_h": 6.0,
    "piston_od": 41.0,
    "piston_h": 28.0,
    "seat_od": 26.0,
    "seat_h": 6.0,
    "diamond_table_r": 1.7,
    "diamond_culet_r": 0.35,
    "diamond_h": 2.8,
    "gasket_od": 11.0,
    "gasket_id": 0.28,
    "gasket_t": 0.25,
    "culet_gap": 0.12,
    "plate_od": 72.0,
    "plate_h": 10.0,
    "mao_A_GPa": 1904,
    "mao_B": 7.665,
    "lambda0_R1_nm": 694.24,
    "web_scale": "scene units ≈ 0.01 × mm (1 scene unit ~ 100 mm)",
}


def write_ascii_stl_cylinder(
    path: str,
    r: float,
    h: float,
    z0: float,
    segments: int = 32,
    name: str = "cyl",
) -> None:
    """Very small solid cylinder as ASCII STL (two ends + sides)."""
    faces: list[tuple[tuple[float, float, float], list[tuple[float, float, float]]]] = []

    def ring(z: float) -> list[tuple[float, float, float]]:
        return [
            (r * math.cos(2 * math.pi * i / segments), r * math.sin(2 * math.pi * i / segments), z)
            for i in range(segments)
        ]

    top = ring(z0 + h)
    bot = ring(z0)
    c_top = (0.0, 0.0, z0 + h)
    c_bot = (0.0, 0.0, z0)

    for i in range(segments):
        j = (i + 1) % segments
        # top fan
        faces.append(((0, 0, 1), [c_top, top[i], top[j]]))
        # bottom fan
        faces.append(((0, 0, -1), [c_bot, bot[j], bot[i]]))
        # side quads → 2 tris
        n = (
            math.cos(2 * math.pi * (i + 0.5) / segments),
            math.sin(2 * math.pi * (i + 0.5) / segments),
            0.0,
        )
        faces.append((n, [bot[i], bot[j], top[j]]))
        faces.append((n, [bot[i], top[j], top[i]]))

    with open(path, "w", encoding="utf-8") as f:
        f.write(f"solid {name}\n")
        for nrm, tri in faces:
            f.write(f"  facet normal {nrm[0]:.6e} {nrm[1]:.6e} {nrm[2]:.6e}\n")
            f.write("    outer loop\n")
            for v in tri:
                f.write(f"      vertex {v[0]:.6e} {v[1]:.6e} {v[2]:.6e}\n")
            f.write("    endloop\n")
            f.write("  endfacet\n")
        f.write(f"endsolid {name}\n")


def write_binary_stl_empty_marker(path: str) -> None:
    """Tiny valid binary STL (1 degenerate triangle) if needed."""
    # Prefer ASCII cylinder instead; this is unused backup.
    header = b"DAC placeholder" + b"\0" * (80 - 15)
    # 0 triangles
    with open(path, "wb") as f:
        f.write(header)
        f.write(struct.pack("<I", 0))


def main() -> int:
    exp = os.path.join(ROOT, "cad", "exports")
    pub = os.path.join(ROOT, "public", "cad")
    os.makedirs(exp, exist_ok=True)
    os.makedirs(pub, exist_ok=True)

    for d in (exp, pub):
        with open(os.path.join(d, "parameters.json"), "w", encoding="utf-8") as f:
            json.dump(PARAMS, f, indent=2)

    # Placeholder solids for pipeline smoke (mm)
    write_ascii_stl_cylinder(
        os.path.join(pub, "DiamondAnvilCell_placeholder.stl"),
        r=32.0,
        h=72.0,
        z0=-36.0,
        name="DAC_barrel_placeholder",
    )
    write_ascii_stl_cylinder(
        os.path.join(exp, "barrel_placeholder.stl"),
        r=32.0,
        h=72.0,
        z0=-36.0,
        name="barrel",
    )

    manifest = {
        "name": "Diamond Anvil Cell CAD",
        "params": "parameters.json",
        "freecad_script": "cad/scripts/build_dac.py",
        "placeholder_stl": "DiamondAnvilCell_placeholder.stl",
        "full_export": "run freecadcmd on build_dac.py → cad/exports/DiamondAnvilCell.stl",
        "cell_types": ["symmetric", "merrill-bassett", "boehler-almax"],
    }
    with open(os.path.join(pub, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    with open(os.path.join(exp, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f"Wrote parameters → {pub}/parameters.json")
    print(f"Placeholder STL → {pub}/DiamondAnvilCell_placeholder.stl")
    print("Full B-rep: freecadcmd cad/scripts/build_dac.py [symmetric|merrill-bassett|boehler-almax]")
    return 0


if __name__ == "__main__":
    sys.exit(main())
