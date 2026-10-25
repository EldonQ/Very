# Analysis and figures for the 10 September 2026 meeting.
# Figure contract:
# - Core conclusion: the current 1-km stack supports baseline/future terrestrial
#   suitability modelling, but dynamic flow, water temperature and connectivity
#   constraints are required for a river-fish climate study.
# - Evidence chain: layer inventory -> temporal/scenario alignment -> occurrence
#   feasibility -> external occurrence overlap -> dynamic-data gap.
# - Archetypes: ranked inventory, timeline, distribution/overlap, map small multiples.
# - Export: white background; 16:9-slide legibility; PNG 300 dpi + PDF + SVG.
# - Reviewer risks: layer count is not independent information; presence-only bias;
#   taxonomic-name overlap is provisional; ERA5-EX is climate exposure, not discharge.

suppressPackageStartupMessages({
  library(data.table)
  library(ggplot2)
  library(patchwork)
  library(scales)
  library(terra)
  library(magick)
})

root <- "E:/CHECO26/Meeting20260910"
fig_dir <- file.path(root, "figures")
tab_dir <- file.path(root, "tables")
dir.create(fig_dir, recursive = TRUE, showWarnings = FALSE)
dir.create(tab_dir, recursive = TRUE, showWarnings = FALSE)

theme_meeting <- function(base_size = 15) {
  theme_minimal(base_size = base_size, base_family = "Arial") +
    theme(
      plot.background = element_rect(fill = "white", colour = NA),
      panel.background = element_rect(fill = "white", colour = NA),
      panel.grid.minor = element_blank(),
      panel.grid.major.y = element_blank(),
      plot.title = element_text(face = "bold", size = rel(1.25), colour = "#17202A"),
      plot.subtitle = element_text(colour = "#4D5966"),
      axis.title = element_text(colour = "#303840"),
      axis.text = element_text(colour = "#303840"),
      legend.title = element_text(face = "bold"),
      plot.margin = margin(10, 15, 10, 10)
    )
}

make_pair <- function(paths, out_name) {
  imgs <- lapply(paths, function(p) image_read(p) |> image_resize("1600x1050"))
  pair <- image_append(do.call(c, imgs), stack = FALSE)
  image_write(pair, file.path(fig_dir, out_name), format = "png")
}

make_pair(c(
  "E:/CHECO26/Visualization/checo26_final_qc/individual/soil/glo_soil_csdlv2_ph_profile.png",
  "E:/CHECO26/Visualization/checo26_final_qc/individual/topo/glo_topo_chinadem_elev.png"
), "fig06_soil_topography_pair.png")
make_pair(c(
  "E:/CHECO26/Visualization/checo26_final_qc/individual/vege/glo_vege_catcd_treecover.png",
  "E:/CHECO26/Visualization/checo26_final_qc/individual/dist/glo_dist_gsw_water.png"
), "fig07_vegetation_distance_pair.png")

save_plot <- function(p, stem, width = 10.8, height = 6.1) {
  ggsave(file.path(fig_dir, paste0(stem, ".png")), p, width = width,
         height = height, dpi = 600, bg = "white")
  ggsave(file.path(fig_dir, paste0(stem, ".tiff")), p, width = width,
         height = height, dpi = 600, bg = "white", compression = "lzw")
  grDevices::cairo_pdf(file.path(fig_dir, paste0(stem, ".pdf")),
                       width = width, height = height, bg = "white")
  print(p)
  grDevices::dev.off()
  svglite::svglite(file.path(fig_dir, paste0(stem, ".svg")),
                   width = width, height = height, bg = "white")
  print(p)
  grDevices::dev.off()
}

# 1. Environmental inventory -------------------------------------------------
dict <- fread("E:/CHECO26/N-SDM/00_docs/variable_dictionary.csv")
stopifnot(nrow(dict) == 1603L)
theme_order <- c("bioclim", "lulc", "anthro", "soil", "hydro", "vege", "dist", "topo")
theme_label <- c(
  bioclim = "Climate", lulc = "Land use / cover", anthro = "Human pressure",
  soil = "Soil", hydro = "Hydrography", vege = "Vegetation",
  dist = "Distance", topo = "Topography"
)
inventory <- dict[, .(layers = .N, datasets = uniqueN(dataset)), by = theme]
inventory[, label := unname(theme_label[theme])]
inventory[, label := factor(label, levels = rev(unname(theme_label[theme_order])))]
inventory[, share := layers / sum(layers)]
fwrite(inventory, file.path(tab_dir, "environment_inventory.csv"))

p_inv <- ggplot(inventory, aes(layers, label, fill = theme)) +
  geom_col(width = 0.68, show.legend = FALSE) +
  geom_text(aes(label = comma(layers)), hjust = -0.15, fontface = "bold", size = 5) +
  scale_fill_manual(values = c(
    bioclim = "#2E6F9E", lulc = "#4F8B57", anthro = "#C55A3D", soil = "#9B7653",
    hydro = "#2A9D8F", vege = "#76A95B", dist = "#7D6AA5", topo = "#6D7B8D"
  )) +
  scale_x_continuous(expand = expansion(mult = c(0, .12))) +
  labs(title = "1,603 aligned environmental layers", subtitle = "Eight themes; many layers are temporal, scenario or moving-window variants",
       x = "Number of GeoTIFF layers", y = NULL) + theme_meeting(17)
save_plot(p_inv, "fig01_environment_inventory")

# Dataset and year audit derived from file paths.
year_rx <- ".*?/((?:19|20|21)[0-9]{2})/.*"
dict[, year := NA_integer_]
dict[grepl(year_rx, relpath), year := as.integer(sub(year_rx, "\\1", relpath))]
dict[, scenario := fifelse(grepl("ssp126", relpath), "SSP1-2.6",
                    fifelse(grepl("ssp245", relpath), "SSP2-4.5",
                    fifelse(grepl("ssp370", relpath), "SSP3-7.0",
                    fifelse(grepl("ssp585", relpath), "SSP5-8.5", NA_character_))))]
dataset_audit <- dict[, .(layers = .N,
                          first_year = if (all(is.na(year))) NA_integer_ else min(year, na.rm = TRUE),
                          last_year = if (all(is.na(year))) NA_integer_ else max(year, na.rm = TRUE),
                          n_years = uniqueN(na.omit(year)), n_scenarios = uniqueN(na.omit(scenario))),
                      by = .(theme, dataset)]
fwrite(dataset_audit, file.path(tab_dir, "environment_dataset_audit.csv"))

# 2. Temporal and scenario alignment -----------------------------------------
timeline <- rbindlist(list(
  data.table(group = "Occurrence training window", start = 1991, end = 2026, type = "window"),
  data.table(group = "Climate baseline", start = 1991, end = 2020, type = "window"),
  data.table(group = "Climate projections", start = c(2030, 2055, 2085), end = c(2030, 2055, 2085), type = "point"),
  data.table(group = "Land-use projections", start = c(2030, 2050, 2100), end = c(2030, 2050, 2100), type = "point"),
  data.table(group = "ERA5-EX exposure history", start = 1950, end = 2025, type = "window")
))
timeline[, group := factor(group, levels = rev(c("ERA5-EX exposure history", "Occurrence training window",
                                                  "Climate baseline", "Climate projections", "Land-use projections")))]
p_time <- ggplot(timeline, aes(y = group, colour = group)) +
  geom_segment(data = timeline[type == "window"], aes(x = start, xend = end, yend = group),
               linewidth = 7, lineend = "round") +
  geom_point(data = timeline[type == "point"], aes(x = start), size = 5) +
  geom_vline(xintercept = 2030, colour = "#17202A", linetype = 2, linewidth = .7) +
  annotate("text", x = 2030, y = 5.45, label = "only exact climate-LULC match", hjust = -.05,
           size = 4.5, colour = "#17202A") +
  scale_colour_manual(values = c("#7D6AA5", "#C55A3D", "#2E6F9E", "#4A86B8", "#4F8B57"), guide = "none") +
  scale_x_continuous(breaks = c(1950, 1975, 1991, 2000, 2020, 2030, 2050, 2055, 2085, 2100),
                     limits = c(1947, 2105)) +
  labs(title = "Time alignment is a modelling decision", subtitle = "Current future layers coincide exactly only in 2030",
       x = "Year", y = NULL) + theme_meeting(16) +
  theme(axis.text.x = element_text(angle = 35, hjust = 1))
save_plot(p_time, "fig02_temporal_alignment")
fwrite(timeline, file.path(tab_dir, "temporal_alignment.csv"))

# 3. Antoine global summary and China-fish name overlap ----------------------
global <- fread("E:/CHECO26/MeetingSpecies/species_summary_1990_2026.csv", showProgress = FALSE)
fish <- fread("E:/CHECO26/N-SDM/species_prep/intermediate/fish_mainland_clean.csv",
              select = "species", showProgress = FALSE)
fish_names <- unique(na.omit(fish$species))
global_names <- unique(na.omit(global$species))
overlap_names <- intersect(fish_names, global_names)

global_summary <- data.table(
  metric = c("species rows", "retained presences", "original sampling effort", "years covered",
             "China fish names", "name overlap"),
  value = c(nrow(global), sum(global$n_presence, na.rm = TRUE), sum(global$sampling_effort, na.rm = TRUE),
            uniqueN(unlist(global[, .(first_year, last_year)])), length(fish_names), length(overlap_names))
)
fwrite(global_summary, file.path(tab_dir, "antoine_global_summary.csv"))
fwrite(data.table(species = overlap_names), file.path(tab_dir, "china_fish_global_name_overlap.csv"))

class_sum <- global[, .(species = .N, retained_presence = sum(n_presence, na.rm = TRUE)), by = class]
class_sum[is.na(class) | class == "", class := "Unclassified"]
class_top <- class_sum[order(-retained_presence)][1:min(10, .N)]
class_top[, class := factor(class, levels = rev(class))]

p_class <- ggplot(class_top, aes(retained_presence, class)) +
  geom_col(fill = "#2E6F9E", width = .68) +
  geom_text(aes(label = label_number(accuracy = .1, scale_cut = cut_short_scale())(retained_presence)), hjust = -0.12, size = 4.2,
            fontface = "bold") +
  scale_x_continuous(labels = label_number(scale_cut = cut_short_scale()), expand = expansion(mult = c(0, .18))) +
  labs(title = "Global cleaned occurrence summary", subtitle = "Top classes by retained occurrence entries",
       x = "Retained occurrence entries", y = NULL) + theme_meeting(14)

overlap_dt <- data.table(
  status = factor(c("Matched by current name", "Not matched by current name"),
                  levels = c("Not matched by current name", "Matched by current name")),
  n = c(length(overlap_names), length(setdiff(fish_names, global_names)))
)
p_overlap <- ggplot(overlap_dt, aes(n, status, fill = status)) +
  geom_col(width = .6, show.legend = FALSE) +
  geom_text(aes(label = comma(n)), hjust = -0.18, size = 5, fontface = "bold") +
  scale_fill_manual(values = c("#D4D9DE", "#2A9D8F")) +
  scale_x_continuous(expand = expansion(mult = c(0, .22))) +
  labs(title = "China fish names in global data", subtitle = "408/425 exact matches; taxonomy reconciliation remains",
       x = "Unique names", y = NULL) + theme_meeting(14)

p_global <- p_class + p_overlap + plot_layout(widths = c(1.35, 1))
save_plot(p_global, "fig03_global_occurrence_connection", width = 12.2, height = 6.2)

# 4. ERA5-EX local sample maps ------------------------------------------------
read_ex <- function(path, label, unit, layer = 1) {
  x <- rast(path)
  crs(x) <- "EPSG:4326"
  x <- rotate(x)
  x <- crop(x[[layer]], ext(73, 136, 17, 54))
  d <- as.data.table(as.data.frame(x, xy = TRUE, na.rm = TRUE))
  setnames(d, 3, "value")
  d[, `:=`(index = label, unit = unit)]
  d
}
era <- rbindlist(list(
  read_ex("E:/ERA5-EX Example 1950-1959/RX5day_1950_1959.nc", "RX5day", "mm"),
  read_ex("E:/ERA5-EX Example 1950-1959/CDD_1950_1959.nc", "CDD", "days"),
  read_ex("E:/ERA5-EX Example 1950-1959/TX90p_1950_1959.nc", "TX90p", "%")
))
era[, index := factor(index, levels = c("RX5day", "CDD", "TX90p"))]
map_panel <- function(dat, title, unit) {
  ggplot(dat, aes(x, y, fill = value)) + geom_raster() +
    scale_fill_viridis_c(option = "C", name = unit) + coord_equal(expand = FALSE) +
    labs(title = title, x = NULL, y = NULL) + theme_meeting(13) +
    theme(panel.grid = element_blank(), axis.text = element_blank(),
          plot.title = element_text(hjust = .5), legend.position = "right")
}
p_era <- map_panel(era[index == "RX5day"], "RX5day", "mm") +
  map_panel(era[index == "CDD"], "CDD", "days") +
  map_panel(era[index == "TX90p"], "TX90p", "%") +
  plot_annotation(title = "ERA5-EX adds annual climate-extreme exposure",
                  subtitle = "Local example: 1950 values at 0.1 deg; 34 indices are available for 1950-2025",
                  theme = theme_meeting(15))
save_plot(p_era, "fig04_era5ex_examples", width = 12, height = 5.4)

# 5. Feasibility matrix -------------------------------------------------------
feas <- data.table(
  component = c("Occurrence coverage", "Static habitat", "Climate baseline/futures", "Land-use futures",
                "Climate extremes", "Dynamic discharge", "Water temperature", "Barrier operations"),
  status = factor(c("usable with bias controls", "ready", "ready", "ready with year alignment",
                    "add now", "missing", "missing", "missing"),
                  levels = c("missing", "add now", "usable with bias controls", "ready with year alignment", "ready")),
  readiness = c(3, 5, 5, 4, 2, 1, 1, 1)
)
feas[, component := factor(component, levels = rev(component))]
p_feas <- ggplot(feas, aes(readiness, component, colour = status)) +
  geom_segment(aes(x = 1, xend = readiness, yend = component), colour = "#D8DDE2", linewidth = 2) +
  geom_point(size = 7) +
  geom_text(aes(label = status), x = 5.25, hjust = 0, colour = "#303840", size = 4.2) +
  scale_colour_manual(values = c("missing" = "#B23A48", "add now" = "#E39B2E",
                                 "usable with bias controls" = "#7D6AA5", "ready with year alignment" = "#4A86B8",
                                 "ready" = "#2A9D8F"), guide = "none") +
  scale_x_continuous(limits = c(.8, 7.2), breaks = 1:5,
                     labels = c("missing", "", "usable", "", "ready")) +
  labs(title = "Feasibility is high for exposure modelling, incomplete for river process", subtitle = "The decisive additions are discharge, water temperature and barrier operation",
       x = NULL, y = NULL) + theme_meeting(15)
save_plot(p_feas, "fig05_feasibility_matrix")
fwrite(feas, file.path(tab_dir, "feasibility_matrix.csv"))

cat("Analysis complete\n")
cat("Global rows:", nrow(global), "\n")
cat("Retained presences:", sum(global$n_presence, na.rm = TRUE), "\n")
cat("Sampling effort:", sum(global$sampling_effort, na.rm = TRUE), "\n")
cat("China fish unique names:", length(fish_names), "\n")
cat("Exact-name overlap:", length(overlap_names), "\n")
