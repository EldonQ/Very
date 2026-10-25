# Year-resolved extreme-climate maps for the focused deck (10 Sept 2026).
#
# Figure contract
# Core conclusion: the extreme signal is carried by identifiable individual years,
# not only by 30-year period contrasts. 2024 sets the 76-year record for seven
# indices, 1976 is the record minimum for five, and the wettest-day records belong
# to 1954-1998 rather than to the recent period.
# Figure archetypes: single-year hero map, multi-year small multiples,
# single-year multi-index anomaly grid, per-cell record-year map with histogram.
# Backend: R only. Source data: local ERA5-EX annual-index NetCDF files.
# Reviewer risk: percentile-based indices (TX90p, TN90p, WSDI, TX10p, TN10p, CSDI)
# carry an undocumented reference period, and the TX90p China mean jumps from 25.0
# (2024) to 75.4 (2025). TX90p is excluded from the record panel and the caveat is
# printed on the slide and in the notes.

suppressPackageStartupMessages({
  library(terra)
  library(sf)
  library(ggplot2)
  library(patchwork)
  library(scales)
  library(ragg)
  library(data.table)
})

sf_use_s2(FALSE)

root <- "E:/CHECO26/Meeting20260910"
fig_dir <- file.path(root, "figures")
tab_dir <- file.path(root, "extremes_full")
src_dir <- file.path(root, "source_era5ex")
china_path <- "C:/Users/LQ/.agents/skills/geo-viz/assets/china/china.shp"
dash_path <- "C:/Users/LQ/.agents/skills/geo-viz/assets/china/dashline.shp"

years_all <- 1950:2025
early_win <- which(years_all >= 1951 & years_all <= 1980)
recent_win <- which(years_all >= 1996 & years_all <= 2025)

china_sf <- st_read(china_path, quiet = TRUE) |> st_transform(4326) |> st_make_valid()
dash_sf <- st_read(dash_path, quiet = TRUE) |> st_transform(4326) |> st_make_valid()
china_vect <- vect(st_union(china_sf))

warm_ramp <- c("#FCF0E8", "#F7CDAE", "#E8926B", "#C4503F", "#8C1B2F", "#5B001B")
blue_ramp <- c("#EFF5FA", "#CFE0EC", "#9DC0DA", "#5E93BC", "#2F6695", "#123C63")
time_ramp <- c("#F2E6DC", "#E0B79A", "#C97B5A", "#A34A3C", "#6E1226")

load_index <- function(index) {
  file <- file.path(src_dir, sprintf("dataset_%s_1950_2025.nc", index))
  if (!file.exists(file)) {
    file <- file.path(src_dir, sprintf("dataset_%s_nc_1950_2025.nc", index))
  }
  stopifnot(file.exists(file))
  x <- rast(file)
  crs(x) <- "EPSG:4326"
  stopifnot(nlyr(x) == length(years_all))
  names(x) <- as.character(years_all)
  crop(x, china_vect, snap = "out")
}

layer_year <- function(y, year) y[[as.character(year)]]

map_df <- function(r) {
  d <- as.data.frame(r, xy = TRUE, na.rm = TRUE)
  names(d)[3] <- "value"
  d
}

q_of <- function(r, p) unname(quantile(values(r, na.rm = TRUE)[, 1], p))

# Scale specifications. Fresh objects are built for every panel because ggplot2
# scale objects must not be shared between two plots.
make_scale <- function(spec, guide = spec$guide) {
  if (spec$type == "gradientn") {
    scale_fill_gradientn(colours = spec$colours, limits = spec$limits,
                         oob = squish, name = spec$name, guide = guide)
  } else {
    scale_fill_gradient2(low = spec$low, mid = spec$mid, high = spec$high,
                         midpoint = spec$midpoint, limits = spec$limits,
                         oob = squish, name = spec$name, guide = guide)
  }
}

spec_warm <- function(limits, name) {
  list(type = "gradientn", colours = warm_ramp, limits = limits, name = name,
       guide = "colourbar")
}
spec_blue <- function(limits, name) {
  list(type = "gradientn", colours = blue_ramp, limits = limits, name = name,
       guide = "colourbar")
}
spec_time <- function(name) {
  list(type = "gradientn", colours = time_ramp, limits = c(1950, 2025), name = name,
       guide = "colourbar")
}
spec_div <- function(limits, name) {
  list(type = "gradient2", low = "#2B6CB0", mid = "#F7F7F7", high = "#D97706",
       midpoint = 0, limits = limits, name = name, guide = "colourbar")
}

china_panel <- function(df, spec, add_inset = FALSE, title = NULL) {
  p <- ggplot() +
    geom_tile(data = df, aes(x, y, fill = value), width = 0.1, height = 0.1) +
    geom_sf(data = china_sf, fill = NA, colour = "#4B5B68", linewidth = 0.22) +
    make_scale(spec) +
    coord_sf(xlim = c(73, 136), ylim = c(17, 54), expand = FALSE) +
    labs(x = NULL, y = NULL, title = title) +
    theme_void(base_family = "Arial") +
    theme(
      plot.title = element_text(size = 12.5, face = "bold", colour = "#173B5F",
                                hjust = 0.5, lineheight = 0.95, margin = margin(b = 2)),
      legend.position = "none",
      plot.background = element_rect(fill = NA, colour = NA),
      panel.background = element_rect(fill = NA, colour = NA),
      plot.margin = margin(2, 2, 2, 2)
    )
  if (add_inset) {
    south <- df[df$x >= 105 & df$x <= 123 & df$y >= 3 & df$y <= 25, ]
    p_inset <- ggplot() +
      geom_tile(data = south, aes(x, y, fill = value), width = 0.1, height = 0.1) +
      geom_sf(data = china_sf, fill = NA, colour = "#4B5B68", linewidth = 0.25) +
      geom_sf(data = dash_sf, colour = "#4B5B68", linewidth = 0.35) +
      make_scale(spec, guide = "none") +
      coord_sf(xlim = c(105, 123), ylim = c(3, 25), expand = FALSE) +
      theme_void() +
      theme(plot.background = element_rect(fill = NA, colour = "#B5BDC4", linewidth = 0.3))
    p <- p + inset_element(p_inset, left = 0.75, bottom = 0.0, right = 0.995,
                           top = 0.30, align_to = "panel")
  }
  p
}

scs_inset <- function(df, spec) {
  south <- df[df$x >= 105 & df$x <= 123 & df$y >= 3 & df$y <= 25, ]
  ggplot() +
    geom_tile(data = south, aes(x, y, fill = value), width = 0.1, height = 0.1) +
    geom_sf(data = china_sf, fill = NA, colour = "#4B5B68", linewidth = 0.25) +
    geom_sf(data = dash_sf, colour = "#4B5B68", linewidth = 0.35) +
    make_scale(spec, guide = "none") +
    coord_sf(xlim = c(105, 123), ylim = c(3, 25), expand = FALSE) +
    theme_void() +
    theme(plot.background = element_rect(fill = NA, colour = "#B5BDC4", linewidth = 0.3))
}

grid_theme <- theme(
  legend.position = "right",
  legend.title = element_text(size = 12.5, colour = "#243442", family = "Arial",
                              lineheight = 0.95),
  legend.text = element_text(size = 11, colour = "#243442", family = "Arial"),
  legend.background = element_blank(),
  plot.background = element_rect(fill = NA, colour = NA)
)

save_png <- function(plot, stem, width = 8, height = 5.6) {
  ragg::agg_png(file.path(fig_dir, paste0(stem, ".png")),
                width = width, height = height, units = "in", res = 600,
                background = "transparent")
  print(plot)
  grDevices::dev.off()
  cat("wrote", stem, sprintf("(%.1f x %.1f in)\n", width, height))
}

save_png_white <- function(plot, stem, width, height) {
  ragg::agg_png(file.path(fig_dir, paste0(stem, ".png")),
                width = width, height = height, units = "in", res = 600,
                background = "white")
  print(plot)
  grDevices::dev.off()
  cat("wrote", stem, sprintf("(%.1f x %.1f in)\n", width, height))
}

# 1. fig16 - which years were the most extreme -------------------------------
z <- fread(file.path(tab_dir, "china_annual_z_scores.csv"))

cat("\n=== TX90p China mean, 2018-2025 (plausibility check) ===\n")
print(z[index == "TX90p" & year >= 2018, .(year, value = round(value, 2))], nrows = 20)

record_lookup <- data.table(
  index = c("TXx", "SU", "TR", "TN90p", "WSDI",
            "dry_hot", "wet_hot", "warmday_night", "warm_heavyrain",
            "RX1day", "R95p", "PRCPTOT", "CDD"),
  label = c("Hottest day  TXx (deg C)", "Summer days  SU (d)",
            "Tropical nights  TR (d)", "Warm nights  TN90p (%)",
            "Warm-spell duration  WSDI (d)",
            "Dry-hot days (d)", "Wet-hot days (d)",
            "Warm day and night (d)", "Warm with heavy rain (d)",
            "Wettest day  RX1day (mm)", "Very-wet-day total  R95p (mm)",
            "Wet-day total  PRCPTOT (mm)", "Longest dry spell  CDD (d)"),
  family = c(rep("Heat", 5), rep("Compound", 4), rep("Rain / drought", 4))
)
rec <- z[record_lookup$index, on = "index"][,
  .(rec_year = year[which.max(value)], rec_val = max(value)), by = index]
record_lookup <- merge(record_lookup, rec, by = "index")
record_order <- c("TXx", "SU", "TR", "TN90p", "WSDI",
                  "dry_hot", "wet_hot", "warmday_night", "warm_heavyrain",
                  "RX1day", "R95p", "PRCPTOT", "CDD")
record_lookup <- record_lookup[match(record_order, index)]
record_lookup[, label := factor(label, levels = rev(label))]
cat("\n=== 76-year record years used in fig16 panel B ===\n")
print(record_lookup[, .(family, index, rec_year, rec_val = round(rec_val, 2))], nrows = 20)
fwrite(record_lookup, file.path(tab_dir, "record_years_fig16.csv"))

dh <- z[index == "dry_hot"][order(year)]
dh[, smooth11 := frollmean(value, 11, align = "center", na.rm = TRUE)]
dh[, highlight := fifelse(year >= 2022, "2022-2025", "All other years")]

p_dh <- ggplot(dh, aes(year, value)) +
  geom_col(aes(fill = highlight), width = 0.85) +
  geom_line(aes(y = smooth11), colour = "#173B5F", linewidth = 1.35, na.rm = TRUE) +
  scale_fill_manual(values = c("All other years" = "#C9D6E0", "2022-2025" = "#8C1B2F")) +
  scale_x_continuous(breaks = c(1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020)) +
  scale_y_continuous(expand = expansion(mult = c(0, 0.16))) +
  labs(title = "Dry-hot days per year, China mean",
       x = NULL, y = "Days per year", fill = NULL) +
  theme_classic(base_size = 16, base_family = "Times New Roman") +
  theme(
    plot.title = element_text(face = "bold", size = 18, colour = "#173B5F", hjust = 0),
    axis.line = element_line(linewidth = 0.45, colour = "#15212B"),
    axis.ticks = element_line(linewidth = 0.4, colour = "#15212B"),
    axis.text = element_text(colour = "#15212B", size = 14),
    axis.title.y = element_text(colour = "#15212B", size = 15),
    panel.grid.major.y = element_line(colour = "#D9E0E6", linewidth = 0.35),
    legend.position = c(0.02, 0.97), legend.justification = c(0, 1),
    legend.background = element_blank(),
    legend.text = element_text(size = 13, colour = "#15212B"),
    legend.key.size = unit(13, "pt"),
    plot.margin = margin(8, 10, 6, 6)
  )

p_rec <- ggplot(record_lookup, aes(rec_year, label, colour = family)) +
  geom_vline(xintercept = 2015.5, linetype = "22", colour = "#7A8793", linewidth = 0.6) +
  geom_segment(aes(x = 1950, xend = rec_year, yend = label),
               colour = "#D9E0E6", linewidth = 1.1) +
  geom_point(size = 4.6) +
  geom_text(aes(label = rec_year), hjust = -0.6, size = 4.5,
            colour = "#15212B", family = "Times New Roman") +
  scale_colour_manual(values = c("Heat" = "#B97821", "Compound" = "#8C1B2F",
                                 "Rain / drought" = "#2D5D89")) +
  scale_x_continuous(limits = c(1948, 2058), breaks = c(1950, 1975, 2000, 2025),
                     expand = c(0, 0)) +
  labs(title = "Year of the 76-year record", x = NULL, y = NULL, colour = NULL) +
  theme_classic(base_size = 16, base_family = "Times New Roman") +
  theme(
    plot.title = element_text(face = "bold", size = 18, colour = "#173B5F", hjust = 0),
    axis.line = element_blank(), axis.ticks = element_blank(),
    axis.text.x = element_text(colour = "#15212B", size = 14),
    axis.text.y = element_text(colour = "#15212B", size = 13.5),
    panel.grid.major.y = element_line(colour = "#EDF1F4", linewidth = 0.35),
    legend.position = "bottom",
    legend.background = element_blank(),
    legend.direction = "horizontal",
    legend.text = element_text(size = 11.5, colour = "#15212B"),
    legend.key.size = unit(11, "pt"),
    legend.spacing.x = unit(3, "pt"),
    legend.margin = margin(0, 0, 0, 0),
    plot.margin = margin(8, 12, 2, 6)
  )

save_png_white((p_dh | p_rec) + plot_layout(widths = c(1.35, 1)),
               "fig16_extreme_year_ranking_china", 260 / 25.4, 118 / 25.4)

# 2. dry-hot maps: fig17, fig18, fig20 ---------------------------------------
dh_r <- load_index("dry_hot")
cover <- rasterize(china_vect, dh_r[[1]], field = 1, cover = TRUE)
w_dh <- cellSize(dh_r[[1]], unit = "km") * cover

mask_cn <- function(r) mask(r, china_vect)
dh_2024 <- mask_cn(layer_year(dh_r, 2024))
dh_1976 <- mask_cn(layer_year(dh_r, 1976))
dh_1992 <- mask_cn(layer_year(dh_r, 1992))
dh_2008 <- mask_cn(layer_year(dh_r, 2008))
dh_early <- mask_cn(mean(dh_r[[early_win]], na.rm = TRUE))
dh_recent <- mask_cn(mean(dh_r[[recent_win]], na.rm = TRUE))

wm <- function(r) global(r, "mean", weights = w_dh, na.rm = TRUE)$weighted_mean
wmean <- function(v, w) sum(v * w, na.rm = TRUE) / sum(w[!is.na(v)], na.rm = TRUE)

stats <- list(
  dh_2024 = wm(dh_2024), dh_1976 = wm(dh_1976), dh_1992 = wm(dh_1992),
  dh_2008 = wm(dh_2008), dh_early = wm(dh_early), dh_recent = wm(dh_recent),
  dh_2024_cellmax = global(dh_2024, "max", na.rm = TRUE)$max,
  dh_2024_q95 = q_of(dh_2024, 0.95), dh_2024_q99 = q_of(dh_2024, 0.99),
  dh_4yr_max_q99 = max(q_of(dh_1976, 0.99), q_of(dh_1992, 0.99),
                       q_of(dh_2008, 0.99), q_of(dh_2024, 0.99))
)

# Per-cell most recent year reaching the cell's own 1950-2025 maximum,
# and how many times that maximum was reached from 2000 onward.
# Cells whose all-time maximum is zero never experience a dry-hot day, so they
# have no record to set and are excluded.
cell_max <- max(dh_r, na.rm = TRUE)
has_record <- !is.na(cell_max) & (cell_max > 0)
rec_year <- dh_r[[1]] * NA_real_
rec_count_late <- ifel(has_record, 0, NA_real_)
for (i in seq_len(nlyr(dh_r))) {
  is_max <- (dh_r[[i]] == cell_max) & has_record
  if (years_all[i] >= 2000) {
    rec_count_late <- rec_count_late + ifel(is_max, 1, 0)
  }
  rec_year <- ifel(is_max & is.na(rec_year), years_all[i], rec_year)
}
rec_year <- mask_cn(rec_year)
rec_count_late <- mask_cn(rec_count_late)

rec_v <- values(rec_year, na.rm = TRUE)[, 1]
cnt_v <- values(rec_count_late, na.rm = TRUE)[, 1]
w_v <- values(w_dh)[, 1][!is.na(values(rec_year)[, 1])]
w_v[is.na(w_v)] <- 0
area_tot <- sum(w_v)
stats <- c(stats, list(
  frac_record_ge2016 = sum(w_v[rec_v >= 2016]) / area_tot,
  frac_record_ge2000 = sum(w_v[rec_v >= 2000]) / area_tot,
  mean_record_year = wmean(rec_v, w_v),
  min_record_year = min(rec_v, na.rm = TRUE),
  count_max = max(cnt_v, na.rm = TRUE),
  count_mean = wmean(cnt_v, w_v),
  frac_count_ge3 = sum(w_v[cnt_v >= 3]) / area_tot,
  n_record_cells = length(rec_v)
))

cat("\n=== dry-hot year statistics ===\n")
for (k in names(stats)) cat(sprintf("%-20s %.4f\n", k, stats[[k]]))
cat("\nrecord-year area distribution (deciles):\n")
print(round(quantile(rec_v, seq(0, 1, 0.1), na.rm = TRUE), 1))
cat("\nrecord-count distribution since 2000 (unweighted cells):\n")
print(table(cnt_v))

# fig17 - single-year hero map
lim17 <- c(0, ceiling(stats$dh_2024_q99 / 10) * 10)
spec17 <- spec_warm(lim17, "Dry-hot days in 2024")
p17 <- ggplot() +
  geom_tile(data = map_df(dh_2024), aes(x, y, fill = value), width = 0.1, height = 0.1) +
  geom_sf(data = china_sf, fill = NA, colour = "#4B5B68", linewidth = 0.22) +
  make_scale(spec17, guide = guide_colorbar(barwidth = 0.8, barheight = 12)) +
  coord_sf(xlim = c(73, 136), ylim = c(17, 54), expand = FALSE) +
  labs(x = NULL, y = NULL) +
  theme_void(base_family = "Arial") +
  theme(
    legend.position = "right",
    legend.title = element_text(size = 13, colour = "#243442"),
    legend.text = element_text(size = 11, colour = "#243442"),
    legend.background = element_blank(),
    plot.background = element_rect(fill = NA, colour = NA),
    panel.background = element_rect(fill = NA, colour = NA),
    plot.margin = margin(6, 6, 6, 6)
  )
s17 <- map_df(dh_2024)
s17 <- s17[s17$x >= 105 & s17$x <= 123 & s17$y >= 3 & s17$y <= 25, ]
p17i <- ggplot() +
  geom_tile(data = s17, aes(x, y, fill = value), width = 0.1, height = 0.1) +
  geom_sf(data = china_sf, fill = NA, colour = "#4B5B68", linewidth = 0.25) +
  geom_sf(data = dash_sf, colour = "#4B5B68", linewidth = 0.35) +
  make_scale(spec17, guide = "none") +
  coord_sf(xlim = c(105, 123), ylim = c(3, 25), expand = FALSE) +
  theme_void() +
  theme(plot.background = element_rect(fill = NA, colour = "#B5BDC4", linewidth = 0.3))
save_png(p17 + inset_element(p17i, left = 0.76, bottom = 0.0, right = 0.99,
                             top = 0.30, align_to = "panel"),
         "fig17_dryhot_2024_china")

# fig18 - four benchmark years on one shared colour scale
lim18 <- c(0, ceiling(stats$dh_4yr_max_q99 / 10) * 10)
spec18 <- spec_warm(lim18, "Dry-hot days per year")
years4 <- c(1976, 1992, 2008, 2024)
layers4 <- list(dh_1976, dh_1992, dh_2008, dh_2024)
means4 <- vapply(layers4, wm, numeric(1))
plots18 <- lapply(seq_along(years4), function(i) {
  china_panel(map_df(layers4[[i]]), spec18, add_inset = FALSE,
              title = sprintf("%d   %.1f days", years4[i], means4[i]))
})
p18 <- (((plots18[[1]] | plots18[[2]]) / (plots18[[3]] | plots18[[4]])) +
          plot_layout(guides = "collect") & grid_theme) +
  inset_element(scs_inset(map_df(layers4[[4]]), spec18),
                left = 0.80, bottom = 0.03, right = 0.985, top = 0.28)
save_png(p18, "fig18_dryhot_four_years_china", 8, 5.0)

# fig20 - per-cell most recent record year and its area distribution
spec20a <- spec_time("Most recent\nrecord year")
p20a <- china_panel(map_df(rec_year), spec20a, add_inset = TRUE,
                    title = "Most recent year in which each cell reached its own 1950-2025 maximum")

hist_dt <- data.table(year = rec_v, w = w_v)[, .(area = sum(w, na.rm = TRUE)), by = year]
hist_dt[, pct := 100 * area / sum(area)]
p20c <- ggplot(hist_dt, aes(year, pct)) +
  geom_col(fill = "#8C1B2F", width = 0.85) +
  scale_x_continuous(breaks = c(1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020),
                     expand = expansion(mult = c(0.01, 0.01))) +
  scale_y_continuous(expand = expansion(mult = c(0, 0.18))) +
  labs(title = "Share of China land area whose most recent dry-hot record fell in each year",
       x = NULL, y = "% of land area") +
  theme_classic(base_size = 14, base_family = "Times New Roman") +
  theme(
    plot.title = element_text(face = "bold", size = 15, colour = "#173B5F", hjust = 0),
    axis.line = element_line(linewidth = 0.45, colour = "#15212B"),
    axis.ticks = element_line(linewidth = 0.4, colour = "#15212B"),
    axis.text = element_text(colour = "#15212B", size = 12.5),
    axis.title.y = element_text(colour = "#15212B", size = 13),
    panel.grid.major.y = element_line(colour = "#D9E0E6", linewidth = 0.35),
    plot.background = element_rect(fill = NA, colour = NA),
    plot.margin = margin(6, 10, 4, 6)
  )

save_png((p20a / p20c) + plot_layout(heights = c(2.6, 1), guides = "collect") &
           grid_theme,
         "fig20_dryhot_record_years_china", 8, 5.2)

# 3. fig19 - 2024 anomaly across four indices --------------------------------
anom_targets <- c("dry_hot", "TR", "SU", "wet_hot")
anom_labels <- c(dry_hot = "Dry-hot days",
                 TR = "Tropical nights",
                 SU = "Summer days",
                 wet_hot = "Wet-hot days")
anom <- list()
for (ix in anom_targets) {
  if (ix == "dry_hot") {
    r24 <- dh_2024
    re <- dh_early
    wts <- w_dh
  } else {
    rr <- load_index(ix)
    cov2 <- rasterize(china_vect, rr[[1]], field = 1, cover = TRUE)
    wts <- cellSize(rr[[1]], unit = "km") * cov2
    r24 <- mask(layer_year(rr, 2024), china_vect)
    re <- mask(mean(rr[[early_win]], na.rm = TRUE), china_vect)
  }
  a <- r24 - re
  m24 <- global(r24, "mean", weights = wts, na.rm = TRUE)$weighted_mean
  mE <- global(re, "mean", weights = wts, na.rm = TRUE)$weighted_mean
  fpos <- global(a > 0, "mean", weights = wts, na.rm = TRUE)$weighted_mean
  anom[[ix]] <- list(df = map_df(a), m24 = m24, mE = mE, anomaly = m24 - mE,
                     frac_pos = fpos, q01 = q_of(a, 0.01), q99 = q_of(a, 0.99))
  cat(sprintf("%-10s 2024=%7.2f  1951-1980=%6.2f  anomaly=%+6.2f  area_positive=%.3f\n",
              ix, m24, mE, m24 - mE, fpos))
  if (ix != "dry_hot") { rm(rr, cov2, wts, r24, re, a); gc(verbose = FALSE) }
}

max_mean_anom <- max(vapply(anom_targets, function(i) anom[[i]]$anomaly, numeric(1)))
hi19 <- ceiling(2 * max_mean_anom / 2) * 2
lo19 <- -ceiling(hi19 / 3)
lim19 <- c(lo19, hi19)
spec19 <- spec_div(lim19, "Days, 2024 minus\n1951 to 1980 mean")
plots19 <- lapply(seq_along(anom_targets), function(i) {
  ix <- anom_targets[i]
  china_panel(anom[[ix]]$df, spec19, add_inset = FALSE,
              title = sprintf("%s\n%+.1f days", anom_labels[ix], anom[[ix]]$anomaly))
})
p19 <- (((plots19[[1]] | plots19[[2]]) / (plots19[[3]] | plots19[[4]])) +
          plot_layout(guides = "collect") & grid_theme) +
  inset_element(scs_inset(anom$wet_hot$df, spec19),
                left = 0.80, bottom = 0.03, right = 0.985, top = 0.28)
save_png(p19, "fig19_2024_anomaly_four_indices_china", 8, 5.0)

# 4. fig21 - RX1day in four wet years ----------------------------------------
rx_r <- load_index("RX1day")
cov_rx <- rasterize(china_vect, rx_r[[1]], field = 1, cover = TRUE)
w_rx <- cellSize(rx_r[[1]], unit = "km") * cov_rx
rx_years <- c(1954, 1964, 1998, 2024)
rx_layers <- lapply(rx_years, function(yr) mask(layer_year(rx_r, yr), china_vect))
rx_means <- vapply(rx_layers, function(r)
  global(r, "mean", weights = w_rx, na.rm = TRUE)$weighted_mean, numeric(1))
rx_q99 <- max(vapply(rx_layers, function(r) q_of(r, 0.99), numeric(1)))
rx_q95 <- max(vapply(rx_layers, function(r) q_of(r, 0.95), numeric(1)))
rx_early <- global(mask(mean(rx_r[[early_win]], na.rm = TRUE), china_vect),
                   "mean", weights = w_rx, na.rm = TRUE)$weighted_mean
rx_recent <- global(mask(mean(rx_r[[recent_win]], na.rm = TRUE), china_vect),
                    "mean", weights = w_rx, na.rm = TRUE)$weighted_mean
cat(sprintf("\nRX1day China mean: 1954=%.2f 1964=%.2f 1998=%.2f 2024=%.2f | early=%.2f recent=%.2f q95=%.1f q99=%.1f\n",
            rx_means[1], rx_means[2], rx_means[3], rx_means[4],
            rx_early, rx_recent, rx_q95, rx_q99))

lim21 <- c(0, ceiling(rx_q95 / 10) * 10)
spec21 <- spec_blue(lim21, "Wettest single day (mm)")
plots21 <- lapply(seq_along(rx_years), function(i) {
  china_panel(map_df(rx_layers[[i]]), spec21, add_inset = FALSE,
              title = sprintf("%d   %.1f mm", rx_years[i], rx_means[i]))
})
p21 <- (((plots21[[1]] | plots21[[2]]) / (plots21[[3]] | plots21[[4]])) +
          plot_layout(guides = "collect") & grid_theme) +
  inset_element(scs_inset(map_df(rx_layers[[4]]), spec21),
                left = 0.80, bottom = 0.03, right = 0.985, top = 0.28)
save_png(p21, "fig21_rx1day_four_years_china", 8, 5.0)

# 5. persist statistics ------------------------------------------------------
stats <- c(stats, list(
  rx_1954 = rx_means[1], rx_1964 = rx_means[2], rx_1998 = rx_means[3],
  rx_2024 = rx_means[4], rx_early = rx_early, rx_recent = rx_recent,
  anom_dry_hot = anom$dry_hot$anomaly, anom_TR = anom$TR$anomaly,
  anom_SU = anom$SU$anomaly, anom_wet_hot = anom$wet_hot$anomaly,
  fracpos_dry_hot = anom$dry_hot$frac_pos, fracpos_TR = anom$TR$frac_pos,
  fracpos_SU = anom$SU$frac_pos, fracpos_wet_hot = anom$wet_hot$frac_pos,
  fig17_limit = lim17[2], fig18_limit = lim18[2],
  fig19_lo = lim19[1], fig19_hi = lim19[2], fig21_limit = lim21[2]
))
fwrite(data.table(metric = names(stats), value = unlist(stats, use.names = FALSE)),
       file.path(tab_dir, "extreme_year_map_stats.csv"))
cat("\n=== final statistics table ===\n")
for (k in names(stats)) cat(sprintf("%-20s %.4f\n", k, stats[[k]]))
cat("\nwrote extreme_year_map_stats.csv and record_years_fig16.csv\n")
cat("All year-resolved figures complete\n")
