import type { CatalogSeries } from "../types/catalog";

export function getScanningSupport(series: CatalogSeries) {
  const total = Math.max(0, series.total_figures || series.catalogedFigures);
  const supported = series.can_scan && series.uniqueCodes > 0
    ? Math.min(total, Math.max(0, series.scannableFigures))
    : 0;
  const status = supported === 0 ? "pending" : supported === total ? "full" : "partial";
  const percentage = total === 0 ? 0 : status === "full" ? 100 : Math.min(99, Math.round(supported / total * 100));
  const itemLabel = series.Set === "42233" || series.Set === "42243"
    ? "vehicles"
    : series.Set === "71049" || series.Set === "71055" ? "cars" : "figures";

  return {
    total,
    supported,
    percentage,
    status,
    itemLabel,
    label: status === "full"
      ? "All collectibles have codes"
      : status === "partial" ? "Partial scanning support" : "Scanning support pending",
  } as const;
}
