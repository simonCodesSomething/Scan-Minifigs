
import { useCallback, useRef, useState } from "react";

import AdBanner from "@/app/components/ads/adBanner";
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
  const updateScrollRef = useRef<ScrollView>(null);
  const updateIdsRef = useRef("");

  // Track the selected announcement synchronously.
  const activeUpdateRef = useRef(0);

  const [updateLoading, setUpdateLoading] = useState(true);
  const [updateError, setUpdateError] = useState(false);

  // Check review eligibility only while Home is focused and
  // after the minifigure catalog has finished loading.
  useFocusEffect(
    useCallback(() => {
      if (!minifiguresLoaded) return;

      const timeout = setTimeout(() => {
        void maybeRequestAppReview();
      }, 1000);

      return () => clearTimeout(timeout);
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
        <Text style={styles.title}>
          Scan Minifigs
        </Text>

        <Text style={styles.subtitle}>
          Discover what's inside
          before you open it.
        </Text>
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
              <Image
                source={{
                  uri: latestMinifig.image,
                }}
                style={styles.recentImage}
              />

              <View style={styles.recentInfo}>
                <Text style={styles.recentName}>
                  {latestMinifig.name}
                </Text>

                <Text style={styles.recentSeries}>
                  Set {latestMinifig.set}
                </Text>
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
              <View
                onLayout={({ nativeEvent }) => {
                  const width = nativeEvent.layout.width;

                  if (width !== carouselWidth) {
                    setCarouselWidth(width);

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
                  <ScrollView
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
                    {applicationUpdates.map((update) => {
                      const publishedDate = new Date(
                        update.published_at,
                      );

                      const dateLabel = Number.isNaN(
                        publishedDate.getTime(),
                      )
                        ? ""
                        : publishedDate.toLocaleDateString(
                          "en-US",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          },
                        );

                      return (
                        <View
                          key={update.id}
                          style={[
                            styles.updatePage,
                            { width: carouselWidth },
                          ]}
                        >
                          <View style={styles.updateCard}>
                            <View style={styles.updateHeader}>
                              <View
                                style={styles.updateCategoryBadge}
                              >
                                <Text
                                  style={styles.updateCategoryText}
                                >
                                  {getCategoryLabel(update.category)}
                                </Text>
                              </View>

                              {dateLabel ? (
                                <Text style={styles.updateDate}>
                                  {dateLabel}
                                </Text>
                              ) : null}
                            </View>

                            <Text style={styles.updateTitle}>
                              {update.title}
                            </Text>

                            <Text style={styles.updateDescription}>
                              {update.description}
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                  </ScrollView>
                ) : null}
              </View>

              {applicationUpdates.length > 1 ? (
                <View style={styles.updatePagination}>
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
