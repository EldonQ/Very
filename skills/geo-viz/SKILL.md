---
name: geo-viz
description: Render China thematic maps from GeoTIFF, NetCDF, HDF, IMG, VRT, ASCII grid and vector layers with a user-authorized China basemap, South China Sea inset, shared Python/R palettes, reproducible manifests, and single/paired/multi-panel publication workflows. Use when the user needs 中国地图、栅格可视化、专题地图、南海九段线、地图出图, or asks to map .tif/.nc/shapefile/GeoJSON environmental, climate, soil, land-cover, vegetation, hydrology or population data.
---

# geo-viz — China Thematic Map Rendering

Render geodata over the bundled, user-authorized China basemap into publication-oriented maps.
Preserve old CLI flags. Prefer shared palettes when Python/R consistency matters.

## Core workflow

1. **Inspect the actual data before choosing a plot.**
   ```bash
   python scripts/render_china_map.py --input data.nc --inspect
   Rscript scripts/render_china_map.R --input data.nc --inspect
   ```
   Record format, CRS, variables/subdatasets, bands, nodata, extent and vector attributes.
   If CRS is missing, verify the source and pass `--src-crs`; do not silently assume.

2. **Identify the user's output scenario.** If ambiguous, ask one concise question.

   | Scenario | User intent | Recommended approach |
   |---|---|---|
   | Single publication map | One variable, one figure | One render; vertical colourbar; optional `--scale-bar --north-arrow` |
   | Paired comparison | Before/after, model/observation, two periods | Fixed `--limits`, same palette, `--no-legend`, then `compose_panels.py --shared-colorbar --layout 1x2` |
   | Multi-panel batch | Several variables/scenarios/regions | Render each panel with fixed or documented scales; compose `2x3` etc.; shared colourbar only when scales are identical |
   | Data QA | Check coverage, nodata, outliers | `--inspect`, `--clamp`, manifest review; do not treat QA as final publication figure |
   | Categorical map | Land cover, classes, regions | `--mode class`; use `--classes` or `--classes-file`; verify codes present |
   | Vector thematic map | Polygons/points/lines with attribute | `--attribute`; continuous numeric or class labels; disclose clipping to China |

3. **Choose the scale honestly.**
   - Use `--limits` for comparable panels or known physical ranges.
   - Use `--clamp` only for exploratory display of long-tailed data; report it.
   - Use `--midpoint` with diverging palettes for anomalies/differences.
   - For class data, use nearest/mode resampling; never average class codes.

4. **Render and verify.**
   - Each run writes PNG, PDF and `<output>.manifest.json` unless `--no-manifest`.
   - Read the manifest: CRS, resampling, target grid, nodata, effective limits, warnings.
   - Visually inspect the PNG. Check inset, legend, title, nodata holes and colour direction.
   - PDF has vector text/boundaries; raster data remain embedded. Composer PDFs embed panel images.

5. **Compose panels only after scales are reconciled.**
   ```bash
   python scripts/compose_panels.py --panels a.png b.png \
       --manifests a.manifest.json b.manifest.json \
       --layout 1x2 --output figure --shared-colorbar --legend "degC"
   ```
   `--shared-colorbar` requires continuous mode and identical shared palette/limits.

## Quick start

```bash
# GeoTIFF continuous
python scripts/render_china_map.py --input data.tif --output out/temp \
    --title "Annual Mean Temperature" --legend "degC" --palette temp --clamp

# NetCDF variable + time band
python scripts/render_china_map.py --input data.nc --variable tas --band 1 \
    --output out/tas --legend "K" --palette temp --limits 220 320

# R engine, same flags
Rscript scripts/render_china_map.R --input data.tif --output out/temp \
    --title "Annual Mean Temperature" --legend "degC" --palette temp --clamp

# Vector layer
python scripts/render_china_map.py --input regions.geojson --attribute value \
    --output out/regions --legend "Index" --palette viridis --limits 0 1

# Custom classes
python scripts/render_china_map.py --input lc.tif --mode class \
    --classes-file classes.json --output out/lc --legend "Class"
```

## Format adaptation

| Input | How to adapt |
|---|---|
| GeoTIFF, IMG, VRT, ASCII grid | Pass `--input`; select `--band` if multi-band |
| NetCDF | Use `--variable NAME`; select time/level with `--band`; use `--inspect` to list variables |
| HDF/HDF5 | Use `--subdataset` or `--variable`; inspect subdatasets first |
| Multiple subdatasets | Do not guess; list with `--inspect`, then select explicitly |
| Vector Shapefile/GeoJSON/GeoPackage | Use `--layer` if needed and `--attribute` for thematic values |
| Missing CRS | Verify source, then `--src-crs EPSG:xxxx`; Python may infer netCDF geographic CRS with a warning |
| Weird nodata | Pass `--src-nodata`; check manifest and map holes |
| Large/high-resolution raster | Set `--target-res` and `--extent` deliberately; default is 0.05° display grid |

Supported raster formats depend on the local GDAL/rasterio/terra drivers. Run `--doctor` to check the environment.

## CLI flags

Old flags remain: `--input --output --title --legend --palette --reverse --midpoint
--list-palettes --mode --classes --band --limits --clamp --src-nodata --assets
--width --height --dpi`.

Shared new flags:

| Flag | Purpose |
|---|---|
| `--inspect` | Print input metadata as JSON and exit |
| `--doctor` | Check dependencies, config and basemap assets |
| `--variable / --subdataset` | Select NetCDF/HDF variable or subdataset |
| `--layer / --attribute` | Select vector layer and thematic attribute |
| `--classes-file` | Custom class JSON/CSV |
| `--palette-file` | Custom palette JSON with `lut` or `stops` |
| `--src-crs` | Override/declare source CRS |
| `--target-res / --extent` | Control display grid |
| `--resampling` | nearest, average, bilinear, cubic, mode |
| `--opaque / --cjk / --font / --title-file / --legend-file` | Background and typography controls; on Windows R, pass Chinese text via UTF-8 files |
| `--panel-letter / --colorbar / --no-legend` | Panel composition controls |
| `--scale-bar / --north-arrow` | Optional map decorations; scale bar is approximate at mean latitude |
| `--manifest / --no-manifest` | Control reproducibility sidecar |

## Scientific rigour checklist

- Verify CRS, units, nodata and variable/band selection against the source.
- Do not use `--clamp` as a hidden final scale; report percentile truncation.
- Use identical `--limits` for visual comparison; otherwise label each scale.
- Check class codes actually present; missing classes are not silently invented.
- Read warnings in stdout/stderr and manifest.
- Keep one engine per figure set unless cross-engine parity is tested.
- Shared palettes use the same 256-colour LUT in Python and R; native palettes are not parity-guaranteed.
- Visually review every final figure; automated tests do not prove scientific correctness.

## Palettes and classes

Run `--list-palettes`. Families: sequential, diverging, perceptual, semantic.
Diverging palettes pair with `--midpoint`. See [references/palettes.md](references/palettes.md).
Custom class files use `codes`, `labels`, `colors` of equal length.

## Testing

```bash
python tests/test_render.py   # formats, validation, composition, both engines when R exists
python tests/test_parity.py   # shared palette LUT and effective-limit parity
python scripts/render_china_map.py --doctor
Rscript scripts/render_china_map.R --doctor
```

R engine requires `terra`, `sf`, `ggplot2`, `scales`, `jsonlite`; `showtext`/`sysfonts` for `--cjk`.
Python requirements are in [scripts/requirements.txt](scripts/requirements.txt).

## Resources

- `scripts/render_china_map.py` / `.R`: dual rendering engines.
- `scripts/geoviz_config.json`: shared map defaults, palette LUTs and class definitions.
- `scripts/compose_panels.py`: multi-panel composition with optional shared colourbar.
- `references/palettes.md`: palette and class reference.
- `assets/china/`: user-authorized basemap; do not replace without permission.