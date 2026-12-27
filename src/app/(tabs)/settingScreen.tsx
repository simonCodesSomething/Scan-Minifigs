import { trackEvent } from "@/services/analytics";
import { styles } from "@/styles/screens/settings.styles";
import { Ionicons } from "@expo/vector-icons";
import { useIAP } from "expo-iap";
import { router } from "expo-router";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SUPPORT_PRODUCT_ID = "support_scan_minifigs_199";

const SHARE_URL =
  "https://scanminifigsapp.com/?utm_source=scan_minifigs_app&utm_medium=share&utm_campaign=app_share";

export default function SettingsScreen() {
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

  const handleShare = async () => {
    void trackEvent("app_share_tap", {
      source: "more",
    });

    try {
      await Share.share({
        title: "Scan-Minifigs",
        message:
          "Collect LEGO minifigures? Try Scan-Minifigs!\n\n" +
          "Discover what's inside mystery boxes before opening them, " +
          "avoid unwanted duplicates, and track your collection.\n\n" +
          SHARE_URL,
      });
    } catch (error) {
      console.error("Failed to share Scan-Minifigs:", error);

      Alert.alert(
        "Unable to share",
        "Please try sharing Scan-Minifigs again."
      );
    }
  };

  const handleAbout = () => {
    router.push("/about");
  };

  const handlePrivacy = () => {
    router.push("/privacy-policy");
  };

  const handleTerms = () => {
    router.push("/terms-of-use");
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>App Info</Text>

        <Text style={styles.subtitle}>
          Manage your Minifigure Scanner app.
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Support */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support</Text>

          <Pressable
            onPress={handleSupport}
            style={({ pressed }) => [
              styles.supportCard,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.supportIcon}>
              <Ionicons
                name="heart-outline"
                size={25}
                color="#FBBF24"
              />
            </View>

            <View style={styles.supportInfo}>
              <Text style={styles.supportTitle}>
                Support Scan-Minifigs
              </Text>

              <Text style={styles.supportSubtitle}>
                Support continued development for $1.99.
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={22}
              color="#64748B"
            />
          </Pressable>

          {/* Rate Scan-Minifigs */}
          <Pressable
            onPress={() =>
              Linking.openURL(
                "https://play.google.com/store/apps/details?id=com.simonreact.scanminifigs",
              )
            }
            style={({ pressed }) => [
              styles.supportCard,
              styles.ratingCard,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.supportIcon}>
              <Ionicons
                name="star-outline"
                size={25}
                color="#FBBF24"
              />
            </View>

            <View style={styles.supportInfo}>
              <Text style={styles.supportTitle}>
                Rate Scan-Minifigs
              </Text>

              <Text style={styles.supportSubtitle}>
                Share your feedback on Google Play.
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={22}
              color="#64748B"
            />
          </Pressable>

          {/* Share Scan-Minifigs */}
          <Pressable
            onPress={handleShare}
            accessibilityRole="button"
            accessibilityLabel="Share Scan-Minifigs"
            accessibilityHint="Opens your device sharing menu"
            style={({ pressed }) => [
              styles.supportCard,
              styles.ratingCard,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.supportIcon}>
              <Ionicons
                name="share-social-outline"
                size={25}
                color="#FBBF24"
              />
            </View>

            <View style={styles.supportInfo}>
              <Text style={styles.supportTitle}>
                Share Scan-Minifigs
              </Text>

              <Text style={styles.supportSubtitle}>
                Invite other collectors to discover Scan-Minifigs.
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={22}
              color="#64748B"
            />
          </Pressable>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>

          <View style={styles.menuCard}>
            <Pressable
              onPress={handleAbout}
              style={({ pressed }) => [
                styles.menuItem,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.menuIcon}>
                <Ionicons
                  name="information-circle-outline"
                  size={23}
                  color="#FBBF24"
                />
              </View>

              <Text style={styles.menuText}>About</Text>

              <Ionicons
                name="chevron-forward"
                size={22}
                color="#64748B"
              />
            </Pressable>

            <View style={styles.itemDivider} />

            <Pressable
              onPress={handlePrivacy}
              style={({ pressed }) => [
                styles.menuItem,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.menuIcon}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={23}
                  color="#FBBF24"
                />
              </View>

              <Text style={styles.menuText}>
                Privacy Policy
              </Text>

              <Ionicons
                name="chevron-forward"
                size={22}
                color="#64748B"
              />
            </Pressable>

            <View style={styles.itemDivider} />

            <Pressable
              onPress={handleTerms}
              style={({ pressed }) => [
                styles.menuItem,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.menuIcon}>
                <Ionicons
                  name="document-text-outline"
                  size={23}
                  color="#FBBF24"
                />
              </View>

              <Text style={styles.menuText}>Terms</Text>

              <Ionicons
                name="chevron-forward"
                size={22}
                color="#64748B"
              />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}