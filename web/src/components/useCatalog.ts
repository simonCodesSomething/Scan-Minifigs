import { useEffect, useState } from "react";

import { fetchScannableCatalog } from "../services/catalog";

import type { CatalogSeries } from "../types/catalog";

import catalogSnapshot from "../generated/catalog.json";

// Catalog available during static export
// and immediately when the website loads.

const initialCatalog = catalogSnapshot.series as CatalogSeries[];

const publishedSetNumbers = new Set(initialCatalog.map((series) => series.Set));

// Shared runtime cache.
// Prevents repeated catalog requests when
// navigating between website pages.

let cachedCatalog: CatalogSeries[] = initialCatalog;

let lastFetchedAt = 0;

let pendingRequest: Promise<CatalogSeries[]> | null = null;

const CACHE_DURATION = 5 * 60 * 1000;

// Refresh the catalog from Supabase.

async function refreshCatalog(): Promise<CatalogSeries[]> {
  const cacheAge = Date.now() - lastFetchedAt;

  if (lastFetchedAt > 0 && cacheAge < CACHE_DURATION) {
    return cachedCatalog;
  }

  if (pendingRequest) {
    return pendingRequest;
  }

  pendingRequest = fetchScannableCatalog()
    .then((catalog) => {
      if (!catalog.length) {
        throw new Error("Live catalog returned no series.");
      }

      // Only display series with published
      // static routes. Newly eligible series
      // appear after the next website build.

      const publishedCatalog = catalog.filter((series) =>
        publishedSetNumbers.has(series.Set),
      );

      if (!publishedCatalog.length) {
        throw new Error("No published series returned.");
      }

      cachedCatalog = publishedCatalog;

      lastFetchedAt = Date.now();

      return cachedCatalog;
    })
    .finally(() => {
      pendingRequest = null;
    });

  return pendingRequest;
}

// Catalog hook used by all website pages.

export function useCatalog() {
  const [data, setData] = useState<CatalogSeries[]>(initialCatalog);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    setData(cachedCatalog);
    setRefreshing(true);
    setError(null);

    refreshCatalog()
      .then((catalog) => {
        if (active) {
          setData(catalog);
        }
      })
      .catch((err) => {
        // Preserve the last valid catalog
        // if the live refresh fails.

        if (active) {
          setData(cachedCatalog);

          setError(err?.message ?? String(err));
        }

        if (__DEV__) {
          console.warn(
            "[Web Catalog] Refresh failed. Using cached catalog.",
            err,
          );
        }
      })
      .finally(() => {
        if (active) {
          setRefreshing(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return {
    data,

    loading: data.length === 0 && refreshing,

    refreshing,

    // A failed background refresh should not
    // replace an otherwise usable catalog
    // with an error screen.

    error: data.length === 0 ? error : null,

    refreshError: error,
  };
}
