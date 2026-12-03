# geo-viz — Palette & Class Reference

Shared palettes are stored as 256-colour lookup tables in `scripts/geoviz_config.json`.
Python and R read the same LUT; `tests/test_parity.py` checks sampled colour parity.
Native engine colormaps may still be accepted as fallbacks, but they are **not** parity-guaranteed.

Run `--list-palettes` on either engine.

## Families

| Family | Names | Direction |
|---|---|---|
| Sequential | `blues`, `greens`, `purples`, `oranges`, `reds`, `teal`, `ylgnbu`, `ylorrd`, `mako`, `rocket` | light → dark |
| Diverging | `rdbu`, `rdylbu`, `spectral`, `brbg`, `puor`, `prgn` | low → neutral → high; pair with `--midpoint` |
| Perceptual | `viridis`, `cividis`, `inferno`, `plasma` | perceptually ordered ramps |
| Semantic | see below | variable-oriented defaults |

Add `--reverse` to flip any palette. “Colour-blind-friendly” is a design goal, not a certification;
verify critical figures with grayscale/CVD simulation when needed.

## Semantic keys

| Key | Suggested variables |
|---|---|
| `temp` | temperature |
| `precip` | precipitation, moisture |
| `seasonal` | seasonality indices |
| `heat` | growing degree days, PET |
| `solar` | sunshine percentage |
| `soil`, `texture` | generic soil, texture/physical properties |
| `ph` | soil pH |
| `fertility` | OC, N, P, K, CEC |
| `neutral` | generic soil colour components |
| `veg`, `prop` | vegetation cover, NDVI, proportion |
| `biomass` | forest AGB |
| `height` | canopy height |
| `terrain` | elevation |
| `slope` | slope |
| `hillshade` | hillshade |
| `hydro`, `accum` | hydrology, flow accumulation |
| `pop` | population |
| `human` | human footprint / impact |
| `emf`, `diversity` | ecosystem multifunctionality, diversity |
| `edge` | edge density |

## Custom palette file

`--palette-file palette.json` accepts either:

```json
{"lut": ["#F7FBFF", "...", "#08306B"]}
```

or control points interpolated with the same piecewise-linear RGB rule in both engines:

```json
{"stops": ["#F7FBFF", "#6BAED6", "#08306B"]}
```

## Built-in class sets

`--mode class --classes clcd|glulc6|harmonised`.

### clcd

| Code | Label | Colour |
|---|---|---|
| 1 | Cropland | `#FAE39C` |
| 2 | Forest | `#446F33` |
| 3 | Shrub | `#33A02C` |
| 4 | Grassland | `#ABD37B` |
| 5 | Water | `#1E69B4` |
| 6 | Snow/Ice | `#A6CEE3` |
| 7 | Barren | `#CFBDA3` |
| 8 | Impervious | `#E24290` |
| 9 | Wetland | `#289BE8` |

### glulc6

| Code | Label | Colour |
|---|---|---|
| 1 | Cropland | `#E8C86E` |
| 2 | Forest | `#2E7D32` |
| 3 | Grassland | `#9CCB6A` |
| 4 | Urban | `#B2182B` |
| 5 | Barren | `#D7C9A8` |
| 6 | Water | `#3B7BB4` |

### harmonised

| Code | Label | Colour |
|---|---|---|
| 11 | Urban | `#B2182B` |
| 22 | Cropland | `#E8C86E` |
| 33 | Pasture | `#C7A76C` |
| 441 | Managed forest | `#2E7D32` |
| 442 | Unmanaged forest | `#7FBF7B` |
| 55 | Grass/shrub | `#9CCB6A` |
| 66 | Sparse veg. | `#D7C9A8` |
| 77 | Water | `#3B7BB4` |

Only classes present in the data appear in the legend. If none are present, the render fails.

## Custom class file

`--classes-file classes.json`:

```json
{
  "codes": [1, 2, 3],
  "labels": ["Forest", "Grass", "Water"],
  "colors": ["#2E7D32", "#9CCB6A", "#3B7BB4"]
}
```

CSV with columns `code,label,color` is also accepted. For vector categorical attributes,
values are matched against `labels`; for numeric class data, values are matched against `codes`.