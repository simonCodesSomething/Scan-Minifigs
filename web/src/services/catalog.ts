import { supabase } from "./supabase";

import type {
    CatalogMinifigure,
    CatalogSeries,
    Minifigure,
    MinifigureCode,
    Series,
} from "../types/catalog";

// Database query configuration

const PAGE_SIZE = 500;
const FILTER_BATCH_SIZE = 50;

// Explicit column selection

const SERIES_COLUMNS = [
  "series_id",
  "id",
  "name",
  "Set",
  "release_year",
  "release_order",
  "total_figures",
  "imageURL",
  "group_image_url",
  "accent_color",
  "can_scan",
  "status",
].join(",");

const FIGURE_COLUMNS = ["id", "seriesId", "name", "image", "Set"].join(",");

const CODE_COLUMNS = ["id", "minifigure_id", "code", "region"].join(",");

// Paginated query response

type PageResult = {
  data: unknown[] | null;
  error: unknown;
};

// Retrieve all matching rows, regardless of
// the default Supabase response row limit.

async function fetchAllPages<T>(
  query: (from: number, to: number) => PromiseLike<PageResult>,
): Promise<T[]> {
  const rows: T[] = [];

  let offset = 0;

  while (true) {
    const { data, error } = await query(offset, offset + PAGE_SIZE - 1);

    if (error) {
      throw error;
    }

    const page = (data ?? []) as T[];

    if (page.length === 0) {
      break;
    }

    rows.push(...page);

    if (page.length < PAGE_SIZE) {
      break;
    }

    offset += page.length;
  }

  return rows;
}

// Split filter values into manageable groups.
// Prevents excessively large request URLs.

function createBatches<T>(values: T[], size: number): T[][] {
  const batches: T[][] = [];

  for (let index = 0; index < values.length; index += size) {
    batches.push(values.slice(index, index + size));
  }

  return batches;
}

// Retrieve only available, scannable series

async function fetchEligibleSeries(): Promise<Series[]> {
  const rows = await fetchAllPages<Series>((from, to) =>
    supabase
      .from("series")
      .select(SERIES_COLUMNS)
      .eq("can_scan", true)
      .eq("status", "available")
      .order("series_id", {
        ascending: true,
      })
      .range(from, to),
  );

  return rows.filter((item) => item.id && /^\d+$/.test(item.Set ?? ""));
}

// Retrieve only figures belonging to
// eligible series.

async function fetchEligibleFigures(
  seriesIds: string[],
): Promise<Minifigure[]> {
  if (!seriesIds.length) {
    return [];
  }

  const batches = createBatches([...new Set(seriesIds)], FILTER_BATCH_SIZE);

  const figures: Minifigure[] = [];

  for (const batch of batches) {
    const rows = await fetchAllPages<Minifigure>((from, to) =>
      supabase
        .from("minifigures")
        .select(FIGURE_COLUMNS)
        .in("seriesId", batch)
        .order("id", {
          ascending: true,
        })
        .range(from, to),
    );

    figures.push(...rows);
  }

  return figures;
}

// Retrieve only codes associated with
// eligible minifigures.

async function fetchEligibleCodes(
  figureIds: string[],
): Promise<MinifigureCode[]> {
  if (!figureIds.length) {
    return [];
  }

  const batches = createBatches([...new Set(figureIds)], FILTER_BATCH_SIZE);

  const codes: MinifigureCode[] = [];

  for (const batch of batches) {
    const rows = await fetchAllPages<MinifigureCode>((from, to) =>
      supabase
        .from("minifigures_codes")
        .select(CODE_COLUMNS)
        .in("minifigure_id", batch)
        .order("id", {
          ascending: true,
        })
        .range(from, to),
    );

    codes.push(...rows);
  }

  return codes;
}

// Group unique codes by minifigure ID.

function groupCodesByFigure(codes: MinifigureCode[]): Map<string, Set<string>> {
  const result = new Map<string, Set<string>>();

  for (const entry of codes) {
    const code = entry.code?.trim();

    if (!entry.minifigure_id || !code) {
      continue;
    }

    if (!result.has(entry.minifigure_id)) {
      result.set(entry.minifigure_id, new Set<string>());
    }

    result.get(entry.minifigure_id)!.add(code);
  }

  return result;
}

// Group minifigures by series ID.

function groupFiguresBySeries(
  figures: Minifigure[],
): Map<string, Minifigure[]> {
  const result = new Map<string, Minifigure[]>();

  for (const figure of figures) {
    if (!result.has(figure.seriesId)) {
      result.set(figure.seriesId, []);
    }

    result.get(figure.seriesId)!.push(figure);
  }

  return result;
}

// Convert database records into the existing
// website catalog structure.

function buildCatalog(
  series: Series[],
  figures: Minifigure[],
  codes: MinifigureCode[],
): CatalogSeries[] {
  const codesByFigure = groupCodesByFigure(codes);

  const figuresBySeries = groupFiguresBySeries(figures);

  return series
    .map((item): CatalogSeries => {
      const seriesCodes = new Set<string>();

      const rawFigures = figuresBySeries.get(item.id) ?? [];

      const seriesFigures: CatalogMinifigure[] = rawFigures.map((figure) => {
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

      const coveragePercentage =
        totalFigures > 0
          ? Math.min(100, Math.round((scannableFigures / totalFigures) * 100))
          : 0;

      return {
        ...item,
        figures: seriesFigures,
        catalogedFigures: seriesFigures.length,
        scannableFigures,
        uniqueCodes: seriesCodes.size,
        coveragePercentage,
      };
    })
    .filter((item) => item.uniqueCodes > 0)
    .sort((a, b) => Number(b.Set) - Number(a.Set));
}

// Main catalog service

export async function fetchScannableCatalog(): Promise<CatalogSeries[]> {
  const series = await fetchEligibleSeries();

  if (!series.length) {
    return [];
  }

  const figures = await fetchEligibleFigures(series.map((item) => item.id));

  const codes = await fetchEligibleCodes(figures.map((figure) => figure.id));

  const catalog = buildCatalog(series, figures, codes);

  // Development-only validation logs

  if (__DEV__) {
    console.log("[Web Catalog] Loaded", {
      eligibleSeries: series.length,
      retrievedFigures: figures.length,
      retrievedCodeRows: codes.length,
      scannableSeries: catalog.length,
      scannableFigures: catalog.reduce(
        (total, item) => total + item.scannableFigures,
        0,
      ),
      uniqueCodes: catalog.reduce((total, item) => total + item.uniqueCodes, 0),
    });

    console.table(
      catalog.map((item) => ({
        set: item.Set,
        series: item.name,
        figures: item.catalogedFigures,
        scannable: item.scannableFigures,
        codes: item.uniqueCodes,
        coverage: `${item.coveragePercentage}%`,
      })),
    );
  }

  return catalog;
}

// Retrieve an individual series by set number.

export async function fetchSeriesBySetNumber(
  setNumber: string,
): Promise<CatalogSeries | null> {
  const catalog = await fetchScannableCatalog();

  return catalog.find((series) => series.Set === setNumber) ?? null;
}
