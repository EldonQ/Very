#!/usr/bin/env python3
"""Compose rendered geo-viz panels into a multi-panel figure with optional shared colourbar."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.image as mpimg
import numpy as np
from matplotlib import font_manager
from matplotlib.cm import ScalarMappable
from matplotlib.colors import ListedColormap, Normalize

HERE = Path(__file__).resolve().parent
CONFIG = json.loads((HERE / "geoviz_config.json").read_text(encoding="utf-8"))


def setup_font(cjk=False, font=None):
    if font:
        p = Path(font)
        if p.exists():
            font_manager.fontManager.addfont(str(p))
            family = font_manager.FontProperties(fname=str(p)).get_name()
        else:
            family = font
        plt.rcParams["font.family"] = "sans-serif"
        plt.rcParams["font.sans-serif"] = [family, "DejaVu Sans"]
        return
    if cjk:
        candidates = [
            "C:/Windows/Fonts/msyh.ttc",
            "C:/Windows/Fonts/simsun.ttc",
            "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
            "/System/Library/Fonts/PingFang.ttc",
        ]
        for c in candidates:
            if Path(c).exists():
                font_manager.fontManager.addfont(c)
                family = font_manager.FontProperties(fname=c).get_name()
                plt.rcParams["font.family"] = "sans-serif"
                plt.rcParams["font.sans-serif"] = [family, "DejaVu Sans"]
                return
        sys.stderr.write("Warning: no CJK font found; falling back to DejaVu Sans.\n")
    plt.rcParams["font.family"] = "sans-serif"
    plt.rcParams["font.sans-serif"] = ["DejaVu Sans", "Arial", "Helvetica"]


def parse_layout(text):
    if "x" in text:
        r, c = text.lower().split("x")
        return int(r), int(c)
    raise SystemExit("--layout must look like 1x2 or 2x3.")


def load_manifests(paths):
    manifests = []
    for p in paths:
        if not p:
            manifests.append(None)
            continue
        manifests.append(json.loads(Path(p).read_text(encoding="utf-8")))
    return manifests


def shared_scale(manifests):
    ms = [m for m in manifests if m]
    if not ms:
        return None
    if any(m["scale"]["mode"] != "continuous" for m in ms):
        raise SystemExit("Shared colourbar requires continuous-mode panels.")
    palettes = {m["scale"]["palette"] for m in ms}
    limits = {tuple(m["scale"]["limits"]) for m in ms if m["scale"].get("limits")}
    if len(palettes) != 1 or len(limits) != 1:
        raise SystemExit("Shared colourbar requires identical palette and limits across panels.")
    name = palettes.pop()
    lim = limits.pop()
    if name not in CONFIG["palettes"]["lut"]:
        raise SystemExit("Shared colourbar requires a shared palette, not a native/custom one.")
    return name, lim


def main(argv=None):
    p = argparse.ArgumentParser(description="Compose geo-viz panels.")
    p.add_argument("--panels", nargs="+", required=True, help="Panel PNG paths.")
    p.add_argument("--manifests", nargs="*", help="Optional manifest JSON paths, aligned with panels.")
    p.add_argument("--layout", required=True, help="Rows x columns, e.g. 1x2.")
    p.add_argument("--output", required=True)
    p.add_argument("--shared-colorbar", action="store_true")
    p.add_argument("--legend", default="")
    p.add_argument("--titles", nargs="*")
    p.add_argument("--panel-letters", nargs="*")
    p.add_argument("--width", type=float)
    p.add_argument("--height", type=float)
    p.add_argument("--dpi", type=int, default=600)
    p.add_argument("--opaque", action="store_true")
    p.add_argument("--cjk", action="store_true")
    p.add_argument("--font")
    args = p.parse_args(argv)
    setup_font(args.cjk, args.font)

    rows, cols = parse_layout(args.layout)
    n = len(args.panels)
    if n > rows * cols:
        raise SystemExit("Layout %dx%d cannot hold %d panels." % (rows, cols, n))
    manifests = load_manifests(args.manifests or [])
    if manifests and len(manifests) != n:
        raise SystemExit("--manifests must align with --panels.")
    scale = shared_scale(manifests) if args.shared_colorbar else None

    imgs = [mpimg.imread(path) for path in args.panels]
    h, w = imgs[0].shape[:2]
    aspect = w / h
    panel_w = args.width / cols if args.width else 7.0
    panel_h = panel_w / aspect
    cbar_h = 0.6 if scale else 0.0
    width = args.width or panel_w * cols
    height = args.height or panel_h * rows + cbar_h
    fig = plt.figure(figsize=(width, height))
    if not args.opaque:
        fig.patch.set_alpha(0.0)
    else:
        fig.patch.set_facecolor("white")
    gs = fig.add_gridspec(rows + (1 if scale else 0), cols,
                          height_ratios=[1] * rows + ([0.08] if scale else []),
                          hspace=0.08, wspace=0.04)
    for i, img in enumerate(imgs):
        r, c = divmod(i, cols)
        ax = fig.add_subplot(gs[r, c])
        ax.imshow(img)
        ax.axis("off")
        if args.titles and i < len(args.titles):
            ax.set_title(args.titles[i], fontsize=12, fontweight="bold")
        if args.panel_letters and i < len(args.panel_letters):
            ax.text(-0.02, 1.02, args.panel_letters[i], transform=ax.transAxes,
                    fontsize=14, fontweight="bold", va="bottom")
    if scale:
        name, lim = scale
        ax = fig.add_subplot(gs[rows, :])
        cmap = ListedColormap(CONFIG["palettes"]["lut"][name])
        norm = Normalize(vmin=lim[0], vmax=lim[1])
        cb = fig.colorbar(ScalarMappable(norm=norm, cmap=cmap), cax=ax, orientation="horizontal")
        cb.set_label(args.legend, fontsize=11)
        cb.outline.set_visible(False)
    out = Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    png = str(out) + ".png"
    pdf = str(out) + ".pdf"
    fig.savefig(png, dpi=args.dpi, transparent=not args.opaque, bbox_inches="tight",
                facecolor="white" if args.opaque else "none")
    fig.savefig(pdf, transparent=not args.opaque, bbox_inches="tight",
                facecolor="white" if args.opaque else "none")
    plt.close(fig)
    print("  wrote: %s / %s" % (Path(png).name, Path(pdf).name))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())