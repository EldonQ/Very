#!/usr/bin/env python3
"""Cross-engine palette and scale parity checks for geo-viz."""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
SCRIPTS = HERE.parent / "scripts"
CONFIG = json.loads((SCRIPTS / "geoviz_config.json").read_text(encoding="utf-8"))

R_SNIPPET = r'''
suppressPackageStartupMessages(library(jsonlite))
cfg <- jsonlite::fromJSON(commandArgs(TRUE)[1], simplifyVector = FALSE)
xs <- as.numeric(strsplit(commandArgs(TRUE)[2], ",")[[1]])
names <- strsplit(commandArgs(TRUE)[3], ",")[[1]]
quant <- function(n, limits, midpoint) {
  function(x, to = c(0,1), from = range(x, na.rm = TRUE)) {
    if (!is.null(limits)) from <- limits
    if (!is.na(midpoint)) {
      half <- max(abs(from - midpoint))
      y <- (x - (midpoint - half)) / (2 * half)
    } else y <- (x - from[1]) / (from[2] - from[1])
    y <- pmin(pmax(y, 0), 1)
    idx <- pmin(floor(y * n), n - 1L)
    idx / (n - 1L)
  }
}
out <- list()
for (nm in names) {
  lut <- unlist(cfg$palettes$lut[[nm]], use.names = FALSE)
  n <- length(lut)
  pal <- scales::gradient_n_pal(lut, values = seq(0, 1, length.out = n))
  res <- quant(n, c(0, 1), NA_real_)
  out[[nm]] <- pal(res(xs, from = c(0, 1)))
}
cat(jsonlite::toJSON(out, auto_unbox = FALSE))
'''


def test_palette_luts():
    sys.path.insert(0, str(SCRIPTS))
    import matplotlib
    matplotlib.use("Agg")
    from render_china_map import resolve_cmap

    names = list(CONFIG["palettes"]["lut"])
    xs = np.linspace(0, 1, 17)
    out = HERE / "_out"
    out.mkdir(exist_ok=True)
    rfile = out / "parity_probe.R"
    rfile.write_text(R_SNIPPET, encoding="utf-8")
    proc = subprocess.run(
        ["Rscript", str(rfile), str(SCRIPTS / "geoviz_config.json"),
         ",".join(map(str, xs)), ",".join(names)],
        capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        print(proc.stderr)
        return False
    r_colors = json.loads(proc.stdout)
    ok = True
    for name in names:
        cmap, _, _ = resolve_cmap(name)
        py = ["#%02X%02X%02X" % tuple(int(round(255 * c)) for c in cmap(x)[:3]) for x in xs]
        rr = [c.upper() for c in r_colors[name]]
        if py != rr:
            diff = [(i, a, b) for i, (a, b) in enumerate(zip(py, rr)) if a != b]
            print("  FAIL palette", name, "first diffs", diff[:3])
            ok = False
    print("  palette LUT parity:", "PASS" if ok else "FAIL", "(%d palettes)" % len(names))
    return ok


def test_manifest_limits():
    out = HERE / "_out"
    out.mkdir(exist_ok=True)
    base = out / "parity_limits"
    cmd_common = ["--input", str(out / "demo_continuous.tif"),
                  "--palette", "spectral", "--midpoint", "0", "--limits", "0", "30",
                  "--no-manifest"]
    # Use manifests, so do not disable them.
    cmd_common = [c for c in cmd_common if c != "--no-manifest"]
    py = subprocess.run([sys.executable, str(SCRIPTS / "render_china_map.py"),
                         *cmd_common, "--output", str(base) + "_py"],
                        capture_output=True, text=True)
    r = subprocess.run(["Rscript", str(SCRIPTS / "render_china_map.R"),
                        *cmd_common, "--output", str(base) + "_r"],
                       capture_output=True, text=True)
    if py.returncode != 0 or r.returncode != 0:
        print(py.stderr, r.stderr)
        return False
    mp = json.loads(Path(str(base) + "_py.manifest.json").read_text(encoding="utf-8"))
    mr = json.loads(Path(str(base) + "_r.manifest.json").read_text(encoding="utf-8"))
    ok = mp["scale"]["limits"] == mr["scale"]["limits"] == [-30.0, 30.0]
    print("  midpoint effective limits:", "PASS" if ok else "FAIL",
          mp["scale"]["limits"], mr["scale"]["limits"])
    return ok


def main():
    print("== geo-viz parity tests ==")
    ok = test_palette_luts()
    ok &= test_manifest_limits()
    print("RESULT:", "PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())