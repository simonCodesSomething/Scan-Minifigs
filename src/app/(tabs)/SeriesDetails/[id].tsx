
import AdBanner from "@/app/components/ads/adBanner";
import { trackEvent } from "@/services/analytics";
import { useCollectionStore } from "@/store/collectionStore";
import { useMinifigureStore } from "@/store/minifigureStore";
import { styles } from "@/styles/screens/seriesDetail.styles";
import { Ionicons } from "@expo/vector-icons";
import {
  router,
  useIsFocused,
  useLocalSearchParams,
} from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getSeriesById } from "../../../services/series";

const EMPTY_FAVORITES: string[] = [];

export default function SeriesDetailScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = typeof rawId === "string" ? rawId.trim() : "";
  const isFocused = useIsFocused();

  const [series, setSeries] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [seriesError, setSeriesError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const lastTrackedSeries = useRef<string | null>(null);

  const collection = useCollectionStore((state) => state.collection);
  const increment = useCollectionStore((state) => state.increment);
  const decrement = useCollectionStore((state) => state.decrement);
  const favorites = useCollectionStore(
    (state) => state.favorites ?? EMPTY_FAVORITES,
  );
  const toggleFavorite = useCollectionStore(
    (state) => state.toggleFavorite,
  );

  const minifigures = useMinifigureStore(
    (state) => state.minifigures,
  );
  const catalogLoaded = useMinifigureStore((state) => state.loaded);
  const catalogLoading = useMinifigureStore((state) => state.loading);
  const catalogError = useMinifigureStore((state) => state.error);
  const loadMinifigures = useMinifigureStore(
    (state) => state.loadMinifigures,
  );

  useEffect(() => {
    let active = true;

    setSeries(null);
    setSeriesError(false);

    if (!id) {
      setLoading(false);
      return;
    }

    setLoading(true);

    async function loadSeries() {
      try {
        const data = await getSeriesById(id);

        if (active) setSeries(data);
      } catch (error) {
        console.error("Failed to load series:", error);

        if (active) setSeriesError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSeries();

    return () => {
      active = false;
    };
  }, [id, attempt]);

  // Track one successful series view per focused visit.
  useEffect(() => {
    if (!isFocused) {
      lastTrackedSeries.current = null;
      return;
    }

    if (
      !id ||
      loading ||
      seriesError ||
      !catalogLoaded ||
      !series ||
      series.id !== id
    ) {
      return;
    }

    if (lastTrackedSeries.current === id) return;

    lastTrackedSeries.current = id;

    void trackEvent("series_viewed", {
      series_id: id,
    });
  }, [
    id,
    isFocused,
    loading,
    seriesError,
    catalogLoaded,
    series,
  ]);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/SeriesDetails");
  };

  const retry = () => {
    if (!catalogLoaded && !catalogLoading) {
      void loadMinifigures();
    }

    if (id && (!series || seriesError)) {
      setLoading(true);
      setSeriesError(false);
      setAttempt((value) => value + 1);
    }
  };

  const catalogFailed =
    !catalogLoaded && !catalogLoading && !!catalogError;

  const notFound =
    !id || (!loading && !seriesError && !series);

  const failed = seriesError || catalogFailed;

  if (notFound || failed || loading || !catalogLoaded) {
    return (
      <SafeAreaView style={styles.container}>
        <Pressable
          style={styles.backButton}
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons
            name="chevron-back"
            size={24}
            color="#FFF"
          />
        </Pressable>

        <View
          style={[
            styles.loadingContainer,
            { paddingHorizontal: 32, gap: 16 },
          ]}
        >
          {notFound || failed ? (
            <>
              <Ionicons
                name={
                  notFound
                    ? "alert-circle-outline"
                    : "cloud-offline-outline"
                }
                size={48}
                color="#FBBF24"
              />

              <Text
                style={{
                  color: "#F8FAFC",
                  fontSize: 20,
                  fontWeight: "700",
                  textAlign: "center",
                }}
              >
                {notFound
                  ? "Series not found"
                  : "Unable to load series"}
              </Text>

              <Text
                style={{
                  color: "#94A3B8",
                  fontSize: 14,
                  lineHeight: 22,
                  textAlign: "center",
                }}
              >
                {notFound
                  ? "Return to the series list and select another series."
                  : "Please check your internet connection and try again."}
              </Text>

              {!notFound && (
                <Pressable
                  onPress={retry}
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading series"
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    backgroundColor: "#FBBF24",
                    borderRadius: 10,
                    paddingHorizontal: 28,
                    paddingVertical: 12,
                  }}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={20}
                    color="#0F172A"
                  />

                  <Text
                    style={{
                      color: "#0F172A",
                      fontSize: 15,
                      fontWeight: "700",
                    }}
                  >
                    Try Again
                  </Text>
                </Pressable>
              )}

              <Pressable
                onPress={handleBack}
                accessibilityRole="button"
                style={{ padding: 12 }}
              >
                <Text
                  style={{
                    color: "#F8FAFC",
                    fontWeight: "600",
                  }}
                >
                  Go Back
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <ActivityIndicator
                size="large"
                color="#FBBF24"
              />
              <Text style={styles.loadingText}>
                Loading...
              </Text>
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const figures = minifigures
    .filter((f) => f.seriesId === series.id)
    .map((f) => ({
      ...f,
      owned: collection.find((c) => c.id === f.id)?.quantity ?? 0,
      isFavorite: favorites.includes(f.id),
    }));

  const visibleFigures = favoritesOnly
    ? figures.filter((f) => f.isFavorite)
    : figures;

  const ownedUnique = figures.filter((f) => f.owned > 0).length;

  const progress =
    figures.length === 0
      ? 0
      : (ownedUnique / figures.length) * 100;

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "left", "right"]}
    >
      <Pressable
        style={styles.backButton}
        onPress={handleBack}
      >
        <Ionicons
          name="chevron-back"
          size={24}
          color="#FFF"
        />
      </Pressable>

      <View style={styles.collectionHeader}>
        <View style={styles.collectionHeaderTop}>
          <View style={styles.collectionHeaderTitleContainer}>
            <Text
              style={styles.collectionHeaderTitle}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {series.name}
            </Text>

            <Text style={styles.collectionHeaderSubtitle}>
              Collection Progress
            </Text>
          </View>

          <View style={styles.collectionCount}>
            <Text style={styles.collectionCountNumber}>
              {ownedUnique}
            </Text>
            <Text style={styles.collectionCountTotal}>
              / {figures.length}
            </Text>
          </View>
        </View>

        <View style={styles.progressBarBackground}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${progress}%` },
            ]}
          />
        </View>

        <View style={styles.collectionStats}>
          <Text style={styles.collectionStatsText}>
            {Math.round(progress)}% collected
          </Text>
          <Text style={styles.collectionStatsText}>
            {figures.length - ownedUnique} remaining
          </Text>
        </View>

        <View style={styles.filterDivider} />

        <View style={styles.filterContainer}>
          <Pressable
            onPress={() => setFavoritesOnly(false)}
            style={[
              styles.filterPill,
              !favoritesOnly && styles.filterPillActive,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Show all minifigures"
          >
            <Text
              style={[
                styles.filterText,
                !favoritesOnly && styles.filterTextActive,
              ]}
            >
              All
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFavoritesOnly(true)}
            style={[
              styles.filterPill,
              favoritesOnly && styles.filterPillActive,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Show favorite minifigures"
          >
            <Ionicons
              name="bookmark"
              size={14}
              color={favoritesOnly ? "#0F172A" : "#94A3B8"}
            />

            <Text
              style={[
                styles.filterText,
                favoritesOnly && styles.filterTextActive,
              ]}
            >
              Favorites (
              {figures.filter((f) => f.isFavorite).length})
            </Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={visibleFigures}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          favoritesOnly ? (
            <Text
              style={{
                color: "#94A3B8",
                textAlign: "center",
                marginTop: 24,
              }}
            >
              No favorites yet. Tap the bookmark to add a favorite.
            </Text>
          ) : null
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.card,
              item.owned > 1
                ? styles.duplicate
                : item.owned > 0
                  ? styles.owned
                  : styles.missing,
            ]}
          >
            <View style={styles.imageBox}>
              {item.image ? (
                <Image
                  source={{ uri: item.image }}
                  style={styles.image}
                  resizeMode="contain"
                />
              ) : (
                <Ionicons
                  name="image-outline"
                  size={32}
                  color="#64748B"
                />
              )}
            </View>

            <View style={styles.info}>
              <Text style={styles.name}>
                {item.name}
              </Text>

            </View>

            <Pressable
              onPress={() => toggleFavorite(item.id)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={
                item.isFavorite
                  ? `Remove ${item.name} from favorites`
                  : `Add ${item.name} to favorites`
              }
              style={{ padding: 8 }}
            >
              <Ionicons
                name={
                  item.isFavorite
                    ? "bookmark"
                    : "bookmark-outline"
                }
                size={22}
                color={
                  item.isFavorite ? "#FBBF24" : "#94A3B8"
                }
              />
            </Pressable>

            <View style={styles.counter}>
              <Pressable
                onPress={() => decrement(item.id)}
                style={styles.button}
                accessibilityRole="button"
                accessibilityLabel={`Remove one ${item.name}`}
              >
                <Ionicons
                  name="remove"
                  size={16}
                  color="#1E293B"
                />
              </Pressable>

              <Text style={styles.count}>
                {item.owned}
              </Text>

              <Pressable
                onPress={() => increment(item.id)}
                style={styles.button}
                accessibilityRole="button"
                accessibilityLabel={`Add one ${item.name}`}
              >
                <Ionicons
                  name="add"
                  size={16}
                  color="#1E293B"
                />
              </Pressable>
            </View>
          </View>
        )}
      />

      <AdBanner placement="collection" />
    </SafeAreaView>
  );
}
