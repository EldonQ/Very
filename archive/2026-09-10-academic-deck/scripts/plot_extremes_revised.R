# Extreme-climate figures for the revised 10 September 2026 presentation.
#
# Figure contract
# Core conclusion: the local ERA5-EX sample supports a transparent China mapping
# workflow, while long-term and future compound-event claims require complete
# ERA5-EX or CETD data.
# Figure archetypes: quantitative timeline and asymmetric map plus time series.
# Backend: R only.
# Final size: 183 mm wide; PNG/TIFF at 600 dpi plus editable PDF/SVG.
# Source data: local ERA5-EX NetCDF example; CETD metadata and Scientific Data paper.
# Reviewer risk: the local sample covers only 1950-1959 and cannot support claims
# about recent trends. This limitation is printed in the figure subtitle.

suppressPackageStartupMessages({
  library(data.table)
  library(ggplot2)
  library(patchwork)
  library(terra)
  library(sf)
  library(scales)
  library(svglite)
  library(ragg)
})

root <- "E:/CHECO26/Meeting20260910"
fig_dir <- file.path(root, "figures")
tab_dir <- file.path(root, "tables")
dir.create(fig_dir, recursive = TRUE, showWarnings = FALSE)
dir.create(tab_dir, recursive = TRUE, showWarnings = FALSE)

navy <- "#173B5F"
blue <- "#3977A8"
teal <- "#2A9D8F"
orange <- "#D97706"
grey <- "#7A8793"

theme_slide <- function(base_size = 17) {
  theme_classic(base_size = base_size, base_family = "Arial") +
    theme(
      plot.background = element_rect(fill = "white", colour = NA),
      panel.background = element_rect(fill = "white", colour = NA),
      plot.title = element_text(face = "bold", size = base_size + 3, colour = navy),
      plot.subtitle = element_text(size = base_size - 1, colour = "#4B5B68", lineheight = 1.1),
      axis.title = element_text(colour = "#28323B"),
      axis.text = element_text(colour = "#28323B"),
      plot.margin = margin(10, 12, 10, 10)
    )
}

save_slide_figure <- function(plot, stem, width_mm = 183, height_mm = 105, dpi = 600) {
  width_in <- width_mm / 25.4
  height_in <- height_mm / 25.4
  ggsave(file.path(fig_dir, paste0(stem, ".png")), plot,
         width = width_in, height = height_in, dpi = dpi, bg = "white")
  ragg::agg_tiff(file.path(fig_dir, paste0(stem, ".tiff")),
                 width = width_in, height = height_in, units = "in", res = dpi,
                 background = "white", compression = "lzw")
  print(plot)
  grDevices::dev.off()
  grDevices::cairo_pdf(file.path(fig_dir, paste0(stem, ".pdf")),
                       width = width_in, height = height_in, family = "Arial")
  print(plot)
  grDevices::dev.off()
  svglite::svglite(file.path(fig_dir, paste0(stem, ".svg")),
                   width = width_in, height = height_in, bg = "white")
  print(plot)
  grDevices::dev.off()
}

# 1. Data coverage ------------------------------------------------------------
coverage <- data.table(
  dataset = factor(
    c("ERA5-EX", "CETD from ERA5", "CETD from CMIP6"),
    levels = rev(c("ERA5-EX", "CETD from ERA5", "CETD from CMIP6"))
  ),
  start = c(1950, 1951, 1951),
  end = c(2025, 2022, 2100),
  resolution = c("0.1 deg", "0.5 deg", "1 deg"),
  detail = c("34 annual indices", "7 compound-event types", "6 GCMs and 3 SSPs"),
  colour = c(blue, teal, orange)
)
fwrite(coverage, file.path(tab_dir, "extreme_dataset_coverage.csv"))

p_coverage <- ggplot(coverage, aes(y = dataset, colour = I(colour))) +
  geom_segment(aes(x = start, xend = end, yend = dataset),
               linewidth = 7, lineend = "round") +
  geom_point(aes(x = start), size = 4) +
  geom_point(aes(x = end), size = 4) +
  geom_text(aes(x = 2107, label = resolution),
            hjust = 0, colour = "#28323B", size = 5.2) +
  geom_segment(data = data.table(dataset = factor("ERA5-EX", levels = levels(coverage$dataset)),
                                 start = 1950, end = 1959),
               aes(x = start, xend = end, y = dataset, yend = dataset),
               inherit.aes = FALSE, linewidth = 3, colour = "#17202A", lineend = "round") +
  scale_x_continuous(breaks = c(1950, 1975, 2000, 2025, 2050, 2075, 2100),
                     limits = c(1943, 2145), expand = c(0, 0)) +
  labs(x = "Year", y = NULL) +
  theme_slide(17) +
  theme(axis.line.y = element_blank(), axis.ticks.y = element_blank(),
        plot.margin = margin(20, 20, 12, 10),
        axis.text.y = element_text(size = 16, face = "bold"))
save_slide_figure(p_coverage, "fig08_extreme_data_coverage", height_mm = 95)

# 2. China dry-hot example ----------------------------------------------------
china_path <- "C:/Users/LQ/.agents/skills/geo-viz/assets/china/china.shp"
dash_path <- "C:/Users/LQ/.agents/skills/geo-viz/assets/china/dashline.shp"
china_sf <- st_read(china_path, quiet = TRUE)
dash_sf <- st_read(dash_path, quiet = TRUE)

dry_hot <- rast("E:/ERA5-EX Example 1950-1959/dry_hot_1950_1959.nc")
crs(dry_hot) <- "EPSG:4326"
dry_hot <- rotate(dry_hot)
dry_hot <- crop(dry_hot, ext(73, 136, 3, 54))
dry_hot <- mask(dry_hot, vect(china_sf))
names(dry_hot) <- as.character(1950:1959)

early <- mean(dry_hot[[1:5]], na.rm = TRUE)
late <- mean(dry_hot[[6:10]], na.rm = TRUE)
change <- late - early
names(change) <- "change"

area <- cellSize(dry_hot[[1]], unit = "km")
annual_mean <- vapply(seq_len(nlyr(dry_hot)), function(i) {
  valid <- !is.na(dry_hot[[i]])
  numerator <- global(dry_hot[[i]] * area, "sum", na.rm = TRUE)[1, 1]
  denominator <- global(area * valid, "sum", na.rm = TRUE)[1, 1]
  numerator / denominator
}, numeric(1))
annual <- data.table(year = 1950:1959, mean_days = annual_mean)
fwrite(annual, file.path(tab_dir, "china_dry_hot_annual_mean_1950_1959.csv"))

change_df <- as.data.table(as.data.frame(change, xy = TRUE, na.rm = TRUE))
setnames(change_df, 3, "change")
limit <- quantile(abs(change_df$change), 0.98, na.rm = TRUE)

p_map_base <- ggplot() +
  geom_tile(data = change_df, aes(x, y, fill = change), width = 0.1, height = 0.1) +
  geom_sf(data = china_sf, fill = NA, colour = "#4B5B68", linewidth = 0.22) +
  scale_fill_gradient2(low = "#2B6CB0", mid = "#F7F7F7", high = orange,
                       midpoint = 0, limits = c(-limit, limit), oob = squish,
                       name = "days") +
  coord_sf(xlim = c(73, 136), ylim = c(17, 54), expand = FALSE) +
  labs(title = "Change in annual dry-hot days",
       subtitle = "Mean of 1955-1959 minus mean of 1950-1954",
       x = NULL, y = NULL) +
  theme_slide(16) +
  theme(axis.text = element_blank(), axis.ticks = element_blank(),
        axis.line = element_blank(), legend.position = "right",
        legend.title = element_text(size = 13), legend.text = element_text(size = 11))

south_df <- change_df[x >= 105 & x <= 123 & y >= 3 & y <= 25]
p_inset <- ggplot() +
  geom_tile(data = south_df, aes(x, y, fill = change), width = 0.1, height = 0.1) +
  geom_sf(data = china_sf, fill = NA, colour = "#4B5B68", linewidth = 0.25) +
  geom_sf(data = dash_sf, colour = "#4B5B68", linewidth = 0.35) +
  scale_fill_gradient2(low = "#2B6CB0", mid = "#F7F7F7", high = orange,
                       midpoint = 0, limits = c(-limit, limit), oob = squish,
                       guide = "none") +
  coord_sf(xlim = c(105, 123), ylim = c(3, 25), expand = FALSE) +
  theme_void() +
  theme(plot.background = element_rect(fill = "white", colour = "#B5BDC4", linewidth = 0.3))

p_map <- p_map_base + inset_element(p_inset, left = 0.70, bottom = 0.02,
                                     right = 0.96, top = 0.38, align_to = "panel")

early_mean <- mean(annual[year <= 1954, mean_days])
late_mean <- mean(annual[year >= 1955, mean_days])
p_line <- ggplot(annual, aes(year, mean_days)) +
  geom_vline(xintercept = 1954.5, colour = "#B7C0C8", linewidth = 0.7) +
  geom_line(linewidth = 1.2, colour = navy) +
  geom_point(size = 3.5, colour = navy, fill = "white", shape = 21, stroke = 1) +
  annotate("segment", x = 1950, xend = 1954, y = early_mean, yend = early_mean,
           colour = blue, linewidth = 1.8) +
  annotate("segment", x = 1955, xend = 1959, y = late_mean, yend = late_mean,
           colour = orange, linewidth = 1.8) +
  annotate("text", x = 1952, y = early_mean, label = "1950-54 mean",
           vjust = 1.7, colour = blue, size = 3.8) +
  annotate("text", x = 1957, y = late_mean, label = "1955-59 mean",
           vjust = 1.7, colour = orange, size = 3.8) +
  scale_x_continuous(breaks = seq(1950, 1959, 3)) +
  scale_y_continuous(expand = expansion(mult = c(0.08, 0.18))) +
  labs(title = "Annual China mean", x = "Year", y = "Dry-hot days") +
  theme_slide(16) +
  theme(panel.grid.major.y = element_line(colour = "#E3E7EA", linewidth = 0.4),
        axis.line = element_line(linewidth = 0.5))

p_china <- p_map + p_line + plot_layout(widths = c(1.35, 1))
save_slide_figure(p_china, "fig09_china_dry_hot_shift", width_mm = 210, height_mm = 112)

cat("Extreme-climate figures complete\n")
