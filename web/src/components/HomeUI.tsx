
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Link } from "expo-router";

import {
  DownloadActions,
  FAQ,
  Grid,
  Heading,
  SeriesCard,
  SeriesImage,
  s,
  seriesAccent,
} from "./CatalogUI";

import { IosInterestCampaign } from "./IosInterestCampaign";
import { AutomaticIosInterestPopup } from "./AutomaticIosInterestPopup";
import { SITE } from "../config/site";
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
      "Track figures temporarily in the web scanner, or manage your full collection, quantities and favorites in the Android app.",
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
  return (
    <div
      className="sm-hero-art"
      aria-hidden="true"
    >
      <View style={h.glow} />

      <div className="sm-phone">
        <View style={h.notch} />

        <Text style={h.phoneTitle}>
          {SITE.name}
        </Text>

        <View style={h.scanWindow}>
          <img
            src={SITE.paths.appIcon}
            alt=""
            className="sm-scan-logo"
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
      </div>

      <Text style={s.muted}>
        Illustrative app preview
      </Text>
    </div>
  );
}

// Homepage hero section

export function HomeHero() {
  return (
    <div className="sm-hero">
      <div className="sm-hero-content">
        <Text style={s.eyebrow}>
          SCAN. IDENTIFY. COLLECT.
        </Text>

        <h1 className="sm-hero-title">
          Free LEGO® Minifigure Scanner
        </h1>

        <Text style={h.heroDescription}>
          Know what's inside compatible mystery boxes
          before you buy. Identify minifigures, avoid
          duplicates and keep track of your LEGO
          collection.
        </Text>

        <DownloadActions />

        <Text style={h.platformNote}>
          Free Android app (contains ads) · Free web scanner (Beta), no download required
        </Text>

        <IosInterestCampaign source="homepage" />
        <AutomaticIosInterestPopup source="homepage_modal" />

        <View style={h.features}>
          <Text
            accessibilityRole="header"
            aria-level={2}
            style={s.name}
          >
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
      </div>

      <PhonePreview />
    </div>
  );
}

// Latest supported series spotlight

export function LatestSeriesSpotlight({
  series,
}: {
  series: CatalogSeries;
}) {
  const accent = seriesAccent(series);

  return (
    <div
      className="sm-spotlight"
      style={{
        borderColor: accent,
        backgroundColor: accent + "12",
      }}
    >
      <div className="sm-spotlight-image">
        <SeriesImage series={series} hero />
      </div>

      <div className="sm-spotlight-content">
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
          aria-level={2}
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
      </div>
    </div>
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

          <Heading level={2}>
            Explore supported series
          </Heading>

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
      "Turn the box over and locate the small square Data Matrix code near the printed barcode. Aim at the square code, not the long barcode."
  },
  {
    title: "Open the scanner",
    description:
      "Open the web scanner, tap Enable Camera and allow browser camera access. Hold the box steady in good light and let the camera focus before moving closer."
  },
  {
    title: "Identify your minifigure",
    description:
      "Check the matched figure and series in the result card. Add the figure to your temporary collection if you choose, then move to the next box without restarting the scanner."
  },
];

export function HowToScan() {
  return (
    <View style={h.section}>
      <Text style={s.eyebrow}>
        SCAN BEFORE YOU BUY
      </Text>

      <Heading level={2}>
        How to scan LEGO minifigure boxes
      </Heading>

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

            <Heading level={3}>
              {step.title}
            </Heading>

            <Text style={s.body}>
              {step.description}
            </Text>
          </View>
        ))}
      </Grid>

      <View style={[s.card, h.stepCard]}>
        <Heading level={3}>
          Which code should I scan?
        </Heading>

        <img
          src="/images/scan-guide.webp"
          alt="Guide showing the square Data Matrix code to scan instead of the linear barcode on a LEGO minifigure box"
          width={1200}
          height={900}
          loading="lazy"
          style={{
            display: "block",
            width: "100%",
            maxWidth: 420,
            height: "auto",
            borderRadius: 10,
            alignSelf: "center",
          }}
        />

        <Text style={s.body}>
          The square Data Matrix code is the one Scan-Minifigs reads.
          The standard retail barcode identifies the product type, not the
          individual minifigure inside. A readable square code still needs
          a matching catalog entry for the scanner to identify a figure.
        </Text>
      </View>

      <Heading level={3}>
        Troubleshooting in the store
      </Heading>

      <View style={[s.card, h.stepCard]}>
        <Text style={s.name}>Camera will not start</Text>
        <Text style={s.body}>
          Confirm that the browser has camera permission. On iPhone or iPad,
          check the website permission in Safari; on Android, check your
          browser's site permissions. Return to the scanner and tap Enable
          Camera or Resume after granting access.
        </Text>

        <Text style={s.name}>The camera is on but nothing is detected</Text>
        <Text style={s.body}>
          Keep the entire square inside the scan window. Reduce reflections
          by tilting the box slightly, hold it steady, and move it nearer or
          farther until the code is sharp. If the scanner offers a light
          control, try it when the packaging is poorly lit.
        </Text>

        <Text style={s.name}>The scanner displays Unknown minifigure</Text>
        <Text style={s.body}>
          This means a code was read but there is no unique match in the
          current catalog. Check whether your series is supported and try
          another box. Regional or packaging differences may affect coverage.
          A repeated unknown result is not proof that a box contains a
          particular figure.
        </Text>

        <Link href="/series" style={s.link}>
          Check supported series →
        </Link>
        <Link href="/support" style={s.link}>
          Get scanner help →
        </Link>
      </View>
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
      <Heading level={2}>
        Frequently asked questions
      </Heading>

      <FAQ
        question="Is Scan-Minifigs free?"
        answer="Yes. The web scanner is free to use without downloading an app. The Android app is free to download and contains ads. Optional support purchases are voluntary."
      />

      <FAQ
        question="Which LEGO minifigures can I scan?"
        answer="Scan-Minifigs supports compatible Data Matrix packaging codes beginning with Series 25. Visit the supported series directory for current coverage."
      />

      {latestSeries && (
        <FAQ
          question={`Can I scan ${latestSeries.name}?`}
          answer={`Our catalog contains code mappings for ${latestSeries.scannableFigures} of ${latestSeries.total_figures ??
            latestSeries.catalogedFigures
            } figures in ${latestSeries.name} (${latestSeries.Set}). Not every packaging variant is necessarily supported.`}
        />
      )}

      <FAQ
        question="Does Scan-Minifigs work on iPhone and iPad?"
        answer="Yes. Open the web scanner (Beta) in a compatible browser on your iPhone or iPad and allow camera access. No App Store download is required. A native iOS or iPadOS app is not yet available."
      />

      <FAQ
        question="Does the web scanner save my collection?"
        answer="The web scanner keeps a temporary collection in your browser session. It expires after 24 hours of inactivity when the session is checked, and can be cleared manually. Use the Android app for long-term collection tracking."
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
