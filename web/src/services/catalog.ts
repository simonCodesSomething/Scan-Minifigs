import { supabase } from "./supabase";

import type {
    CatalogMinifigure,
    CatalogSeries,
    Minifigure,
    MinifigureCode,
    Series,
} from "../types/catalog";

export async function fetchScannableCatalog(): Promise<CatalogSeries[]> {
  const [seriesResult, figuresResult, codesResult] = await Promise.all([
    supabase
      .from("series")
      .select("*")
      .eq("can_scan", true)
      .eq("status", "available"),

    supabase.from("minifigures").select("*"),

    supabase.from("minifigures_codes").select("*"),
  ]);

  if (seriesResult.error) throw seriesResult.error;
  if (figuresResult.error) throw figuresResult.error;
  if (codesResult.error) throw codesResult.error;

  const series = (seriesResult.data ?? []) as Series[];
  const figures = (figuresResult.data ?? []) as Minifigure[];
  const codes = (codesResult.data ?? []) as MinifigureCode[];

  const codesByFigure = new Map<string, Set<string>>();

  for (const entry of codes) {
    const code = entry.code?.trim();

    if (!entry.minifigure_id || !code) continue;

    if (!codesByFigure.has(entry.minifigure_id)) {
      codesByFigure.set(entry.minifigure_id, new Set());
    }

    codesByFigure.get(entry.minifigure_id)!.add(code);
  }

  const catalog: CatalogSeries[] = series
    .filter((item) => item.id && /^\d+$/.test(item.Set ?? ""))
    .map((item) => {
      const seriesCodes = new Set<string>();

      const seriesFigures: CatalogMinifigure[] = figures
        .filter((figure) => figure.seriesId === item.id)
        .map((figure) => {
          const figureCodes = codesByFigure.get(figure.id) ?? new Set<string>();

          figureCodes.forEach((code) => seriesCodes.add(code));

          return {
            ...figure,
            canScan: figureCodes.size > 0,
            codeCount: figureCodes.size,
          };
        });

      const scannableFigures = seriesFigures.filter(
        (figure) => figure.canScan,
      ).length;

      const totalFigures = item.total_figures || seriesFigures.length;

      return {
        ...item,
        figures: seriesFigures,
        catalogedFigures: seriesFigures.length,
        scannableFigures,
        uniqueCodes: seriesCodes.size,
        coveragePercentage:
          totalFigures > 0
            ? Math.min(100, Math.round((scannableFigures / totalFigures) * 100))
            : 0,
      };
    })
    .filter((item) => item.uniqueCodes > 0)
    .sort((a, b) => Number(b.Set) - Number(a.Set));

  return catalog;
}

export async function fetchSeriesBySetNumber(
  setNumber: string,
): Promise<CatalogSeries | null> {
  const catalog = await fetchScannableCatalog();

  return catalog.find((series) => series.Set === setNumber) ?? null;
}
