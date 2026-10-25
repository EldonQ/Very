# Absolute dry-hot exposure map for the focused extremes deck (10 Sept 2026).
# Shows WHERE dry-hot extremes concentrate today (1996-2025 mean), complementing
# the existing change maps (fig11 / fig12). Style mirrors fig11_dry_hot_change_china.

suppressPackageStartupMessages({
  library(terra)
  library(sf)
  library(ggplot2)
  library(patchwork)
  library(scales)
  library(ragg)
})

sf_use_s2(FALSE)

root <- "E:/CHECO26/Meeting20260910"
fig_dir <- file.path(root, "figures")
tab_dir <- file.path(root, "extremes_full")
china_path <- "C:/Users/LQ/.agents/skills/geo-viz/assets/china/china.shp"
dash_path <- "C:/Users/LQ/.agents/skills/geo-viz/assets/china/dashline.shp"

china_sf <- st_read(china_path, quiet = TRUE) |> st_transform(4326) |> st_make_valid()
dash_sf <- st_read(dash_path, quiet = TRUE) |> st_transform(4326) |> st_make_valid()
china_union <- st_union(china_sf)
china_vect <- vect(china_union)

x <- rast(file.path(root, "source_era5ex", "dataset_dry_hot_1950_2025.nc"))
crs(x) <- "EPSG:4326"
years <- 1950:2025
names(x) <- as.character(years)

y <- crop(x, china_vect, snap = "out")
cover <- rasterize(china_vect, y[[1]], field = 1, cover = TRUE)
weights <- cellSize(y[[1]], unit = "km") * cover

recent_layers <- which(years >= 1996 & years <= 2025)
early_layers <- which(years >= 1951 & years <= 1980)
recent <- mask(mean(y[[recent_layers]], na.rm = TRUE), china_vect)
early <- mask(mean(y[[early_layers]], na.rm = TRUE), china_vect)
names(recent) <- "dry_hot_recent"
names(early) <- "dry_hot_early"

writeRaster(recent, file.path(tab_dir, "map_inputs", "dry_hot_recent_mean.tif"),
            overwrite = TRUE, gdal = c("COMPRESS=DEFLATE", "PREDICTOR=3"))

w_recent <- global(recent, "mean", weights = weights, na.rm = TRUE)$weighted_mean
w_early <- global(early, "mean", weights = weights, na.rm = TRUE)$weighted_mean
frac_ge30 <- global(recent >= 30, "mean", weights = weights, na.rm = TRUE)$weighted_mean
frac_ge20 <- global(recent >= 20, "mean", weights = weights, na.rm = TRUE)$weighted_mean
cellmax <- global(recent, "max", na.rm = TRUE)$max

cat(sprintf("recent_mean=%.2f early_mean=%.2f frac_ge20=%.3f frac_ge30=%.3f cellmax=%.2f\n",
            w_recent, w_early, frac_ge20, frac_ge30, cellmax))

recent_df <- as.data.frame(recent, xy = TRUE, na.rm = TRUE)
names(recent_df)[3] <- "value"

p_map_base <- ggplot() +
  geom_tile(data = recent_df, aes(x, y, fill = value), width = 0.1, height = 0.1) +
  geom_sf(data = china_sf, fill = NA, colour = "#4B5B68", linewidth = 0.22) +
  scale_fill_gradientn(
    colours = c("#FCF0E8", "#F7CDAE", "#E8926B", "#C4503F", "#8C1B2F", "#5B001B"),
    limits = c(5, 40), oob = squish, name = "Dry-hot days per year",
    guide = guide_colorbar(barwidth = 0.8, barheight = 12)
  ) +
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

south_df <- recent_df[recent_df$x >= 105 & recent_df$x <= 123 & recent_df$y >= 3 & recent_df$y <= 25, ]
p_inset <- ggplot() +
  geom_tile(data = south_df, aes(x, y, fill = value), width = 0.1, height = 0.1) +
  geom_sf(data = china_sf, fill = NA, colour = "#4B5B68", linewidth = 0.25) +
  geom_sf(data = dash_sf, colour = "#4B5B68", linewidth = 0.35) +
  scale_fill_gradientn(colours = c("#FCF0E8", "#F7CDAE", "#E8926B", "#C4503F", "#8C1B2F", "#5B001B"),
                       limits = c(5, 40), oob = squish, guide = "none") +
  coord_sf(xlim = c(105, 123), ylim = c(3, 25), expand = FALSE) +
  theme_void() +
  theme(plot.background = element_rect(fill = NA, colour = "#B5BDC4", linewidth = 0.3))

p_map <- p_map_base + inset_element(p_inset, left = 0.76, bottom = 0.0,
                                    right = 0.99, top = 0.30, align_to = "panel")

ragg::agg_png(file.path(fig_dir, "fig15_dryhot_exposure_china.png"),
              width = 8, height = 5.6, units = "in", res = 600, background = "transparent")
print(p_map)
dev.off()

cat("Exposure figure complete\n")
