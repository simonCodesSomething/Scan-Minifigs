
import { useCallback, useEffect, useRef, useState } from "react";

import AdBanner from "@/app/components/ads/adBanner";
import NotificationBell from "@/components/NotificationBell";
import { useCollectionStore } from "@/store/collectionStore";
import { useMinifigureStore } from "@/store/minifigureStore";
import { styles } from "@/styles/screens/home.styles";

import {
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";

import { router, useFocusEffect } from "expo-router";

import {
  ActivityIndicator,
  AppState,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import type { ApplicationUpdate } from "@/models/applicationUpdate";
import { trackEvent } from "@/services/analytics";
import { fetchApplicationUpdates } from "@/services/applicationUpdate";
import { maybeRequestAppReview } from "@/services/appReview";
import { getSeriesById } from "@/services/series";

type RecentSeriesMetadata = {
  id: string;
  name: string;
  Set?: string | null;
  total_figures?: number | null;
};

function getCategoryLabel(category: ApplicationUpdate["category"]) {
  switch (category) {
    case "feature":
      return "NEW FEATURE";
    case "improvement":
      return "IMPROVEMENT";
    case "bug_fix":
      return "BUG FIX";
    case "catalog":
      return "CATALOG UPDATE";
    default:
      return "APPLICATION UPDATE";
  }
}

function UpdateCard({ update }: { update: ApplicationUpdate }) {
  const publishedDate = new Date(update.published_at);
  const dateLabel = Number.isNaN(publishedDate.getTime())
    ? ""
    : publishedDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <View style={styles.updateCard}>
      <View style={styles.updateHeader}>
        <View style={styles.updateCategoryBadge}>
          <Text style={styles.updateCategoryText}>
            {getCategoryLabel(update.category)}
          </Text>
        </View>
        {dateLabel ? <Text style={styles.updateDate}>{dateLabel}</Text> : null}
      </View>
      <Text style={styles.updateTitle}>{update.title}</Text>
      <Text style={styles.updateDescription}>{update.description}</Text>
    </View>
  );
}

export default function Index() {
  const collection = useCollectionStore(
    (state) => state.collection,
  );

  const recentScans = useCollectionStore(
    (state) => state.recentScans,
  );

  const minifigures = useMinifigureStore(
    (state) => state.minifigures,
  );

  const minifiguresLoaded = useMinifigureStore(
    (state) => state.loaded,
  );

  const minifiguresLoading = useMinifigureStore(
    (state) => state.loading,
  );

  const minifiguresError = useMinifigureStore(
    (state) => state.error,
  );

  const loadMinifigures = useMinifigureStore(
    (state) => state.loadMinifigures,
  );

  const favorites = useCollectionStore(
    (state) => state.favorites ?? [],
  );

  const favoritedFigures = favorites.length;

  const [applicationUpdates, setApplicationUpdates] =
    useState<ApplicationUpdate[]>([]);

  const [activeUpdate, setActiveUpdate] = useState(0);
  const [carouselWidth, setCarouselWidth] = useState(0);
  const [updateHeights, setUpdateHeights] = useState<Record<string, number>>({});
  const updateScrollRef = useRef<ScrollView>(null);
  const updateIdsRef = useRef("");

  // Track the selected announcement synchronously.
  const activeUpdateRef = useRef(0);

  const [updateLoading, setUpdateLoading] = useState(true);
  const [updateError, setUpdateError] = useState(false);

  const activeAnnouncement = applicationUpdates[activeUpdate];
  const activeCardHeight = activeAnnouncement
    ? updateHeights[activeAnnouncement.id]
    : undefined;

  // Request a review only while Home remains focused.
  useFocusEffect(
    useCallback(() => {
      if (!minifiguresLoaded) return;

      let focused = true;
      let timeout: ReturnType<typeof setTimeout> | null = null;

      const scheduleReviewCheck = () => {
        if (timeout !== null) {
          clearTimeout(timeout);
        }

        timeout = setTimeout(() => {
          timeout = null;

          void maybeRequestAppReview(
            () =>
              focused &&
              AppState.currentState === "active",
          );
        }, 3000);
      };

      if (AppState.currentState === "active") {
        scheduleReviewCheck();
      }

      const subscription = AppState.addEventListener(
        "change",
        (state) => {
          if (state === "active") {
            scheduleReviewCheck();
          } else if (timeout !== null) {
            clearTimeout(timeout);
            timeout = null;
          }
        },
      );

      return () => {
        focused = false;

        if (timeout !== null) {
          clearTimeout(timeout);
        }

        subscription.remove();
      };
    }, [minifiguresLoaded]),
  );

  // Refresh announcements on Home focus and when returning to the app.
  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      let requestId = 0;
      let previousAppState = AppState.currentState;

      async function loadApplicationUpdates() {
        const currentRequest = ++requestId;

        try {
          const updates = await fetchApplicationUpdates(5);

          if (isActive && currentRequest === requestId) {
            setApplicationUpdates(updates);
            setUpdateError(false);

            const updateIds = JSON.stringify(
              updates.map((update) => update.id),
            );

            if (updateIdsRef.current !== updateIds) {
              updateIdsRef.current = updateIds;
              // Retain measurements for existing cards; new cards are measured on layout.
              setUpdateHeights((previous) => Object.fromEntries(
                updates.filter((update) => previous[update.id] !== undefined)
                  .map((update) => [update.id, previous[update.id]]),
              ));

              activeUpdateRef.current = 0;
              setActiveUpdate(0);

              updateScrollRef.current?.scrollTo({
                x: 0,
                animated: false,
              });
            }
          }
        } catch (error) {
          console.error(
            "Failed to load application updates:",
            error,
          );

          if (isActive && currentRequest === requestId) {
            setUpdateError(true);
          }
        } finally {
          if (isActive && currentRequest === requestId) {
            setUpdateLoading(false);
          }
        }
      }

      void loadApplicationUpdates();

      const subscription = AppState.addEventListener(
        "change",
        (state) => {
          if (
            state === "active" &&
            (previousAppState === "background" ||
              previousAppState === "inactive")
          ) {
            void loadApplicationUpdates();
          }

          previousAppState = state;
        },
      );

      return () => {
        isActive = false;
        subscription.remove();
      };
    }, []),
  );

  // Track deliberate announcement selection.
  // Repeated callbacks for the same page do not create new events.
  const selectUpdate = (index: number) => {
    const update = applicationUpdates[index];

    if (!update) return;

    if (activeUpdateRef.current === index) return;

    activeUpdateRef.current = index;
    setActiveUpdate(index);

    void trackEvent("application_update_opened", {
      update_id: update.id,
    });
  };

  const handleUpdateScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    if (!carouselWidth || applicationUpdates.length === 0) {
      return;
    }

    const page = Math.round(
      event.nativeEvent.contentOffset.x / carouselWidth,
    );

    const index = Math.max(
      0,
      Math.min(page, applicationUpdates.length - 1),
    );

    selectUpdate(index);
  };

  const goToUpdate = (index: number) => {
    if (!applicationUpdates[index]) return;

    updateScrollRef.current?.scrollTo({
      x: index * carouselWidth,
      animated: true,
    });

    selectUpdate(index);
  };

  /*
   * Number of unique minifigures
   * currently in the collection.
   */
  const uniqueFigures = collection.filter(
    (item) => item.quantity > 0,
  ).length;

  /*
   * Find the most recently scanned
   * minifigure from the preloaded catalog.
   */
  const latestMinifig =
    recentScans.length > 0
      ? minifigures.find(
        (figure) => figure.id === recentScans[0].id,
      )
      : undefined;

  const latestSeriesId = latestMinifig?.seriesId;
  const [recentSeriesMetadata, setRecentSeriesMetadata] =
    useState<RecentSeriesMetadata | null>(null);

  // Fetch only the series of the most recently scanned figure; the complete
  // set membership and ownership counts come from the existing local stores.
  useEffect(() => {
    if (!latestSeriesId) return;
    let active = true;
    void getSeriesById(latestSeriesId).then((series) => {
      if (active && series?.id === latestSeriesId) {
        setRecentSeriesMetadata(series);
      }
    }).catch((error) => {
      console.warn("[Home] Recent series metadata unavailable:", error);
    });
    return () => { active = false; };
  }, [latestSeriesId]);

  const recentSeries = recentSeriesMetadata?.id === latestSeriesId
    ? recentSeriesMetadata
    : null;
  const recentSetNumber = latestMinifig?.set ?? recentSeries?.Set;
  const recentSeriesLabel = recentSeries?.name
    ? `${recentSeries.name}${recentSetNumber ? ` · ${recentSetNumber}` : ""}`
    : recentSetNumber ? `Set ${recentSetNumber}` : "";

  const recentSetFigureIds = new Set(
    latestSeriesId
      ? minifigures.filter((figure) => figure.seriesId === latestSeriesId)
        .map((figure) => figure.id)
      : [],
  );
  const recentOwnedIds = new Set(
    collection.filter((item) => item.quantity > 0 && recentSetFigureIds.has(item.id))
      .map((item) => item.id),
  );
  const recentOwned = recentOwnedIds.size;
  const recentExpectedTotal = Number(recentSeries?.total_figures ?? 0);
  const recentTotal = Math.max(
    recentSetFigureIds.size,
    Number.isFinite(recentExpectedTotal) && recentExpectedTotal > 0
      ? recentExpectedTotal
      : 0,
  );
  const recentRemaining = Math.max(0, recentTotal - recentOwned);
  const recentPercent = recentTotal > 0 ? (recentOwned / recentTotal) * 100 : 0;

  const handleScan = () => {
    router.push("/(tabs)/scanScreen");
  };

  /*
   * Total minifigures comes from
   * the preloaded Supabase catalog.
   */
  const totalMinifigures = minifigures.length;

  const collectionPercent =
    totalMinifigures > 0
      ? Math.round(
        (uniqueFigures / totalMinifigures) * 100,
      )
      : 0;

  /*
   * Wait until the catalog has been
   * preloaded by _layout.tsx.
   */
  if (!minifiguresLoaded) {
    const hasError =
      !minifiguresLoading && !!minifiguresError;

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.catalogStatusContainer}>
          {hasError ? (
            <>
              <Ionicons
                name="cloud-offline-outline"
                size={48}
                color="#FBBF24"
              />

              <Text style={styles.catalogStatusTitle}>
                Unable to load catalog
              </Text>

              <Text style={styles.catalogStatusDescription}>
                Please check your internet connection and try again.
              </Text>

              <TouchableOpacity
                style={styles.catalogRetryButton}
                onPress={() => void loadMinifigures()}
                accessibilityRole="button"
                accessibilityLabel="Retry loading catalog"
                activeOpacity={0.8}
              >
                <Ionicons
                  name="refresh-outline"
                  size={20}
                  color="#0F172A"
                />

                <Text style={styles.catalogRetryText}>
                  Try Again
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <ActivityIndicator
                size="large"
                color="#FBBF24"
              />

              <Text style={styles.catalogStatusDescription}>
                Loading minifigures...
              </Text>
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "left", "right"]}
    >
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>
              Scan Minifigs
            </Text>

            <Text style={styles.subtitle}>
              Discover what's inside
              before you open it.
            </Text>
          </View>
          <NotificationBell />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Collection */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Collection Progress
          </Text>

          <View style={styles.progressCard}>
            <Text style={styles.progressNumber}>
              {uniqueFigures} of {totalMinifigures}
            </Text>

            <Text style={styles.progressLabel}>
              Minifigures Collected
            </Text>

            <View style={styles.progressBackground}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${collectionPercent}%`,
                  },
                ]}
              />
            </View>

            <Text style={styles.progressPercent}>
              {collectionPercent}% Complete
            </Text>

            <View style={styles.progressDivider} />

            <View style={styles.favoritesCount}>
              <Ionicons
                name="bookmark"
                size={16}
                color="#FBBF24"
              />

              <Text style={styles.favoritesCountText}>
                {favoritedFigures} Favorited{" "}
                {favoritedFigures === 1
                  ? "Minifigure"
                  : "Minifigures"}
              </Text>
            </View>
          </View>
        </View>

        {/* Scan */}

        <TouchableOpacity
          activeOpacity={0.88}
          style={styles.scanCard}
          onPress={handleScan}
        >
          <View style={styles.scanHeader}>
            <View style={styles.scanIconContainer}>
              <MaterialCommunityIcons
                name="package-variant-closed"
                size={42}
                color="#FBBF24"
              />

              <View style={styles.scanIconBadge}>
                <Ionicons
                  name="scan-outline"
                  size={14}
                  color="#111827"
                />
              </View>
            </View>

            <View style={styles.scanTextContainer}>
              <Text style={styles.scanTitle}>
                Scan a Box
              </Text>

              <Text style={styles.scanSubtitle}>
                Reveal what's inside the box
              </Text>
            </View>
          </View>

          <View style={styles.scanAction}>
            <Ionicons
              name="scan-outline"
              size={20}
              color="#111827"
            />

            <Text style={styles.scanActionText}>
              Scan Now
            </Text>
          </View>
        </TouchableOpacity>

        {/* Last Scanned Minifigure */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Last Scanned Minifigure
          </Text>

          {!latestMinifig ? (
            <View style={styles.placeholderCard}>
              <Text style={styles.placeholderText}>
                Scan your first minifigure.
              </Text>
            </View>
          ) : (
            <View style={styles.recentCard}>
              <View style={styles.recentImageBox}>
                {typeof latestMinifig.image === "string" && latestMinifig.image ? (
                  <Image
                    source={{ uri: latestMinifig.image }}
                    style={styles.recentImage}
                    resizeMode="contain"
                  />
                ) : (
                  <Ionicons name="image-outline" size={32} color="#64748B" />
                )}
              </View>

              <View style={styles.recentInfo}>
                <Text style={styles.recentName}>
                  {latestMinifig.name}
                </Text>

                {recentSeriesLabel ? (
                  <Text style={styles.recentSeries}>
                    {recentSeriesLabel}
                  </Text>
                ) : null}

                {recentTotal > 0 ? (
                  <View style={styles.recentSetProgress}>
                    <View style={styles.recentSetProgressHeader}>
                      <Text style={styles.recentSetProgressLabel}>Set progress</Text>
                      <Text style={styles.recentSetProgressCount}>
                        {recentOwned}/{recentTotal}
                      </Text>
                    </View>
                    <View
                      style={styles.recentSetProgressTrack}
                      accessibilityRole="progressbar"
                      accessibilityLabel={`${recentSeriesLabel || "Set"} collection progress`}
                      accessibilityValue={{ min: 0, max: recentTotal, now: recentOwned }}
                    >
                      <View
                        style={[
                          styles.recentSetProgressFill,
                          { width: `${recentPercent}%` },
                          recentRemaining === 0 && styles.recentSetProgressComplete,
                        ]}
                      />
                    </View>
                    <Text style={styles.recentSetProgressCaption}>
                      {recentRemaining === 0 ? "Set complete!" : `${recentRemaining} remaining`}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          )}
        </View>

        {/* Application Updates */}

        <View style={styles.section}>
          <View style={styles.updateSectionHeader}>
            <Text
              style={[
                styles.sectionTitle,
                styles.updateSectionTitle,
              ]}
            >
              Application Updates
            </Text>

            {applicationUpdates.length > 1 ? (
              <Text style={styles.updateCounter}>
                {activeUpdate + 1} / {applicationUpdates.length}
              </Text>
            ) : null}
          </View>

          {updateLoading ? (
            <View
              style={[
                styles.placeholderCard,
                styles.updateLoadingRow,
              ]}
            >
              <ActivityIndicator color="#FBBF24" />

              <Text style={styles.updateStatusText}>
                Loading application updates...
              </Text>
            </View>
          ) : applicationUpdates.length === 0 ? (
            <View style={styles.placeholderCard}>
              <Text style={styles.placeholderText}>
                {updateError
                  ? "Application updates couldn't be loaded. Please try again later."
                  : "No application updates available right now."}
              </Text>
            </View>
          ) : (
            <>
              {applicationUpdates.length > 1 ? (
                <View style={[styles.updatePagination, { marginTop: 0, marginBottom: 4 }]}>
                  {applicationUpdates.map((update, index) => (
                    <TouchableOpacity
                      key={update.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Show update ${index + 1} of ${applicationUpdates.length}`}
                      accessibilityState={{
                        selected: activeUpdate === index,
                      }}
                      onPress={() => goToUpdate(index)}
                      style={styles.updateDotButton}
                    >
                      <View
                        style={[
                          styles.updateDot,
                          activeUpdate === index &&
                          styles.updateDotActive,
                        ]}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}

              <View
                onLayout={({ nativeEvent }) => {
                  const width = nativeEvent.layout.width;

                  if (width !== carouselWidth) {
                    setCarouselWidth(width);
                    setUpdateHeights({});

                    activeUpdateRef.current = 0;
                    setActiveUpdate(0);

                    updateScrollRef.current?.scrollTo({
                      x: 0,
                      animated: false,
                    });
                  }
                }}
              >
                {carouselWidth > 0 ? (
                  <>
                    {/* Measure each card independently of the visible carousel height. */}
                    <View
                      pointerEvents="none"
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                      style={[styles.updateMeasureContainer, { width: carouselWidth }]}
                    >
                      {applicationUpdates.map((update) => (
                        <View
                          key={`${update.id}:${carouselWidth}`}
                          onLayout={({ nativeEvent }) => {
                            const height = nativeEvent.layout.height;
                            if (height <= 0) return;
                            setUpdateHeights((previous) =>
                              previous[update.id] === height
                                ? previous
                                : { ...previous, [update.id]: height },
                            );
                          }}
                        >
                          <UpdateCard update={update} />
                        </View>
                      ))}
                    </View>
                    <ScrollView
                      style={[styles.updateCarousel, activeCardHeight !== undefined ? { height: activeCardHeight } : undefined]}
                      ref={updateScrollRef}
                      horizontal
                      pagingEnabled
                      nestedScrollEnabled
                      directionalLockEnabled
                      showsHorizontalScrollIndicator={false}
                      onMomentumScrollEnd={handleUpdateScroll}
                      onScrollEndDrag={handleUpdateScroll}
                      scrollEnabled={applicationUpdates.length > 1}
                      contentContainerStyle={
                        styles.updateCarouselContent
                      }
                    >
                      {applicationUpdates.map((update) => (
                        <View
                          key={update.id}
                          style={[styles.updatePage, { width: carouselWidth }]}
                        >
                          <UpdateCard update={update} />
                        </View>
                      ))}
                    </ScrollView>
                  </>
                ) : null}
              </View>

              {updateError ? (
                <Text style={styles.updateRefreshNotice}>
                  Unable to refresh. Showing previously loaded updates.
                </Text>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      {/* Anchored Home advertisement */}

      <View style={styles.anchoredAdContainer}>
        <AdBanner placement="home" />
      </View>
    </SafeAreaView>
  );
}
