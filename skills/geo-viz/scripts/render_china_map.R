#!/usr/bin/env Rscript
# geo-viz R engine: multi-format China thematic maps with shared config.

suppressPackageStartupMessages({
  library(terra)
  library(sf)
  library(ggplot2)
  library(jsonlite)
})
sf::sf_use_s2(FALSE)

`%||%` <- function(a, b) if (is.null(a) || length(a) == 0L) b else a
as_vec <- function(x) unlist(x, use.names = FALSE)

script_dir <- tryCatch({
  a <- commandArgs(FALSE)
  f <- sub("^--file=", "", a[grep("^--file=", a)])
  if (length(f)) dirname(normalizePath(f)) else getwd()
}, error = function(e) getwd())
CONFIG_PATH <- file.path(script_dir, "geoviz_config.json")
if (!file.exists(CONFIG_PATH)) stop("Shared config not found: ", CONFIG_PATH)
CONFIG <- jsonlite::fromJSON(CONFIG_PATH, simplifyVector = FALSE)
MAP <- CONFIG$map
DISP_TE <- as_vec(MAP$extent)
DISP_RES <- MAP$resolution
INSET_XLIM <- as_vec(MAP$inset$xlim)
INSET_YLIM <- as_vec(MAP$inset$ylim)
BORDER_COL <- MAP$border_color
CLASS_DEFS <- CONFIG$classes
DIVERGING <- as_vec(CONFIG$palettes$diverging)
PERCEPTUAL <- as_vec(CONFIG$palettes$families$perceptual)
FONT_FAMILY <- "sans"
OPAQUE <- FALSE

interpolate_stops <- function(stops, n = 256L) {
  rgb <- t(grDevices::col2rgb(stops)) / 255
  if (nrow(rgb) == 1L) return(grDevices::rgb(rgb[1,1], rgb[1,2], rgb[1,3], maxColorValue = 1))
  pos <- seq(0, 1, length.out = nrow(rgb))
  xs <- seq(0, 1, length.out = n)
  out <- matrix(0, n, 3)
  for (i in seq_len(n)) {
    j <- max(1L, min(findInterval(xs[i], pos, rightmost.closed = TRUE), nrow(rgb) - 1L))
    t <- (xs[i] - pos[j]) / (pos[j+1] - pos[j])
    out[i,] <- rgb[j,] * (1-t) + rgb[j+1,] * t
  }
  grDevices::rgb(out[,1], out[,2], out[,3], maxColorValue = 1)
}

resolve_palette <- function(name, reverse = FALSE, palette_file = NULL) {
  warnings <- character()
  if (!is.null(palette_file)) {
    data <- jsonlite::fromJSON(palette_file, simplifyVector = FALSE)
    lut <- if (!is.null(data$lut)) as_vec(data$lut) else interpolate_stops(as_vec(data$stops))
    source <- "custom"
  } else if (!is.null(CONFIG$palettes$lut[[name]])) {
    lut <- as_vec(CONFIG$palettes$lut[[name]])
    source <- "shared"
  } else {
    lut <- tryCatch(grDevices::hcl.colors(256L, name), error = function(e) NULL)
    if (is.null(lut)) stop("Unknown palette '", name, "'. Run --list-palettes.")
    source <- "native"
    warnings <- c(warnings, paste0("Native palette '", name, "' is engine-specific; parity not guaranteed."))
  }
  if (isTRUE(reverse)) lut <- rev(lut)
  list(colors = lut, source = source, warnings = warnings)
}

load_classes <- function(classes, classes_file) {
  if (!is.null(classes_file)) {
    if (grepl("\\.json$", classes_file, ignore.case = TRUE)) {
      cdef <- jsonlite::fromJSON(classes_file, simplifyVector = FALSE)
      cdef <- lapply(cdef, as_vec)
    } else {
      tab <- utils::read.csv(classes_file, stringsAsFactors = FALSE, fileEncoding = "UTF-8-BOM")
      cdef <- list(codes = as.integer(tab$code), labels = tab$label, colors = tab$color)
    }
  } else {
    if (is.null(CLASS_DEFS[[classes]])) stop("Unknown class set '", classes, "'.")
    cdef <- lapply(CLASS_DEFS[[classes]], as_vec)
  }
  if (length(unique(lengths(cdef))) != 1L) stop("Class codes/labels/colors must have equal length.")
  cdef
}

quant_rescaler <- function(n, limits = NULL, midpoint = NA_real_) {
  function(x, to = c(0, 1), from = range(x, na.rm = TRUE)) {
    if (!is.null(limits)) from <- limits
    if (!is.na(midpoint)) {
      half <- max(abs(from - midpoint))
      y <- (x - (midpoint - half)) / (2 * half)
    } else {
      y <- (x - from[1]) / (from[2] - from[1])
    }
    y <- pmin(pmax(y, 0), 1)
    idx <- pmin(floor(y * n), n - 1L)
    idx / (n - 1L)
  }
}

continuous_scale <- function(palette, legend_title, limits, midpoint, n) {
  ggplot2::scale_fill_gradientn(
    colours = palette, name = legend_title, limits = limits,
    values = seq(0, 1, length.out = n), 
    rescaler = quant_rescaler(n, limits, midpoint),
    oob = scales::oob_squish, na.value = "transparent")
}

load_vec <- function(path) {
  if (!file.exists(path)) return(NULL)
  v <- sf::st_read(path, quiet = TRUE)
  if (is.na(sf::st_crs(v)) || (sf::st_crs(v)$epsg %||% 0L) != 4326L) {
    v <- suppressWarnings(sf::st_transform(v, 4326))
  }
  sf::st_make_valid(v)
}

resolve_raster <- function(input, variable, subdataset, band, src_nodata, src_crs) {
  r <- if (!is.null(subdataset)) terra::rast(input, subds = subdataset)
       else if (!is.null(variable)) terra::rast(input, subds = variable)
       else terra::rast(input)
  if (!is.null(src_crs)) terra::crs(r) <- src_crs
  if (terra::crs(r) == "") stop("Input has no usable CRS. Pass --src-crs after verifying the data.")
  if (!is.na(band)) {
    if (band < 1L || band > terra::nlyr(r)) stop("--band out of range 1..", terra::nlyr(r))
    r <- r[[band]]
  }
  if (!is.na(src_nodata)) terra::NAflag(r) <- src_nodata
  r
}

prepare_raster <- function(r, china_vect, mode, extent, resolution, resampling) {
  method <- switch(resampling, nearest = "near", average = "average",
                   bilinear = "bilinear", cubic = "cubic", mode = "mode", "near")
  template <- terra::rast(ext = terra::ext(c(extent[1], extent[3], extent[2], extent[4])),
                          resolution = resolution, crs = "EPSG:4326")
  proj <- terra::project(r, template, method = method)
  masked <- terra::mask(proj, china_vect)
  df <- terra::as.data.frame(masked, xy = TRUE, na.rm = TRUE)
  names(df) <- c("x", "y", "value")
  df$x <- round(df$x, 6)
  df$y <- round(df$y, 6)
  list(df = df, meta = list(
    input_type = "raster", source_crs = terra::crs(r),
    source_shape = c(terra::nrow(r), terra::ncol(r)),
    source_resolution = terra::res(r), band_count = terra::nlyr(r),
    nodata = terra::NAflag(r), resampling = method,
    target_extent = extent, target_resolution = resolution,
    target_shape = c(terra::nrow(masked), terra::ncol(masked)),
    valid_cells = nrow(df), total_cells = terra::ncell(masked)))
}

read_vector <- function(path, layer) {
  v <- if (!is.null(layer)) sf::st_read(path, layer = layer, quiet = TRUE)
       else sf::st_read(path, quiet = TRUE)
  if (is.na(sf::st_crs(v))) stop("Vector layer has no CRS.")
  if ((sf::st_crs(v)$epsg %||% 0L) != 4326L) v <- sf::st_transform(v, 4326)
  sf::st_make_valid(v)
}

class_scale <- function(values, cdef, legend_title) {
  present <- cdef$codes[cdef$codes %in% as.integer(as.character(unique(values)))]
  if (!length(present)) stop("None of the defined class codes are present.")
  idx <- match(present, cdef$codes)
  cols <- cdef$colors[idx]; labs <- cdef$labels[idx]
  list(scale = ggplot2::scale_fill_manual(values = stats::setNames(cols, labs),
                                          name = legend_title, na.value = "transparent", drop = TRUE),
       present = present, labels = labs, colors = cols)
}

add_vector_layers <- function(p, gdf, attr, fill_scale, color_scale, has_fill) {
  gt <- as.character(sf::st_geometry_type(gdf))
  poly <- gdf[gt %in% c("POLYGON", "MULTIPOLYGON"), , drop = FALSE]
  line <- gdf[gt %in% c("LINESTRING", "MULTILINESTRING"), , drop = FALSE]
  point <- gdf[gt %in% c("POINT", "MULTIPOINT"), , drop = FALSE]
  if (nrow(poly)) p <- p + ggplot2::geom_sf(data = poly, ggplot2::aes(fill = .data[[attr]]),
                                            colour = BORDER_COL, linewidth = 0.22)
  if (nrow(line)) p <- p + ggplot2::geom_sf(data = line, ggplot2::aes(color = .data[[attr]]),
                                            linewidth = 0.4)
  if (nrow(point)) p <- p + ggplot2::geom_sf(data = point, ggplot2::aes(fill = .data[[attr]]),
                                             shape = 21, colour = BORDER_COL, size = 2)
  p <- p + fill_scale
  if (nrow(line)) p <- p + color_scale
  if (has_fill) p <- p + ggplot2::guides(color = "none") else p <- p + ggplot2::guides(fill = "none")
  p
}

build_map <- function(df, china_sf, dashline_sf, title, legend_title, discrete,
                      palette, limits, class_def, midpoint, opt) {
  bounds <- as.numeric(sf::st_bbox(china_sf))
  n <- length(palette)
  if (discrete) {
    cs <- class_scale(df$value, class_def, legend_title)
    df$value <- factor(df$value, levels = as.character(cs$present), labels = cs$labels)
    fill_scale <- cs$scale
    color_scale <- ggplot2::scale_color_manual(values = stats::setNames(cs$colors, cs$labels),
                                               name = legend_title, na.value = "transparent", drop = TRUE)
  } else {
    fill_scale <- continuous_scale(palette, legend_title, limits, midpoint, n)
    color_scale <- ggplot2::scale_color_gradientn(
      colours = palette, name = legend_title, limits = limits,
      values = seq(0, 1, length.out = n), 
      rescaler = quant_rescaler(n, limits, midpoint),
      oob = scales::oob_squish, na.value = "transparent")
  }
  main_theme <- ggplot2::theme_void(base_size = 11, base_family = FONT_FAMILY) +
    ggplot2::theme(
      plot.title = ggplot2::element_text(face = "bold", hjust = 0.5, size = 12,
                                         margin = ggplot2::margin(b = 3)),
      plot.tag = ggplot2::element_text(face = "bold", size = 14),
      plot.tag.position = "topleft",
      plot.background = ggplot2::element_rect(fill = if (OPAQUE) "white" else "transparent", colour = NA),
      panel.background = ggplot2::element_rect(fill = if (OPAQUE) "white" else "transparent", colour = NA),
      legend.background = ggplot2::element_rect(fill = if (OPAQUE) "white" else "transparent", colour = NA),
      legend.key = ggplot2::element_rect(fill = "transparent", colour = NA),
      legend.title = ggplot2::element_text(size = 12.5, colour = "#15212B", face = "bold"),
      legend.text = ggplot2::element_text(size = 11.5, colour = "#15212B"),
      plot.margin = ggplot2::margin(4, 4, 4, 4))
  if (isTRUE(opt$no_legend)) {
    main_theme <- main_theme + ggplot2::theme(legend.position = "none")
  } else if (identical(opt$colorbar, "horizontal") && !discrete) {
    main_theme <- main_theme + ggplot2::theme(
      legend.position = "bottom",
      legend.key.width = ggplot2::unit(1.4, "cm"),
      legend.key.height = ggplot2::unit(0.42, "cm"))
  } else {
    main_theme <- main_theme + ggplot2::theme(
      legend.position = "right",
      legend.key.width = ggplot2::unit(0.42, "cm"),
      legend.key.height = ggplot2::unit(1.4, "cm"))
  }
  p <- ggplot2::ggplot()
  if (!is.null(df)) {
    p <- p + ggplot2::geom_tile(data = df, ggplot2::aes(x = .data$x, y = .data$y, fill = .data$value)) + fill_scale
  }
  p <- p + ggplot2::geom_sf(data = china_sf, fill = NA, colour = BORDER_COL, linewidth = 0.22)
  if (!is.null(dashline_sf)) p <- p + ggplot2::geom_sf(data = dashline_sf, fill = NA, colour = BORDER_COL, linewidth = 0.30)
  p <- p + ggplot2::coord_sf(xlim = bounds[c(1,3)], ylim = bounds[c(2,4)], expand = FALSE, datum = NA) +
    ggplot2::labs(title = title, tag = opt$panel_letter %||% NULL) + main_theme
  if (identical(opt$colorbar, "horizontal") && !discrete && !isTRUE(opt$no_legend)) {
    p <- p + ggplot2::guides(fill = ggplot2::guide_colourbar(direction = "horizontal", title.position = "top"))
  }
  if (!is.null(opt$scale_bar) && isTRUE(opt$scale_bar)) {
    mean_lat <- mean(bounds[c(2,4)])
    width_km <- (bounds[3]-bounds[1]) * 111.32 * cos(mean_lat*pi/180)
    km <- c(100,200,500,1000,2000,5000)[which.min(abs(c(100,200,500,1000,2000,5000) - width_km/5))]
    deg <- km / (111.32 * cos(mean_lat*pi/180))
    x0 <- bounds[1] + (bounds[3]-bounds[1])*0.06; y0 <- bounds[2] + (bounds[4]-bounds[2])*0.06
    p <- p + ggplot2::annotate("segment", x=x0, xend=x0+deg, y=y0, yend=y0, colour="#15212B", linewidth=1.2) +
      ggplot2::annotate("text", x=x0+deg/2, y=y0+(bounds[4]-bounds[2])*0.02, label=paste0(km," km"), size=3, colour="#15212B")
  }
  if (!is.null(opt$north_arrow) && isTRUE(opt$north_arrow)) {
    x <- bounds[1] + (bounds[3]-bounds[1])*0.06; y <- bounds[4] - (bounds[4]-bounds[2])*0.08
    p <- p + ggplot2::annotate("text", x=x, y=y, label="N", fontface="bold", size=4, colour="#15212B") +
      ggplot2::annotate("segment", x=x, xend=x, y=y-(bounds[4]-bounds[2])*0.05, yend=y-(bounds[4]-bounds[2])*0.01,
                        arrow=grid::arrow(length=grid::unit(0.15,"cm")), colour="#15212B")
  }
  # inset
  sub <- df[!is.null(df) & df$x >= INSET_XLIM[1] & df$x <= INSET_XLIM[2] &
              df$y >= INSET_YLIM[1] & df$y <= INSET_YLIM[2], , drop = FALSE]
  inset <- ggplot2::ggplot() + ggplot2::geom_sf(data = china_sf, fill = "#F5F6F7", colour = NA)
  if (!is.null(df) && nrow(sub)) inset <- inset + ggplot2::geom_tile(data=sub, ggplot2::aes(x=.data$x,y=.data$y,fill=.data$value)) + fill_scale
  inset <- inset + ggplot2::geom_sf(data=china_sf, fill=NA, colour=BORDER_COL, linewidth=0.18)
  if (!is.null(dashline_sf)) inset <- inset + ggplot2::geom_sf(data=dashline_sf, fill=NA, colour=BORDER_COL, linewidth=0.25)
  inset <- inset + ggplot2::coord_sf(xlim=INSET_XLIM, ylim=INSET_YLIM, expand=FALSE, datum=NA) +
    ggplot2::theme_void(base_family=FONT_FAMILY) +
    ggplot2::theme(legend.position="none",
                   plot.background=ggplot2::element_rect(fill=if(OPAQUE) "white" else "transparent", colour=NA),
                   panel.background=ggplot2::element_rect(fill=if(OPAQUE) "white" else "transparent", colour=NA),
                   panel.border=ggplot2::element_rect(fill=NA, colour=BORDER_COL, linewidth=0.4),
                   plot.margin=ggplot2::margin(0,0,0,0))
  xr <- bounds[3]-bounds[1]; yr <- bounds[4]-bounds[2]
  ins_w <- xr*0.16; ins_h <- yr*0.30
  xmax <- bounds[3]-xr*0.012; xmin <- xmax-ins_w
  ymin <- bounds[2]+yr*0.012; ymax <- ymin+ins_h
  p + ggplot2::annotation_custom(grob=ggplot2::ggplotGrob(inset), xmin=xmin, xmax=xmax, ymin=ymin, ymax=ymax)
}

build_vector_map <- function(gdf, china_sf, dashline_sf, attr, title, legend_title,
                             discrete, palette, limits, class_def, midpoint, opt) {
  bounds <- as.numeric(sf::st_bbox(china_sf))
  if (is.null(attr) || !(attr %in% names(gdf))) {
    p <- ggplot2::ggplot() +
      ggplot2::geom_sf(data = gdf, fill = "#9ECAE1", colour = BORDER_COL, linewidth = 0.22) +
      ggplot2::geom_sf(data = china_sf, fill = NA, colour = BORDER_COL, linewidth = 0.22)
    if (!is.null(dashline_sf)) p <- p + ggplot2::geom_sf(data = dashline_sf, fill = NA, colour = BORDER_COL, linewidth = 0.30)
    p <- p + ggplot2::coord_sf(xlim = bounds[c(1,3)], ylim = bounds[c(2,4)], expand = FALSE, datum = NA) +
      ggplot2::labs(title = title, tag = opt$panel_letter %||% NULL) +
      ggplot2::theme_void(base_family = FONT_FAMILY) +
      ggplot2::theme(plot.title = ggplot2::element_text(face = "bold", hjust = 0.5, size = 12),
                     legend.position = "none",
                     plot.background = ggplot2::element_rect(fill = if (OPAQUE) "white" else "transparent", colour = NA),
                     panel.background = ggplot2::element_rect(fill = if (OPAQUE) "white" else "transparent", colour = NA))
    clip_box <- sf::st_as_sfc(sf::st_bbox(c(xmin=INSET_XLIM[1], ymin=INSET_YLIM[1], xmax=INSET_XLIM[2], ymax=INSET_YLIM[2]), crs=4326))
    sub <- suppressWarnings(sf::st_intersection(gdf, clip_box))
    inset <- ggplot2::ggplot() + ggplot2::geom_sf(data=china_sf, fill="#F5F6F7", colour=NA)
    if (nrow(sub)) inset <- inset + ggplot2::geom_sf(data=sub, fill="#9ECAE1", colour=BORDER_COL, linewidth=0.18)
    inset <- inset + ggplot2::geom_sf(data=china_sf, fill=NA, colour=BORDER_COL, linewidth=0.18)
    if (!is.null(dashline_sf)) inset <- inset + ggplot2::geom_sf(data=dashline_sf, fill=NA, colour=BORDER_COL, linewidth=0.25)
    inset <- inset + ggplot2::coord_sf(xlim=INSET_XLIM, ylim=INSET_YLIM, expand=FALSE, datum=NA) +
      ggplot2::theme_void(base_family=FONT_FAMILY) +
      ggplot2::theme(legend.position="none", panel.border=ggplot2::element_rect(fill=NA, colour=BORDER_COL, linewidth=0.4),
                     plot.background=ggplot2::element_rect(fill=if(OPAQUE) "white" else "transparent", colour=NA),
                     panel.background=ggplot2::element_rect(fill=if(OPAQUE) "white" else "transparent", colour=NA),
                     plot.margin=ggplot2::margin(0,0,0,0))
    xr <- bounds[3]-bounds[1]; yr <- bounds[4]-bounds[2]
    ins_w <- xr*0.16; ins_h <- yr*0.30
    xmax <- bounds[3]-xr*0.012; xmin <- xmax-ins_w
    ymin <- bounds[2]+yr*0.012; ymax <- ymin+ins_h
    return(p + ggplot2::annotation_custom(grob=ggplot2::ggplotGrob(inset), xmin=xmin, xmax=xmax, ymin=ymin, ymax=ymax))
  }
  n <- length(palette)
  gt <- as.character(sf::st_geometry_type(gdf))
  has_fill <- any(gt %in% c("POLYGON","MULTIPOLYGON","POINT","MULTIPOINT"))
  if (discrete) {
    if (is.numeric(gdf[[attr]])) {
      cs <- class_scale(gdf[[attr]], class_def, legend_title)
      gdf[[attr]] <- factor(gdf[[attr]], levels=as.character(cs$present), labels=cs$labels)
      fill_scale <- cs$scale
      color_scale <- ggplot2::scale_color_manual(values=stats::setNames(cs$colors, cs$labels), name=legend_title, na.value="transparent", drop=TRUE)
    } else {
      labs <- class_def$labels
      present <- sort(unique(gdf[[attr]])[unique(gdf[[attr]]) %in% labs])
      if (!length(present)) stop("No vector attribute values match class labels.")
      idx <- match(present, labs); cols <- class_def$colors[idx]
      gdf[[attr]] <- factor(gdf[[attr]], levels=present)
      fill_scale <- ggplot2::scale_fill_manual(values=stats::setNames(cols, present), name=legend_title, na.value="transparent", drop=TRUE)
      color_scale <- ggplot2::scale_color_manual(values=stats::setNames(cols, present), name=legend_title, na.value="transparent", drop=TRUE)
    }
  } else {
    fill_scale <- continuous_scale(palette, legend_title, limits, midpoint, n)
    color_scale <- ggplot2::scale_color_gradientn(colours=palette, name=legend_title, limits=limits,
      values=seq(0,1,length.out=n),  rescaler=quant_rescaler(n, limits, midpoint),
      oob=scales::oob_squish, na.value="transparent")
  }
  p <- ggplot2::ggplot()
  p <- add_vector_layers(p, gdf, attr, fill_scale, color_scale, has_fill)
  p <- p + ggplot2::geom_sf(data=china_sf, fill=NA, colour=BORDER_COL, linewidth=0.22)
  if (!is.null(dashline_sf)) p <- p + ggplot2::geom_sf(data=dashline_sf, fill=NA, colour=BORDER_COL, linewidth=0.30)
  main_theme <- ggplot2::theme_void(base_size=11, base_family=FONT_FAMILY) +
    ggplot2::theme(plot.title=ggplot2::element_text(face="bold", hjust=0.5, size=12),
                   plot.tag=ggplot2::element_text(face="bold", size=14), plot.tag.position="topleft",
                   plot.background=ggplot2::element_rect(fill=if(OPAQUE) "white" else "transparent", colour=NA),
                   panel.background=ggplot2::element_rect(fill=if(OPAQUE) "white" else "transparent", colour=NA),
                   legend.background=ggplot2::element_rect(fill=if(OPAQUE) "white" else "transparent", colour=NA),
                   legend.title=ggplot2::element_text(size=12.5, colour="#15212B", face="bold"),
                   legend.text=ggplot2::element_text(size=11.5, colour="#15212B"),
                   plot.margin=ggplot2::margin(4,4,4,4))
  if (isTRUE(opt$no_legend)) main_theme <- main_theme + ggplot2::theme(legend.position="none")
  else if (identical(opt$colorbar,"horizontal") && !discrete) {
    main_theme <- main_theme + ggplot2::theme(legend.position="bottom", legend.key.width=ggplot2::unit(1.4,"cm"), legend.key.height=ggplot2::unit(0.42,"cm"))
  } else main_theme <- main_theme + ggplot2::theme(legend.position="right", legend.key.width=ggplot2::unit(0.42,"cm"), legend.key.height=ggplot2::unit(1.4,"cm"))
  p <- p + ggplot2::coord_sf(xlim=bounds[c(1,3)], ylim=bounds[c(2,4)], expand=FALSE, datum=NA) +
    ggplot2::labs(title=title, tag=opt$panel_letter %||% NULL) + main_theme
  if (isTRUE(opt$scale_bar)) {
    mean_lat <- mean(bounds[c(2,4)])
    width_km <- (bounds[3]-bounds[1]) * 111.32 * cos(mean_lat*pi/180)
    km <- c(100,200,500,1000,2000,5000)[which.min(abs(c(100,200,500,1000,2000,5000) - width_km/5))]
    deg <- km / (111.32 * cos(mean_lat*pi/180))
    x0 <- bounds[1] + (bounds[3]-bounds[1])*0.06; y0 <- bounds[2] + (bounds[4]-bounds[2])*0.06
    p <- p + ggplot2::annotate("segment", x=x0, xend=x0+deg, y=y0, yend=y0, colour="#15212B", linewidth=1.2) +
      ggplot2::annotate("text", x=x0+deg/2, y=y0+(bounds[4]-bounds[2])*0.02, label=paste0(km," km"), size=3, colour="#15212B")
  }
  if (isTRUE(opt$north_arrow)) {
    x <- bounds[1] + (bounds[3]-bounds[1])*0.06; y <- bounds[4] - (bounds[4]-bounds[2])*0.08
    p <- p + ggplot2::annotate("text", x=x, y=y, label="N", fontface="bold", size=4, colour="#15212B") +
      ggplot2::annotate("segment", x=x, xend=x, y=y-(bounds[4]-bounds[2])*0.05, yend=y-(bounds[4]-bounds[2])*0.01,
                        arrow=grid::arrow(length=grid::unit(0.15,"cm")), colour="#15212B")
  }
  # inset
  clip_box <- sf::st_as_sfc(sf::st_bbox(c(xmin=INSET_XLIM[1], ymin=INSET_YLIM[1], xmax=INSET_XLIM[2], ymax=INSET_YLIM[2]), crs=4326))
  sub <- suppressWarnings(sf::st_intersection(gdf, clip_box))
  inset <- ggplot2::ggplot() + ggplot2::geom_sf(data=china_sf, fill="#F5F6F7", colour=NA)
  if (nrow(sub)) inset <- add_vector_layers(inset, sub, attr, fill_scale, color_scale, has_fill)
  inset <- inset + ggplot2::geom_sf(data=china_sf, fill=NA, colour=BORDER_COL, linewidth=0.18)
  if (!is.null(dashline_sf)) inset <- inset + ggplot2::geom_sf(data=dashline_sf, fill=NA, colour=BORDER_COL, linewidth=0.25)
  inset <- inset + ggplot2::coord_sf(xlim=INSET_XLIM, ylim=INSET_YLIM, expand=FALSE, datum=NA) +
    ggplot2::theme_void(base_family=FONT_FAMILY) +
    ggplot2::theme(legend.position="none", panel.border=ggplot2::element_rect(fill=NA, colour=BORDER_COL, linewidth=0.4),
                   plot.background=ggplot2::element_rect(fill=if(OPAQUE) "white" else "transparent", colour=NA),
                   panel.background=ggplot2::element_rect(fill=if(OPAQUE) "white" else "transparent", colour=NA),
                   plot.margin=ggplot2::margin(0,0,0,0))
  xr <- bounds[3]-bounds[1]; yr <- bounds[4]-bounds[2]
  ins_w <- xr*0.16; ins_h <- yr*0.30
  xmax <- bounds[3]-xr*0.012; xmin <- xmax-ins_w
  ymin <- bounds[2]+yr*0.012; ymax <- ymin+ins_h
  p + ggplot2::annotation_custom(grob=ggplot2::ggplotGrob(inset), xmin=xmin, xmax=xmax, ymin=ymin, ymax=ymax)
}

print_palettes <- function() {
  fam <- CONFIG$palettes$families
  cat("Shared palettes (identical LUT in Python and R):\n")
  for (k in c("sequential","diverging","perceptual","semantic")) cat("  ", k, ": ", paste(as_vec(fam[[k]]), collapse=", "), "\n", sep="")
  cat("Diverging palettes pair with --midpoint. Add --reverse to flip.\n")
}

doctor <- function() {
  ok <- TRUE
  cat("geo-viz R doctor\n")
  for (p in c("terra","sf","ggplot2","scales","jsonlite")) {
    has <- requireNamespace(p, quietly=TRUE); cat("  ", p, ": ", if (has) "OK" else "MISSING", "\n", sep=""); ok <- ok && has
  }
  cat("  config: ", CONFIG_PATH, " ", if (file.exists(CONFIG_PATH)) "OK" else "MISSING", "\n", sep="")
  assets <- file.path(script_dir, "..", "assets", "china")
  for (n in c("china.shp","dashline.shp")) { has <- file.exists(file.path(assets,n)); cat("  ", n, ": ", if (has) "OK" else "MISSING", "\n", sep=""); ok <- ok && has }
  cat("RESULT:", if (ok) "PASS" else "FAIL", "\n")
  invisible(ok)
}

parse_args <- function(args) {
  opt <- list(input=NULL, output=NULL, title="", title_file=NULL, legend="", palette="viridis",
              palette_file=NULL, mode="continuous", classes="clcd", classes_file=NULL,
              band=NA_integer_, variable=NULL, subdataset=NULL, layer=NULL, attribute=NULL,
              limits=NULL, clamp=FALSE, reverse=FALSE, midpoint=NA_real_,
              list_palettes=FALSE, src_nodata=NA_real_, src_crs=NULL,
              target_res=NA_real_, extent=NULL, resampling=NULL, assets=NULL,
              opaque=FALSE, cjk=FALSE, font=NULL, legend_file=NULL,
              panel_letter=NULL, colorbar="vertical", no_legend=FALSE,
              scale_bar=FALSE, north_arrow=FALSE, manifest=NULL, no_manifest=FALSE,
              inspect=FALSE, doctor=FALSE, width=7, height=6.2, dpi=600)
  bool_flags <- c("clamp","reverse","list_palettes","opaque","cjk","no_legend","scale_bar","north_arrow","no_manifest","inspect","doctor")
  value_flags <- c("input","output","title","title_file","legend","palette","palette_file","mode","classes","classes_file","band","variable","subdataset","layer","attribute","src_nodata","src_crs","target_res","resampling","assets","font","legend_file","panel_letter","colorbar","manifest","midpoint","width","height","dpi")
  i <- 1L
  while (i <= length(args)) {
    a <- args[[i]]
    if (!startsWith(a, "--")) stop("Unexpected argument: ", a)
    key <- gsub("-", "_", sub("^--", "", a))
    if (key %in% bool_flags) { opt[[key]] <- TRUE; i <- i+1L; next }
    if (key == "limits") { opt$limits <- as.numeric(c(args[[i+1L]], args[[i+2L]])); i <- i+3L; next }
    if (key == "extent") { opt$extent <- as.numeric(args[(i+1L):(i+4L)]); i <- i+5L; next }
    if (!(key %in% value_flags)) stop("Unknown flag: ", a)
    if (i+1L > length(args)) stop("Missing value for ", a)
    val <- args[[i+1L]]
    if (key == "band") val <- as.integer(val)
    if (key %in% c("src_nodata","midpoint","width","height","dpi","target_res")) val <- as.numeric(val)
    opt[[key]] <- val
    i <- i+2L
  }
  opt
}

inspect_input <- function(input, variable, subdataset, layer) {
  info <- list(path=input)
  r <- tryCatch(resolve_raster(input, variable, subdataset, NA_integer_, NA_real_, NULL), error=function(e) NULL)
  if (!is.null(r)) {
    info$input_type <- "raster"
    info$driver <- terra::sources(r)
    info$crs <- terra::crs(r)
    info$shape <- c(terra::nrow(r), terra::ncol(r))
    info$band_count <- terra::nlyr(r)
    info$nodata <- terra::NAflag(r)
    info$bounds <- as.numeric(terra::ext(r))[c(1,3,2,4)]
    info$variables <- unique(terra::varnames(r))
    return(info)
  }
  v <- read_vector(input, layer)
  info$input_type <- "vector"
  info$crs <- sf::st_crs(v)$input
  info$features <- nrow(v)
  info$geometry_types <- unique(as.character(sf::st_geometry_type(v)))
  info$columns <- names(v)
  info$bounds <- as.numeric(sf::st_bbox(v))
  info
}

main <- function() {
  opt <- parse_args(commandArgs(trailingOnly=TRUE))
  if (isTRUE(opt$doctor)) { ok <- doctor(); quit(status = if (ok) 0L else 1L) }
  if (!is.null(opt$legend_file)) {
    if (!file.exists(opt$legend_file)) stop("--legend-file not found: ", opt$legend_file)
    opt$legend <- paste(readLines(opt$legend_file, encoding="UTF-8", warn=FALSE), collapse="\n")
  }
  if (!is.null(opt$title_file)) {
    if (!file.exists(opt$title_file)) stop("--title-file not found: ", opt$title_file)
    opt$title <- paste(readLines(opt$title_file, encoding="UTF-8", warn=FALSE), collapse="\n")
  }
  if (isTRUE(opt$list_palettes)) { print_palettes(); return(invisible()) }
  if (isTRUE(opt$cjk)) {
    candidates <- c("C:/Windows/Fonts/msyh.ttc","C:/Windows/Fonts/simsun.ttc",
                    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
                    "/System/Library/Fonts/PingFang.ttc")
    font_path <- if (!is.null(opt$font) && file.exists(opt$font)) opt$font else candidates[file.exists(candidates)][1]
    if (!is.na(font_path) && !is.null(font_path)) {
      suppressPackageStartupMessages({ library(showtext); library(sysfonts) })
      sysfonts::font_add("geo_cjk", regular=font_path)
      showtext::showtext_opts(dpi=opt$dpi); showtext::showtext_auto()
      FONT_FAMILY <<- "geo_cjk"
    } else warning("No CJK font found; falling back to sans.")
  } else if (!is.null(opt$font)) {
    FONT_FAMILY <<- opt$font
  }
  OPAQUE <<- isTRUE(opt$opaque)
  if (isTRUE(opt$inspect)) {
    if (is.null(opt$input)) stop("--inspect requires --input.")
    cat(jsonlite::toJSON(inspect_input(opt$input, opt$variable, opt$subdataset, opt$layer), auto_unbox=TRUE, pretty=TRUE), "\n")
    return(invisible())
  }
  if (is.null(opt$input) || is.null(opt$output)) stop("--input and --output are required.")
  if (!file.exists(opt$input)) stop("Input not found: ", opt$input)
  extent <- if (!is.null(opt$extent)) opt$extent else DISP_TE
  if (!(extent[1] < extent[3] && extent[2] < extent[4])) stop("--extent must have MIN < MAX.")
  resolution <- if (!is.na(opt$target_res)) opt$target_res else DISP_RES
  if (resolution <= 0) stop("--target-res must be positive.")
  resampling <- opt$resampling %||% (if (identical(opt$mode,"class")) "nearest" else "average")
  if (identical(opt$mode,"class") && !(resampling %in% c("nearest","mode"))) stop("Class mode requires nearest or mode resampling.")
  if (!is.null(opt$limits) && !(all(is.finite(opt$limits)) && opt$limits[1] < opt$limits[2])) stop("--limits must be finite and MIN < MAX.")

  assets <- opt$assets %||% file.path(script_dir, "..", "assets", "china")
  china_sf <- load_vec(file.path(assets, "china.shp"))
  if (is.null(china_sf)) stop("china.shp not found under: ", assets)
  dashline_sf <- load_vec(file.path(assets, "dashline.shp"))
  if (is.null(dashline_sf)) warning("dashline.shp missing; South China Sea line omitted.")
  china_vect <- terra::vect(china_sf)

  pal <- resolve_palette(opt$palette, isTRUE(opt$reverse), opt$palette_file)
  warnings <- pal$warnings
  manifest <- list(skill="geo-viz", config_version=CONFIG$version, engine="R",
                   timestamp=format(Sys.time(), "%Y-%m-%dT%H:%M:%S%z"),
                   input=list(path=normalizePath(opt$input)),
                   processing=list(target_crs="EPSG:4326", mask="china"),
                   scale=list(mode=opt$mode, palette=opt$palette, palette_source=pal$source,
                              reverse=isTRUE(opt$reverse), clamp=isTRUE(opt$clamp), midpoint=opt$midpoint),
                   output=list(width=opt$width, height=opt$height, dpi=opt$dpi, transparent=!OPAQUE),
                   warnings=warnings)

  r <- tryCatch(resolve_raster(opt$input, opt$variable, opt$subdataset, opt$band, opt$src_nodata, opt$src_crs), error=function(e) NULL)
  if (!is.null(r)) {
    prep <- prepare_raster(r, china_vect, opt$mode, extent, resolution, resampling)
    df <- prep$df
    if (!nrow(df)) stop("No valid data inside China after masking.")
    manifest$input <- c(manifest$input, prep$meta)
    discrete <- identical(opt$mode, "class")
    lim <- opt$limits
    if (!discrete && isTRUE(opt$clamp) && is.null(lim)) {
      lim <- as.numeric(stats::quantile(df$value, c(0.02,0.98), na.rm=TRUE))
      if (!all(is.finite(lim)) || diff(lim)==0) lim <- range(df$value, na.rm=TRUE)
    }
    if (!discrete && is.null(lim)) lim <- range(df$value, na.rm=TRUE)
    if (!discrete && diff(lim)==0) { lim <- lim + c(-0.5,0.5); warnings <- c(warnings,"Constant data range expanded by +/-0.5.") }
    if (!discrete && !is.na(opt$midpoint)) { half <- max(abs(lim - opt$midpoint)); lim <- c(opt$midpoint-half, opt$midpoint+half) }
    class_def <- if (discrete) load_classes(opt$classes, opt$classes_file) else NULL
    if (discrete) manifest$scale$classes <- opt$classes_file %||% opt$classes else manifest$scale$limits <- lim
    p <- build_map(df, china_sf, dashline_sf, opt$title, opt$legend, discrete, pal$colors, lim, class_def, opt$midpoint, opt)
  } else {
    gdf <- read_vector(opt$input, opt$layer)
    gdf <- suppressWarnings(sf::st_intersection(gdf, sf::st_union(china_sf)))
    if (!nrow(gdf)) stop("No vector features inside China after clipping.")
    attr <- opt$attribute
    if (!is.null(attr) && !(attr %in% names(gdf))) stop("--attribute not found: ", attr)
    manifest$input <- c(manifest$input, list(input_type="vector", crs=sf::st_crs(gdf)$input,
                                             features=nrow(gdf), geometry_types=unique(as.character(sf::st_geometry_type(gdf))), attribute=attr))
    discrete <- identical(opt$mode,"class")
    lim <- opt$limits
    class_def <- NULL
    if (discrete) {
      if (is.null(attr)) stop("Vector class mode requires --attribute.")
      class_def <- load_classes(opt$classes, opt$classes_file)
      manifest$scale$classes <- opt$classes_file %||% opt$classes
    } else if (!is.null(attr)) {
      vals <- gdf[[attr]]
      if (!is.numeric(vals)) stop("Continuous vector mode requires a numeric --attribute.")
      if (isTRUE(opt$clamp) && is.null(lim)) {
        lim <- as.numeric(stats::quantile(vals, c(0.02,0.98), na.rm=TRUE))
        if (!all(is.finite(lim)) || diff(lim)==0) lim <- range(vals, na.rm=TRUE)
      }
      if (is.null(lim)) lim <- range(vals, na.rm=TRUE)
      if (diff(lim)==0) { lim <- lim + c(-0.5,0.5); warnings <- c(warnings,"Constant data range expanded by +/-0.5.") }
      if (!is.na(opt$midpoint)) { half <- max(abs(lim - opt$midpoint)); lim <- c(opt$midpoint-half, opt$midpoint+half) }
      manifest$scale$limits <- lim
    } else {
      warnings <- c(warnings, "Vector layer drawn without --attribute; no thematic scale applied.")
      pal$colors <- "#9ECAE1"
    }
    p <- build_vector_map(gdf, china_sf, dashline_sf, attr, opt$title, opt$legend,
                          discrete, pal$colors, lim, class_def, opt$midpoint, opt)
  }

  outdir <- dirname(normalizePath(opt$output, mustWork=FALSE))
  dir.create(outdir, recursive=TRUE, showWarnings=FALSE)
  png_path <- paste0(opt$output, ".png"); pdf_path <- paste0(opt$output, ".pdf")
  ggplot2::ggsave(png_path, p, width=opt$width, height=opt$height, dpi=opt$dpi,
                  bg=if (OPAQUE) "white" else "transparent", limitsize=FALSE)
  ggplot2::ggsave(pdf_path, p, width=opt$width, height=opt$height, device=grDevices::cairo_pdf,
                  bg=if (OPAQUE) "white" else "transparent", limitsize=FALSE)
  manifest$output <- c(manifest$output, list(png=png_path, pdf=pdf_path))
  manifest$warnings <- warnings
  if (!isTRUE(opt$no_manifest)) {
    mpath <- opt$manifest %||% paste0(opt$output, ".manifest.json")
    jsonlite::write_json(manifest, mpath, auto_unbox=TRUE, pretty=TRUE)
    message("  wrote: ", basename(png_path), " / ", basename(pdf_path), " / ", basename(mpath))
  } else message("  wrote: ", basename(png_path), " / ", basename(pdf_path))
  for (w in warnings) warning(w, call.=FALSE)
  invisible()
}

main()