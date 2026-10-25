suppressPackageStartupMessages({
  library(ggplot2)
  library(dplyr)
})

input <- "E:/CHECO26/Meeting20260910/extremes_full/china_index_trends_summary.csv"
figure_dir <- "E:/CHECO26/Meeting20260910/figures"
dir.create(figure_dir, recursive = TRUE, showWarnings = FALSE)

groups <- read.csv(input, check.names = FALSE) |>
  count(group, name = "indices") |>
  mutate(
    group = factor(group, levels = c(
      "Compound events", "Temperature frequency", "Precipitation intensity",
      "Temperature intensity", "Wet and dry spells", "Temperature duration"
    )),
    family = ifelse(group == "Compound events", "Compound", "Standard")
  ) |>
  arrange(group)

p <- ggplot(groups, aes(indices, group, fill = family)) +
  geom_col(width = 0.62) +
  geom_text(aes(label = indices), hjust = -0.45, size = 5, fontface = "bold", colour = "#173E63") +
  scale_fill_manual(values = c(Standard = "#4D89B3", Compound = "#E4771B"), guide = "none") +
  scale_x_continuous(limits = c(0, 9.2), breaks = c(0, 2, 4, 6, 8), expand = c(0, 0)) +
  labs(x = "Number of annual indices", y = NULL) +
  theme_classic(base_size = 14, base_family = "Arial") +
  theme(
    axis.line.y = element_blank(),
    axis.ticks.y = element_blank(),
    axis.text.y = element_text(size = 13, colour = "#243442"),
    axis.text.x = element_text(colour = "#536575"),
    axis.title.x = element_text(size = 13, colour = "#536575", margin = margin(t = 8)),
    plot.margin = margin(8, 28, 8, 8)
  )

stem <- file.path(figure_dir, "fig09_era5ex_inventory_full")
ragg::agg_png(paste0(stem, ".png"), width = 7.4, height = 4.7, units = "in", res = 600, background = "white")
print(p)
dev.off()
grDevices::cairo_pdf(paste0(stem, ".pdf"), width = 7.4, height = 4.7, family = "Arial")
print(p)
dev.off()
svglite::svglite(paste0(stem, ".svg"), width = 7.4, height = 4.7)
print(p)
dev.off()

write.csv(groups, "E:/CHECO26/Meeting20260910/extremes_full/index_group_counts.csv", row.names = FALSE)
