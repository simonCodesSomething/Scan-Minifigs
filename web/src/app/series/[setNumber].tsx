
import {
  Link,
  useLocalSearchParams,
} from "expo-router";

import type {
  GenerateMetadataFunction,
} from "expo-router/server";

import { useState } from "react";

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import AdBanner from "../../components/AdBanner.web";

import {
  AppStorePlaceholder,
  CatalogImage,
  DownloadCTA,
  FAQ,
  GooglePlayButton,
  Grid,
  Heading,
  MinifigureCard,
  Page,
  s,
  ScanningCoverage,
  seriesAccent,
  SeriesImage,
  WebScannerButton,
} from "../../components/CatalogUI";

import { useCatalog } from "../../components/useCatalog";

import {
  createPageMetadata,
  createSeriesMetadata,
} from "../../config/seo";

import { colors as c } from "../../styles/theme";

import type {
  CatalogMinifigure,
  CatalogSeries,
} from "../../types/catalog";

import catalogSnapshot from "../../generated/catalog.json";

// Published catalog used for static rendering.

const publishedCatalog =
  catalogSnapshot.series as CatalogSeries[];

// Generate a static HTML page for every
// supported series in the catalog snapshot.

export async function generateStaticParams(): Promise<
  Record<string, string>[]
> {
  return publishedCatalog.map((series) => ({
    setNumber: series.Set,
  }));
}

// Generate unique SEO metadata for each series.

export const generateMetadata: GenerateMetadataFunction = (
  _request,
  params,
) => {
  const setNumber =
    typeof params.setNumber === "string"
      ? params.setNumber
      : "";

  const series = publishedCatalog.find(
    (item) => item.Set === setNumber,
  );

  if (!series) {
    return {
      ...createPageMetadata({
        title: "Series Not Found | Scan-Minifigs",

        description:
          "Browse supported LEGO Minifigure series in the Scan-Minifigs catalog.",

        path: "/series/",
      }),

      robots: {
        index: false,
        follow: true,
      },
    };
  }

  return createSeriesMetadata(series);
};

// Individual series page.

export default function SeriesPage() {
  const { setNumber } =
    useLocalSearchParams<{
      setNumber: string;
    }>();

  const { data, loading, error } = useCatalog();

  const [selected, setSelected] =
    useState<CatalogMinifigure | null>(null);

  const series = data.find(
    (item) => item.Set === setNumber,
  );

  // Loading and error states.

  if (!series) {
    return (
      <Page>
        {loading ? (
          <ActivityIndicator color={c.blue} />
        ) : (
          <Text style={s.body}>
            {error ?? "Series not found."}
          </Text>
        )}

        <Link href="/series" style={s.link}>
          Browse series
        </Link>
      </Page>
    );
  }

  const accent = seriesAccent(series);

  const figures = series.figures;

  return (
    <Page>
      {/* Breadcrumb navigation */}

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 8,
        }}
      >
        <Link href="/" style={s.link}>
          Home
        </Link>

        <Text style={s.muted}>/</Text>

        <Link href="/series" style={s.link}>
          Series
        </Link>

        <Text style={s.muted}>/</Text>

        <Text
          style={[
            s.muted,
            { color: accent },
          ]}
        >
          {series.name}
        </Text>
      </View>

      {/* Series hero */}

      <View
        style={{
          gap: 20,
          borderColor: accent,
          borderWidth: 1,
          borderTopWidth: 5,
          borderRadius: 16,
          padding: 16,
          backgroundColor: c.panel,
        }}
      >
        <View style={{ gap: 12 }}>
          <Text
            style={[
              s.eyebrow,
              { color: accent },
            ]}
          >
            LEGO® SET {series.Set}

            {series.release_year
              ? ` · ${series.release_year}`
              : ""}
          </Text>

          <Heading level={1}>
            LEGO® {series.name} Scanner
          </Heading>

          <Text style={s.green}>
            Compatible codes supported
          </Text>

          <Text style={s.body}>
            Discover what's inside compatible mystery
            boxes before you buy. Scan Data Matrix
            codes and track your collection with
            Scan-Minifigs.
          </Text>

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 12,
            }}
          >
            <GooglePlayButton />
            <AppStorePlaceholder />
            <WebScannerButton />
          </View>

          <Text style={s.muted}>
            Free Android app (contains ads) · Free web scanner (Beta), no download required
          </Text>
        </View>

        <SeriesImage
          series={series}
          hero
        />
      </View>


      {/* Collection and scanning coverage */}

      <View style={s.section}>
        <Text
          style={[
            s.eyebrow,
            { color: accent },
          ]}
        >
          EXPLORE THE COLLECTION
        </Text>

        <Heading level={2}>
          Meet all {series.catalogedFigures} figures
        </Heading>

        <ScanningCoverage series={series} />

        {/* Upper series details advertisement */}

        {figures.length > 0 && (
          <AdBanner placement="seriesDetailsUpper" />
        )}

        {/* Complete minifigure collection */}

        <Grid>
          {figures.map((figure) => (
            <MinifigureCard
              key={figure.id}
              figure={figure}
              onPress={() =>
                setSelected(figure)
              }
            />
          ))}
        </Grid>

        {/* Advertisement below the collection */}

        {figures.length > 0 && (
          <AdBanner placement="seriesDetailsMid" />
        )}

        {!figures.length && (
          <Text style={s.body}>
            No figures available for this series.
          </Text>
        )}
      </View>


      {/* Scanning compatibility disclaimer */}

      <View style={s.disclaimer}>
        <Text style={s.disclaimerText}>
          Code mappings do not guarantee compatibility
          with every packaging variant or region.
        </Text>
      </View>

      {/* Scanning instructions */}

      <View style={s.section}>
        <Heading level={2}>
          How to scan {series.name}
        </Heading>

        <Grid columns={3}>
          {[
            [
              "Find the packaging code",
              "Look for the square Data Matrix code on the box.",
            ],
            [
              "Open Scan-Minifigs",
              "Open the Android app or launch the web scanner, allow camera access and align the code in good lighting.",
            ],
            [
              "Identify your figure",
              "Check the matched figure and your collection.",
            ],
          ].map(([title, body], i) => (
            <View
              key={title}
              style={s.card}
            >
              <Text
                style={[
                  s.eyebrow,
                  { color: accent },
                ]}
              >
                {i + 1}
              </Text>

              <Heading level={3}>
                {title}
              </Heading>

              <Text style={s.body}>
                {body}
              </Text>
            </View>
          ))}
        </Grid>
      </View>

      {/* Frequently asked questions */}

      <View style={s.section}>
        <Heading level={2}>
          Frequently asked questions
        </Heading>

        <FAQ
          question={`Can I scan every figure in ${series.name}?`}
          answer={`${series.scannableFigures
            } of ${series.total_figures ??
            series.catalogedFigures
            } figures have code mappings. Not every packaging variant is necessarily supported.`}
        />

        <FAQ
          question="What is the set number?"
          answer={`The set number is ${series.Set}.`}
        />

        <FAQ
          question="Does it work on iPhone?"
          answer="Yes. Use the web scanner in a compatible iPhone browser and allow camera access. A native iOS app is not yet available."
        />

        <FAQ
          question="Can I track my collection with the web scanner?"
          answer="Yes. The web scanner keeps a temporary collection in your browser session, which expires after 24 hours of inactivity. Use the Android app for permanent collection tracking."
        />

        <FAQ
          question="Are these QR codes?"
          answer="Compatible packaging uses Data Matrix codes, which differ from QR codes."
        />
      </View>

      {/* Download CTA */}

      <DownloadCTA accent={accent} />

      {/* Minifigure detail modal */}

      <Modal
        visible={selected !== null}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setSelected(null)
        }
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#020B16DD",
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
        >
          <View
            style={{
              width: "100%",
              maxWidth: 400,
              maxHeight: "90%",
              backgroundColor: c.panel,
              borderWidth: 1,
              borderColor: accent,
              borderRadius: 16,
              padding: 16,
              flexShrink: 1,
              overflow: "hidden",
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close minifigure details"
              onPress={() =>
                setSelected(null)
              }
              style={{
                alignSelf: "flex-end",
                padding: 8,
                marginBottom: 8,
              }}
            >
              <Text style={s.link}>
                Close ×
              </Text>
            </Pressable>

            {selected && (
              <ScrollView
                style={{
                  flexGrow: 0,
                  flexShrink: 1,
                }}
                contentContainerStyle={{
                  gap: 12,
                  paddingBottom: 4,
                }}
                showsVerticalScrollIndicator={false}
              >
                <CatalogImage
                  key={selected.id}
                  path={selected.image}
                  name={
                    selected.name ??
                    selected.id
                  }
                  height={220}
                />

                <Text
                  style={[
                    s.eyebrow,
                    { color: accent },
                  ]}
                >
                  {series.name} · {series.Set}
                </Text>

                <Text style={s.heading}>
                  {selected.name ??
                    selected.id}
                </Text>

                <Text
                  style={
                    selected.canScan
                      ? s.green
                      : s.muted
                  }
                >
                  {selected.canScan
                    ? "✓ Code mapping available"
                    : "Scanning pending"}
                </Text>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </Page>
  );
}
