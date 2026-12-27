import AdBanner from "@/app/components/ads/adBanner";
import { useCollectionStore } from "@/store/collectionStore";
import { useMinifigureStore } from "@/store/minifigureStore";
import { styles } from "@/styles/screens/series.styles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getSeries } from "../../../services/series";

// Release order is the fallback for catalog rows without an exact date.
type SeriesSortRow = {
  id: string;
  name: string;
  release_year?: number | string | null;
  release_date?: string | null;
  release_order?: number | string | null;
  Set?: number | string | null;
};

function sortNumber(value: unknown): number {
  if (typeof value !== "number" && typeof value !== "string") {
    return 0;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function sortDate(value: unknown): number | null {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function sortSetNumber(value: unknown): number {
  const number = parseInt(String(value ?? ""), 10);
  return Number.isFinite(number) ? number : 0;
}

function compareSeriesNewestFirst(a: SeriesSortRow, b: SeriesSortRow): number {
  const yearDifference =
    sortNumber(b.release_year) - sortNumber(a.release_year);

  if (yearDifference !== 0) return yearDifference;

  const aDate = sortDate(a.release_date);
  const bDate = sortDate(b.release_date);

  // Within each year, dated rows sort newest first.
  // Undated rows follow, ordered by the catalog's release_order.
  if (aDate !== null && bDate !== null) {
    if (aDate !== bDate) return bDate - aDate;
  } else if (aDate !== null) {
    return -1;
  } else if (bDate !== null) {
    return 1;
  } else {
    const orderDifference =
      sortNumber(b.release_order) - sortNumber(a.release_order);

    if (orderDifference !== 0) return orderDifference;
  }

  const setDifference =
    sortSetNumber(b.Set) - sortSetNumber(a.Set);

  if (setDifference !== 0) return setDifference;

  return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
}

export default function SeriesScreen() {
  const collection = useCollectionStore((state) => state.collection);
  const minifigures = useMinifigureStore((state) => state.minifigures);
  const minifiguresLoading = useMinifigureStore((state) => state.loading);
  const minifiguresLoaded = useMinifigureStore((state) => state.loaded);
  const minifiguresError = useMinifigureStore((state) => state.error);
  const loadMinifigures = useMinifigureStore((state) => state.loadMinifigures);

  const [series, setSeries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [seriesError, setSeriesError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedYear, setSelectedYear] = useState("All");

  useEffect(() => {
    let active = true;

    async function loadSeries() {
      setLoading(true);
      setSeriesError(false);
      try {
        const data = await getSeries();
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error("No series data available.");
        }
        const sorted = [...data].sort(compareSeriesNewestFirst);
        if (active) setSeries(sorted);
      } catch (error) {
        console.error("Failed to load series:", error);
        if (active) setSeriesError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSeries();
    return () => { active = false; };
  }, [retryCount]);

  const handleRetry = () => {
    if (!minifiguresLoaded && !minifiguresLoading) {
      void loadMinifigures();
    }
    if (!loading && (seriesError || series.length === 0)) {
      setLoading(true);
      setSeriesError(false);
      setRetryCount((count) => count + 1);
    }
  };

  const years = [
    "All",
    ...Array.from(new Set(series.map((item) => item.release_year))).sort(
      (a, b) => b - a,
    ),
  ];
  const filteredSeries = selectedYear === "All"
    ? series
    : series.filter((item) => item.release_year === Number(selectedYear));

  const catalogFailed = !minifiguresLoaded && !minifiguresLoading && !!minifiguresError;
  const seriesFailed = !loading && seriesError && series.length === 0;
  const hasError = catalogFailed || seriesFailed;

  // Keep usable data visible during background catalog refreshes.
  if (!minifiguresLoaded || series.length === 0) {
    return (
      <SafeAreaView style={[styles.container, {
        justifyContent: "center", alignItems: "center", paddingHorizontal: 32, gap: 16,
      }]}>
        {hasError ? (
          <>
            <MaterialCommunityIcons name="cloud-off-outline" size={48} color="#FBBF24" />
            <Text style={{ color: "#F8FAFC", fontSize: 20, fontWeight: "700", textAlign: "center" }}>
              Unable to load series
            </Text>
            <Text style={{ color: "#94A3B8", fontSize: 14, lineHeight: 22, textAlign: "center" }}>
              Please check your internet connection and try again.
            </Text>
            <TouchableOpacity
              onPress={handleRetry}
              accessibilityRole="button"
              accessibilityLabel="Retry loading series"
              activeOpacity={0.8}
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: "#FBBF24", paddingHorizontal: 28, paddingVertical: 12, borderRadius: 10, marginTop: 8, gap: 8 }}
            >
              <MaterialCommunityIcons name="refresh" size={20} color="#0F172A" />
              <Text style={{ color: "#0F172A", fontSize: 15, fontWeight: "700" }}>Try Again</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color="#FBBF24" />
            <Text style={{ color: "#94A3B8", fontSize: 14, textAlign: "center" }}>Loading series...</Text>
          </>
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      {/* Fixed page header */}
      <Text style={styles.title}>Minifigure Series</Text>
      <Text style={styles.subtitle}>Browse every collectible minifigure series.</Text>
      <FlatList
        data={filteredSeries}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.seriesList}
        ListHeaderComponent={
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.yearFilter}>
            {years.map((year) => {
              const isSelected = selectedYear === year.toString();
              return (
                <Pressable
                  key={year.toString()}
                  onPress={() => setSelectedYear(year.toString())}
                  style={({ pressed }) => [styles.yearChip, isSelected && styles.yearChipSelected, pressed && styles.yearChipPressed]}
                >
                  <Text style={[styles.yearChipText, isSelected && styles.yearChipTextSelected]}>
                    {year === "All" ? "All" : year}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        }
        renderItem={({ item, index }) => {
          const seriesFigures = minifigures.filter((figure) => figure.seriesId === item.id);
          const ownedUnique = seriesFigures.filter((figure) => collection.some((c) => c.id === figure.id && c.quantity > 0)).length;
          const progress = seriesFigures.length === 0 ? 0 : (ownedUnique / seriesFigures.length) * 100;
          const previous = filteredSeries[index - 1];
          const showYearHeader = selectedYear === "All" && (!previous || previous.release_year !== item.release_year);
          return (
            <View>
              {showYearHeader && <Text style={styles.yearHeader}>{item.release_year}</Text>}
              <TouchableOpacity
                style={styles.card}
                onPress={() => router.push({ pathname: "/SeriesDetails/[id]", params: { id: item.id } })}
              >
                <Image
                  source={{ uri: item.imageURL ?? "https://miyaurjujuibvcoyrncs.supabase.co/storage/v1/object/public/minifigs/placeholder.webp" }}
                  style={styles.seriesImage}
                  resizeMode="cover"
                />
                <View style={styles.content}>
                  <Text style={styles.seriesName}>{item.name}</Text>
                  <View style={styles.figureInfoRow}>
                    <Text style={styles.figures}>{item.total_figures}{" "}Minifigures</Text>
                    <View style={styles.scanBadge}>
                      <MaterialCommunityIcons name="barcode-scan" size={16} color={item.can_scan ? "#4CAF50" : "#999"} />
                    </View>
                  </View>
                  <View style={styles.progressBackground}>
                    <View style={[styles.progressFill, { width: `${progress}%` }]} />
                  </View>
                  <Text style={styles.progressText}>{ownedUnique} /{" "}{item.total_figures}{" "}Collected</Text>
                </View>
              </TouchableOpacity>
            </View>
          );
        }}
      />
      <AdBanner placement="series" />
    </SafeAreaView>
  );
}
