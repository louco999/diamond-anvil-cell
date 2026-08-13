# -*- coding: utf-8 -*-
"""
Diamond Anvil Cell — FreeCAD parametric B-rep.

CORE PHYSICS (must be correct):
  Two diamond anvils with polished CULETS facing each other.
  Force applied to large TABLE faces (outer bases).
  Metal gasket between culets; central hole = sample chamber.

  Lower diamond: table −Z, culet toward +Z (tip up)
  Upper diamond: table +Z, culet toward −Z (tip down)

Press axis in FreeCAD: +Z
Web scene: +Y  (rotate when loading)

Headless:
  /Applications/FreeCAD.app/Contents/Resources/bin/freecadcmd \\
    -c "import runpy,sys; runpy.run_path('cad/scripts/build_dac.py', run_name='__main__')"
"""

from __future__ import annotations

import json
import math
import os
import shutil
import sys
import traceback

try:
    import FreeCAD as App
    import Mesh
    import MeshPart
    import Part
    from FreeCAD import Vector
except ImportError as e:
    sys.stderr.write(f"Run with freecadcmd, not system python.\n{e}\n")
    sys.exit(1)


# ===========================================================================
# Masters (mm) — teaching proportions matching Wikipedia schematic topology
# Real culets are ~0.1–0.25 mm; we scale up for a readable solid model.
# ===========================================================================
P = {
    "cell_type": "symmetric",
    # Diamond anvil: truncated cone table → culet
    "table_d": 4.0,  # mm table diameter (teaching)
    "girdle_d": 4.2,
    "culet_d": 0.8,  # flat tip
    "diamond_h": 3.5,
    "culet_gap": 0.35,  # mm between culet faces
    # Gasket
    "gasket_od": 8.0,
    "gasket_id": 0.55,
    "gasket_t": 0.28,
    # Seats
    "seat_od": 8.0,
    "seat_h": 2.5,
    "seat_cone_outer": 4.5,
    "seat_cone_inner": 1.8,
    "ba_cone_outer": 6.5,
    "ba_cone_inner": 2.8,
    # Barrel
    "barrel_od": 28.0,
    "barrel_id": 16.0,
    "barrel_h": 36.0,
    "flange_od": 34.0,
    "flange_h": 3.0,
    "window_r": 3.5,
    # Piston
    "piston_od": 15.0,
    "piston_h": 12.0,
    "piston_bore": 5.0,
    # M–B plates
    "plate_od": 32.0,
    "plate_h": 5.0,
    "plate_bore": 8.0,
    "bolt_circle": 24.0,
    "bolt_d": 2.5,
    "doc_name": "DiamondAnvilCell",
}


def diamond_anvil(p: dict) -> Part.Shape:
    """
    Revolution solid of truncated-cone anvil.
    Local: culet face at z=0 (tip), table at z=+diamond_h.
    """
    H = p["diamond_h"]
    rt = p["table_d"] / 2
    rg = p["girdle_d"] / 2
    rc = p["culet_d"] / 2
    # Open profile for revolve about Z
    pts = [
        Vector(0, 0, 0),
        Vector(rc, 0, 0),
        Vector(rc * 1.1, 0, H * 0.05),
        Vector(rg * 0.45, 0, H * 0.4),
        Vector(rg * 0.8, 0, H * 0.65),
        Vector(rg, 0, H * 0.8),
        Vector(rt, 0, H * 0.95),
        Vector(rt, 0, H),
        Vector(0, 0, H),
    ]
    wire = Part.makePolygon(pts)
    face = Part.Face(wire)
    solid = face.revolve(Vector(0, 0, 0), Vector(0, 0, 1), 360)
    return solid


def tube(od: float, id_: float, h: float) -> Part.Shape:
    outer = Part.makeCylinder(od / 2.0, h)
    if id_ > 0.01:
        inner = Part.makeCylinder(id_ / 2.0, h + 0.4)
        inner.translate(Vector(0, 0, -0.2))
        return outer.cut(inner)
    return outer


def gasket(p: dict) -> Part.Shape:
    return tube(p["gasket_od"], p["gasket_id"], p["gasket_t"])


def seat(p: dict, ba: bool) -> Part.Shape:
    od = p["seat_od"] * (1.12 if ba else 1.0)
    h = p["seat_h"] * (1.2 if ba else 1.0)
    body = Part.makeCylinder(od / 2.0, h)
    c_out = (p["ba_cone_outer"] if ba else p["seat_cone_outer"]) / 2.0
    c_in = (p["ba_cone_inner"] if ba else p["seat_cone_inner"]) / 2.0
    cone = Part.makeCone(c_out, c_in, h + 0.2)
    cone.translate(Vector(0, 0, -0.1))
    return body.cut(cone)


def add_obj(doc, name: str, shape: Part.Shape):
    obj = doc.addObject("Part::Feature", name)
    obj.Shape = shape
    return obj


def build(p: dict):
    ct = p["cell_type"]
    ba = ct == "boehler-almax"
    doc = App.newDocument(p["doc_name"])
    shapes = {}

    gap = p["culet_gap"]
    H = p["diamond_h"]
    half = gap / 2.0

    # —— Diamonds: TIP TO TIP ——
    # Lower: tip up → rotate 180° about X so local +Z (table) points −Z world
    d_lo = diamond_anvil(p)
    d_lo.rotate(Vector(0, 0, 0), Vector(1, 0, 0), 180)
    # After rotate: culet still at origin; table at −H. Move so culet at z=−half
    d_lo.translate(Vector(0, 0, -half))
    shapes["diamond_lower"] = d_lo

    # Upper: tip down → native orientation culet at 0, table +H; place culet at +half
    d_hi = diamond_anvil(p)
    d_hi.translate(Vector(0, 0, half))
    shapes["diamond_upper"] = d_hi

    # —— Gasket between culets ——
    g = gasket(p)
    g.translate(Vector(0, 0, -p["gasket_t"] / 2.0))
    shapes["gasket"] = g

    # Sample sphere (tiny) in hole
    sample = Part.makeSphere(p["gasket_id"] * 0.35)
    shapes["sample"] = sample

    # —— Seats on tables ——
    # Lower table world z = -half - H
    s_lo = seat(p, ba)
    s_lo.translate(Vector(0, 0, -half - H - p["seat_h"]))
    shapes["seat_lower"] = s_lo

    s_hi = seat(p, ba)
    s_hi.rotate(Vector(0, 0, 0), Vector(1, 0, 0), 180)
    s_hi.translate(Vector(0, 0, half + H + p["seat_h"]))
    shapes["seat_upper"] = s_hi

    if ct == "merrill-bassett":
        sep = 12.0
        for name, z in (("plate_upper", sep), ("plate_lower", -sep)):
            pl = tube(p["plate_od"], p["plate_bore"], p["plate_h"])
            pl.translate(Vector(0, 0, z - p["plate_h"] / 2.0))
            shapes[name] = pl
        r = p["bolt_circle"] / 2.0
        for i in range(3):
            a = i * 2 * math.pi / 3 - math.pi / 2
            bolt = Part.makeCylinder(p["bolt_d"] / 2.0, sep * 2 + 8)
            bolt.translate(Vector(r * math.cos(a), r * math.sin(a), -sep - 4))
            shapes[f"bolt_{i}"] = bolt
    else:
        # Barrel (hollow)
        barrel = tube(p["barrel_od"], p["barrel_id"], p["barrel_h"])
        barrel.translate(Vector(0, 0, -p["barrel_h"] / 2.0))
        # Side windows
        for i in range(4):
            a = i * math.pi / 2 + math.pi / 4
            win = Part.makeCylinder(p["window_r"], p["barrel_od"] + 2)
            win.translate(Vector(0, 0, -1))
            win.rotate(Vector(0, 0, 0), Vector(0, 1, 0), 90)
            win.rotate(Vector(0, 0, 0), Vector(0, 0, 1), math.degrees(a))
            try:
                barrel = barrel.cut(win)
            except Exception:
                pass
        shapes["barrel"] = barrel

        for name, z in (
            ("flange_upper", p["barrel_h"] / 2.0),
            ("flange_lower", -p["barrel_h"] / 2.0 - p["flange_h"]),
        ):
            fl = Part.makeCylinder(p["flange_od"] / 2.0, p["flange_h"])
            fl.translate(Vector(0, 0, z))
            shapes[name] = fl

        # Piston above upper seat
        piston = tube(p["piston_od"], p["piston_bore"], p["piston_h"])
        pz = half + H + p["seat_h"] + 0.5
        piston.translate(Vector(0, 0, pz))
        shapes["piston"] = piston

        # 4 drive screws on top flange
        r = p["flange_od"] / 2.0 * 0.72
        for i in range(4):
            a = i * math.pi / 2 + math.pi / 4
            sc = Part.makeCylinder(1.2, 8)
            sc.translate(
                Vector(
                    r * math.cos(a),
                    r * math.sin(a),
                    p["barrel_h"] / 2.0 + p["flange_h"],
                )
            )
            shapes[f"screw_{i}"] = sc

    for name, sh in shapes.items():
        add_obj(doc, name, sh)

    doc.recompute()

    # Sanity: culet tips must face each other across gap
    # Lower diamond bbox max Z should be near -half (culet)
    # Upper diamond bbox min Z should be near +half
    bb_lo = shapes["diamond_lower"].BoundBox
    bb_hi = shapes["diamond_upper"].BoundBox
    print(
        f"[check] lower diamond Z: [{bb_lo.ZMin:.3f}, {bb_lo.ZMax:.3f}]  "
        f"upper: [{bb_hi.ZMin:.3f}, {bb_hi.ZMax:.3f}]  gap≈{half*2:.3f}"
    )
    # After lower rotate+translate: culet near -half, table more negative
    assert bb_lo.ZMax < bb_hi.ZMin + 0.05, "Diamonds not tip-to-tip (overlapping wrong)"
    assert bb_lo.ZMax < 0.1, "Lower culet should be near midplane from below"
    assert bb_hi.ZMin > -0.1, "Upper culet should be near midplane from above"
    print("[check] PASS: opposing culets face each other across midplane")

    return doc, shapes, p


def export_all(doc, shapes, out_dir: str, p: dict) -> None:
    os.makedirs(out_dir, exist_ok=True)
    compound = Part.makeCompound(list(shapes.values()))

    step_path = os.path.join(out_dir, "DiamondAnvilCell.step")
    stl_path = os.path.join(out_dir, "DiamondAnvilCell.stl")
    compound.exportStep(step_path)
    mesh = MeshPart.meshFromShape(
        Shape=compound, LinearDeflection=0.05, AngularDeflection=0.1
    )
    mesh.write(stl_path)

    # Core-only assembly (diamonds + gasket + seats) for web focus
    core_names = [
        "diamond_lower",
        "diamond_upper",
        "gasket",
        "sample",
        "seat_lower",
        "seat_upper",
    ]
    core_shapes = [shapes[n] for n in core_names if n in shapes]
    if core_shapes:
        core = Part.makeCompound(core_shapes)
        core.exportStep(os.path.join(out_dir, "DAC_core_opposing_anvils.step"))
        MeshPart.meshFromShape(
            Shape=core, LinearDeflection=0.04, AngularDeflection=0.08
        ).write(os.path.join(out_dir, "DAC_core_opposing_anvils.stl"))

    for name, sh in shapes.items():
        sh.exportStep(os.path.join(out_dir, f"{name}.step"))
        MeshPart.meshFromShape(
            Shape=sh, LinearDeflection=0.04, AngularDeflection=0.08
        ).write(os.path.join(out_dir, f"{name}.stl"))

    meta = {
        **p,
        "topology": "two_opposing_diamond_anvils_culet_to_culet",
        "axis": "+Z (table outer, culet midplane)",
        "note": "Teaching scale — not a vendor drawing",
    }
    with open(os.path.join(out_dir, "parameters.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    fcstd = os.path.join(out_dir, f"{p['doc_name']}.FCStd")
    doc.saveAs(fcstd)
    print(f"Exported → {out_dir}")
    print(f"  STEP  {step_path}")
    print(f"  STL   {stl_path}")
    print(f"  CORE  DAC_core_opposing_anvils.stl")
    print(f"  FCStd {fcstd}")


def main() -> int:
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    out = os.path.join(root, "cad", "exports")
    p = dict(P)
    if len(sys.argv) > 1 and not sys.argv[1].startswith("-"):
        p["cell_type"] = sys.argv[1]
    p["doc_name"] = f"DAC_{p['cell_type'].replace('-', '_')}"

    try:
        doc, shapes, p = build(p)
        export_all(doc, shapes, out, p)
        pub = os.path.join(root, "public", "cad")
        os.makedirs(pub, exist_ok=True)
        for fname in (
            "DiamondAnvilCell.stl",
            "DAC_core_opposing_anvils.stl",
            "parameters.json",
            "diamond_lower.stl",
            "diamond_upper.stl",
            "gasket.stl",
        ):
            src = os.path.join(out, fname)
            if os.path.isfile(src):
                shutil.copy2(src, os.path.join(pub, fname))
        # Manifest
        man = {
            "name": "Diamond Anvil Cell",
            "topology": "opposing diamond anvils culet-to-culet",
            "files": {
                "assembly": "DiamondAnvilCell.stl",
                "core": "DAC_core_opposing_anvils.stl",
                "params": "parameters.json",
            },
        }
        with open(os.path.join(pub, "manifest.json"), "w", encoding="utf-8") as f:
            json.dump(man, f, indent=2)
        shutil.copy2(os.path.join(pub, "manifest.json"), os.path.join(out, "manifest.json"))
        return 0
    except Exception:
        traceback.print_exc()
        return 1


if __name__ == "__main__":
    sys.exit(main())
