
import { useState, type ReactNode } from "react";
import {
    Linking,
    Pressable,
    Text,
    View,
} from "react-native";

import { Link } from "expo-router";
import Head from "expo-router/head";

import {
    Page,
    s,
} from "../../components/CatalogUI";

import {
    legalStyles as l,
} from "../../styles/legal";

const SUPPORT_EMAIL =
  "developersims@icloud.com";

const MAIL_URL =
  `mailto:${SUPPORT_EMAIL}?subject=Scan-Minifigs%20Support`;

const COFFEE_URL =
  "https://buymeacoffee.com/scodesomething";

function SupportOption({
  icon,
  title,
  description,
  onPress,
}: {
  icon: string;
  title: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={l.option}
    >
      <View style={l.optionIcon}>
        <Text style={l.optionSymbol}>
          {icon}
        </Text>
      </View>

      <View style={l.optionContent}>
        <Text style={l.optionTitle}>
          {title}
        </Text>

        <Text style={s.body}>
          {description}
        </Text>
      </View>

      <Text style={l.chevron}>
        ›
      </Text>
    </Pressable>
  );
}

function SupportTopic({
  title,
  children,
  id,
}: {
  title: string;
  children: ReactNode;
  id?: string;
}) {
  const [expanded, setExpanded] =
    useState(false);

  return (
    <View
      nativeID={id}
      style={l.card}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() =>
          setExpanded((current) => !current)
        }
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <Text
          style={[
            s.name,
            { flex: 1 },
          ]}
        >
          {title}
        </Text>

        <Text style={s.link}>
          {expanded ? "−" : "+"}
        </Text>
      </Pressable>

      <View
        style={{
          gap: 12,
          display: expanded
            ? "flex"
            : "none",
        }}
      >
        {children}
      </View>
    </View>
  );
}

export default function SupportScreen() {
  function scrollToFAQ() {
    if (typeof document !== "undefined") {
      document
        .getElementById("faq")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }
  }

  return (
    <>
      <Head>
        <title>
          LEGO Minifigure Scanner Help &amp; Support | Scan-Minifigs
        </title>

        <meta
          name="description"
          content="Get help with the Scan-Minifigs LEGO minifigure scanner, supported Data Matrix codes, collection tracking, app settings and troubleshooting."
        />

        <link
          rel="canonical"
          href="https://scanminifigsapp.com/support/"
        />

        <meta
          name="theme-color"
          content="#061426"
        />
      </Head>

      <Page>
        <View style={l.container}>
          {/* Page introduction */}

          <View style={l.intro}>
            <Text style={s.eyebrow}>
              SCAN-MINIFIGS
            </Text>

            <Text
              accessibilityRole="header"
              style={s.title}
            >
              Support
            </Text>

            <Text style={s.body}>
              Get help with Scan-Minifigs, find
              answers to common questions, and
              get in touch.
            </Text>
          </View>

          {/* Support options */}

          <View style={l.section}>
            <SupportOption
              icon="?"
              title="Frequently Asked Questions"
              description="Find quick answers to common questions."
              onPress={scrollToFAQ}
            />

            <SupportOption
              icon="✉"
              title="Contact Support"
              description="Have a question or need help? Send us a message."
              onPress={() =>
                Linking.openURL(MAIL_URL)
              }
            />

            <SupportOption
              icon="☕"
              title="Buy Me a Coffee"
              description="Enjoying Scan-Minifigs? Support my independent apps and future projects."
              onPress={() =>
                Linking.openURL(COFFEE_URL)
              }
            />
          </View>

          {/* Frequently asked questions */}

          <View
            nativeID="faq"
            style={l.section}
          >
            <Text
              accessibilityRole="header"
              style={s.heading}
            >
              Common Topics
            </Text>

            <SupportTopic title="Scanning and identifying minifigures">
              <Text style={l.paragraph}>
                Scan compatible Data Matrix
                packaging codes beginning with
                Series 25. Earlier series are
                catalog-only. Scan support depends
                on the particular series and
                packaging code.
              </Text>
            </SupportTopic>

            <SupportTopic title="Managing your collection">
              <Text style={l.paragraph}>
                Track the minifigures you own,
                adjust quantities, and mark
                favorites. Collection data is
                stored locally on your device
                and may be lost if you clear app
                data or uninstall the app.
              </Text>
            </SupportTopic>

            <SupportTopic title="Catalog updates">
              <Text style={l.paragraph}>
                The app retrieves updated
                minifigure information from its
                online catalog. For an unrecognized
                code, check for updates and email
                support with the series and
                scanned code.
              </Text>
            </SupportTopic>

            <SupportTopic title="Ads and privacy choices">
              <Text style={l.paragraph}>
                Where available, use the app’s
                Privacy Choices option to review
                your advertising preferences.
                See our{" "}
                <Link
                  href="/privacy-policy"
                  style={l.link}
                >
                  Privacy Policy
                </Link>{" "}
                for more information.
              </Text>
            </SupportTopic>

            <SupportTopic
              id="purchases"
              title="Optional support purchases"
            >
              <Text style={l.paragraph}>
                Supporting Scan-Minifigs is
                completely voluntary and does not
                unlock additional features or
                remove advertisements. Support
                purchases made inside the Android
                app are handled securely through
                Google Play Billing.
              </Text>

              <Text style={l.paragraph}>
                Prefer to support my projects
                through the website? Visit{" "}
                <Text
                  accessibilityRole="link"
                  style={l.link}
                  onPress={() =>
                    Linking.openURL(COFFEE_URL)
                  }
                >
                  Buy Me a Coffee
                </Text>.
              </Text>
            </SupportTopic>
          </View>

          {/* Contact support */}

          <View style={l.callout}>
            <Text
              accessibilityRole="header"
              style={s.heading}
            >
              Still need help?
            </Text>

            <Text style={l.paragraph}>
              Email{" "}
              <Text
                accessibilityRole="link"
                style={l.link}
                onPress={() =>
                  Linking.openURL(MAIL_URL)
                }
              >
                {SUPPORT_EMAIL}
              </Text>{" "}
              with your device model, app version,
              and a description of the issue.
              Please avoid sending sensitive
              information.
            </Text>

            <Pressable
              accessibilityRole="link"
              onPress={() =>
                Linking.openURL(MAIL_URL)
              }
              style={l.button}
            >
              <Text style={l.buttonText}>
                Email Support →
              </Text>
            </Pressable>
          </View>
        </View>
      </Page>
    </>
  );
}
