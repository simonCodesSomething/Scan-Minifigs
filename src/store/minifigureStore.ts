import AsyncStorage from "@react-native-async-storage/async-storage";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { Minifigure } from "@/models/minifigure";
import { trackEvent } from "@/services/analytics";

import {
  DataMatrixMapping,
  fetchCatalogUpdatedAt,
  fetchMinifigureCatalog,
} from "@/services/minifigureService";

// Increment this whenever the locally cached catalog structure changes.
const CATALOG_CACHE_VERSION = 3;

type MinifigureState = {
  minifigures: Minifigure[];

  dataMatrix: DataMatrixMapping[];

  loading: boolean;

  loaded: boolean;

  catalogUpdatedAt: string | null;

  catalogCacheVersion: number;

  error: string | null;

  loadMinifigures: () => Promise<void>;

  clearMinifigures: () => void;

  lookupDataMatrix: (code: string) => Minifigure | undefined;
};

export const useMinifigureStore = create<MinifigureState>()(
  persist(
    (set, get) => ({
      minifigures: [],

      dataMatrix: [],

      loading: false,

      loaded: false,

      catalogUpdatedAt: null,

      catalogCacheVersion: 0,

      error: null,

      loadMinifigures: async () => {
        /*
         * Prevent multiple simultaneous requests.
         */
        if (get().loading) {
          console.log("⏭️ Minifigure catalog is already loading.");

          void trackEvent("catalog_refresh", {
            result: "skipped",
          });

          return;
        }

        set({
          loading: true,
          error: null,
        });

        try {
          console.log("🔎 Checking for minifigure catalog updates...");

          /*
           * Get the latest catalog timestamp from Supabase.
           */
          const serverUpdatedAt = await fetchCatalogUpdatedAt();

          const localUpdatedAt = get().catalogUpdatedAt;
          const localCacheVersion = get().catalogCacheVersion;

          const cacheVersionMatches =
            localCacheVersion === CATALOG_CACHE_VERSION;

          console.log("📅 Local catalog:", localUpdatedAt);
          console.log("📅 Server catalog:", serverUpdatedAt);
          console.log("📦 Local cache version:", localCacheVersion);
          console.log("📦 Required cache version:", CATALOG_CACHE_VERSION);

          /*
           * Reuse the cached catalog only when:
           * - It is loaded and contains data.
           * - Its timestamp matches Supabase.
           * - Its cache version matches the current app.
           */
          if (
            get().loaded &&
            get().minifigures.length > 0 &&
            get().dataMatrix.length > 0 &&
            localUpdatedAt === serverUpdatedAt &&
            cacheVersionMatches
          ) {
            console.log("✅ Catalog is already up to date.");

            set({
              loading: false,
              error: null,
            });

            // No catalog download was necessary.
            void trackEvent("catalog_refresh", {
              result: "skipped",
            });

            return;
          }

          /*
           * Download when this is the first launch, the
           * server catalog changed, cached data is incomplete,
           * or the local catalog version is outdated.
           */
          if (!cacheVersionMatches) {
            console.log(
              "🔄 Catalog cache version changed. Refreshing cached data.",
            );
          } else {
            console.log("🔄 Catalog update detected. Downloading catalog...");
          }

          const { minifigures, dataMatrix } = await fetchMinifigureCatalog();

          /*
           * Don't mark the catalog as loaded if Supabase
           * returned empty data.
           */
          if (minifigures.length === 0 || dataMatrix.length === 0) {
            throw new Error(
              `Catalog download returned incomplete data. ` +
                `Minifigures: ${minifigures.length}, ` +
                `Data Matrix mappings: ${dataMatrix.length}`,
            );
          }

          /*
           * Save the catalog, timestamp, and cache version.
           */
          set({
            minifigures,
            dataMatrix,
            loading: false,
            loaded: true,
            catalogUpdatedAt: serverUpdatedAt,
            catalogCacheVersion: CATALOG_CACHE_VERSION,
            error: null,
          });

          console.log(`✅ Loaded ${minifigures.length} minifigures.`);
          console.log(`✅ Loaded ${dataMatrix.length} Data Matrix mappings.`);
          console.log(`✅ Catalog synchronized at ${serverUpdatedAt}.`);
          console.log(`✅ Catalog cache version: ${CATALOG_CACHE_VERSION}.`);

          // Catalog downloaded and applied successfully.
          void trackEvent("catalog_refresh", {
            result: "success",
          });
        } catch (error) {
          console.error("❌ Failed to load minifigure catalog:", error);

          set({
            loading: false,
            error:
              error instanceof Error
                ? error.message
                : "Failed to load minifigure catalog.",
          });

          // Track the failure without transmitting error details.
          void trackEvent("catalog_refresh", {
            result: "failure",
          });
        }
      },

      /*
       * Find a minifigure using a scanned Data Matrix code.
       */
      lookupDataMatrix: (code: string) => {
        const normalizedCode = code.trim();

        console.log("Lookup Data Matrix Code:", normalizedCode);

        const mapping = get().dataMatrix.find(
          (item) => item.code === normalizedCode,
        );

        if (!mapping) {
          console.log("❌ No Data Matrix mapping found.");
          return undefined;
        }

        const minifigure = get().minifigures.find(
          (figure) => figure.id === mapping.minifigure_id,
        );

        if (!minifigure) {
          console.log(
            "❌ Data Matrix mapping found, but minifigure was not found:",
            mapping.minifigure_id,
          );
          return undefined;
        }

        console.log("✅ Data Matrix matched:", minifigure.name);

        return minifigure;
      },

      clearMinifigures: () => {
        console.log("🗑️ Clearing cached minifigure catalog.");

        set({
          minifigures: [],
          dataMatrix: [],
          loaded: false,
          loading: false,
          catalogUpdatedAt: null,
          catalogCacheVersion: 0,
          error: null,
        });
      },
    }),

    {
      name: "minifigure-storage",

      storage: createJSONStorage(() => AsyncStorage),

      /*
       * Persist the catalog so the app doesn't need
       * to download it every time it starts.
       */
      partialize: (state) => ({
        minifigures: state.minifigures,
        dataMatrix: state.dataMatrix,
        loaded: state.loaded,
        catalogUpdatedAt: state.catalogUpdatedAt,
        catalogCacheVersion: state.catalogCacheVersion,
      }),
    },
  ),
);
