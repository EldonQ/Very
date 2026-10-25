d <- read.csv("E:/CHECO26/Meeting20260910/extremes_full/china_annual_z_scores.csv",
              stringsAsFactors = FALSE)
focus <- c("dry_hot","TXx","TX90p","TN90p","WSDI","TR","SU","wet_hot",
           "warmday_night","warm_heavyrain","RX1day","R95p","PRCPTOT","CDD","TXn","FD")
cat("=== top 5 years per index (China weighted mean) ===\n")
for (ix in focus) {
  s <- d[d$index == ix, ]
  s <- s[order(-s$value), ][1:5, ]
  cat(sprintf("%-16s %-6s %s\n", ix, s$unit[1],
              paste(sprintf("%d=%.2f", s$year, s$value), collapse = "  ")))
}
cat("\n=== bottom 3 years per index ===\n")
for (ix in focus) {
  s <- d[d$index == ix, ]
  s <- s[order(s$value), ][1:3, ]
  cat(sprintf("%-16s %-6s %s\n", ix, s$unit[1],
              paste(sprintf("%d=%.2f", s$year, s$value), collapse = "  ")))
}
cat("\n=== 2015-2025 wide table ===\n")
sel <- c("dry_hot","TXx","WSDI","TR","wet_hot","warmday_night","RX1day","SU")
s <- d[d$index %in% sel & d$year >= 2015, c("year","index","value")]
w <- reshape(s, idvar = "year", timevar = "index", direction = "wide")
names(w) <- sub("^value\\.", "", names(w))
w <- w[order(w$year), c("year", sel)]
print(round(w, 2), row.names = FALSE)
cat("\n=== 1976 / 1992 / 2008 / 2024 wide table ===\n")
s2 <- d[d$index %in% sel & d$year %in% c(1976,1992,2008,2024), c("year","index","value")]
w2 <- reshape(s2, idvar = "year", timevar = "index", direction = "wide")
names(w2) <- sub("^value\\.", "", names(w2))
print(round(w2[order(w2$year), c("year", sel)], 2), row.names = FALSE)
cat("\n=== RX1day top years ===\n")
r <- d[d$index == "RX1day", ]
print(round(r[order(-r$value), c("year","value","z")][1:8, ], 2), row.names = FALSE)
