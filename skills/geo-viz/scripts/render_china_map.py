#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""geo-viz Python engine: multi-format China thematic maps with shared config."""
from __future__ import annotations

import argparse
import datetime as _dt
import hashlib
import json
import math
import os
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib import font_manager
from matplotlib.colors import BoundaryNorm, ListedColormap, Normalize, to_rgb
from matplotlib.cm import ScalarMappable
from matplotlib.patches import Patch

try:
    import geopandas as gpd
    import rasterio
    from rasterio.crs import CRS
    from rasterio.features import geometry_mask
    from rasterio.transform import from_origin
    from rasterio.warp import Resampling, reproject
    from shapely.geometry import box
    from shapely.validation import make_valid
except ImportError as exc:  # pragma: no cover
    sys.stderr.write(
        "Missing dependency: %s\nInstall with: pip install -r requirements.txt\n" % exc
    )
    raise SystemExit(2)

HERE = Path(__file__).resolve().parent
CONFIG_PATH = HERE / "geoviz_config.json"


def load_config(path=None):
    p = Path(path) if path else CONFIG_PATH
    if not p.exists():
        raise SystemExit("Shared config not found: %s" % p)
    return json.loads(p.read_text(encoding="utf-8"))


CONFIG = load_config()
MAP = CONFIG["map"]
DISP_TE = tuple(MAP["extent"])
DISP_RES = float(MAP["resolution"])
INSET_XLIM = tuple(MAP["inset"]["xlim"])
INSET_YLIM = tuple(MAP["inset"]["ylim"])
BORDER_COL = MAP["border_color"]
CLASS_DEFS = CONFIG["classes"]
DIVERGING = set(CONFIG["palettes"]["diverging"])
PERCEPTUAL = tuple(CONFIG["palettes"]["families"]["perceptual"])

RESAMPLING = {
    "nearest": Resampling.nearest,
    "average": Resampling.average,
    "bilinear": Resampling.bilinear,
    "cubic": Resampling.cubic,
    "mode": Resampling.mode,
}


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def _hex_lut(colors):
    return ["#%02X%02X%02X" % tuple(int(round(255 * c)) for c in to_rgb(x)[:3]) for x in colors]


def interpolate_stops(stops, n=256):
    """Piecewise-linear RGB interpolation shared with the R engine."""
    rgb = np.array([to_rgb(s) for s in stops], dtype=float)
    if len(rgb) == 1:
        return _hex_lut([rgb[0]] * n)
    pos = np.linspace(0.0, 1.0, len(rgb))
    out = []
    for i in range(n):
        x = i / (n - 1)
        j = min(np.searchsorted(pos, x, side="right") - 1, len(rgb) - 2)
        j = max(j, 0)
        t = (x - pos[j]) / (pos[j + 1] - pos[j])
        out.append(rgb[j] * (1 - t) + rgb[j + 1] * t)
    return _hex_lut(out)


def resolve_cmap(name, reverse=False, palette_file=None):
    warnings = []
    if palette_file:
        data = json.loads(Path(palette_file).read_text(encoding="utf-8"))
        if "lut" in data:
            lut = data["lut"]
        elif "stops" in data:
            lut = interpolate_stops(data["stops"])
        else:
            raise SystemExit("--palette-file must contain 'lut' or 'stops'.")
        cmap = ListedColormap(lut)
        source = "custom"
    elif name in CONFIG["palettes"]["lut"]:
        cmap = ListedColormap(CONFIG["palettes"]["lut"][name])
        source = "shared"
    else:
        try:
            cmap = plt.get_cmap(name)
        except ValueError:
            raise SystemExit(
                "Unknown palette '%s'. Run --list-palettes for shared names." % name
            )
        source = "native"
        warnings.append(
            "Native palette '%s' is engine-specific; cross-engine colour parity is not guaranteed." % name
        )
    if reverse:
        cmap = cmap.reversed()
    return cmap, source, warnings


def load_classes(classes, classes_file):
    if classes_file:
        p = Path(classes_file)
        if p.suffix.lower() == ".json":
            cdef = json.loads(p.read_text(encoding="utf-8"))
        else:
            import csv

            with open(p, newline="", encoding="utf-8-sig") as f:
                rows = list(csv.DictReader(f))
            cdef = {
                "codes": [int(r["code"]) for r in rows],
                "labels": [r["label"] for r in rows],
                "colors": [r["color"] for r in rows],
            }
    else:
        if classes not in CLASS_DEFS:
            raise SystemExit("Unknown class set '%s'." % classes)
        cdef = CLASS_DEFS[classes]
    if not (len(cdef["codes"]) == len(cdef["labels"]) == len(cdef["colors"])):
        raise SystemExit("Class definition codes/labels/colors must have equal length.")
    return cdef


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
        return family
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
                return family
        sys.stderr.write("Warning: no CJK font found; falling back to DejaVu Sans.\n")
    plt.rcParams["font.family"] = "sans-serif"
    plt.rcParams["font.sans-serif"] = ["DejaVu Sans", "Arial", "Helvetica"]
    return "sans-serif"


def load_basemap(assets_dir):
    assets = Path(assets_dir)
    china_shp = assets / "china.shp"
    dash_shp = assets / "dashline.shp"
    if not china_shp.exists():
        raise SystemExit("china.shp not found under: %s" % assets)
    china = gpd.read_file(china_shp)
    if china.crs is None or china.crs.to_epsg() != 4326:
        china = china.to_crs(4326)
    china["geometry"] = china.geometry.apply(lambda g: make_valid(g) if not g.is_valid else g)
    dashline = None
    if dash_shp.exists():
        dashline = gpd.read_file(dash_shp)
        if dashline.crs is None or dashline.crs.to_epsg() != 4326:
            dashline = dashline.to_crs(4326)
        dashline["geometry"] = dashline.geometry.apply(
            lambda g: make_valid(g) if not g.is_valid else g
        )
    else:
        sys.stderr.write("Warning: dashline.shp missing; South China Sea line will be omitted.\n")
    return china, dashline


def _list_raster_variables(src):
    names = []
    for i in range(1, src.count + 1):
        v = src.tags(i).get("NETCDF_VARNAME")
        if v and v not in names:
            names.append(v)
    return names


def resolve_raster_path(path, variable=None, subdataset=None):
    """Return an open rasterio dataset plus the resolved GDAL source string."""
    src = rasterio.open(path)
    resolved = str(path)
    subs = src.subdatasets or []
    if subdataset:
        if isinstance(subdataset, str) and subdataset.isdigit():
            idx = int(subdataset) - 1
            if not 0 <= idx < len(subs):
                raise SystemExit("--subdataset index out of range: %s" % subdataset)
            resolved = subs[idx]
        elif subdataset in subs:
            resolved = subdataset
        else:
            match = [s for s in subs if s.endswith(":" + subdataset) or s.endswith("://" + subdataset)]
            if len(match) != 1:
                raise SystemExit("Subdataset '%s' not found. Use --inspect." % subdataset)
            resolved = match[0]
        src.close()
        src = rasterio.open(resolved)
    elif variable:
        if subs:
            match = [s for s in subs if s.endswith(":" + variable) or s.endswith("://" + variable)]
            if len(match) != 1:
                raise SystemExit("Variable '%s' not found. Use --inspect." % variable)
            resolved = match[0]
        elif src.driver == "netCDF":
            resolved = 'NETCDF:"%s":%s' % (path, variable)
        elif src.driver == "HDF5":
            resolved = 'HDF5:"%s"://%s' % (path, variable)
        else:
            raise SystemExit("--variable is not supported for driver %s." % src.driver)
        src.close()
        src = rasterio.open(resolved)
    elif subs:
        if len(subs) == 1:
            resolved = subs[0]
            src.close()
            src = rasterio.open(resolved)
        else:
            variables = _list_raster_variables(src)
            src.close()
            raise SystemExit(
                "Multiple subdatasets/variables found. Use --variable or --subdataset.\n"
                + "\n".join(subs)
                + ("\nVariables: " + ", ".join(variables) if variables else "")
            )
    return src, resolved


def resolve_src_crs(src, src_crs):
    if src_crs:
        return CRS.from_user_input(src_crs), "user"
    if src.crs:
        return src.crs, "file"
    tags = src.tags()
    lat_deg = any(k.startswith("lat") and "degrees_north" in v for k, v in tags.items())
    lon_deg = any(k.startswith("lon") and "degrees_east" in v for k, v in tags.items())
    if lat_deg and lon_deg:
        return CRS.from_epsg(4326), "inferred"
    raise SystemExit(
        "Input has no usable CRS. Pass --src-crs (e.g. EPSG:4326) after verifying the data."
    )


def prepare_raster(src, resolved, china_geoms, band, mode, src_nodata, src_crs,
                   extent, resolution, resampling):
    west, south, east, north = extent
    width = int(round((east - west) / resolution))
    height = int(round((north - south) / resolution))
    if width <= 0 or height <= 0:
        raise SystemExit("Target extent/resolution produces an empty grid.")
    dst_transform = from_origin(west, north, resolution, resolution)
    dst = np.full((height, width), np.nan, dtype="float32")
    if band < 1 or band > src.count:
        raise SystemExit("--band %d out of range 1..%d." % (band, src.count))
    nodata = src_nodata if src_nodata is not None else src.nodata
    reproject(
        source=rasterio.band(src, band),
        destination=dst,
        src_transform=src.transform,
        src_crs=src_crs,
        src_nodata=nodata,
        dst_transform=dst_transform,
        dst_crs="EPSG:4326",
        dst_nodata=np.nan,
        resampling=RESAMPLING[resampling],
    )
    inside = geometry_mask(china_geoms, out_shape=dst.shape, transform=dst_transform, invert=True)
    dst[~inside] = np.nan
    meta = {
        "input_type": "raster",
        "resolved_path": resolved,
        "driver": src.driver,
        "source_crs": str(src_crs),
        "source_shape": [src.height, src.width],
        "source_resolution": [abs(src.transform.a), abs(src.transform.e)],
        "band": band,
        "band_count": src.count,
        "nodata": nodata,
        "resampling": resampling,
        "target_extent": list(extent),
        "target_resolution": resolution,
        "target_shape": [height, width],
        "valid_cells": int(np.isfinite(dst).sum()),
        "total_cells": int(dst.size),
    }
    return dst, (west, east, south, north), dst_transform, meta


def read_vector(path, layer=None):
    try:
        gdf = gpd.read_file(path, layer=layer)
    except Exception as exc:
        raise SystemExit("Cannot read vector layer: %s" % exc)
    if gdf.crs is None:
        raise SystemExit("Vector layer has no CRS. Provide a georeferenced layer.")
    if gdf.crs.to_epsg() != 4326:
        gdf = gdf.to_crs(4326)
    gdf["geometry"] = gdf.geometry.apply(lambda g: make_valid(g) if not g.is_valid else g)
    return gdf


def continuous_scale(values, limits, clamp, midpoint):
    warnings = []
    finite = np.asarray(values, dtype=float)
    finite = finite[np.isfinite(finite)]
    if finite.size == 0:
        raise SystemExit("No valid numeric values to scale.")
    if limits is not None:
        vmin, vmax = map(float, limits)
        if not (math.isfinite(vmin) and math.isfinite(vmax) and vmin < vmax):
            raise SystemExit("--limits must be finite and MIN < MAX.")
    elif clamp:
        vmin, vmax = np.percentile(finite, [2, 98])
        if vmin == vmax:
            vmin, vmax = float(finite.min()), float(finite.max())
            warnings.append("2-98 percentile range was degenerate; fell back to full range.")
    else:
        vmin, vmax = float(finite.min()), float(finite.max())
    if vmin == vmax:
        vmin -= 0.5
        vmax += 0.5
        warnings.append("Constant data range expanded by +/-0.5 for display.")
    if midpoint is not None:
        half = max(abs(vmin - midpoint), abs(vmax - midpoint))
        if half > 0:
            norm = Normalize(vmin=midpoint - half, vmax=midpoint + half)
            return norm, [midpoint - half, midpoint + half], warnings
    return Normalize(vmin=vmin, vmax=vmax), [vmin, vmax], warnings


def class_scale(values, cdef):
    arr = np.asarray(values)
    present = sorted(c for c in cdef["codes"] if np.any(np.isclose(arr, c, equal_nan=False)))
    if not present:
        raise SystemExit("None of the defined class codes are present in the data.")
    idx = [cdef["codes"].index(c) for c in present]
    colors = [cdef["colors"][i] for i in idx]
    labels = [cdef["labels"][i] for i in idx]
    cmap = ListedColormap(colors)
    bounds = [c - 0.5 for c in present] + [present[-1] + 0.5]
    norm = BoundaryNorm(bounds, cmap.N)
    handles = [Patch(facecolor=c, edgecolor="none", label=l) for c, l in zip(colors, labels)]
    return cmap, norm, handles, present


def _draw_raster(ax, arr, extent, cmap, norm):
    return ax.imshow(arr, extent=extent, origin="upper", cmap=cmap, norm=norm,
                     interpolation="nearest")


def _add_inset_raster(ax, arr, extent, china, dashline, cmap, norm):
    axins = ax.inset_axes([0.80, 0.02, 0.18, 0.30])
    axins.patch.set_alpha(0.0)
    _draw_raster(axins, arr, extent, cmap, norm)
    china.boundary.plot(ax=axins, color=BORDER_COL, linewidth=0.18)
    if dashline is not None:
        dashline.plot(ax=axins, color=BORDER_COL, linewidth=0.25)
    axins.set_xlim(*INSET_XLIM)
    axins.set_ylim(*INSET_YLIM)
    axins.set_aspect(1.0 / math.cos(math.radians(0.5 * (INSET_YLIM[0] + INSET_YLIM[1]))))
    axins.set_xticks([])
    axins.set_yticks([])
    for spine in axins.spines.values():
        spine.set_edgecolor(BORDER_COL)
        spine.set_linewidth(0.4)


def _add_inset_vector(ax, gdf, china, dashline, cmap, norm, attribute):
    axins = ax.inset_axes([0.80, 0.02, 0.18, 0.30])
    axins.patch.set_alpha(0.0)
    clip_box = box(INSET_XLIM[0], INSET_YLIM[0], INSET_XLIM[1], INSET_YLIM[1])
    sub = gdf.clip(clip_box)
    if len(sub):
        if attribute:
            sub.plot(ax=axins, column=attribute, cmap=cmap, norm=norm, legend=False,
                     edgecolor=BORDER_COL, linewidth=0.18, markersize=4)
        else:
            sub.plot(ax=axins, color="#9ECAE1", edgecolor=BORDER_COL, linewidth=0.18, markersize=4)
    china.boundary.plot(ax=axins, color=BORDER_COL, linewidth=0.18)
    if dashline is not None:
        dashline.plot(ax=axins, color=BORDER_COL, linewidth=0.25)
    axins.set_xlim(*INSET_XLIM)
    axins.set_ylim(*INSET_YLIM)
    axins.set_aspect(1.0 / math.cos(math.radians(0.5 * (INSET_YLIM[0] + INSET_YLIM[1]))))
    axins.set_xticks([])
    axins.set_yticks([])
    for spine in axins.spines.values():
        spine.set_edgecolor(BORDER_COL)
        spine.set_linewidth(0.4)


def _add_decorations(ax, bounds, scale_bar=False, north_arrow=False):
    west, south, east, north = bounds
    mean_lat = 0.5 * (south + north)
    if scale_bar:
        width_km = (east - west) * 111.32 * math.cos(math.radians(mean_lat))
        target = width_km / 5.0
        km = min([100, 200, 500, 1000, 2000, 5000], key=lambda x: abs(x - target))
        deg = km / (111.32 * math.cos(math.radians(mean_lat)))
        x0 = west + (east - west) * 0.06
        y0 = south + (north - south) * 0.06
        ax.plot([x0, x0 + deg], [y0, y0], color="#15212B", linewidth=1.2)
        ax.plot([x0, x0], [y0, y0 + (north - south) * 0.01], color="#15212B", linewidth=1.0)
        ax.plot([x0 + deg, x0 + deg], [y0, y0 + (north - south) * 0.01], color="#15212B", linewidth=1.0)
        ax.text(x0 + deg / 2, y0 + (north - south) * 0.015, "%d km" % km,
                ha="center", va="bottom", fontsize=8, color="#15212B")
    if north_arrow:
        x = west + (east - west) * 0.06
        y = north - (north - south) * 0.08
        ax.annotate("N", xy=(x, y), xytext=(x, y - (north - south) * 0.05),
                    ha="center", va="center", fontsize=10, fontweight="bold",
                    color="#15212B", arrowprops=dict(arrowstyle="->", color="#15212B", lw=1.0))


def _save(fig, out_base, dpi, opaque):
    os.makedirs(os.path.dirname(os.path.abspath(out_base)), exist_ok=True)
    png_path = out_base + ".png"
    pdf_path = out_base + ".pdf"
    fig.savefig(png_path, dpi=dpi, transparent=not opaque, bbox_inches="tight",
                facecolor="white" if opaque else "none")
    fig.savefig(pdf_path, transparent=not opaque, bbox_inches="tight",
                facecolor="white" if opaque else "none")
    plt.close(fig)
    return png_path, pdf_path


def render_raster(arr, extent, china, dashline, out_base, args, cmap, norm,
                  legend_handles, discrete):
    bounds = china.total_bounds
    fig, ax = plt.subplots(figsize=(args.width, args.height))
    fig.patch.set_alpha(0.0 if not args.opaque else 1.0)
    ax.patch.set_alpha(0.0 if not args.opaque else 1.0)
    if args.opaque:
        fig.patch.set_facecolor("white")
        ax.patch.set_facecolor("white")
    im = _draw_raster(ax, arr, extent, cmap, norm)
    china.boundary.plot(ax=ax, color=BORDER_COL, linewidth=0.22)
    if dashline is not None:
        dashline.plot(ax=ax, color=BORDER_COL, linewidth=0.30)
    ax.set_xlim(bounds[0], bounds[2])
    ax.set_ylim(bounds[1], bounds[3])
    mean_lat = 0.5 * (bounds[1] + bounds[3])
    ax.set_aspect(1.0 / math.cos(math.radians(mean_lat)))
    ax.axis("off")
    if args.title:
        ax.set_title(args.title, fontsize=13, fontweight="bold", pad=6)
    if args.panel_letter:
        ax.text(-0.04, 1.04, args.panel_letter, transform=ax.transAxes,
                fontsize=14, fontweight="bold", va="bottom")
    if not args.no_legend:
        if discrete:
            ax.legend(handles=legend_handles, title=args.legend, loc="center left",
                      bbox_to_anchor=(1.01, 0.5), frameon=False, fontsize=9,
                      title_fontsize=10)
        else:
            orientation = args.colorbar
            cbar = fig.colorbar(im, ax=ax, orientation=orientation,
                                fraction=0.035 if orientation == "vertical" else 0.046,
                                pad=0.02 if orientation == "vertical" else 0.04,
                                shrink=0.75)
            cbar.ax.set_title(args.legend, fontsize=10, loc="left", pad=6)
            cbar.outline.set_visible(False)
    _add_inset_raster(ax, arr, extent, china, dashline, cmap, norm)
    _add_decorations(ax, bounds, args.scale_bar, args.north_arrow)
    fig.tight_layout()
    return _save(fig, out_base, args.dpi, args.opaque)


def render_vector(gdf, china, dashline, out_base, args, cmap, norm,
                  legend_handles, discrete, attribute):
    bounds = china.total_bounds
    fig, ax = plt.subplots(figsize=(args.width, args.height))
    fig.patch.set_alpha(0.0 if not args.opaque else 1.0)
    ax.patch.set_alpha(0.0 if not args.opaque else 1.0)
    if args.opaque:
        fig.patch.set_facecolor("white")
        ax.patch.set_facecolor("white")
    if attribute:
        gdf.plot(ax=ax, column=attribute, cmap=cmap, norm=norm, legend=False,
                 edgecolor=BORDER_COL, linewidth=0.22, markersize=8)
        mappable = ScalarMappable(norm=norm, cmap=cmap)
    else:
        gdf.plot(ax=ax, color="#9ECAE1", edgecolor=BORDER_COL, linewidth=0.22, markersize=8)
        mappable = None
    china.boundary.plot(ax=ax, color=BORDER_COL, linewidth=0.22)
    if dashline is not None:
        dashline.plot(ax=ax, color=BORDER_COL, linewidth=0.30)
    ax.set_xlim(bounds[0], bounds[2])
    ax.set_ylim(bounds[1], bounds[3])
    mean_lat = 0.5 * (bounds[1] + bounds[3])
    ax.set_aspect(1.0 / math.cos(math.radians(mean_lat)))
    ax.axis("off")
    if args.title:
        ax.set_title(args.title, fontsize=13, fontweight="bold", pad=6)
    if args.panel_letter:
        ax.text(-0.04, 1.04, args.panel_letter, transform=ax.transAxes,
                fontsize=14, fontweight="bold", va="bottom")
    if not args.no_legend:
        if discrete:
            ax.legend(handles=legend_handles, title=args.legend, loc="center left",
                      bbox_to_anchor=(1.01, 0.5), frameon=False, fontsize=9,
                      title_fontsize=10)
        elif mappable is not None:
            orientation = args.colorbar
            cbar = fig.colorbar(mappable, ax=ax, orientation=orientation,
                                fraction=0.035 if orientation == "vertical" else 0.046,
                                pad=0.02 if orientation == "vertical" else 0.04,
                                shrink=0.75)
            cbar.ax.set_title(args.legend, fontsize=10, loc="left", pad=6)
            cbar.outline.set_visible(False)
    _add_inset_vector(ax, gdf, china, dashline, cmap, norm, attribute)
    _add_decorations(ax, bounds, args.scale_bar, args.north_arrow)
    fig.tight_layout()
    return _save(fig, out_base, args.dpi, args.opaque)


def inspect_input(path, variable=None, subdataset=None, layer=None):
    info = {"path": str(path)}
    try:
        src = rasterio.open(path)
    except Exception:
        gdf = read_vector(path, layer)
        info.update({
            "input_type": "vector",
            "crs": str(gdf.crs),
            "features": len(gdf),
            "geometry_types": sorted(set(gdf.geom_type)),
            "columns": list(gdf.columns),
            "bounds": [float(x) for x in gdf.total_bounds],
        })
        return info
    with src:
        resolved = str(path)
        if variable or subdataset:
            try:
                src2, resolved = resolve_raster_path(path, variable, subdataset)
                src2.close()
            except SystemExit as exc:
                info["selection_error"] = str(exc)
        try:
            crs, crs_source = resolve_src_crs(src, None)
        except SystemExit:
            crs, crs_source = None, "missing"
        info.update({
            "input_type": "raster",
            "resolved_path": resolved,
            "driver": src.driver,
            "crs": str(crs) if crs else None,
            "crs_source": crs_source,
            "shape": [src.height, src.width],
            "band_count": src.count,
            "dtype": str(src.dtypes[0]),
            "nodata": src.nodata,
            "bounds": [float(x) for x in src.bounds],
            "subdatasets": src.subdatasets or [],
            "variables": _list_raster_variables(src),
        })
    return info


def print_palettes():
    fam = CONFIG["palettes"]["families"]
    print("Shared palettes (identical LUT in Python and R):")
    for key in ("sequential", "diverging", "perceptual", "semantic"):
        print("  %-11s: %s" % (key, ", ".join(fam[key])))
    print("Diverging palettes pair with --midpoint. Add --reverse to flip.")
    print("Native engine colormaps may work but are not parity-guaranteed.")


def doctor():
    ok = True
    print("geo-viz Python doctor")
    print("  config:", CONFIG_PATH, "OK" if CONFIG_PATH.exists() else "MISSING")
    ok &= CONFIG_PATH.exists()
    for mod in ("numpy", "matplotlib", "rasterio", "geopandas", "shapely"):
        try:
            __import__(mod)
            print("  %s: OK" % mod)
        except ImportError:
            print("  %s: MISSING" % mod)
            ok = False
    assets = HERE.parent / "assets" / "china"
    for name in ("china.shp", "dashline.shp"):
        p = assets / name
        print("  %s: %s" % (name, "OK" if p.exists() else "MISSING"))
        ok &= p.exists()
    print("RESULT:", "PASS" if ok else "FAIL")
    return 0 if ok else 1


def parse_args(argv=None):
    p = argparse.ArgumentParser(description="Render multi-format geodata over a China basemap.")
    p.add_argument("--input")
    p.add_argument("--output")
    p.add_argument("--title", default="")
    p.add_argument("--title-file")
    p.add_argument("--legend", default="")
    p.add_argument("--palette", default="viridis")
    p.add_argument("--palette-file")
    p.add_argument("--reverse", action="store_true")
    p.add_argument("--midpoint", type=float)
    p.add_argument("--list-palettes", action="store_true")
    p.add_argument("--mode", choices=["continuous", "class"], default="continuous")
    p.add_argument("--classes", default="clcd")
    p.add_argument("--classes-file")
    p.add_argument("--band", type=int, default=1)
    p.add_argument("--variable")
    p.add_argument("--subdataset")
    p.add_argument("--layer")
    p.add_argument("--attribute")
    p.add_argument("--limits", type=float, nargs=2, metavar=("MIN", "MAX"))
    p.add_argument("--clamp", action="store_true")
    p.add_argument("--src-nodata", type=float)
    p.add_argument("--src-crs")
    p.add_argument("--target-res", type=float)
    p.add_argument("--extent", type=float, nargs=4, metavar=("MINX", "MINY", "MAXX", "MAXY"))
    p.add_argument("--resampling", choices=sorted(RESAMPLING))
    p.add_argument("--assets", default=str(HERE.parent / "assets" / "china"))
    p.add_argument("--width", type=float, default=7.0)
    p.add_argument("--height", type=float, default=6.2)
    p.add_argument("--dpi", type=int, default=600)
    p.add_argument("--opaque", action="store_true")
    p.add_argument("--cjk", action="store_true")
    p.add_argument("--font")
    p.add_argument("--legend-file")
    p.add_argument("--panel-letter")
    p.add_argument("--colorbar", choices=["vertical", "horizontal"], default="vertical")
    p.add_argument("--no-legend", action="store_true")
    p.add_argument("--scale-bar", action="store_true")
    p.add_argument("--north-arrow", action="store_true")
    p.add_argument("--manifest")
    p.add_argument("--no-manifest", action="store_true")
    p.add_argument("--inspect", action="store_true")
    p.add_argument("--doctor", action="store_true")
    return p.parse_args(argv)


def main(argv=None):
    args = parse_args(argv)
    if args.doctor:
        return doctor()
    if args.list_palettes:
        print_palettes()
        return 0
    if args.legend_file:
        args.legend = Path(args.legend_file).read_text(encoding="utf-8").strip()
    if args.title_file:
        args.title = Path(args.title_file).read_text(encoding="utf-8").strip()
    setup_font(args.cjk, args.font)
    if args.inspect:
        if not args.input:
            raise SystemExit("--inspect requires --input.")
        print(json.dumps(inspect_input(args.input, args.variable, args.subdataset, args.layer),
                         ensure_ascii=False, indent=2))
        return 0
    if not args.input or not args.output:
        raise SystemExit("--input and --output are required (or use --list-palettes/--inspect/--doctor).")
    if not Path(args.input).exists():
        raise SystemExit("Input not found: %s" % args.input)
    extent = tuple(args.extent) if args.extent else DISP_TE
    if not (extent[0] < extent[2] and extent[1] < extent[3]):
        raise SystemExit("--extent must be MINX MINY MAXX MAXY with MIN < MAX.")
    resolution = args.target_res if args.target_res else DISP_RES
    if resolution <= 0:
        raise SystemExit("--target-res must be positive.")
    resampling = args.resampling or ("nearest" if args.mode == "class" else "average")
    if args.mode == "class" and resampling not in ("nearest", "mode"):
        raise SystemExit("Class mode requires --resampling nearest or mode.")
    if args.midpoint is not None and args.palette not in DIVERGING and not args.palette_file:
        sys.stderr.write("Warning: --midpoint is most meaningful with a diverging palette.\n")

    china, dashline = load_basemap(args.assets)
    warnings = []
    cmap, palette_source, pw = resolve_cmap(args.palette, args.reverse, args.palette_file)
    warnings.extend(pw)
    manifest = {
        "skill": "geo-viz",
        "config_version": CONFIG["version"],
        "engine": "python",
        "timestamp": _dt.datetime.now(_dt.timezone.utc).isoformat(),
        "input": {"path": str(Path(args.input).resolve())},
        "processing": {"target_crs": "EPSG:4326", "mask": "china"},
        "scale": {"mode": args.mode, "palette": args.palette, "palette_source": palette_source,
                  "reverse": args.reverse, "clamp": args.clamp, "midpoint": args.midpoint},
        "output": {"width": args.width, "height": args.height, "dpi": args.dpi,
                   "transparent": not args.opaque},
        "warnings": warnings,
    }

    try:
        src, resolved = resolve_raster_path(args.input, args.variable, args.subdataset)
        is_raster = True
    except SystemExit:
        raise
    except Exception:
        is_raster = False

    if is_raster:
        with src:
            src_crs, crs_source = resolve_src_crs(src, args.src_crs)
            if crs_source == "inferred":
                warnings.append("CRS inferred as EPSG:4326 from netCDF coordinate units; verify against source.")
            arr, extent_img, _, meta = prepare_raster(
                src, resolved, list(china.geometry), args.band, args.mode,
                args.src_nodata, src_crs, extent, resolution, resampling)
            meta["crs_source"] = crs_source
            manifest["input"].update(meta)
            manifest["input"]["sha256"] = _sha256(args.input)
        if not np.any(np.isfinite(arr)):
            raise SystemExit("No valid data inside China after masking.")
        if args.mode == "class":
            cdef = load_classes(args.classes, args.classes_file)
            cmap, norm, handles, present = class_scale(arr, cdef)
            manifest["scale"].update({"classes": args.classes_file or args.classes,
                                      "present_codes": present})
            legend_handles = handles
            discrete = True
            limits = None
        else:
            norm, limits, sw = continuous_scale(arr, args.limits, args.clamp, args.midpoint)
            warnings.extend(sw)
            manifest["scale"]["limits"] = limits
            legend_handles = None
            discrete = False
        png, pdf = render_raster(arr, extent_img, china, dashline, args.output, args,
                                 cmap, norm, legend_handles, discrete)
    else:
        gdf = read_vector(args.input, args.layer)
        gdf = gdf.clip(china)
        if len(gdf) == 0:
            raise SystemExit("No vector features inside China after clipping.")
        attribute = args.attribute
        if attribute and attribute not in gdf.columns:
            raise SystemExit("--attribute '%s' not found. Columns: %s" % (attribute, list(gdf.columns)))
        manifest["input"].update({
            "input_type": "vector",
            "crs": str(gdf.crs),
            "features": len(gdf),
            "geometry_types": sorted(set(gdf.geom_type)),
            "attribute": attribute,
            "sha256": _sha256(args.input),
        })
        if args.mode == "class":
            if not attribute:
                raise SystemExit("Vector class mode requires --attribute and a class definition.")
            cdef = load_classes(args.classes, args.classes_file)
            values = gdf[attribute]
            if values.dtype.kind in "iuf":
                cmap, norm, handles, present = class_scale(values, cdef)
            else:
                labels = list(cdef["labels"])
                present_labels = sorted(set(values.dropna()) & set(labels))
                if not present_labels:
                    raise SystemExit("No vector attribute values match class labels.")
                idx = [labels.index(l) for l in present_labels]
                colors = [cdef["colors"][i] for i in idx]
                cmap = ListedColormap(colors)
                mapping = {l: i for i, l in enumerate(present_labels)}
                gdf = gdf.copy()
                gdf["_geo_viz_class"] = values.map(mapping)
                attribute = "_geo_viz_class"
                bounds = [i - 0.5 for i in range(len(present_labels))] + [len(present_labels) - 0.5]
                norm = BoundaryNorm(bounds, cmap.N)
                handles = [Patch(facecolor=c, edgecolor="none", label=l)
                           for c, l in zip(colors, present_labels)]
                present = present_labels
            manifest["scale"].update({"classes": args.classes_file or args.classes,
                                      "present_codes": present})
            legend_handles = handles
            discrete = True
            limits = None
        elif attribute:
            values = gdf[attribute].to_numpy(dtype=float)
            norm, limits, sw = continuous_scale(values, args.limits, args.clamp, args.midpoint)
            warnings.extend(sw)
            manifest["scale"]["limits"] = limits
            legend_handles = None
            discrete = False
        else:
            norm = None
            cmap = ListedColormap(["#9ECAE1"])
            legend_handles = None
            discrete = False
            limits = None
            warnings.append("Vector layer drawn without --attribute; no thematic scale applied.")
        png, pdf = render_vector(gdf, china, dashline, args.output, args, cmap, norm,
                                 legend_handles, discrete, attribute)

    manifest["output"].update({"png": png, "pdf": pdf})
    manifest["warnings"] = warnings
    if not args.no_manifest:
        mpath = args.manifest or (args.output + ".manifest.json")
        Path(mpath).write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        print("  wrote: %s / %s / %s" % (os.path.basename(png), os.path.basename(pdf), os.path.basename(mpath)))
    else:
        print("  wrote: %s / %s" % (os.path.basename(png), os.path.basename(pdf)))
    for w in warnings:
        sys.stderr.write("Warning: %s\n" % w)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())