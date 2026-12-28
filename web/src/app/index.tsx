
import {
  ActivityIndicator,
  Text,
  View,
} from "react-native";

import { Link } from "expo-router";

import type { Metadata } from "expo-router/server";

import AdBanner from "../components/AdBanner.web";
import { ApplicationUpdatesCarousel } from "../components/ApplicationUpdatesCarousel";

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

import { createHomeMetadata } from "../config/seo";

import { homeStyles as h } from "../styles/home";

import { colors as c } from "../styles/theme";

// Static homepage metadata.

export function generateMetadata(): Metadata {
  return createHomeMetadata();
}

// Homepage.

export default function HomeScreen() {
  const { data, loading, error } = useCatalog();

  const latestSeries = data.find((series) => series.can_scan && series.uniqueCodes > 0);

  const featuredSeries = data.filter((series) => series.id !== latestSeries?.id).slice(0, 3);

  return (
    <Page>
      {/* Homepage introduction */}

      <HomeHero />

      {/* Upper homepage advertisement */}

      <AdBanner placement="homeUpper" />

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

      {/* Scanning instructions */}

      <HowToScan />

      {/* Published application updates, below the latest scannable series */}

      <ApplicationUpdatesCarousel />

      {/* Additional supported series */}

      {data.length > 1 && (
        <>
          <SupportedSeries
            series={featuredSeries}
            total={data.length}
          />

          {/* Mid-page homepage advertisement */}

          <AdBanner placement="homeMid" />
        </>
      )}

      {/* Frequently asked questions */}

      <HomeFAQ latestSeries={latestSeries} />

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
  );
}
