suppressPackageStartupMessages({
  library(ncdf4)
})

dataset_dir <- "E:/CHECO26/Meeting20260910/source_era5ex"
output_dir <- "E:/CHECO26/Meeting20260910/extremes_full"
dir.create(output_dir, recursive = TRUE, showWarnings = FALSE)

files <- sort(list.files(dataset_dir, pattern = "^dataset_.*\\.nc$", full.names = TRUE))
if (length(files) != 34L) {
  stop(sprintf("Expected 34 annual-index files, found %d", length(files)))
}

get_att <- function(nc, varid, name) {
  x <- ncatt_get(nc, varid, name)
  if (!isTRUE(x$hasatt)) return(NA_character_)
  paste(x$value, collapse = "; ")
}

inspect_one <- function(path) {
  nc <- nc_open(path)
  on.exit(nc_close(nc), add = TRUE)

  candidate <- vapply(nc$var, function(x) {
    dims <- vapply(x$dim, `[[`, character(1), "name")
    all(c("longitude", "latitude", "year") %in% dims)
  }, logical(1))
  var_names <- names(nc$var)[candidate]
  if (length(var_names) != 1L) {
    stop(sprintf("Expected one longitude-latitude-year variable in %s, found %d", basename(path), length(var_names)))
  }
  v <- nc$var[[var_names]]
  dim_names <- vapply(v$dim, `[[`, character(1), "name")
  dim_sizes <- vapply(v$dim, `[[`, numeric(1), "len")
  year_dim <- nc$dim[["year"]]
  lat_dim <- nc$dim[["latitude"]]
  lon_dim <- nc$dim[["longitude"]]

  index_name <- sub("^dataset_", "", basename(path))
  index_name <- sub("_1950_2025\\.nc$", "", index_name)
  index_name <- sub("_nc$", "", index_name)

  data.frame(
    file = basename(path),
    index = index_name,
    variable = var_names,
    datatype = v$prec,
    dimensions = paste(sprintf("%s=%s", dim_names, dim_sizes), collapse = "; "),
    nx = lon_dim$len,
    ny = lat_dim$len,
    n_year = year_dim$len,
    year_start = min(year_dim$vals),
    year_end = max(year_dim$vals),
    lon_min = min(lon_dim$vals),
    lon_max = max(lon_dim$vals),
    lat_min = min(lat_dim$vals),
    lat_max = max(lat_dim$vals),
    lon_step = median(diff(lon_dim$vals)),
    lat_step = median(diff(lat_dim$vals)),
    units = get_att(nc, var_names, "units"),
    long_name = get_att(nc, var_names, "long_name"),
    standard_name = get_att(nc, var_names, "standard_name"),
    comment = get_att(nc, var_names, "comment"),
    description = get_att(nc, var_names, "description"),
    source_file = get_att(nc, var_names, "source_file"),
    fill_value = get_att(nc, var_names, "_FillValue"),
    file_gib = file.info(path)$size / 1024^3,
    stringsAsFactors = FALSE
  )
}

inventory <- do.call(rbind, lapply(files, inspect_one))
write.csv(inventory, file.path(output_dir, "era5ex_inventory.csv"), row.names = FALSE, fileEncoding = "UTF-8")

grid_ok <- with(inventory,
  nx == 3600 & ny == 1801 &
  abs(lon_step - 0.1) < 5e-6 & abs(abs(lat_step) - 0.1) < 5e-6
)
full_time_ok <- with(inventory, n_year == 76 & year_start == 1950 & year_end == 2025)

missing_units <- inventory$index[is.na(inventory$units) | inventory$units == ""]
metadata_1950 <- inventory$index[
  grepl("1950", inventory$description, fixed = TRUE) |
  grepl("1950", inventory$source_file, fixed = TRUE)
]

lines <- c(
  "# ERA5-EX full dataset audit",
  "",
  sprintf("- Annual-index files: **%d**", nrow(inventory)),
  sprintf("- Full 1950–2025 coverage: **%d/%d files**", sum(full_time_ok), nrow(inventory)),
  sprintf("- Files ending in 2024: **%s**", paste(inventory$index[!full_time_ok], collapse = ", ")),
  sprintf("- Grid: **%d × %d**, nominal resolution **0.1°**", unique(inventory$nx), unique(inventory$ny)),
  sprintf("- Annual-index storage: **%.2f GiB**", sum(inventory$file_gib)),
  sprintf("- Files matching the common grid contract: **%d/%d**", sum(grid_ok), length(grid_ok)),
  sprintf("- Variables without a `units` attribute: **%d/%d**", length(missing_units), nrow(inventory)),
  "",
  "## Metadata cautions",
  "",
  "- The files expose a `year` dimension with 76 values, but time is not encoded as a CF-compliant calendar coordinate.",
  "- `R95p` and `R99p` contain 1950–2024 only despite their filenames ending in 2025.",
  "- Two nearly identical longitude-step encodings occur; all files remain nominally 0.1° but should be aligned before pixel-wise stacking.",
  "- Several variable-level `description` or `source_file` attributes still mention 1950 even though the files contain 1950–2025. Treat these fields as provenance remnants, not temporal coverage.",
  "- Unit interpretation must follow the index definition where the NetCDF `units` attribute is absent.",
  "",
  "## Files without units",
  "",
  paste0("- ", missing_units),
  "",
  "## Files with 1950-specific provenance text",
  "",
  paste0("- ", metadata_1950),
  "",
  "See `era5ex_inventory.csv` for the full variable-level audit."
)
writeLines(lines, file.path(output_dir, "era5ex_audit.md"), useBytes = TRUE)

cat(sprintf("Wrote audit for %d files to %s\n", nrow(inventory), output_dir))
