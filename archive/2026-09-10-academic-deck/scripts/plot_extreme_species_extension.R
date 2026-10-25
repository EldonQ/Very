# Additional extreme-climate analyses for the revised presentation.
#
# Figure contract
# Core conclusion: China-wide heat extremes increased across intensity,
# frequency and duration, while compound events shifted from cold-related
# toward hot-related conditions between the early and recent 30-year periods.
# Figure archetypes: quantitative grid and diverging ranked comparison.
# Backend: R only.
# Final use: 16:9 presentation figures with editable SVG/PDF and 600 dpi TIFF.
# Source data: area-weighted annual China means and trend summaries derived
# from the complete annual-index collection.
# Reviewer risk: national means do not describe local spatial variation;
# spatial contrasts remain on the following map slides.

suppressPackageStartupMessages({
  library(data.table)
  library(ggplot2)
  library(patchwork)
  library(svglite)
  library(ragg)
})

root <- "E:/CHECO26/Meeting20260910"
data_dir <- file.path(root, "extremes_full")
fig_dir <- file.path(root, "figures")
dir.create(fig_dir, recursive = TRUE, showWarnings = FALSE)

annual <- fread(file.path(data_dir, "china_annual_means_34_indices.csv"))
summary <- fread(file.path(data_dir, "china_index_trends_summary.csv"))

font_western <- "Times New Roman"
navy <- "#173B5F"
blue <- "#2D5D89"
blue_light <- "#9CB4C8"
orange <- "#B97821"
ink <- "#15212B"
grey <- "#536575"
grid <- "#D9E0E6"

theme_slide <- function(base_size = 17) {
  theme_classic(base_size = base_size, base_family = "Times New Roman") +
    theme(
      plot.background = element_rect(fill = "white", colour = NA),
      panel.background = element_rect(fill = "white", colour = NA),
      axis.line = element_line(linewidth = 0.45, colour = ink),
      axis.ticks = element_line(linewidth = 0.4, colour = ink),
      axis.text = element_text(colour = ink),
      axis.title = element_text(colour = ink),
      strip.background = element_blank(),
      strip.text = element_text(face = "bold", size = base_size + 1, colour = navy),
      legend.position = "none",
      plot.caption = element_text(size = base_size - 2, colour = grey, hjust = 0),
      plot.margin = margin(8, 12, 8, 8)
    )
}

save_slide_figure <- function(plot, stem, width_mm = 260, height_mm = 118,
                              dpi = 600) {
  width_in <- width_mm / 25.4
  height_in <- height_mm / 25.4
  ggsave(file.path(fig_dir, paste0(stem, ".png")), plot,
         device = ragg::agg_png, width = width_in, height = height_in,
         units = "in", dpi = 300, bg = "white")
  ggsave(file.path(fig_dir, paste0(stem, ".tiff")), plot,
         device = ragg::agg_tiff, width = width_in, height = height_in,
         units = "in", dpi = dpi, compression = "lzw", bg = "white")
  svglite::svglite(file.path(fig_dir, paste0(stem, ".svg")),
                   width = width_in, height = height_in, bg = "white")
  print(plot)
  grDevices::dev.off()
  grDevices::cairo_pdf(file.path(fig_dir, paste0(stem, ".pdf")),
                       width = width_in, height = height_in,
                       family = "Times New Roman")
  print(plot)
  grDevices::dev.off()
}

# 1. Four dimensions of heat -------------------------------------------------
heat_lookup <- data.table(
  index = c("TXx", "TN90p", "WSDI", "TR"),
  label = c(
    "Hottest day (deg C)",
    "Warm nights (%)",
    "Warm-spell duration (days)",
    "Tropical nights (days)"
  ),
  order = 1:4
)

heat <- annual[index %in% heat_lookup$index]
heat <- merge(heat, heat_lookup, by = "index", all.x = TRUE)
setorder(heat, order, year)
heat[, smooth_11yr := frollmean(value, n = 11, align = "center", na.rm = TRUE),
     by = index]

heat_stats <- merge(
  summary[index %in% heat_lookup$index,
          .(index, slope_per_decade, trend_p, change_recent_minus_early)],
  heat_lookup,
  by = "index"
)
heat_stats[, annotation := fifelse(
  index == "TXx",
  sprintf("Recent minus early: %+.2f deg C\nTrend: %+.2f deg C per decade",
          change_recent_minus_early, slope_per_decade),
  fifelse(
    index == "TN90p",
    sprintf("Recent minus early: %+.2f points\nTrend: %+.2f points per decade",
            change_recent_minus_early, slope_per_decade),
    sprintf("Recent minus early: %+.2f days\nTrend: %+.2f days per decade",
            change_recent_minus_early, slope_per_decade)
  )
)]
heat_stats[, label := factor(label, levels = heat_lookup[order(order), label])]
heat[, label := factor(label, levels = heat_lookup[order(order), label])]

fwrite(heat, file.path(data_dir, "heat_dimensions_annual.csv"))
fwrite(heat_stats, file.path(data_dir, "heat_dimensions_summary.csv"))

p_heat <- ggplot(heat, aes(year, value)) +
  geom_line(colour = blue_light, linewidth = 0.55) +
  geom_line(aes(y = smooth_11yr), colour = navy, linewidth = 1.45,
            na.rm = TRUE) +
  geom_text(
    data = heat_stats,
    aes(x = 1951, y = Inf, label = annotation),
    inherit.aes = FALSE,
    hjust = 0, vjust = 1.15, lineheight = 1.08,
    size = 4.4, colour = grey, family = font_western
  ) +
  facet_wrap(~ label, scales = "free_y", nrow = 2) +
  scale_x_continuous(breaks = c(1950, 1975, 2000, 2025)) +
  labs(
    x = "Year",
    y = "Area-weighted China mean"
  ) +
  theme_slide(17) +
  theme(
    panel.grid.major.y = element_line(colour = grid, linewidth = 0.35),
    panel.spacing = grid::unit(12, "pt")
  )

save_slide_figure(p_heat, "fig13_heat_dimensions_china", 260, 122)

# 2. Compound-event period changes ------------------------------------------
compound_lookup <- data.table(
  index = c(
    "dry_hot", "warmday_night", "wet_hot", "warm_heavyrain",
    "cold_heavyrain", "wet_cold", "coldday_night", "dry_cold"
  ),
  label = c(
    "Dry and hot", "Warm day and night", "Wet and hot", "Warm and heavy rain",
    "Cold and heavy rain", "Wet and cold", "Cold day and night", "Dry and cold"
  ),
  family = c(rep("Hot-related", 4), rep("Cold-related", 4))
)

compound <- merge(
  summary[index %in% compound_lookup$index,
          .(index, slope_per_decade, trend_p, change_recent_minus_early)],
  compound_lookup,
  by = "index"
)
setorder(compound, change_recent_minus_early)
compound[, label := factor(label, levels = label)]
compound[, value_label := sprintf("%+.2f", change_recent_minus_early)]
fwrite(compound, file.path(data_dir, "compound_event_period_change.csv"))

p_compound <- ggplot(compound, aes(change_recent_minus_early, label, fill = family)) +
  geom_vline(xintercept = 0, linewidth = 0.7, colour = grey) +
  geom_col(width = 0.62) +
  geom_text(
    aes(label = value_label,
        hjust = ifelse(change_recent_minus_early >= 0, -0.12, 1.12)),
    size = 5.2, family = font_western, colour = ink
  ) +
  scale_fill_manual(values = c("Hot-related" = orange, "Cold-related" = blue)) +
  scale_x_continuous(limits = c(-7.2, 9.1), breaks = seq(-6, 8, 2),
                     expand = expansion(mult = c(0, 0))) +
  labs(
    x = "Change in annual event days",
    y = NULL
  ) +
  theme_slide(19) +
  theme(
    axis.line.y = element_blank(),
    axis.ticks.y = element_blank(),
    axis.text.y = element_text(size = 18),
    axis.title.x = element_text(size = 18),
    plot.margin = margin(12, 22, 8, 8)
  )

save_slide_figure(p_compound, "fig14_compound_event_shift_china", 245, 116)

cat("Additional extreme-climate figures complete\n")
