# Rank annual China means across the ERA5-EX collection to pick defensible
# "extreme year" targets for the focused deck's new map slides.

suppressPackageStartupMessages({
  library(dplyr)
  library(tidyr)
})

root <- "E:/CHECO26/Meeting20260910"
tab <- file.path(root, "extremes_full")
d <- read.csv(file.path(tab, "china_annual_means_34_indices.csv"), stringsAsFactors = FALSE)

# Standardise each index against its own 1951-1980 climatology so that
# indices with different units can be compared on one scale.
base <- d |> filter(year >= 1951, year <= 1980) |>
  group_by(index) |> summarise(mu = mean(value), sd = sd(value), .groups = "drop")

z <- d |> left_join(base, by = "index") |>
  mutate(z = (value - mu) / sd) |>
  select(index, group, unit, year, value, z)

focus <- c("dry_hot", "TXx", "TX90p", "TN90p", "WSDI", "TR", "SU", "CDD",
           "wet_hot", "warmday_night", "warm_heavyrain", "RX1day", "R95p", "PRCPTOT")

cat("=== Top 6 years by standardised anomaly (z vs 1951-1980), focus indices ===\n")
for (ix in focus) {
  s <- z |> filter(index == ix) |> arrange(desc(abs(z))) |> head(6)
  cat(sprintf("\n%s (%s):\n", ix, s$unit[1]))
  print(data.frame(year = s$year, value = round(s$value, 2), z = round(s$z, 2)), row.names = FALSE)
}

cat("\n\n=== Heat/compound composite: mean z across dry_hot, TXx, TX90p, WSDI, TR, wet_hot, warmday_night ===\n")
heat_ix <- c("dry_hot", "TXx", "TX90p", "WSDI", "TR", "wet_hot", "warmday_night")
comp <- z |> filter(index %in% heat_ix) |> group_by(year) |>
  summarise(mean_z = mean(z), n = n(), .groups = "drop") |> arrange(desc(mean_z))
print(head(as.data.frame(comp), 12), row.names = FALSE)

cat("\n=== Bottom 6 of the same composite (coldest / least extreme years) ===\n")
print(tail(as.data.frame(comp), 6), row.names = FALSE)

cat("\n\n=== Record years: for each focus index, the year of the max (or min) China mean over 1950-2025 ===\n")
rec_hi <- z |> filter(index %in% focus) |> group_by(index, unit) |>
  slice_max(value, n = 1, with_ties = FALSE) |> ungroup() |>
  select(index, unit, year_hi = year, value_hi = value)
rec_lo <- z |> filter(index %in% focus) |> group_by(index) |>
  slice_min(value, n = 1, with_ties = FALSE) |> ungroup() |>
  select(index, year_lo = year, value_lo = value)
print(as.data.frame(rec_hi |> left_join(rec_lo, by = "index")), row.names = FALSE)

cat("\n\n=== For each focus index: year and value of the 76-year record China mean ===\n")
allmax <- z |> filter(index %in% focus) |> group_by(index, unit) |>
  summarise(rec_year = year[which.max(value)], rec_val = max(value), .groups = "drop")
print(as.data.frame(allmax), row.names = FALSE)

write.csv(as.data.frame(comp), file.path(tab, "heat_composite_annual_z.csv"), row.names = FALSE)
write.csv(as.data.frame(z), file.path(tab, "china_annual_z_scores.csv"), row.names = FALSE)
cat("\nwrote heat_composite_annual_z.csv and china_annual_z_scores.csv\n")
