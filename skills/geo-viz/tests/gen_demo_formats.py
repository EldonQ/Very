#!/usr/bin/env python3
"""Generate multi-format demo inputs for geo-viz tests."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import rasterio
from rasterio.transform import from_origin

WEST, SOUTH, EAST, NORTH = 73.40, 18.10, 135.15, 53.60
RES = 0.2


def _grid():
    width = int(round((EAST - WEST) / RES))
    height = int(round((NORTH - SOUTH) / RES))
    transform = from_origin(WEST, NORTH, RES, RES)
    xs = WEST + (np.arange(width) + 0.5) * RES
    ys = NORTH - (np.arange(height) + 0.5) * RES
    lon, lat = np.meshgrid(xs, ys)
    return width, height, transform, lon, lat


def write_constant(path):
    width, height, transform, _, _ = _grid()
    data = np.full((height, width), 5.0, dtype="float32")
    with rasterio.open(path, "w", driver="GTiff", height=height, width=width, count=1,
                       dtype="float32", crs="EPSG:4326", transform=transform, nodata=-9999.) as dst:
        dst.write(data, 1)


def write_custom_class(path):
    width, height, transform, lon, lat = _grid()
    data = np.where(lat > 35, 1, 2).astype("int16")
    with rasterio.open(path, "w", driver="GTiff", height=height, width=width, count=1,
                       dtype="int16", crs="EPSG:4326", transform=transform, nodata=0) as dst:
        dst.write(data, 1)


def write_netcdf(path):
    import netCDF4

    with netCDF4.Dataset(path, "w") as ds:
        ds.createDimension("lat", 20)
        ds.createDimension("lon", 30)
        ds.createDimension("time", 2)
        lat = ds.createVariable("lat", "f4", ("lat",))
        lat[:] = np.linspace(18, 54, 20)
        lat.units = "degrees_north"
        lon = ds.createVariable("lon", "f4", ("lon",))
        lon[:] = np.linspace(73, 135, 30)
        lon.units = "degrees_east"
        t = ds.createVariable("time", "f4", ("time",))
        t[:] = [0, 1]
        v = ds.createVariable("temp", "f4", ("time", "lat", "lon"), fill_value=-9999.)
        v[:] = np.random.default_rng(0).normal(20, 5, (2, 20, 30)).astype("f4")
        v.units = "degC"


def write_vector(path):
    import geopandas as gpd
    from shapely.geometry import box

    geoms = [box(80 + i * 5, 25 + j * 5, 84 + i * 5, 29 + j * 5)
             for i in range(6) for j in range(4)]
    vals = np.linspace(0, 100, len(geoms))
    gdf = gpd.GeoDataFrame({"value": vals, "label": ["A" if v < 50 else "B" for v in vals]},
                           geometry=geoms, crs="EPSG:4326")
    gdf.to_file(path, driver="GeoJSON")


def write_classes(path):
    Path(path).write_text(json.dumps({
        "codes": [1, 2],
        "labels": ["North", "South"],
        "colors": ["#2166AC", "#B2182B"],
    }, ensure_ascii=False, indent=2), encoding="utf-8")


def write_zh_text(out):
    (out / "title_zh.txt").write_text("年均温度", encoding="utf-8")
    (out / "legend_zh.txt").write_text("摄氏度", encoding="utf-8")


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument("--outdir", default=str(Path(__file__).resolve().parent / "_out"))
    args = p.parse_args(argv)
    out = Path(args.outdir)
    out.mkdir(parents=True, exist_ok=True)
    write_constant(out / "demo_constant.tif")
    write_custom_class(out / "demo_custom_class.tif")
    write_classes(out / "classes_custom.json")
    write_zh_text(out)
    write_vector(out / "demo_vector.geojson")
    try:
        write_netcdf(out / "demo.nc")
        print("wrote netCDF")
    except ImportError:
        print("netCDF4 missing; skipping netCDF demo")
    print("wrote format demos to", out)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())