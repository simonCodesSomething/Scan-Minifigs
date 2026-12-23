import { createClient } from "@supabase/supabase-js";

import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";

import path from "node:path";

import { fileURLToPath } from "node:url";

import { loadEnvFile } from "node:process";

// Resolve project directory

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));

const projectDirectory = path.resolve(scriptDirectory, "..");

// Load local environment configuration.
// CI can provide the same variables directly.

const envFile = path.join(projectDirectory, ".env.local");

if (existsSync(envFile)) {
  loadEnvFile(envFile);
}

// Supabase configuration

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  console.error("[Catalog Snapshot] Missing Supabase configuration.");

  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

// Query configuration

const PAGE_SIZE = 500;

const FILTER_BATCH_SIZE = 50;

// Explicitly publish preview series without enabling their scanner codes.
const BROWSE_ONLY_SETS = new Set(["42243"]);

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

const CODE_COLUMNS = ["id", "minifigure_id", "code"].join(",");

// Retrieve paginated database records.

async function fetchAllPages(query) {
  const rows = [];

  let offset = 0;

  while (true) {
    const { data, error } = await query(offset, offset + PAGE_SIZE - 1);

    if (error) {
      throw error;
    }

    const page = data ?? [];

    if (!page.length) {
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

// Split filter values into smaller batches.

function createBatches(values, size) {
  const batches = [];

  for (let index = 0; index < values.length; index += size) {
    batches.push(values.slice(index, index + size));
  }

  return batches;
}

// Retrieve available scannable series and selected browse-only previews.

async function fetchSeries() {
  const rows = await fetchAllPages((from, to) =>
    supabase
      .from("series")
      .select(SERIES_COLUMNS)
      .eq("status", "available")
      .order("series_id", {
        ascending: true,
      })
      .range(from, to),
  );

  return rows.filter((series) => series.id && /^\d+$/.test(series.Set ?? "") && (series.can_scan || BROWSE_ONLY_SETS.has(series.Set)));
}

// Retrieve eligible minifigures.

async function fetchFigures(seriesIds) {
  const figures = [];

  const batches = createBatches([...new Set(seriesIds)], FILTER_BATCH_SIZE);

  for (const batch of batches) {
    const rows = await fetchAllPages((from, to) =>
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

// Retrieve associated Data Matrix codes.

async function fetchCodes(figureIds) {
  const codes = [];

  const batches = createBatches([...new Set(figureIds)], FILTER_BATCH_SIZE);

  for (const batch of batches) {
    const rows = await fetchAllPages((from, to) =>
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

// Retrieve the catalog metadata timestamp.

async function fetchCatalogMetadata() {
  const { data, error } = await supabase
    .from("catalog_metadata")
    .select("updated_at")
    .order("updated_at", {
      ascending: false,
    })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data?.updated_at ?? null;
}

// Build the website catalog.

function buildCatalog(series, figures, codes) {
  const codesByFigure = new Map();

  const figuresBySeries = new Map();
  const codeOwners = new Map();
  const conflictingCodes = new Set();

  for (const entry of codes) {
    const code = entry.code?.trim();

    if (!entry.minifigure_id || !code) {
      continue;
    }

    const owner = codeOwners.get(code);
    if (owner && owner !== entry.minifigure_id) conflictingCodes.add(code);
    codeOwners.set(code, entry.minifigure_id);

    if (!codesByFigure.has(entry.minifigure_id)) {
      codesByFigure.set(entry.minifigure_id, new Set());
    }

    codesByFigure.get(entry.minifigure_id).add(code);
  }

  // Ambiguous mappings cannot identify a collectible in the scanner.
  for (const figureCodes of codesByFigure.values()) {
    for (const code of conflictingCodes) figureCodes.delete(code);
  }

  for (const figure of figures) {
    if (!figuresBySeries.has(figure.seriesId)) {
      figuresBySeries.set(figure.seriesId, []);
    }

    figuresBySeries.get(figure.seriesId).push(figure);
  }

  return series
    .map((item) => {
      const seriesCodes = new Set();

      const rawFigures = figuresBySeries.get(item.id) ?? [];

      const seriesFigures = rawFigures.map((figure) => {
        const figureCodes = item.can_scan ? (codesByFigure.get(figure.id) ?? new Set()) : new Set();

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
    .filter((series) => series.can_scan || BROWSE_ONLY_SETS.has(series.Set))
    .sort((a, b) => (b.release_year ?? 0) - (a.release_year ?? 0) || Number(b.Set) - Number(a.Set));
}

// Validate the generated catalog.

function validateCatalog(catalog) {
  if (!catalog.length) {
    throw new Error("Generated catalog is empty.");
  }

  const setNumbers = new Set();

  for (const series of catalog) {
    if (setNumbers.has(series.Set)) {
      throw new Error(`Duplicate set number: ${series.Set}`);
    }

    setNumbers.add(series.Set);

    if (!series.id || !series.name || !series.Set) {
      throw new Error("Invalid series record.");
    }

    if (!series.figures.length) {
      throw new Error(`Missing figures: ${series.Set}`);
    }

    if (series.catalogedFigures !== series.figures.length) {
      throw new Error(`Invalid figure count: ${series.Set}`);
    }

    if (series.scannableFigures > series.catalogedFigures) {
      throw new Error(`Invalid scanning coverage: ${series.Set}`);
    }

    // Zero usable mappings is a valid pending state, even when scanning is enabled.

    if (
      series.total_figures &&
      series.catalogedFigures !== series.total_figures
    ) {
      throw new Error(`Incomplete figure inventory: ${series.Set}`);
    }
  }
}

// Generate catalog snapshot.

async function main() {
  console.log("[Catalog Snapshot] Starting...");

  const metadataBefore = await fetchCatalogMetadata();

  const series = await fetchSeries();

  const figures = await fetchFigures(series.map((item) => item.id));

  const scanningIds = new Set(series.filter((item) => item.can_scan).map((item) => item.id));
  const codes = await fetchCodes(figures.filter((figure) => scanningIds.has(figure.seriesId)).map((figure) => figure.id));

  const metadataAfter = await fetchCatalogMetadata();

  // Avoid publishing data collected
  // during an active catalog update.

  if (metadataBefore !== metadataAfter) {
    throw new Error(
      "Catalog changed during generation. Run the snapshot generator again.",
    );
  }

  const catalog = buildCatalog(series, figures, codes);

  validateCatalog(catalog);

  const statistics = {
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
  };

  const snapshot = {
    schemaVersion: 1,

    generatedAt: new Date().toISOString(),

    catalogUpdatedAt: metadataAfter,

    statistics,

    series: catalog,
  };

  const outputDirectory = path.join(projectDirectory, "src", "generated");

  mkdirSync(outputDirectory, {
    recursive: true,
  });

  const outputFile = path.join(outputDirectory, "catalog.json");

  const temporaryFile = `${outputFile}.tmp`;

  // Write only after successful retrieval
  // and validation.

  writeFileSync(
    temporaryFile,
    JSON.stringify(snapshot, null, 2) + "\n",
    "utf8",
  );

  renameSync(temporaryFile, outputFile);

  console.log("[Catalog Snapshot] Generated successfully");

  console.log(JSON.stringify(statistics, null, 2));

  console.table(
    catalog.map((series) => ({
      set: series.Set,

      series: series.name,

      figures: series.catalogedFigures,

      scannable: series.scannableFigures,

      codes: series.uniqueCodes,

      coverage: `${series.coveragePercentage}%`,
    })),
  );

  console.log(`[Catalog Snapshot] Catalog updated: ${metadataAfter}`);

  console.log(`[Catalog Snapshot] Output: ${outputFile}`);
}

main().catch((error) => {
  console.error("[Catalog Snapshot] Failed:", error?.message ?? String(error));

  process.exitCode = 1;
});
