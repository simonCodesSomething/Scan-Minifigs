
import {
    Image,
    Pressable,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from "react-native";

import { Link } from "expo-router";

import {
    AppStorePlaceholder,
    FAQ,
    GooglePlayButton,
    Grid,
    SeriesCard,
    SeriesImage,
    s,
    seriesAccent,
} from "./CatalogUI";

import { homeStyles as h } from "../styles/home";
import type { CatalogSeries } from "../types/catalog";

// Homepage features

const FEATURES = [
  {
    icon: "⌗",
    title: "Scan & Identify",
    description:
      "Scan compatible Data Matrix packaging codes to quickly identify minifigures.",
  },
  {
    icon: "☷",
    title: "Build Your Collection",
    description:
      "Track owned minifigures, quantities and favorites as you complete each series.",
  },
  {
    icon: "☁",
    title: "Up-to-Date Catalog",
    description:
      "Browse minifigure series and receive catalog updates without downloading a new app version.",
  },
];

// Illustrative phone preview

export function PhonePreview() {
  const { width } = useWindowDimensions();
  const isMobile = width < 800;

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        h.heroArt,
        isMobile && h.heroArtMobile,
      ]}
    >
      <View style={h.glow} />

      <View
        style={[
          h.phone,
          isMobile && h.phoneMobile,
        ]}
      >
        <View style={h.notch} />

        <Text style={h.phoneTitle}>
          Scan-Minifigs
        </Text>

        <View style={h.scanWindow}>
          <Image
            source={require("../../assets/branding/app-icon.png")}
            style={h.scanLogo}
            resizeMode="cover"
          />
        </View>

        <View style={h.scanResult}>
          <Text style={h.scanResultTitle}>
            ✓ Minifigure identified
          </Text>

          <Text style={h.scanResultText}>
            Add it to your collection
          </Text>
        </View>
      </View>

      <Text style={s.muted}>
        Illustrative app preview
      </Text>
    </View>
  );
}

// Homepage hero section

export function HomeHero() {
  const { width } = useWindowDimensions();
  const isMobile = width < 800;

  return (
    <View
      style={[
        h.hero,
        isMobile && h.heroMobile,
      ]}
    >
      <View
        style={[
          h.heroContent,
          isMobile && h.heroContentMobile,
        ]}
      >
        <Text style={s.eyebrow}>
          SCAN. IDENTIFY. COLLECT.
        </Text>

        <Text
          accessibilityRole="header"
          style={[
            h.heroTitle,
            isMobile && h.heroTitleMobile,
          ]}
        >
          Free LEGO® Minifigure Scanner
        </Text>

        <Text style={h.heroDescription}>
          Know what's inside compatible mystery boxes
          before you buy. Identify minifigures, avoid
          duplicates and keep track of your LEGO
          collection.
        </Text>

        <View style={h.heroActions}>
          <GooglePlayButton />
          <AppStorePlaceholder />
        </View>

        <Text style={h.platformNote}>
          Free to download on Android · Contains ads
        </Text>

        <View style={h.features}>
          <Text style={s.name}>
            Built for minifigure collectors
          </Text>

          {FEATURES.map((feature) => (
            <View
              key={feature.title}
              style={h.featureRow}
            >
              <View style={h.featureIcon}>
                <Text style={h.featureSymbol}>
                  {feature.icon}
                </Text>
              </View>

              <View style={h.featureContent}>
                <Text style={s.name}>
                  {feature.title}
                </Text>

                <Text style={s.body}>
                  {feature.description}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <PhonePreview />
    </View>
  );
}

// Latest supported series spotlight

export function LatestSeriesSpotlight({
  series,
}: {
  series: CatalogSeries;
}) {
  const { width } = useWindowDimensions();
  const isMobile = width < 800;
  const accent = seriesAccent(series);

  return (
    <View
      style={[
        h.spotlight,
        {
          borderColor: accent,
          backgroundColor: accent + "12",
        },
        isMobile && h.spotlightMobile,
      ]}
    >
      <View
        style={[
          h.spotlightImage,
          isMobile && h.spotlightMobileContent,
        ]}
      >
        <SeriesImage series={series} hero />
      </View>

      <View
        style={[
          h.spotlightContent,
          isMobile && h.spotlightMobileContent,
        ]}
      >
        <Text
          style={[
            s.eyebrow,
            { color: accent },
          ]}
        >
          LATEST SCANNABLE SERIES
        </Text>

        <Text
          style={[
            h.spotlightMeta,
            { color: accent },
          ]}
        >
          LEGO SET {series.Set}
          {series.release_year
            ? ` · ${series.release_year}`
            : ""}
        </Text>

        <Text
          accessibilityRole="header"
          style={h.spotlightTitle}
        >
          {series.name}
        </Text>

        <Text style={s.body}>
          Explore the collection and identify
          compatible mystery boxes using
          Scan-Minifigs.
        </Text>

        <Text style={s.green}>
          ✓ {series.scannableFigures}/
          {series.total_figures ??
            series.catalogedFigures}{" "}
          figures with codes
        </Text>

        <Text style={s.muted}>
          Packaging compatibility may vary.
        </Text>

        <Link
          href={{
            pathname: "/series/[setNumber]",
            params: {
              setNumber: series.Set,
            },
          }}
          asChild
        >
          <Pressable
            style={StyleSheet.flatten([
              h.spotlightButton,
              {
                borderColor: accent,
                backgroundColor: accent + "18",
              },
            ])}
          >
            <Text
              style={[
                h.spotlightButtonText,
                { color: accent },
              ]}
            >
              Explore {series.name} →
            </Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

// Additional supported series

export function SupportedSeries({
  series,
  total,
}: {
  series: CatalogSeries[];
  total: number;
}) {
  return (
    <View style={h.section}>
      <View style={h.sectionHeader}>
        <View style={h.sectionIntro}>
          <Text style={s.eyebrow}>
            EXPLORE THE CATALOG
          </Text>

          <Text
            accessibilityRole="header"
            style={s.heading}
          >
            Explore supported series
          </Text>

          <Text style={s.body}>
            Discover collections with supported
            Data Matrix codes.
          </Text>
        </View>

        <Text style={s.muted}>
          {total} scannable series
        </Text>
      </View>

      <Grid columns={3}>
        {series.map((item) => (
          <SeriesCard
            key={item.id}
            series={item}
          />
        ))}
      </Grid>

      <Link href="/series" asChild>
        <Pressable style={h.browseButton}>
          <Text style={h.browseButtonText}>
            Browse all {total} scannable series →
          </Text>
        </Pressable>
      </Link>

      <Text style={s.muted}>
        Earlier series are available for catalog
        browsing in the Android app, but do not
        support code-based identification.
      </Text>
    </View>
  );
}

// Scanning instructions

const SCAN_STEPS = [
  {
    title: "Find the packaging code",
    description:
      "Look for the small square Data Matrix code on the mystery box, commonly on the bottom.",
  },
  {
    title: "Open the scanner",
    description:
      "Launch Scan-Minifigs on Android and align the code within the camera view in good lighting.",
  },
  {
    title: "Identify your minifigure",
    description:
      "View the matched figure and check your collection before buying.",
  },
];

export function HowToScan() {
  return (
    <View style={h.section}>
      <Text style={s.eyebrow}>
        SCAN BEFORE YOU BUY
      </Text>

      <Text
        accessibilityRole="header"
        style={s.heading}
      >
        How to scan LEGO minifigure boxes
      </Text>

      <Grid columns={3}>
        {SCAN_STEPS.map((step, index) => (
          <View
            key={step.title}
            style={[
              s.card,
              h.stepCard,
            ]}
          >
            <View style={h.stepNumber}>
              <Text style={h.stepNumberText}>
                {index + 1}
              </Text>
            </View>

            <Text style={s.name}>
              {step.title}
            </Text>

            <Text style={s.body}>
              {step.description}
            </Text>
          </View>
        ))}
      </Grid>
    </View>
  );
}

// Homepage FAQs

export function HomeFAQ({
  latestSeries,
}: {
  latestSeries?: CatalogSeries;
}) {
  return (
    <View style={h.section}>
      <Text
        accessibilityRole="header"
        style={s.heading}
      >
        Frequently asked questions
      </Text>

      <FAQ
        question="Is Scan-Minifigs free?"
        answer="Yes. The Android app is free to download and contains ads. Optional support purchases are voluntary."
      />

      <FAQ
        question="Which LEGO minifigures can I scan?"
        answer="Scan-Minifigs supports compatible Data Matrix packaging codes beginning with Series 25. Visit the supported series directory for current coverage."
      />

      {latestSeries && (
        <FAQ
          question={`Can I scan ${latestSeries.name}?`}
          answer={`Our catalog contains code mappings for ${latestSeries.scannableFigures} of ${
            latestSeries.total_figures ??
            latestSeries.catalogedFigures
          } figures in ${latestSeries.name} (${latestSeries.Set}). Not every packaging variant is necessarily supported.`}
        />
      )}

      <FAQ
        question="Does Scan-Minifigs work on iPhone?"
        answer="Scan-Minifigs is currently available on Android. An iPhone-compatible browser scanner is planned but is not available yet."
      />

      <FAQ
        question="Are these QR codes or Data Matrix codes?"
        answer="Compatible LEGO packaging uses Data Matrix codes, which are different from QR codes. Scan-Minifigs uses supported packaging codes to identify figures."
      />

      <FAQ
        question="Why can't I identify my minifigure box?"
        answer="Some packaging codes are too small, damaged, unsupported or not yet cataloged. Try better lighting, check for catalog updates or contact support."
      />

      <FAQ
        question="Can I track older minifigure series?"
        answer="Yes. Earlier cataloged series can be browsed and tracked manually in the Android app even when scanning is not supported."
      />
    </View>
  );
}
