import ForceUpdateScreen from "@/app/components/updates/ForceUpdateScreen";
import {
  initializeAdsWithConsent,
  retryAdsInitializationIfNeeded,
} from "@/services/adsService";
import { trackScreen } from "@/services/analytics";
import { startAppReviewUsageTracking } from "@/services/appReview";
import {
  AppVersionCheckResult,
  checkAppVersion,
} from "@/services/appVersionService";
import { useMinifigureStore } from "@/store/minifigureStore";
import { useNotificationInboxStore } from "@/store/notificationInboxStore";

import { registerForPushNotifications } from "@/services/notificationService";
import * as Notifications from "expo-notifications";
import { router, Stack, useRootNavigationState, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";

// Keep the native splash screen visible while the app initializes.
void SplashScreen.preventAutoHideAsync().catch((error) => {
  console.warn("Failed to retain splash screen:", error);
});

// Limit routine catalog checks when returning from the background.
const CATALOG_REFRESH_INTERVAL_MS = 5 * 60 * 1000;
const STARTUP_VERSION_WAIT_MS = 5000;

// Normalize route names and avoid tracking an uninitialized route.
function getAnalyticsScreenName(
  segments: readonly string[],
): string | null {
  if (segments.length === 0) {
    return null;
  }

  const route = segments.join("/");

  if (
    route === "(tabs)" ||
    route === "(tabs)/index" ||
    route === "index"
  ) {
    return "home";
  }

  return route;
}

export default function RootLayout() {
  const loadMinifigures = useMinifigureStore(
    (state) => state.loadMinifigures,
  );

  const [isReady, setIsReady] = useState(false);

  const [versionResult, setVersionResult] =
    useState<AppVersionCheckResult | null>(null);

  const versionCheckInProgress = useRef(false);
  const versionCheckSequence = useRef(0);

  // Analytics screen tracking.
  const segments = useSegments();
  const screenName = getAnalyticsScreenName(segments);
  const previousScreen = useRef<string | null>(null);
  const navigationState = useRootNavigationState();
  const pendingInboxOpen = useNotificationInboxStore((state) => state.pendingOpen);
  const handledInboxResponses = useRef(new Set<string>());

  // Catalog refresh tracking.
  const catalogRefreshInProgress = useRef(false);
  const lastCatalogCheckAt = useRef(0);
  const pendingCatalogRefresh = useRef(false);

  // Prevent processing the same notification twice.
  const handledNotifications = useRef(
    new Set<string>(),
  );

  const previousAppState = useRef(
    AppState.currentState,
  );
  const notificationRegistrationReady = useRef(false);

  // A notification tap can arrive before the tab navigator or Home catalog
  // is ready. Keep the request pending until Home's bell consumes it.
  useEffect(() => {
    if (
      !isReady || versionResult?.updateRequired ||
      !navigationState?.key || !pendingInboxOpen || screenName === "home"
    ) {
      return;
    }
    router.navigate("/(tabs)");
  }, [
    isReady,
    versionResult?.updateRequired,
    navigationState?.key,
    pendingInboxOpen,
    screenName,
  ]);

  // Track navigation only after the route is initialized.
  useEffect(() => {
    if (
      !isReady ||
      versionResult?.updateRequired ||
      !screenName
    ) {
      return;
    }

    if (previousScreen.current === screenName) {
      return;
    }

    previousScreen.current = screenName;

    void trackScreen(screenName);
  }, [
    screenName,
    isReady,
    versionResult?.updateRequired,
  ]);

  // Check the minimum supported app version.
  const refreshAppVersion = useCallback(async () => {
    if (versionCheckInProgress.current) {
      return;
    }

    versionCheckInProgress.current = true;

    const sequence = ++versionCheckSequence.current;

    try {
      const result = await checkAppVersion();

      if (sequence === versionCheckSequence.current) {
        setVersionResult(result);
      }
    } catch (error) {
      console.warn(
        "Failed to check app version:",
        error,
      );
    } finally {
      versionCheckInProgress.current = false;
    }
  }, []);

  // Refresh the catalog using the existing store and cache.
  const refreshCatalog = useCallback(
    async (
      reason: string,
      force = false,
    ): Promise<void> => {
      if (versionResult?.updateRequired) {
        return;
      }

      if (catalogRefreshInProgress.current) {
        if (force) {
          pendingCatalogRefresh.current = true;
        }

        console.log(
          "[Catalog] Refresh already in progress.",
        );

        return;
      }

      if (useMinifigureStore.getState().loading) {
        console.log(
          "[Catalog] Catalog store is already loading.",
        );

        return;
      }

      const now = Date.now();

      const timeSinceLastCheck =
        now - lastCatalogCheckAt.current;

      if (
        !force &&
        useMinifigureStore.getState().loaded &&
        timeSinceLastCheck >= 0 &&
        timeSinceLastCheck <
        CATALOG_REFRESH_INTERVAL_MS
      ) {
        console.log(
          "[Catalog] Refresh skipped: cooldown active.",
        );

        return;
      }

      catalogRefreshInProgress.current = true;

      try {
        do {
          pendingCatalogRefresh.current = false;

          lastCatalogCheckAt.current = Date.now();

          console.log(
            `[Catalog] Refresh requested: ${reason}`,
          );

          await loadMinifigures();

          const catalogError =
            useMinifigureStore.getState().error;

          if (catalogError) {
            console.warn(
              "[Catalog] Refresh failed. Keeping cached catalog.",
            );
          } else {
            console.log(
              "[Catalog] Refresh check completed.",
            );
          }
        } while (pendingCatalogRefresh.current);
      } catch (error) {
        console.warn(
          "[Catalog] Refresh failed:",
          error,
        );
      } finally {
        catalogRefreshInProgress.current = false;
      }
    },
    [
      loadMinifigures,
      versionResult?.updateRequired,
    ],
  );

  // Start network-dependent work without blocking the native splash screen.
  useEffect(() => {
    let isActive = true;

    const markReady = () => {
      if (isActive) {
        setIsReady(true);
      }
    };

    // Give the minimum-version check a short head start. A delayed
    // response can still display ForceUpdateScreen when it arrives.
    const startupTimer = setTimeout(
      markReady,
      STARTUP_VERSION_WAIT_MS,
    );

    void refreshAppVersion().finally(() => {
      clearTimeout(startupTimer);
      markReady();
    });

    // The Home screen handles catalog loading, errors and retries.
    void loadMinifigures()
      .catch((error) => {
        console.error(
          "Failed to load minifigures:",
          error,
        );
      })
      .finally(() => {
        lastCatalogCheckAt.current = Date.now();
      });

    return () => {
      isActive = false;
      clearTimeout(startupTimer);
    };
  }, [loadMinifigures, refreshAppVersion]);

  // Recheck the app version and catalog when returning
  // from the background.
  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      (nextState) => {
        console.log(
          "[AppState] State changed:",
          previousAppState.current,
          "->",
          nextState,
        );

        const wasInBackground =
          previousAppState.current === "background" ||
          previousAppState.current === "inactive";

        previousAppState.current = nextState;

        if (
          nextState === "active" &&
          wasInBackground &&
          isReady
        ) {
          void refreshAppVersion();

          if (!versionResult?.updateRequired) {
            void refreshCatalog("app_resume");

            // Once startup consent is complete, recheck registration on
            // foreground without requesting notification permission again.
            if (notificationRegistrationReady.current) {
              void registerForPushNotifications({ allowPermissionPrompt: false }).catch(
                (error) => {
                  console.warn("Failed to refresh device registration:", error);
                },
              );
            }

            void retryAdsInitializationIfNeeded().catch(
              (error) => {
                console.warn(
                  "Failed to retry ad initialization:",
                  error,
                );
              },
            );
          }
        }
      },
    );

    return () => {
      subscription.remove();
    };
  }, [
    isReady,
    versionResult?.updateRequired,
    refreshAppVersion,
    refreshCatalog,
  ]);

  // Handle catalog and standalone notifications received or opened.
  useEffect(() => {
    if (
      !isReady ||
      versionResult?.updateRequired
    ) {
      return;
    }

    let isActive = true;

    const handleCatalogNotification = (
      notification: Notifications.Notification,
      reason: string,
    ) => {
      if (!isActive) {
        return;
      }

      const request = notification.request;
      const data = request.content.data;

      // Ignore isolated test notifications and unrelated pushes.
      if (data?.type !== "catalog_update") {
        console.log(
          "[Notifications] Non-catalog notification ignored.",
        );

        return;
      }

      const notificationId =
        typeof data?.notificationId === "string" &&
          data.notificationId.length > 0
          ? data.notificationId
          : request.identifier;

      // A notification may be received and subsequently opened.
      // Avoid performing two refreshes for the same notification.
      if (
        handledNotifications.current.has(
          notificationId,
        )
      ) {
        console.log(
          "[Notifications] Catalog notification already handled.",
          notificationId,
        );

        return;
      }

      // Keep the in-memory history bounded.
      if (
        handledNotifications.current.size >= 100
      ) {
        const oldestId =
          handledNotifications.current.values()
            .next().value;

        if (oldestId !== undefined) {
          handledNotifications.current.delete(
            oldestId,
          );
        }
      }

      handledNotifications.current.add(
        notificationId,
      );

      console.log(
        `[Notifications] Catalog update: ${reason}`,
        notificationId,
      );

      // Actual catalog notifications bypass the cooldown.
      void refreshCatalog(reason, true);
    };

    const handleIncomingNotification = (
      notification: Notifications.Notification,
      reason: "notification_received" | "notification_opened",
    ) => {
      if (!isActive) return;

      if (notification.request.content.data?.type === "app_notification") {
        const inbox = useNotificationInboxStore.getState();
        if (reason === "notification_received") {
          // Update the unread badge without interrupting the user.
          inbox.requestRefresh();
        } else {
          // Only deduplicate taps, not the earlier receipt of the same push.
          const requestId = notification.request.identifier;
          const handled = handledInboxResponses.current;
          if (handled.has(requestId)) return;
          if (handled.size >= 100) {
            const oldest = handled.values().next().value;
            if (oldest !== undefined) handled.delete(oldest);
          }
          handled.add(requestId);
          inbox.requestOpen(requestId);
        }

        console.log(`[Notifications] Standalone notification: ${reason}`);
        return;
      }
      handleCatalogNotification(notification, reason);
    };

    // Notification received while the app is running.
    const receivedSubscription =
      Notifications.addNotificationReceivedListener(
        (notification) => {
          handleIncomingNotification(
            notification,
            "notification_received",
          );
        },
      );

    const handleNotificationResponse = (
      response: Notifications.NotificationResponse,
    ) => {
      handleIncomingNotification(
        response.notification,
        "notification_opened",
      );

      // Avoid handling an old response on subsequent launches.
      void Notifications
        .clearLastNotificationResponseAsync()
        .catch((error) => {
          console.warn(
            "[Notifications] Failed to clear notification response:",
            error,
          );
        });
    };

    // User taps a notification.
    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener(
        handleNotificationResponse,
      );

    // Handle notifications that opened a previously closed app.
    void Notifications
      .getLastNotificationResponseAsync()
      .then((response) => {
        if (!isActive || !response) {
          return;
        }

        handleNotificationResponse(response);
      })
      .catch((error) => {
        console.warn(
          "[Notifications] Failed to read initial response:",
          error,
        );
      });

    return () => {
      isActive = false;
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [
    isReady,
    versionResult?.updateRequired,
    refreshCatalog,
  ]);

  // Hide the splash screen after initialization.
  useEffect(() => {
    if (isReady) {
      void SplashScreen.hideAsync().catch((error) => {
        console.warn(
          "Failed to hide splash screen:",
          error,
        );
      });
    }
  }, [isReady]);

  // Keep consent and notification permission prompts sequential, but
  // do not let either service block rendering or splash dismissal.
  useEffect(() => {
    if (!isReady || versionResult?.updateRequired) {
      return;
    }

    let isActive = true;

    async function initializeOptionalServices() {
      try {
        await initializeAdsWithConsent();
      } catch (error) {
        console.warn(
          "Failed to prepare ads:",
          error,
        );
      }

      if (!isActive) return;

      notificationRegistrationReady.current = true;
      try {
        await registerForPushNotifications();
      } catch (error) {
        console.warn(
          "Failed to register push notifications:",
          error,
        );
      }
    }

    void initializeOptionalServices();

    return () => {
      isActive = false;
      notificationRegistrationReady.current = false;
    };
  }, [isReady, versionResult?.updateRequired]);

  // Track foreground usage for native review eligibility.
  useEffect(() => {
    if (!isReady || versionResult?.updateRequired) {
      return;
    }

    return startAppReviewUsageTracking();
  }, [isReady, versionResult?.updateRequired]);

  // Wait only for the bounded initial version-check window.
  if (!isReady) {
    return null;
  }

  // Block unsupported app versions.
  if (
    versionResult?.updateRequired &&
    versionResult.storeUrl
  ) {
    return (
      <ForceUpdateScreen
        currentVersion={versionResult.currentVersion}
        latestVersion={versionResult.latestVersion}
        storeUrl={versionResult.storeUrl}
      />
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
