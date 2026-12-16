
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { AdsConsentPrivacyOptionsRequirementStatus } from "react-native-google-mobile-ads";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  manageAdsPrivacyChoices,
  refreshAdsPrivacyOptions,
} from "@/services/adsService";
import { styles } from "@/styles/screens/privacyPolicy.styles";

export default function PrivacyPolicyScreen() {
  const [privacyOptionsRequired, setPrivacyOptionsRequired] =
    useState(false);
  const privacyFormInProgress = useRef(false);

  useEffect(() => {
    let isMounted = true;

    async function checkPrivacyOptionsRequirement() {
      try {
        // Share the consent refresh with the application-wide ads service.
        const consentInfo = await refreshAdsPrivacyOptions();

        console.log("UMP consent status:", {
          privacyOptionsRequirementStatus:
            consentInfo.privacyOptionsRequirementStatus,
          canRequestAds: consentInfo.canRequestAds,
        });

        if (isMounted) {
          setPrivacyOptionsRequired(
            consentInfo.privacyOptionsRequirementStatus ===
            AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
          );
        }
      } catch (error) {
        console.warn(
          "Unable to check privacy options requirement:",
          error,
        );
      }
    }

    void checkPrivacyOptionsRequirement();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleManagePrivacyChoices() {
    if (privacyFormInProgress.current) return;
    privacyFormInProgress.current = true;

    try {
      const { formShown, consentInfo } =
        await manageAdsPrivacyChoices();

      setPrivacyOptionsRequired(
        consentInfo.privacyOptionsRequirementStatus ===
        AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
      );

      if (!formShown) {
        Alert.alert(
          "Privacy options unavailable",
          "There are currently no additional privacy options to manage.",
        );
      }
    } catch (error) {
      console.warn("Unable to display privacy options:", error);

      Alert.alert(
        "Unable to open privacy options",
        "Please try again later.",
      );
    } finally {
      privacyFormInProgress.current = false;
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Privacy Policy</Text>

            <Text style={styles.subtitle}>
              How Scan Minifigs collects, uses, and protects
              information.
            </Text>
          </View>

          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.closeButton,
              pressed && styles.closeButtonPressed,
            ]}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Introduction */}
        <View style={styles.card}>
          <View style={styles.iconContainer}>
            <Ionicons
              name="shield-checkmark-outline"
              size={32}
              color="#FFFFFF"
            />
          </View>

          <Text style={styles.cardTitle}>Your Privacy</Text>

          <Text style={styles.cardText}>
            Scan Minifigs is designed to help you identify and
            manage your LEGO Minifigure collection.
          </Text>

          <Text style={styles.cardText}>
            We aim to collect and process only the information
            necessary to operate, maintain, and improve the app.
          </Text>

          <Text style={styles.cardText}>
            Last updated: December 16, 2026
          </Text>
        </View>

        {/* Information We Collect */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Information We Collect
          </Text>

          <View style={styles.infoCard}>
            <Ionicons
              name="camera-outline"
              size={24}
              color="#2563EB"
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Camera Access</Text>

              <Text style={styles.infoText}>
                Scan Minifigs requests access to your device camera
                so the app can scan Data Matrix codes on supported
                Minifigure packaging.
              </Text>

              <Text style={styles.infoText}>
                Camera access is used for scanning and is not used
                to identify you or collect photographs or videos
                for storage by Scan Minifigs.
              </Text>

              <Text style={styles.infoText}>
                Camera images and video frames are not included
                in the custom analytics events sent to Firebase
                Analytics.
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
              <Text style={styles.infoTitle}>
                Collection Information
              </Text>

              <Text style={styles.infoText}>
                The app stores information about Minifigures you
                have added to your collection, including quantities
                and scan history.
              </Text>

              <Text style={styles.infoText}>
                Your collection records are stored locally on
                your device. Scan Minifigs does not upload your
                complete collection database to its backend
                as part of normal collection functionality.
              </Text>

              <Text style={styles.infoText}>
                Individual collection interactions, such as adding
                or removing a Minifigure or completing a series,
                may be reported to Firebase Analytics together
                with the relevant Minifigure or series identifier.
              </Text>

              <Text style={styles.infoText}>
                These events are used to understand how collection
                features are used and to improve the app.
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Ionicons
              name="scan-outline"
              size={24}
              color="#FBBF24"
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Scanned Codes</Text>

              <Text style={styles.infoText}>
                When you scan a Data Matrix code, the code is used
                to identify the corresponding Minifigure in the
                app's catalog.
              </Text>

              <Text style={styles.infoText}>
                The scanned code may be retained locally as part
                of your scan history.
              </Text>

              <Text style={styles.infoText}>
                Successful scans may generate analytics events
                containing the identified Minifigure and series
                identifiers.
              </Text>

              <Text style={styles.infoText}>
                When a scanned code cannot be matched to the
                catalog, the seven-digit product identification
                code may be sent to Firebase Analytics to help
                identify missing or unsupported code mappings.
              </Text>

              <Text style={styles.infoText}>
                The unknown-code analytics event is limited to
                the extracted seven-digit product code and does
                not intentionally include the complete raw
                Data Matrix payload or camera images.
              </Text>
            </View>
          </View>
        </View>

        {/* Supabase */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Catalog Data and Supabase
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardText}>
              Scan Minifigs uses Supabase to host catalog
              information used by the app.
            </Text>

            <Text style={styles.cardText}>
              This catalog may include Minifigure IDs, series IDs,
              names, images, set information, and Data Matrix code
              mappings.
            </Text>

            <Text style={styles.cardText}>
              The app accesses this information through the
              Supabase REST API.
            </Text>

            <Text style={styles.cardText}>
              The catalog is application data and is not intended
              to contain your personal collection information.
            </Text>
          </View>
        </View>

        {/* Firebase Analytics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Analytics and App Usage
          </Text>

          {/* Custom Analytics Events */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Google Analytics for Firebase
            </Text>

            <Text style={styles.cardText}>
              Scan Minifigs uses Google Analytics for Firebase
              to understand how the app is used, evaluate
              feature performance, identify catalog issues,
              and improve the overall user experience.
            </Text>

            <Text style={styles.cardText}>
              The app may collect the following usage
              information through custom analytics events:
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Screen views and navigation between
              application screens.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Scanner usage and successful or
              unsuccessful scan attempts.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Minifigure and series identifiers
              associated with successful scans and collection
              interactions.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Seven-digit product identification
              codes that cannot be matched to the catalog.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Series viewed, Minifigures added or
              removed, and series completion events.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Catalog refresh outcomes, including
              successful, unsuccessful, and skipped refreshes.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Interactions with application
              announcements and updates, including the
              associated update identifier.
            </Text>
          </View>

          {/* Automatically Collected Information */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Automatically Collected Information
            </Text>

            <Text style={styles.cardText}>
              The Firebase Analytics SDK may also automatically
              collect information associated with app usage
              and the device on which the app is installed.
            </Text>

            <Text style={styles.cardText}>
              This information may include:
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} App-instance identifiers and other
              applicable device or installation identifiers.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Device model, operating system,
              platform, app version, language, and other
              technical information.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} App launches, session activity,
              engagement duration, and event timestamps.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Approximate geographic information,
              such as country or region, which may be derived
              from network information.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Advertising-related events, such as
              advertisement impressions, where applicable.
            </Text>

            <Text style={styles.cardText}>
              Analytics identifiers may allow events from the
              same app installation to be associated with one
              another. Although Scan Minifigs does not require
              a user account, this information should not be
              considered completely anonymous.
            </Text>

            <Text style={styles.cardText}>
              Scan Minifigs does not intentionally include
              names, email addresses, phone numbers, payment
              card information, camera images, notification
              tokens, or installation secrets in its custom
              analytics events.
            </Text>
          </View>

          {/* Analytics Consent */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Analytics Consent
            </Text>

            <Text style={styles.cardText}>
              Analytics storage is enabled by default in
              supported versions of the app, subject to
              applicable consent settings and privacy
              requirements.
            </Text>

            <Text style={styles.cardText}>
              Scan Minifigs uses Google's User Messaging
              Platform and Consent Mode to communicate
              supported consent choices to Google services,
              including Firebase Analytics and Google Mobile Ads.
            </Text>

            <Text style={styles.cardText}>
              Where applicable consent options are provided,
              your choices may affect analytics storage,
              advertising storage, advertising user data,
              and advertising personalization.
            </Text>

            <Text style={styles.cardText}>
              Depending on the consent configuration, Google
              services may process limited measurement or
              consent-related signals even when storage
              consent has been denied.
            </Text>
          </View>

          {/* Analytics Data Retention */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Analytics Data Retention
            </Text>

            <Text style={styles.cardText}>
              Analytics information is processed and stored
              by Google according to the applicable Google
              Analytics and Firebase retention settings,
              privacy policies, and terms.
            </Text>

            <Text style={styles.cardText}>
              We use analytics reports to understand usage
              patterns, improve scanning accuracy, maintain
              catalog coverage, and prioritize improvements.
            </Text>

            <Text style={styles.cardText}>
              Clearing app data or uninstalling Scan Minifigs
              does not automatically delete analytics
              information previously transmitted to Google.
            </Text>

            <Text style={styles.cardText}>
              You may contact the developer regarding
              applicable privacy rights or requests concerning
              analytics information.
            </Text>

            <Text style={styles.cardText}>
              For more information, please review:
            </Text>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Firebase Privacy and Security"
              onPress={() =>
                Linking.openURL("https://firebase.google.com/support/privacy/")
              }
              style={({ pressed }) => [
                styles.linkRow,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.linkText}>
                Firebase Privacy and Security
              </Text>
              <Ionicons
                name="open-outline"
                size={16}
                style={styles.linkIcon}
                accessible={false}
              />
            </Pressable>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Firebase Analytics Data Collection"
              onPress={() =>
                Linking.openURL("https://support.google.com/firebase/answer/6318039")
              }
              style={({ pressed }) => [
                styles.linkRow,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.linkText}>
                Firebase Analytics Data Collection
              </Text>
              <Ionicons
                name="open-outline"
                size={16}
                style={styles.linkIcon}
                accessible={false}
              />
            </Pressable>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Google Privacy Policy"
              onPress={() =>
                Linking.openURL("https://policies.google.com/privacy")
              }
              style={({ pressed }) => [
                styles.linkRow,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.linkText}>
                Google Privacy Policy
              </Text>
              <Ionicons
                name="open-outline"
                size={16}
                style={styles.linkIcon}
                accessible={false}
              />
            </Pressable>
          </View>
        </View>

        {/* Push Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Push Notifications
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardText}>
              Scan Minifigs offers optional notifications about
              catalog updates, new sets, and scanning codes.
              Notifications are not required to use the app's
              core features.
            </Text>

            <Text style={styles.cardText}>
              To register and deliver notifications, the app
              sends an Expo push token, a randomly generated
              installation identifier, device platform, app
              version, and registration status to our Supabase
              backend. Registration and last-seen timestamps
              are also stored. These identifiers distinguish
              app installations without requiring a user account.
            </Text>

            <Text style={styles.cardText}>
              The app uses a randomly generated installation
              secret to authenticate registration changes.
              The secret is stored in secure device storage
              and transmitted over HTTPS for verification;
              the backend stores a cryptographic hash of
              the secret. Short-lived recovery challenges
              may be used to verify ownership of an existing
              push token when installation credentials change.
            </Text>

            <Text style={styles.cardText}>
              Notifications are delivered using Expo Push
              Service and Firebase Cloud Messaging on Android,
              or Apple Push Notification service where iOS
              notifications are supported. These services
              process notification delivery identifiers and
              message data to route notifications to your device.
            </Text>

            <Text style={styles.cardText}>
              Notification registration records may be retained
              while needed for delivery and maintenance. Tokens
              reported as no longer registered may be removed.
              Recovery challenges and delivery receipt records
              are scheduled for cleanup after approximately
              24 hours, and registration and recovery rate-limit
              records after approximately seven days.
            </Text>

            <Text style={styles.cardText}>
              You can decline notification permission or change
              it in your device settings at any time. Turning
              notifications off does not automatically delete
              your existing server-side registration.
              Uninstalling the app may also leave a registration
              until it is removed during maintenance.
              You may contact the developer to request deletion
              of your notification registration information.
            </Text>
          </View>
        </View>

        {/* Information We Do Not Collect */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Information We Do Not Collect
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardText}>
              Scan Minifigs does not require you to create an
              account to use the app.
            </Text>

            <Text style={styles.cardText}>
              We do not intentionally collect your name, email
              address, phone number, or home address through
              normal use of the app.
            </Text>

            <Text style={styles.cardText}>
              We do not intentionally collect photographs or
              videos from your camera.
            </Text>

            <Text style={styles.cardText}>
              Scan Minifigs does not request precise device
              location for its scanning, collection, or
              analytics functionality. Third-party services
              may derive approximate geographic information
              from network information.
            </Text>

            <Text style={styles.cardText}>
              Scan Minifigs does not directly collect or store
              your payment card information. Payment information
              for support purchases is handled by the applicable
              app store and its payment providers.
            </Text>

            <Text style={styles.cardText}>
              If you voluntarily contact the developer for
              support or a privacy request, the information
              you provide may be used to respond to and
              resolve your request.
            </Text>
          </View>
        </View>

        {/* How Information Is Used */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            How Information Is Used
          </Text>

          <View style={styles.infoCard}>
            <Ionicons
              name="construct-outline"
              size={24}
              color="#A855F7"
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>
                App Functionality
              </Text>

              <Text style={styles.infoText}>
                Information is used to provide scanning,
                identification, collection tracking, and
                series browsing functionality.
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Ionicons
              name="server-outline"
              size={24}
              color="#2563EB"
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>
                Catalog Updates
              </Text>

              <Text style={styles.infoText}>
                The app may retrieve updated catalog information
                from our Supabase backend so that supported
                Minifigures and Data Matrix mappings can be
                updated without requiring a new app release.
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Ionicons
              name="analytics-outline"
              size={24}
              color="#22C55E"
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>
                Analytics and App Improvement
              </Text>

              <Text style={styles.infoText}>
                Analytics information is used to understand
                feature usage, evaluate application engagement,
                identify unsupported scanning codes, monitor
                catalog refresh outcomes, and prioritize
                improvements to Scan Minifigs.
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Ionicons
              name="megaphone-outline"
              size={24}
              color="#FBBF24"
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>
                Advertising and Measurement
              </Text>

              <Text style={styles.infoText}>
                Advertising-related information may be processed
                to display advertisements, measure advertising
                performance, and support advertising services,
                subject to applicable settings and consent
                requirements.
              </Text>
            </View>
          </View>
        </View>

        {/* Local Storage */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Local Storage</Text>

          <View style={styles.card}>
            <Text style={styles.cardText}>
              Scan Minifigs stores certain app information
              locally on your device, including collection
              quantities and scan history.
            </Text>

            <Text style={styles.cardText}>
              This local information is used to preserve your
              collection between app sessions.
            </Text>

            <Text style={styles.cardText}>
              Notification installation credentials,
              registration cache, and retry information
              are stored using secure device storage.
            </Text>

            <Text style={styles.cardText}>
              Third-party SDKs may also store installation
              identifiers, consent preferences, configuration
              information, or temporary event data on your
              device to support their functionality.
            </Text>

            <Text style={styles.cardText}>
              Deleting the app or clearing its stored data
              may permanently remove locally stored collection
              information.
            </Text>

            <Text style={styles.cardText}>
              Removing local information does not automatically
              delete analytics data, advertising information,
              payment records, or notification registrations
              previously processed by external services
              or our backend.
            </Text>
          </View>
        </View>

        {/* Third-Party Services */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Third-Party Services
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardText}>
              Scan Minifigs may use third-party services
              to operate, maintain, and improve parts of
              the app.
            </Text>

            <Text style={styles.cardText}>
              These services may include:
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Supabase for application data hosting,
              catalog access, and notification registration.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Expo Push Service and Firebase Cloud
              Messaging for notification delivery, and Apple
              Push Notification service where supported.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Google Analytics for Firebase for
              application usage measurement, analytics,
              and app improvement.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Google Mobile Ads and AdMob for
              advertising and advertising measurement.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Google's User Messaging Platform
              for applicable privacy and consent choices.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Google Play or Apple services
              for app distribution and processing
              optional in-app support purchases.
            </Text>

            <Text style={styles.cardText}>
              App stores may process transaction and billing
              information when you make an optional support
              purchase. Scan Minifigs does not receive or
              store your payment card information.
            </Text>

            <Text style={styles.cardText}>
              Information processed by these services is
              subject to their applicable privacy policies,
              terms, and data processing arrangements.
            </Text>

            <Text style={styles.cardText}>
              Depending on the service, information may be
              processed or stored in countries other than
              your country of residence.
            </Text>
          </View>
        </View>

        {/* Advertising */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Advertising and Google Mobile Ads
          </Text>

          {/* Advertising Services */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Advertising Services
            </Text>

            <Text style={styles.cardText}>
              Scan Minifigs may display advertisements through
              Google AdMob in supported versions of the app
              on Android and, when available, iOS.
            </Text>

            <Text style={styles.cardText}>
              Google Mobile Ads SDK may automatically collect
              and process certain information when advertising
              features are enabled and advertisements are
              requested or displayed.
            </Text>

            <Text style={styles.cardText}>
              This information may include:
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} IP address, which may be used to
              estimate a device's general location and
              support advertising delivery.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Device identifiers, such as
              advertising IDs and other device identifiers,
              subject to device settings and applicable
              consent requirements.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} App interactions, such as app
              launches, advertisement impressions, taps,
              and interactions with advertisements.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Diagnostic and performance
              information, such as crash information,
              app launch times, and SDK performance
              information.
            </Text>

            <Text style={styles.cardText}>
              {"\u2022"} Advertising information, such
              as advertisements delivered and interactions
              with those advertisements.
            </Text>

            <Text style={styles.cardText}>
              Google and its advertising partners may use
              this information to deliver advertisements,
              measure advertising performance, prevent
              fraud and abuse, and improve advertising
              services.
            </Text>

            <Text style={styles.cardText}>
              Depending on applicable consent requirements,
              user choices, and device settings, information
              may also be used to provide personalized
              advertising.
            </Text>
          </View>

          {/* Consent and Privacy Preferences */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Consent and Privacy Preferences
            </Text>

            <Text style={styles.cardText}>
              Scan Minifigs uses Google's User Messaging
              Platform to request applicable privacy choices
              and determine whether advertisements may
              be requested.
            </Text>

            <Text style={styles.cardText}>
              Google's Consent Mode is configured to
              communicate supported advertising and analytics
              consent choices to applicable Google services.
            </Text>

            <Text style={styles.cardText}>
              Firebase advertising storage, advertising
              user data, and advertising personalization
              consent settings are configured as denied
              by default, subject to applicable consent
              updates.
            </Text>

            <Text style={styles.cardText}>
              These Firebase consent settings do not replace
              the separate privacy and advertising controls
              used by Google Mobile Ads.
            </Text>

            <Text style={styles.cardText}>
              Users may manage available advertising
              preferences through consent options, their
              device settings, and Google's advertising
              controls.
            </Text>

            <Text style={styles.cardText}>
              Depending on applicable settings and consent
              choices, non-personalized or limited
              advertisements may still be displayed.
            </Text>

            <Text style={styles.cardText}>
              Google Mobile Ads is a third-party service.
              Information processed through its SDK is
              subject to Google's privacy policies and
              applicable terms.
            </Text>

            <Text style={styles.cardText}>
              For more information:
            </Text>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Google Privacy Policy"
              onPress={() =>
                Linking.openURL("https://policies.google.com/privacy")
              }
              style={({ pressed }) => [
                styles.linkRow,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.linkText}>
                Google Privacy Policy
              </Text>
              <Ionicons
                name="open-outline"
                size={16}
                style={styles.linkIcon}
                accessible={false}
              />
            </Pressable>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="How Google uses information from sites or apps that use its services"
              onPress={() =>
                Linking.openURL("https://policies.google.com/technologies/partner-sites")
              }
              style={({ pressed }) => [
                styles.linkRow,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.linkText}>
                How Google uses information from sites or apps that use its services
              </Text>
              <Ionicons
                name="open-outline"
                size={16}
                style={styles.linkIcon}
                accessible={false}
              />
            </Pressable>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Google Ads Settings"
              onPress={() =>
                Linking.openURL("https://adssettings.google.com/")
              }
              style={({ pressed }) => [
                styles.linkRow,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.linkText}>
                Google Ads Settings
              </Text>
              <Ionicons
                name="open-outline"
                size={16}
                style={styles.linkIcon}
                accessible={false}
              />
            </Pressable>
          </View>
        </View>

        {/* Optional Support */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Optional Support
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardText}>
              Scan Minifigs may offer an optional in-app
              support purchase through Google Play Billing
              or, where available, Apple In-App Purchase.
            </Text>

            <Text style={styles.cardText}>
              If you choose to make a support purchase,
              the transaction is processed through the
              applicable app store. Scan Minifigs does
              not collect or store your payment card
              information.
            </Text>

            <Text style={styles.cardText}>
              Information associated with the transaction
              may be processed by the app store in accordance
              with its applicable privacy policy, terms,
              and payment processing practices.
            </Text>

            <Text style={styles.cardText}>
              Support purchases are voluntary and are not
              required to use Scan Minifigs or its core
              scanning, collection, or browsing features.
            </Text>
          </View>
        </View>

        {/* Data Retention and Deletion */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Data Retention and Deletion
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardText}>
              Locally stored collection information is
              retained on your device until it is removed
              through available application or device
              controls.
            </Text>

            <Text style={styles.cardText}>
              Notification registration information may
              be retained while needed for notification
              delivery, security, and maintenance, as
              described in the Push Notifications section.
            </Text>

            <Text style={styles.cardText}>
              Analytics information is retained according
              to applicable Google Analytics and Firebase
              retention settings and practices.
            </Text>

            <Text style={styles.cardText}>
              Information processed independently by
              advertising, payment, notification, or other
              third-party service providers may be retained
              according to their respective policies
              and applicable requirements.
            </Text>

            <Text style={styles.cardText}>
              You may contact the developer to request
              access to or deletion of applicable information,
              or to exercise other privacy rights available
              under applicable law.
            </Text>

            <Text style={styles.cardText}>
              Because Scan Minifigs does not require a user
              account, additional information may be needed
              to identify the relevant app installation,
              registration, or analytics records and to
              verify a request.
            </Text>

            <Text style={styles.cardText}>
              Requests will be considered subject to applicable
              legal requirements, technical limitations,
              and the information available to identify
              the relevant records.
            </Text>

            <Text style={styles.cardText}>
              Deleting information previously collected does
              not necessarily prevent new information from
              being generated if you continue using the app
              and its enabled services.
            </Text>
          </View>
        </View>

        {/* Data Security */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Data Security
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardText}>
              We take reasonable steps to protect information
              used by Scan Minifigs.
            </Text>

            <Text style={styles.cardText}>
              Communication with our Supabase backend uses
              HTTPS. Google and other third-party services
              apply their respective security measures to
              information processed through their services.
            </Text>

            <Text style={styles.cardText}>
              However, no electronic storage system or
              method of transmission over the internet
              can be guaranteed to be completely secure.
            </Text>
          </View>
        </View>

        {/* Children's Privacy */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Children's Privacy
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardText}>
              Scan Minifigs is intended for users aged
              18 and older and is not directed to children.
            </Text>

            <Text style={styles.cardText}>
              Scan Minifigs is not intended to knowingly
              collect personal information from children.
            </Text>

            <Text style={styles.cardText}>
              The app does not require an account or
              submission of personal information to use
              its core scanning and collection features.
            </Text>

            <Text style={styles.cardText}>
              If you believe that information about a child
              has been collected, please contact the
              developer so the concern can be reviewed.
            </Text>
          </View>
        </View>

        {/* Your Choices */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Your Choices
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardText}>
              You can choose whether to grant camera
              permission. Without camera permission,
              the scanning functionality will not
              be available.
            </Text>

            <Text style={styles.cardText}>
              You can manage notification permissions in
              your device settings. Disabling notifications
              does not affect core scanning, collection,
              or browsing features.
            </Text>

            <Text style={styles.cardText}>
              You can also choose whether to make an
              optional support purchase through the
              applicable app store. Support is not
              required to use the app's core features.
            </Text>

            <Text style={styles.cardText}>
              Where applicable privacy options are
              provided, you can review and make choices
              concerning the processing of information
              for advertising and analytics purposes.
            </Text>

            <Text style={styles.cardText}>
              The availability and scope of these
              options may depend on your location,
              applicable privacy requirements, device
              settings, and Google service configuration.
            </Text>

            <Text style={styles.cardText}>
              Where available, you can review or update
              your consent preferences through the
              Manage Privacy Choices option below.
            </Text>

            <Text style={styles.cardText}>
              You can also manage available advertising
              preferences through your device settings
              and Google's advertising controls.
            </Text>

            <Text style={styles.cardText}>
              Changing advertising preferences does not
              necessarily disable all application
              analytics or measurement.
            </Text>

            <Text style={styles.cardText}>
              You may contact the developer regarding
              applicable privacy rights, including
              requests concerning access, correction,
              deletion, or applicable opt-out rights.
            </Text>
          </View>

          {/* UMP Privacy Options Entry Point */}
          {privacyOptionsRequired && (
            <Pressable
              onPress={handleManagePrivacyChoices}
              accessibilityRole="button"
              accessibilityLabel="Manage Privacy Choices"
              style={({ pressed }) => [
                styles.infoCard,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={24}
                color="#FBBF24"
              />

              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>
                  Manage Privacy Choices
                </Text>

                <Text style={styles.infoText}>
                  Review or change your available
                  advertising, analytics, and privacy
                  preferences.
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color="#FBBF24"
              />
            </Pressable>
          )}
        </View>

        {/* Policy Changes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Changes to This Policy
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardText}>
              This Privacy Policy may be updated from
              time to time as the app, its services,
              or applicable requirements change.
            </Text>

            <Text style={styles.cardText}>
              The updated policy will be made available
              within the app and on the official
              Scan Minifigs website.
            </Text>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Online Privacy Policy"
              onPress={() =>
                Linking.openURL("https://scanminifigsapp.com/privacy-policy/")
              }
              style={({ pressed }) => [
                styles.linkRow,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.linkText}>
                Online Privacy Policy
              </Text>
              <Ionicons
                name="open-outline"
                size={16}
                style={styles.linkIcon}
                accessible={false}
              />
            </Pressable>
          </View>
        </View>

        {/* Contact */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact</Text>

          <View style={styles.card}>
            <Text style={styles.cardText}>
              If you have questions about this Privacy
              Policy, how Scan Minifigs handles information,
              or wish to exercise applicable privacy rights,
              please contact the developer.
            </Text>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="developersims@icloud.com"
              onPress={() =>
                Linking.openURL("mailto:developersims@icloud.com")
              }
              style={({ pressed }) => [
                styles.linkRow,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.linkText}>
                developersims@icloud.com
              </Text>
              <Ionicons
                name="mail-outline"
                size={16}
                style={styles.linkIcon}
                accessible={false}
              />
            </Pressable>

            <Text style={styles.cardText}>
              You may also use this address to submit
              requests concerning notification registration
              information, analytics information, or other
              applicable data privacy matters.
            </Text>

            <Text style={styles.cardText}>
              Information voluntarily provided when contacting
              the developer may be retained as needed to
              respond to your inquiry, resolve your request,
              and comply with applicable requirements.
            </Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            An independent collector tool for LEGO
            Minifigure enthusiasts.
          </Text>

          <Text style={styles.copyright}>
            LEGO®, the LEGO® logo, and LEGO® Minifigures
            are trademarks of the LEGO Group. Scan Minifigs
            is an independent app and is not affiliated
            with, sponsored, authorized, or endorsed by
            the LEGO Group.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
