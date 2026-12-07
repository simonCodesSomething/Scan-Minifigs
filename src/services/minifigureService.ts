import { Minifigure } from "@/models/minifigure";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const MINIFIGURE_TABLE = "minifigures";
const DATA_MATRIX_TABLE = "minifigures_codes";
const CATALOG_METADATA_TABLE = "catalog_metadata";
const REQUEST_TIMEOUT_MS = 15000;

export type DataMatrixMapping = {
  id: number | string;
  minifigure_id: string;
  code: string;
};

export type MinifigureCatalog = {
  minifigures: Minifigure[];
  dataMatrix: DataMatrixMapping[];
};

type SupabaseMinifigureRow = {
  id: string;
  seriesId: string;
  Set: string;
  name: string | null;
  image: string | null;
};

function getSupabaseHeaders() {
  if (!SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not configured.");
  }

  return {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

/** Bound the entire request, including reading the response body. */
async function fetchSupabaseJson(
  url: string,
  requestName: string,
): Promise<unknown> {
  const controller = new AbortController();
  let timeout: ReturnType<typeof setTimeout> | undefined;

  try {
    const deadline = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        reject(new Error(`${requestName} timed out. Please try again.`));
        controller.abort();
      }, REQUEST_TIMEOUT_MS);
    });

    const request = async (): Promise<unknown> => {
      const response = await fetch(url, {
        method: "GET",
        headers: getSupabaseHeaders(),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `${requestName} failed: ${response.status} ${response.statusText}` +
            `${errorText ? ` - ${errorText}` : ""}`,
        );
      }

      return await response.json();
    };

    return await Promise.race([request(), deadline]);
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
  }
}

/** Fetch the catalog's last updated timestamp. */
export async function fetchCatalogUpdatedAt(): Promise<string> {
  if (!SUPABASE_URL) {
    throw new Error("EXPO_PUBLIC_SUPABASE_URL is not configured.");
  }

  const url =
    `${SUPABASE_URL}/rest/v1/${CATALOG_METADATA_TABLE}` +
    `?id=eq.1&select=updated_at`;

  const data = await fetchSupabaseJson(
    url,
    "Supabase catalog metadata request",
  );

  if (!Array.isArray(data) || data.length === 0) {
    throw new Error("Supabase catalog metadata was not found.");
  }

  if (typeof data[0]?.updated_at !== "string" || !data[0].updated_at) {
    throw new Error("Supabase catalog metadata has no valid updated_at value.");
  }

  return data[0].updated_at;
}

/**
 * Fetch minifigures belonging only to available series.
 * Uses the existing foreign key: minifigures."Set" -> series."Set"
 */
async function fetchMinifigures(): Promise<Minifigure[]> {
  if (!SUPABASE_URL) {
    throw new Error("EXPO_PUBLIC_SUPABASE_URL is not configured.");
  }

  const params = new URLSearchParams({
    select:
      "id,seriesId,Set,name,image,series!minifigures_Set_fkey!inner(status)",
    "series.status": "eq.available",
  });

  const url = `${SUPABASE_URL}/rest/v1/${MINIFIGURE_TABLE}?${params.toString()}`;
  const data = await fetchSupabaseJson(url, "Supabase minifigure request");

  if (!Array.isArray(data)) {
    throw new Error("Supabase returned invalid minifigure data.");
  }

  const minifigures: Minifigure[] = (data as SupabaseMinifigureRow[]).map(
    (figure) => ({
      id: figure.id,
      seriesId: figure.seriesId,
      set: figure.Set ?? null,
      name: figure.name ?? "",
      image: figure.image,
    }),
  );

  return minifigures;
}

/** Fetch all Data Matrix mappings from Supabase. */
async function fetchDataMatrixMappings(): Promise<DataMatrixMapping[]> {
  if (!SUPABASE_URL) {
    throw new Error("EXPO_PUBLIC_SUPABASE_URL is not configured.");
  }

  const url =
    `${SUPABASE_URL}/rest/v1/${DATA_MATRIX_TABLE}` +
    `?select=id,minifigure_id,code`;

  const data = await fetchSupabaseJson(url, "Supabase Data Matrix request");

  if (!Array.isArray(data)) {
    throw new Error("Supabase returned invalid Data Matrix data.");
  }

  return data as DataMatrixMapping[];
}

/**
 * Fetch the complete available minifigure catalog.
 * Includes available minifigures and their Data Matrix mappings only.
 */
export async function fetchMinifigureCatalog(): Promise<MinifigureCatalog> {
  if (!SUPABASE_URL) {
    throw new Error("EXPO_PUBLIC_SUPABASE_URL is not configured.");
  }

  if (!SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not configured.");
  }

  const [minifigures, allMappings] = await Promise.all([
    fetchMinifigures(),
    fetchDataMatrixMappings(),
  ]);

  const availableMinifigureIds = new Set(
    minifigures.map((figure) => figure.id),
  );

  const dataMatrix = allMappings.filter((mapping) =>
    availableMinifigureIds.has(mapping.minifigure_id),
  );

  return {
    minifigures,
    dataMatrix,
  };
}
