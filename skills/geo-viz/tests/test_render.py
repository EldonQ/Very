#!/usr/bin/env python3
"""End-to-end tests for geo-viz renderers, formats, validation and composition."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCRIPTS = HERE.parent / "scripts"
OUT = HERE / "_out"
PY = sys.executable
R = shutil.which("Rscript")


def run(cmd, expect_ok=True):
    print("+", " ".join(map(str, cmd)))
    res = subprocess.run(list(map(str, cmd)), capture_output=True, text=True,
                         encoding="utf-8", errors="replace")
    if expect_ok and res.returncode != 0:
        print(res.stdout)
        print(res.stderr, file=sys.stderr)
        return False
    if not expect_ok and res.returncode == 0:
        print("  FAIL expected nonzero exit")
        return False
    return True


def assert_outputs(base):
    ok = True
    for ext in (".png", ".pdf"):
        path = Path(str(base) + ext)
        if not path.exists() or path.stat().st_size == 0:
            print("  FAIL missing/empty:", path)
            ok = False
    manifest = Path(str(base) + ".manifest.json")
    if manifest.exists():
        try:
            json.loads(manifest.read_text(encoding="utf-8"))
        except Exception as exc:
            print("  FAIL invalid manifest:", exc)
            ok = False
    return ok


def gen():
    ok = run([PY, HERE / "gen_demo_raster.py", "--outdir", OUT])
    ok &= run([PY, HERE / "gen_demo_formats.py", "--outdir", OUT])
    return ok


def py_render(name, extra):
    base = OUT / ("py_" + name)
    ok = run([PY, SCRIPTS / "render_china_map.py", "--output", base, *extra])
    return ok & assert_outputs(base)


def r_render(name, extra):
    if R is None:
        return None
    base = OUT / ("r_" + name)
    ok = run([R, SCRIPTS / "render_china_map.R", "--output", base, *extra])
    return ok & assert_outputs(base)


def test_baseline():
    cont = ["--input", OUT / "demo_continuous.tif", "--title", "Continuous",
            "--legend", "degC", "--palette", "temp", "--clamp"]
    cls = ["--input", OUT / "demo_class.tif", "--mode", "class", "--classes", "clcd",
           "--legend", "Class"]
    ok = py_render("continuous", cont)
    ok &= py_render("class", cls)
    r_ok = r_render("continuous", cont)
    r_cls = r_render("class", cls)
    if r_ok is not None:
        ok &= r_ok
    if r_cls is not None:
        ok &= r_cls
    return ok


def test_netcdf():
    nc = OUT / "demo.nc"
    if not nc.exists():
        print("  SKIP netCDF (demo not generated)")
        return True
    extra = ["--input", nc, "--variable", "temp", "--band", "1",
             "--legend", "degC", "--palette", "temp", "--clamp"]
    ok = py_render("nc", extra)
    r_ok = r_render("nc", extra)
    if r_ok is not None:
        ok &= r_ok
    inspect = subprocess.run([PY, SCRIPTS / "render_china_map.py", "--input", nc, "--inspect"],
                             capture_output=True, text=True)
    if inspect.returncode == 0:
        info = json.loads(inspect.stdout)
        ok &= "temp" in info.get("variables", [])
    else:
        ok = False
    return ok


def test_vector():
    vec = OUT / "demo_vector.geojson"
    extra = ["--input", vec, "--attribute", "value", "--legend", "value",
             "--palette", "viridis", "--limits", "0", "100"]
    ok = py_render("vector", extra)
    r_ok = r_render("vector", extra)
    if r_ok is not None:
        ok &= r_ok
    return ok


def test_custom_class():
    extra = ["--input", OUT / "demo_custom_class.tif", "--mode", "class",
             "--classes-file", OUT / "classes_custom.json", "--legend", "Region"]
    ok = py_render("custom_class", extra)
    r_ok = r_render("custom_class", extra)
    if r_ok is not None:
        ok &= r_ok
    return ok


def test_validation():
    ok = True
    bad = ["--input", OUT / "demo_continuous.tif", "--output", OUT / "bad_limits",
           "--limits", "10", "0"]
    ok &= run([PY, SCRIPTS / "render_china_map.py", *bad], expect_ok=False)
    if R:
        ok &= run([R, SCRIPTS / "render_china_map.R", *bad], expect_ok=False)
    const = ["--input", OUT / "demo_constant.tif", "--palette", "viridis"]
    ok &= py_render("constant", const)
    r_ok = r_render("constant", const)
    if r_ok is not None:
        ok &= r_ok
    return ok


def test_cjk():
    extra = ["--input", OUT / "demo_continuous.tif", "--palette", "temp", "--clamp",
             "--cjk", "--title-file", OUT / "title_zh.txt",
             "--legend-file", OUT / "legend_zh.txt"]
    ok = py_render("cjk", extra)
    r_ok = r_render("cjk", extra)
    if r_ok is not None:
        ok &= r_ok
    return ok


def test_compose():
    a = OUT / "compose_a"
    b = OUT / "compose_b"
    common = ["--input", OUT / "demo_continuous.tif", "--palette", "spectral",
              "--limits", "0", "30", "--no-legend"]
    ok = run([PY, SCRIPTS / "render_china_map.py", "--output", a, *common])
    ok &= run([PY, SCRIPTS / "render_china_map.py", "--output", b, *common])
    out = OUT / "composed_test"
    ok &= run([PY, SCRIPTS / "compose_panels.py", "--panels", a.with_suffix(".png"),
               b.with_suffix(".png"), "--manifests",
               Path(str(a) + ".manifest.json"), Path(str(b) + ".manifest.json"),
               "--layout", "1x2", "--output", out, "--shared-colorbar", "--legend", "degC"])
    ok &= assert_outputs(out)
    return ok


def main():
    print("== geo-viz renderer tests ==")
    OUT.mkdir(exist_ok=True)
    if not gen():
        print("RESULT: FAIL (generation)")
        return 1
    results = {
        "baseline": test_baseline(),
        "netcdf": test_netcdf(),
        "vector": test_vector(),
        "custom_class": test_custom_class(),
        "validation": test_validation(),
        "cjk": test_cjk(),
        "compose": test_compose(),
    }
    print("\n== summary ==")
    for k, v in results.items():
        print("  %-13s %s" % (k, "PASS" if v else "FAIL"))
    ok = all(results.values())
    print("RESULT:", "PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())