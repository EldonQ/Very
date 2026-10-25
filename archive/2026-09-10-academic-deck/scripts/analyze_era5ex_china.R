suppressPackageStartupMessages({
  library(terra)
  library(sf)
  library(ncdf4)
  library(ggplot2)
  library(dplyr)
  library(patchwork)
})

sf_use_s2(FALSE)

dataset_dir <- "E:/CHECO26/Meeting20260910/source_era5ex"
output_dir <- "E:/CHECO26/Meeting20260910/extremes_full"
figure_dir <- "E:/CHECO26/Meeting20260910/figures"
map_input_dir <- file.path(output_dir, "map_inputs")
china_path <- "C:/Users/LQ/.agents/skills/geo-viz/assets/china/china.shp"

dir.create(output_dir, recursive = TRUE, showWarnings = FALSE)
dir.create(figure_dir, recursive = TRUE, showWarnings = FALSE)
dir.create(map_input_dir, recursive = TRUE, showWarnings = FALSE)

files <- sort(list.files(dataset_dir, pattern = "^dataset_.*\\.nc$", full.names = TRUE))
stopifnot(length(files) == 34L)

index_from_file <- function(path) {
  z <- sub("^dataset_", "", basename(path))
  z <- sub("_1950_2025\\.nc$", "", z)
  sub("_nc$", "", z)
}

index_units <- c(
  CDD = "days", CSDI = "days", CWD = "days", DTR = "deg C",
  FD = "days", ID = "days", PRCPTOT = "mm", R10mm = "days",
  R1mm = "days", R20mm = "days", R95p = "mm", R99p = "mm",
  RX1day = "mm", RX5day = "mm", SDII = "mm/day", SU = "days",
  TN10p = "%", TN90p = "%", TNn = "deg C", TNx = "deg C", TR = "days",
  TX10p = "%", TX90p = "%", TXn = "deg C", TXx = "deg C", WSDI = "days",
  cold_heavyrain = "days", coldday_night = "days", dry_cold = "days",
  dry_hot = "days", warm_heavyrain = "days", warmday_night = "days",
  wet_cold = "days", wet_hot = "days"
)

index_group <- c(
  CDD = "Wet and dry spells", CSDI = "Temperature duration", CWD = "Wet and dry spells",
  DTR = "Temperature intensity", FD = "Temperature frequency", ID = "Temperature frequency",
  PRCPTOT = "Precipitation intensity", R10mm = "Wet and dry spells", R1mm = "Wet and dry spells",
  R20mm = "Wet and dry spells", R95p = "Precipitation intensity", R99p = "Precipitation intensity",
  RX1day = "Precipitation intensity", RX5day = "Precipitation intensity", SDII = "Precipitation intensity",
  SU = "Temperature frequency", TN10p = "Temperature frequency", TN90p = "Temperature frequency",
  TNn = "Temperature intensity", TNx = "Temperature intensity", TR = "Temperature frequency",
  TX10p = "Temperature frequency", TX90p = "Temperature frequency", TXn = "Temperature intensity",
  TXx = "Temperature intensity", WSDI = "Temperature duration",
  cold_heavyrain = "Compound events", coldday_night = "Compound events",
  dry_cold = "Compound events", dry_hot = "Compound events",
  warm_heavyrain = "Compound events", warmday_night = "Compound events",
  wet_cold = "Compound events", wet_hot = "Compound events"
)

read_years <- function(path) {
  nc <- nc_open(path)
  on.exit(nc_close(nc), add = TRUE)
  as.integer(nc$dim$year$vals)
}

china <- st_read(china_path, quiet = TRUE) |>
  st_transform(4326) |>
  st_make_valid()
china_union <- st_union(china)
china_vect <- vect(china_union)

annual_list <- vector("list", length(files))
summary_list <- vector("list", length(files))
map_targets <- c("dry_hot", "RX1day")

for (i in seq_along(files)) {
  file <- files[[i]]
  index <- index_from_file(file)
  years <- read_years(file)
  message(sprintf("[%02d/%02d] %s", i, length(files), index))

  x <- rast(file)
  if (nlyr(x) != length(years)) {
    stop(sprintf("Layer/year mismatch for %s: %d vs %d", index, nlyr(x), length(years)))
  }
  crs(x) <- "EPSG:4326"
  names(x) <- as.character(years)

  y <- crop(x, china_vect, snap = "out")
  cover <- rasterize(china_vect, y[[1]], field = 1, cover = TRUE)
  weights <- cellSize(y[[1]], unit = "km") * cover

  annual_mean <- global(y, "mean", weights = weights, na.rm = TRUE)$weighted_mean
  edge_coverage <- global(!is.na(y[[c(1, nlyr(y))]]), "mean", weights = weights, na.rm = TRUE)$weighted_mean

  annual <- data.frame(
    index = index,
    group = unname(index_group[index]),
    unit = unname(index_units[index]),
    year = years,
    value = annual_mean,
    stringsAsFactors = FALSE
  )
  annual_list[[i]] <- annual

  fit <- lm(value ~ year, data = annual)
  fit_coef <- summary(fit)$coefficients
  early <- annual$value[annual$year >= 1951 & annual$year <= 1980]
  recent <- annual$value[annual$year >= 1996 & annual$year <= 2025]
  complete_contrast <- length(early) == 30L && length(recent) == 30L

  summary_list[[i]] <- data.frame(
    index = index,
    group = unname(index_group[index]),
    unit = unname(index_units[index]),
    first_year = min(years),
    last_year = max(years),
    n_year = length(years),
    min_china_mean = min(annual_mean, na.rm = TRUE),
    max_china_mean = max(annual_mean, na.rm = TRUE),
    coverage_first = edge_coverage[[1]],
    coverage_last = edge_coverage[[2]],
    slope_per_decade = unname(coef(fit)[["year"]]) * 10,
    trend_p = fit_coef["year", "Pr(>|t|)"],
    mean_1951_1980 = mean(early, na.rm = TRUE),
    mean_1996_2025 = if (complete_contrast) mean(recent, na.rm = TRUE) else NA_real_,
    change_recent_minus_early = if (complete_contrast) mean(recent, na.rm = TRUE) - mean(early, na.rm = TRUE) else NA_real_,
    complete_30yr_contrast = complete_contrast,
    stringsAsFactors = FALSE
  )

  if (index %in% map_targets) {
    early_layers <- which(years >= 1951 & years <= 1980)
    recent_layers <- which(years >= 1996 & years <= 2025)
    if (length(early_layers) != 30L || length(recent_layers) != 30L) {
      stop(sprintf("Incomplete map contrast for %s", index))
    }
    change <- mean(y[[recent_layers]], na.rm = TRUE) - mean(y[[early_layers]], na.rm = TRUE)
    change <- mask(change, china_vect)
    names(change) <- paste0(index, "_change_1996_2025_minus_1951_1980")
    writeRaster(
      change,
      file.path(map_input_dir, paste0(index, "_change.tif")),
      overwrite = TRUE,
      gdal = c("COMPRESS=DEFLATE", "PREDICTOR=3")
    )
  }

  rm(x, y, cover, weights)
  gc(verbose = FALSE)
}

annual_means <- bind_rows(annual_list)
summary_table <- bind_rows(summary_list)
write.csv(annual_means, file.path(output_dir, "china_annual_means_34_indices.csv"), row.names = FALSE, fileEncoding = "UTF-8")
write.csv(summary_table, file.path(output_dir, "china_index_trends_summary.csv"), row.names = FALSE, fileEncoding = "UTF-8")

map_area_summary <- bind_rows(lapply(map_targets, function(index) {
  x <- rast(file.path(map_input_dir, paste0(index, "_change.tif")))
  weights <- cellSize(x, unit = "km")
  positive <- global(x > 0, "mean", weights = weights, na.rm = TRUE)$weighted_mean
  negative <- global(x < 0, "mean", weights = weights, na.rm = TRUE)$weighted_mean
  zero <- global(x == 0, "mean", weights = weights, na.rm = TRUE)$weighted_mean
  data.frame(
    index = index,
    positive_area_percent = 100 * positive,
    negative_area_percent = 100 * negative,
    zero_area_percent = 100 * zero
  )
}))
write.csv(map_area_summary, file.path(output_dir, "map_area_change_summary.csv"), row.names = FALSE)

selected <- c("TXx", "RX1day", "dry_hot")
panel_labels <- c(
  TXx = "Annual hottest day (deg C)",
  RX1day = "Wettest day (mm)",
  dry_hot = "Dry-hot event days"
)

trend_plot_data <- annual_means |>
  filter(index %in% selected) |>
  arrange(index, year) |>
  group_by(index) |>
  mutate(
    smooth11 = as.numeric(stats::filter(value, rep(1 / 11, 11), sides = 2)),
    panel = factor(panel_labels[index], levels = unname(panel_labels[selected]))
  ) |>
  ungroup()

trend_annotations <- summary_table |>
  filter(index %in% selected) |>
  mutate(
    panel = factor(panel_labels[index], levels = unname(panel_labels[selected])),
    label = sprintf(
      "%+.2f %s per decade\np %s",
      slope_per_decade,
      unit,
      ifelse(trend_p < 0.001, "< 0.001", paste0("= ", formatC(trend_p, digits = 3, format = "f")))
    )
  )

palette <- c("Annual value" = "#A7B4BF", "11-year mean" = "#145A86", "Linear trend" = "#E4771B")

p_trends <- ggplot(trend_plot_data, aes(year, value)) +
  geom_line(aes(colour = "Annual value"), linewidth = 0.45, alpha = 0.85) +
  geom_line(aes(y = smooth11, colour = "11-year mean"), linewidth = 1.05, na.rm = TRUE) +
  geom_smooth(aes(colour = "Linear trend"), method = "lm", se = FALSE, linewidth = 0.8, linetype = "22") +
  geom_text(
    data = trend_annotations,
    aes(x = -Inf, y = Inf, label = label),
    inherit.aes = FALSE,
    hjust = -0.05, vjust = 1.15, size = 3.4, lineheight = 1.05, colour = "#243442"
  ) +
  facet_wrap(~panel, nrow = 1, scales = "free_y") +
  scale_colour_manual(values = palette, breaks = names(palette)) +
  scale_x_continuous(breaks = c(1950, 1975, 2000, 2025)) +
  labs(x = "Year", y = NULL, colour = NULL) +
  theme_classic(base_size = 12, base_family = "Arial") +
  theme(
    axis.line = element_line(linewidth = 0.45, colour = "#243442"),
    axis.ticks = element_line(linewidth = 0.4, colour = "#243442"),
    axis.text = element_text(colour = "#243442"),
    strip.background = element_blank(),
    strip.text = element_text(size = 13, face = "bold", colour = "#173E63", margin = margin(b = 8)),
    panel.spacing = grid::unit(1.05, "lines"),
    legend.position = "bottom",
    legend.text = element_text(size = 10),
    plot.margin = margin(10, 12, 4, 8)
  )

png_path <- file.path(figure_dir, "fig10_china_extreme_trends.png")
pdf_path <- file.path(figure_dir, "fig10_china_extreme_trends.pdf")
svg_path <- file.path(figure_dir, "fig10_china_extreme_trends.svg")
ragg::agg_png(png_path, width = 12.2, height = 4.3, units = "in", res = 600, background = "white")
print(p_trends)
dev.off()
grDevices::cairo_pdf(pdf_path, width = 12.2, height = 4.3, family = "Arial")
print(p_trends)
dev.off()
svglite::svglite(svg_path, width = 12.2, height = 4.3)
print(p_trends)
dev.off()

selected_summary <- summary_table |>
  filter(index %in% selected) |>
  mutate(
    statement = sprintf(
      "- **%s:** %+.2f %s per decade (p %s); 1996–2025 minus 1951–1980 = %+.2f %s.",
      index,
      slope_per_decade,
      unit,
      ifelse(trend_p < 0.001, "< 0.001", paste0("= ", formatC(trend_p, digits = 3, format = "f"))),
      change_recent_minus_early,
      unit
    )
  )

report <- c(
  "# China analysis of the complete ERA5-EX collection",
  "",
  "## Processing",
  "",
  "- All 34 annual-index files were processed sequentially.",
  "- China means use fractional boundary coverage and cell-area weights.",
  "- Linear trends use annual China means; slopes are reported per decade.",
  "- Period changes compare 1951–1980 with 1996–2025.",
  "",
  "## Selected results",
  "",
  selected_summary$statement,
  sprintf(
    "- **Dry-hot spatial coverage:** %.1f%% of mapped China land area increased.",
    map_area_summary$positive_area_percent[map_area_summary$index == "dry_hot"]
  ),
  sprintf(
    "- **RX1day spatial contrast:** %.1f%% of mapped area increased and %.1f%% decreased.",
    map_area_summary$positive_area_percent[map_area_summary$index == "RX1day"],
    map_area_summary$negative_area_percent[map_area_summary$index == "RX1day"]
  ),
  "",
  "## Data limitations",
  "",
  "- R95p and R99p end in 2024, so they are excluded from the complete 30-year period contrast.",
  "- Twenty-five files omit the NetCDF units attribute; units were assigned from the standard index definitions.",
  "- Some files omit CRS metadata and use longitudes from 0 to 360. The analysis assigns WGS 84 without resampling before cropping China.",
  "- The compound-event variables contain annual counts greater than one despite mask wording in the metadata; we interpret them as annual event-day counts.",
  "",
  "Detailed outputs: `china_annual_means_34_indices.csv`, `china_index_trends_summary.csv` and `map_area_change_summary.csv`."
)
writeLines(report, file.path(output_dir, "era5ex_china_analysis.md"), useBytes = TRUE)

cat(sprintf("Completed %d indices and wrote %s\n", nrow(summary_table), png_path))
