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
  "web_overview",
  "web_collecting_tip",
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

// Scanner requests only scannable series; catalog requests include selected previews.

const BROWSE_ONLY_SETS = new Set(["42243"]);

async function fetchEligibleSeries(includeBrowseOnly = false): Promise<Series[]> {
  const rows = await fetchAllPages<Series>((from, to) =>
    supabase
      .from("series")
      .select(SERIES_COLUMNS)
      .eq("status", "available")
      .order("series_id", {
        ascending: true,
      })
      .range(from, to),
  );

  return rows.filter((item) => item.id && /^\d+$/.test(item.Set ?? "") && (item.can_scan || (includeBrowseOnly && BROWSE_ONLY_SETS.has(item.Set))));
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
  const codeOwners = new Map<string, string>();
  const conflictingCodes = new Set<string>();

  for (const entry of codes) {
    const code = entry.code?.trim();

    if (!entry.minifigure_id || !code) {
      continue;
    }

    const owner = codeOwners.get(code);
    if (owner && owner !== entry.minifigure_id) conflictingCodes.add(code);
    codeOwners.set(code, entry.minifigure_id);

    if (!result.has(entry.minifigure_id)) {
      result.set(entry.minifigure_id, new Set<string>());
    }

    result.get(entry.minifigure_id)!.add(code);
  }

  // Match scanner behavior: ambiguous codes do not count as coverage.
  for (const figureCodes of result.values()) {
    for (const code of conflictingCodes) figureCodes.delete(code);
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
        const figureCodes = item.can_scan ? (codesByFigure.get(figure.id) ?? new Set<string>()) : new Set<string>();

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
    .filter((item) => item.can_scan || BROWSE_ONLY_SETS.has(item.Set))
    .sort((a, b) => (b.release_year ?? 0) - (a.release_year ?? 0) || Number(b.Set) - Number(a.Set));
}

// Main catalog service

export async function fetchPublishedCatalog(): Promise<CatalogSeries[]> {
  const series = await fetchEligibleSeries(true);

  if (!series.length) {
    return [];
  }

  const figures = await fetchEligibleFigures(series.map((item) => item.id));

  const scanningIds = new Set(series.filter((item) => item.can_scan).map((item) => item.id));
  const codes = await fetchEligibleCodes(figures.filter((figure) => scanningIds.has(figure.seriesId)).map((figure) => figure.id));

  const catalog = buildCatalog(series, figures, codes);

  // Development-only validation logs

  if (__DEV__) {
    console.log("[Web Catalog] Loaded", {
      eligibleSeries: series.length,
      retrievedFigures: figures.length,
      retrievedCodeRows: codes.length,
      catalogSeries: catalog.length,
      catalogedFigures: catalog.reduce((total, item) => total + item.catalogedFigures, 0),
      scannableSeries: catalog.filter((item) => item.can_scan && item.uniqueCodes > 0).length,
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
  const catalog = await fetchPublishedCatalog();

  return catalog.find((series) => series.Set === setNumber) ?? null;
}

// Web scanner lookup

export interface ScannerMatch {
  code: string;
  minifigure: Minifigure;
  series: Series;
}

export type ScannerLookup = Map<string, ScannerMatch>;

const SCANNER_CACHE_DURATION = 5 * 60 * 1000;

let cachedScannerLookup: ScannerLookup | null = null;
let scannerLookupFetchedAt = 0;

let pendingScannerLookup: Promise<ScannerLookup> | null = null;

// Use the same parsing logic as the Android scanner.
export function normalizeDataMatrixCode(raw: string): string {
  return raw.trim().split(/\s+/)[0] ?? "";
}

// Build the lookup once instead of querying Supabase
// every time a Data Matrix code is detected.
async function buildScannerLookup(): Promise<ScannerLookup> {
  const series = await fetchEligibleSeries();

  if (!series.length) {
    throw new Error("No scannable series are available.");
  }

  const figures = await fetchEligibleFigures(series.map((item) => item.id));

  const codes = await fetchEligibleCodes(figures.map((figure) => figure.id));

  if (!figures.length || !codes.length) {
    throw new Error("The scanner catalog is incomplete.");
  }

  const seriesById = new Map(series.map((item) => [item.id, item]));

  const figuresById = new Map(figures.map((figure) => [figure.id, figure]));

  const lookup: ScannerLookup = new Map();

  const conflictingCodes = new Set<string>();

  for (const mapping of codes) {
    const code = mapping.code?.trim();

    if (!code || !mapping.minifigure_id) {
      continue;
    }

    const minifigure = figuresById.get(mapping.minifigure_id);

    if (!minifigure) {
      continue;
    }

    const figureSeries = seriesById.get(minifigure.seriesId);

    if (!figureSeries) {
      continue;
    }

    if (conflictingCodes.has(code)) {
      continue;
    }

    const existing = lookup.get(code);

    // Do not identify a figure incorrectly if the
    // same code is assigned to different figures.
    if (existing && existing.minifigure.id !== minifigure.id) {
      lookup.delete(code);
      conflictingCodes.add(code);

      if (__DEV__) {
        console.warn("[Web Scanner] Conflicting catalog code:", code);
      }

      continue;
    }

    lookup.set(code, {
      code,
      minifigure,
      series: figureSeries,
    });
  }

  if (!lookup.size) {
    throw new Error("No valid scanning codes are available.");
  }

  if (__DEV__) {
    console.log("[Web Scanner] Catalog loaded", {
      series: series.length,
      figures: figures.length,
      codeRows: codes.length,
      uniqueCodes: lookup.size,
      conflictingCodes: conflictingCodes.size,
    });
  }

  return lookup;
}

export async function fetchScannerLookup(): Promise<ScannerLookup> {
  if (
    cachedScannerLookup &&
    Date.now() - scannerLookupFetchedAt < SCANNER_CACHE_DURATION
  ) {
    return cachedScannerLookup;
  }

  if (pendingScannerLookup) {
    return pendingScannerLookup;
  }

  pendingScannerLookup = buildScannerLookup()
    .then((lookup) => {
      cachedScannerLookup = lookup;
      scannerLookupFetchedAt = Date.now();

      return lookup;
    })
    .finally(() => {
      pendingScannerLookup = null;
    });

  return pendingScannerLookup;
}
