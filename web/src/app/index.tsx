
import {
    ActivityIndicator,
    Text,
    View,
} from "react-native";

import { Link } from "expo-router";
import Head from "expo-router/head";

import {
    DownloadCTA,
    Page,
    s,
} from "../components/CatalogUI";

import {
    HomeFAQ,
    HomeHero,
    HowToScan,
    LatestSeriesSpotlight,
    SupportedSeries,
} from "../components/HomeUI";

import { useCatalog } from "../components/useCatalog";
import { homeStyles as h } from "../styles/home";
import { colors as c } from "../styles/theme";

const SITE_URL = "https://scanminifigsapp.com/";

const SEO_TITLE =
  "LEGO Minifigure Scanner & Collection Tracker | Scan-Minifigs";

const SEO_DESCRIPTION =
  "Free LEGO minifigure scanner for Android. Identify compatible mystery box Data Matrix codes, track your collection and avoid buying duplicates.";

export default function HomeScreen() {
  const { data, loading, error } = useCatalog();

  // Catalog is already sorted by descending set number.

  const latestSeries = data[0];

  // Display the next three supported series.

  const featuredSeries = data.slice(1, 4);

  return (
    <>
      <Head>
        <title>{SEO_TITLE}</title>

        <meta
          name="description"
          content={SEO_DESCRIPTION}
        />

        <link
          rel="canonical"
          href={SITE_URL}
        />

        <meta
          name="theme-color"
          content="#061426"
        />

        <meta
          property="og:type"
          content="website"
        />

        <meta
          property="og:site_name"
          content="Scan-Minifigs"
        />

        <meta
          property="og:title"
          content="Scan-Minifigs | Free LEGO Minifigure Scanner"
        />

        <meta
          property="og:description"
          content={SEO_DESCRIPTION}
        />

        <meta
          property="og:url"
          content={SITE_URL}
        />

        <meta
          property="og:image"
          content={`${SITE_URL}assets/app-icon.png`}
        />

        <meta
          property="og:image:alt"
          content="Scan-Minifigs app logo"
        />

        <meta
          name="twitter:card"
          content="summary"
        />

        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "Scan-Minifigs",
            url: SITE_URL,
            image: `${SITE_URL}assets/app-icon.png`,
            description: SEO_DESCRIPTION,
            operatingSystem: "Android",
            applicationCategory: "UtilitiesApplication",
            downloadUrl:
              "https://play.google.com/store/apps/details?id=com.simonreact.scanminifigs",
            offers: {
              "@type": "Offer",
              price: "0",
              priceCurrency: "USD",
            },
          })}
        </script>
      </Head>

      <Page>
        {/* Homepage introduction */}

        <HomeHero />

        {/* Catalog loading state */}

        {loading && !data.length && (
          <View style={h.loading}>
            <ActivityIndicator
              color={c.blue}
              size="large"
            />

            <Text style={s.muted}>
              Loading supported series…
            </Text>
          </View>
        )}

        {/* Catalog error state */}

        {error && !data.length && (
          <View style={h.error}>
            <Text style={s.name}>
              Catalog temporarily unavailable
            </Text>

            <Text style={s.body}>
              We couldn't retrieve the latest
              series information. Please try
              again shortly.
            </Text>

            <Link
              href="/series"
              style={s.link}
            >
              Browse supported series →
            </Link>
          </View>
        )}

        {/* Latest scannable series */}

        {latestSeries && (
          <LatestSeriesSpotlight
            series={latestSeries}
          />
        )}

        {/* Additional supported series */}

        {data.length > 1 && (
          <SupportedSeries
            series={featuredSeries}
            total={data.length}
          />
        )}

        {/* Scanning instructions */}

        <HowToScan />

        {/* Frequently asked questions */}

        <HomeFAQ
          latestSeries={latestSeries}
        />

        {/* Download call to action */}

        <DownloadCTA
          title="Ready to start collecting?"
          description="Identify compatible mystery boxes, track your collection and avoid duplicates."
        />

        {/* Compatibility disclaimer */}

        <View style={s.disclaimer}>
          <Text style={h.disclaimer}>
            Code mappings do not guarantee
            compatibility with every packaging
            variant or region.
          </Text>
        </View>
      </Page>
    </>
  );
}
