import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { RecentScan, ScannedMinifigure } from "@/models/scannedMinifig";
import { trackEvent } from "@/services/analytics";
import { useMinifigureStore } from "@/store/minifigureStore";

interface CollectionState {
  collection: ScannedMinifigure[];
  recentScans: RecentScan[];
  favorites: string[];

  addScan: (id: string) => void;
  increment: (id: string) => void;
  decrement: (id: string) => void;
  addScanToHistory: (id: string) => void;
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
  clearCollection: () => void;
}

// Determine whether all cataloged figures in a series are owned.
function isSeriesCompleted(
  seriesFigureIds: string[],
  collection: ScannedMinifigure[],
): boolean {
  if (seriesFigureIds.length === 0) return false;

  const ownedIds = new Set(
    collection.filter((item) => item.quantity > 0).map((item) => item.id),
  );

  return seriesFigureIds.every((id) => ownedIds.has(id));
}

// Track actual collection changes without affecting store operations.
function trackCollectionChange(
  id: string,
  previousCollection: ScannedMinifigure[],
  nextCollection: ScannedMinifigure[],
): void {
  try {
    const previousQuantity =
      previousCollection.find((item) => item.id === id)?.quantity ?? 0;

    const nextQuantity =
      nextCollection.find((item) => item.id === id)?.quantity ?? 0;

    // Ignore operations that did not change the collection.
    if (previousQuantity === nextQuantity) return;

    const catalog = useMinifigureStore.getState();

    if (!catalog.loaded) return;

    const minifigure = catalog.minifigures.find((figure) => figure.id === id);

    if (!minifigure) return;

    const eventParams = {
      series_id: minifigure.seriesId,
      minifigure_id: minifigure.id,
    };

    if (nextQuantity > previousQuantity) {
      void trackEvent("minifigure_added", eventParams);

      // Additional copies cannot complete a previously incomplete series.
      if (previousQuantity > 0) return;

      const seriesFigureIds = catalog.minifigures
        .filter((figure) => figure.seriesId === minifigure.seriesId)
        .map((figure) => figure.id);

      const wasCompleted = isSeriesCompleted(
        seriesFigureIds,
        previousCollection,
      );

      const nowCompleted = isSeriesCompleted(seriesFigureIds, nextCollection);

      // Only track the transition from incomplete to complete.
      if (!wasCompleted && nowCompleted) {
        void trackEvent("collection_completed", {
          series_id: minifigure.seriesId,
        });
      }
    } else {
      void trackEvent("minifigure_removed", eventParams);
    }
  } catch (error) {
    if (__DEV__) {
      console.warn("[Analytics] Collection tracking failed:", error);
    }
  }
}

export const useCollectionStore = create<CollectionState>()(
  persist(
    (set, get) => ({
      collection: [],
      recentScans: [],
      favorites: [],

      addScan: (id) => {
        const previousCollection = get().collection;

        set((state) => {
          const existing = state.collection.find((item) => item.id === id);

          const now = new Date().toISOString();

          if (existing) {
            return {
              collection: state.collection.map((item) =>
                item.id === id
                  ? {
                      ...item,
                      quantity: item.quantity + 1,
                      lastScanned: now,
                    }
                  : item,
              ),
            };
          }

          return {
            collection: [
              ...state.collection,
              {
                id,
                quantity: 1,
                firstScanned: now,
                lastScanned: now,
              },
            ],
          };
        });

        trackCollectionChange(id, previousCollection, get().collection);
      },

      addScanToHistory: (id) =>
        set((state) => ({
          recentScans: [
            {
              id,
              scannedAt: new Date().toISOString(),
            },
            ...state.recentScans,
          ].slice(0, 20),
        })),

      increment: (id) => {
        const previousCollection = get().collection;

        set((state) => {
          const existing = state.collection.find((item) => item.id === id);

          const now = new Date().toISOString();

          if (existing) {
            return {
              collection: state.collection.map((item) =>
                item.id === id
                  ? {
                      ...item,
                      quantity: item.quantity + 1,
                    }
                  : item,
              ),
            };
          }

          return {
            collection: [
              ...state.collection,
              {
                id,
                quantity: 1,
                firstScanned: now,
                lastScanned: now,
              },
            ],
          };
        });

        trackCollectionChange(id, previousCollection, get().collection);
      },

      decrement: (id) => {
        const previousCollection = get().collection;

        set((state) => ({
          collection: state.collection
            .map((item) =>
              item.id === id
                ? {
                    ...item,
                    quantity: Math.max(0, item.quantity - 1),
                  }
                : item,
            )
            .filter((item) => item.quantity > 0),
        }));

        trackCollectionChange(id, previousCollection, get().collection);
      },

      toggleFavorite: (id) =>
        set((state) => ({
          favorites: state.favorites.includes(id)
            ? state.favorites.filter((favoriteId) => favoriteId !== id)
            : [...state.favorites, id],
        })),

      isFavorite: (id) => get().favorites.includes(id),

      clearCollection: () =>
        set({
          collection: [],
          recentScans: [],
          favorites: [],
        }),
    }),

    {
      name: "minifigure-collection",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
