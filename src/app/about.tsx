import { Ionicons } from "@expo/vector-icons";
import * as Application from "expo-application";
import { useIAP } from "expo-iap";
import * as MailComposer from "expo-mail-composer";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getNotificationSettingsStatus,
  openNotificationSettings,
  registerForPushNotifications,
} from "@/services/notificationService";
import { styles } from "@/styles/screens/about.styles";

export default function AboutScreen() {
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async (resumed = false) => {
      try {
        const enabled = await getNotificationSettingsStatus();
        if (mounted) setNotificationsEnabled(enabled);
        // Register newly authorized devices after returning from settings.
        if (resumed && enabled) void registerForPushNotifications();
      } catch {
        if (mounted) setNotificationsEnabled(null);
      }
    };
    void load();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void load(true);
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const handleNotificationSettings = async () => {
    try {
      await openNotificationSettings();
    } catch {
      Alert.alert("Unable to Open Settings", "Open your device settings to manage Scan Minifigs notifications.");
    }
  };

  const SUPPORT_PRODUCT_ID = "support_scan_minifigs_199";

  const {
    connected,
    requestPurchase,
    finishTransaction,
  } = useIAP({
    onPurchaseSuccess: async (purchase) => {
      try {
        await finishTransaction({
          purchase,
          isConsumable: true,
        });
      } catch (error) {
        console.error("Failed to finish support purchase:", error);
      }
    },
    onPurchaseError: (error) => {
      console.error("Support purchase failed:", error);
    },
  });
  
const handleSupport = async () => {
  try {
    if (!connected) {
      console.log("Google Play Billing is not connected.");
      return;
    }

    await requestPurchase({
      request: {
        google: {
          skus: [SUPPORT_PRODUCT_ID],
        },
      },
      type: "in-app",
    });
  } catch (error) {
    console.error("Support purchase failed:", error);
  }
};

  const handleReportCode = async () => {
    const email = "developersims@icloud.com";
    const subject = "New Scan Minifigs Data Matrix Code";
    const body =
      "Data Matrix Code:\n\n" +
      "Series:\n\n" +
      "Minifigure:\n\n";

    const url = `mailto:${email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;

    try {
      if (Platform.OS === "ios") {
        const available = await MailComposer.isAvailableAsync();

        if (!available) {
          Alert.alert(
            "Email Not Available",
            `Please configure an email account on this device to send the code to ${email}.`
          );
          return;
        }

        await MailComposer.composeAsync({
          recipients: [email],
          subject,
          body,
        });
        return;
      }

      if (Platform.OS === "android") {
        await Linking.openURL(url);
        return;
      }

      const supported = await Linking.canOpenURL(url);

      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert(
          "Email Not Available",
          `No email app is available on this device. You can send the code to ${email}.`
        );
      }
    } catch (error) {
      console.error("Unable to open email:", error);

      Alert.alert(
        "Unable to Open Email",
        `Please send the code to ${email}.`
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>About</Text>

            <Text style={styles.subtitle}>
              Learn more about Scan Minifigs and how it helps
              you manage your collection.
            </Text>
          </View>

          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.closeButton,
              pressed && styles.closeButtonPressed,
            ]}
          >
            <Ionicons
              name="close"
              size={24}
              color="#FFFFFF"
            />
          </Pressable>
        </View>

        {/* App Overview */}
        <View style={[styles.card, { flexDirection: "column", alignItems: "center" }]}>
          <View style={{ width: "100%", flexDirection: "row", justifyContent: "center", marginBottom: 12 }}>
            <View style={[styles.iconContainer, { alignSelf: "center", margin: 0, marginLeft: 0, marginRight: 0, marginBottom: 0 }]}>
              <Ionicons name="scan-outline" size={32} color="#FBBF24" />
            </View>
          </View>

          <Text style={[styles.cardTitle, { textAlign: "center", alignSelf: "center", width: "100%", marginLeft: 0, marginRight: 0, marginTop: 0, marginBottom: 12 }]}>
            Scan Minifigs
          </Text>

          <Text style={[styles.cardText, { textAlign: "center", alignSelf: "stretch", marginBottom: 12 }]}>
            Scan Minifigs is an independent collector tool designed
            to help you identify and keep track of your LEGO
            Minifigure collection.
          </Text>

          <Text style={[styles.cardText, { textAlign: "center", alignSelf: "stretch", marginBottom: 12 }]}>
            Scanning is supported for Series 25 figures with
            supported Data Matrix codes, generally from
            mid-production onward, as well as supported series
            produced after Series 25. Earlier figures and
            production runs without supported codes are provided
            as collection lists only.
          </Text>

          <Text style={[styles.cardText, { textAlign: "center", alignSelf: "stretch" }]}>
            Scan supported minifigure Data Matrix codes to quickly
            identify figures, browse supported series, and keep
            track of the Minifigures you have discovered.
          </Text>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <Pressable
            onPress={handleNotificationSettings}
            accessibilityRole="button"
            accessibilityLabel="Manage catalog update notifications in device settings"
            style={({ pressed }) => [styles.infoCard, pressed && { opacity: 0.7 }]}
          >
            <Ionicons name="notifications-outline" size={24} color="#208AEF" />
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Catalog Updates</Text>
              <Text style={styles.infoText}>
                Manage notifications about new sets, minifigures and scanning codes in your device settings.
              </Text>
              <Text style={styles.infoText}>
                {notificationsEnabled === null ? "Open notification settings" :
                  notificationsEnabled ? "Notifications enabled" : "Notifications disabled"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#777777" />
          </Pressable>
        </View>

        {/* What We Do */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            What You Can Do
          </Text>

          <View style={styles.infoCard}>
            <Ionicons
              name="scan-outline"
              size={24}
              color="#2563EB"
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Scan</Text>

              <Text style={styles.infoText}>
                Identify supported LEGO Minifigures by scanning
                their Data Matrix codes.
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Ionicons
              name="albums-outline"
              size={24}
              color="#22C55E"
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Collect</Text>

              <Text style={styles.infoText}>
                Keep track of the Minifigures you have discovered
                and organize your collection.
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Ionicons
              name="stats-chart-outline"
              size={24}
              color="#FBBF24"
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>
                Track Progress
              </Text>

              <Text style={styles.infoText}>
                See your collection progress across supported
                Minifigure series.
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Ionicons
              name="library-outline"
              size={24}
              color="#A855F7"
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>
                Browse Series
              </Text>

              <Text style={styles.infoText}>
                Explore supported LEGO Minifigure series and
                discover the figures included in each collection.
              </Text>
            </View>
          </View>
        </View>

        {/* Help Improve Scanning */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Help Improve Scanning
          </Text>

          <View style={[styles.card, { flexDirection: "column", alignItems: "center" }]}>
            <View style={{ width: "100%", flexDirection: "row", justifyContent: "center", marginBottom: 12 }}>
              <View style={[styles.iconContainer, { alignSelf: "center", margin: 0, marginLeft: 0, marginRight: 0, marginBottom: 0 }]}>
              <Ionicons
                name="mail-outline"
                size={32}
                color="#FFFFFF"
              />
              </View>
            </View>

            <Text style={[styles.cardTitle, { textAlign: "center", alignSelf: "center", width: "100%", marginLeft: 0, marginRight: 0, marginTop: 0, marginBottom: 12 }]}>
              Found a New Code?
            </Text>

            <Text style={[styles.cardText, { textAlign: "center", alignSelf: "stretch", marginBottom: 12 }]}>
              Found a Data Matrix code that Scan Minifigs does not
              recognize? You can help expand scanning support by
              sending the code to us.
            </Text>

            <Text style={[styles.cardText, { textAlign: "center", alignSelf: "stretch", marginBottom: 12 }]}>
              If possible, include the scanned code along with the
              Minifigure series and figure name. Submitted codes
              may be reviewed and added to the catalog to help
              support future scans.
            </Text>

            <Pressable
              onPress={handleReportCode}
              style={({ pressed }) => [
                styles.supportButton,
                { alignSelf: "stretch", width: "100%", justifyContent: "center", marginTop: 4 },
                pressed && styles.supportButtonPressed,
              ]}
            >
              <Ionicons
                name="mail-outline"
                size={20}
                color="#111827"
              />

              <Text style={styles.supportButtonText}>
                Send New Code
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Support */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Support the App
          </Text>

          <View style={[styles.card, { flexDirection: "column", alignItems: "center" }]}>
            <View style={{ width: "100%", flexDirection: "row", justifyContent: "center", marginBottom: 12 }}>
              <View style={[styles.iconContainer, { alignSelf: "center", margin: 0, marginLeft: 0, marginRight: 0, marginBottom: 0 }]}>
              <Ionicons
                name="heart-outline"
                size={32}
                color="#FFFFFF"
              />
              </View>
            </View>

            <Text style={[styles.cardTitle, { textAlign: "center", alignSelf: "center", width: "100%", marginLeft: 0, marginRight: 0, marginTop: 0, marginBottom: 12 }]}>
              Enjoying Scan Minifigs?
            </Text>

            <Text style={[styles.cardText, { textAlign: "center", alignSelf: "stretch", marginBottom: 12 }]}>
              Scan Minifigs is made for collectors who want a
              simple way to identify and keep track of their
              Minifigures.
            </Text>

            <Text style={[styles.cardText, { textAlign: "center", alignSelf: "stretch", marginBottom: 12 }]}>
              If you find the app useful, you can optionally
              support continued development, maintenance, and the
              addition of support for more Minifigure series.
            </Text>

            <Pressable
              onPress={handleSupport}
              style={({ pressed }) => [
                styles.supportButton,
                { alignSelf: "stretch", width: "100%", justifyContent: "center", marginTop: 4 },
                pressed && styles.supportButtonPressed,
              ]}
            >
              <Ionicons
                name="heart-outline"
                size={20}
                color="#111827"
              />

              <Text style={styles.supportButtonText}>
                Support for $1.99
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Disclaimer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { textAlign: "center", fontWeight: "600", marginBottom: 12 }]}>
            Version {Application.nativeApplicationVersion ?? "Unknown"}
          </Text>
          <Text style={styles.footerText}>
            An independent collector tool for LEGO Minifigure
            enthusiasts.
          </Text>

          <Text style={styles.copyright}>
            LEGO®, the LEGO® logo, and LEGO® Minifigures are
            trademarks of the LEGO Group. Scan Minifigs is an
            independent app and is not affiliated with, sponsored,
            authorized, or endorsed by the LEGO Group.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
