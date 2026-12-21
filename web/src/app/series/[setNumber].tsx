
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
  DownloadActions,
  CatalogImage,
  DownloadCTA,
  FAQ,
  Grid,
  Heading,
  MinifigureCard,
  Page,
  s,
  ScanningCoverage,
  seriesAccent,
  SeriesImage,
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
  const overview = series.web_overview?.trim();
  const collectingTip = series.web_collecting_tip?.trim();
  const isRaceCarSeries = series.Set === "71049" || series.Set === "71055";
  const itemLabel = isRaceCarSeries ? "cars" : "figures";
  const itemSingular = isRaceCarSeries ? "car" : "figure";
  const total = series.total_figures ?? series.catalogedFigures;
  const seriesIndex = data.findIndex((item) => item.Set === series.Set);
  const nearbySeries = [data[seriesIndex - 1], data[seriesIndex + 1]].filter(
    (item): item is CatalogSeries => Boolean(item),
  );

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
            Identify supported {series.name} mystery boxes ({series.Set})
            before you buy. Scan Data Matrix codes to check which {itemSingular}
            is inside and track your collection with Scan-Minifigs.
          </Text>

          <DownloadActions />

          <Text style={s.muted}>
            Free Android app (contains ads) · Free web scanner (Beta), no download required
          </Text>
        </View>

        <SeriesImage
          series={series}
          hero
        />
      </View>


      {/* Series-specific collecting guidance */}
      {(overview || collectingTip) && (
        <section className="sm-scan-guide-card">
          {overview && (
            <>
              <Heading level={2}>About {series.name}</Heading>
              <Text style={s.body}>{overview}</Text>
            </>
          )}
          {collectingTip && (
            <>
              <Heading level={overview ? 3 : 2}>Collecting tips</Heading>
              <Text style={s.body}>{collectingTip}</Text>
            </>
          )}
        </section>
      )}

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
          {series.catalogedFigures} {itemLabel} in the catalog
        </Heading>

        <ScanningCoverage series={series} />

        <Text style={s.body}>
          {series.scannableFigures} of {total} {itemLabel} have at least one
          known code mapping. The known-code count can be higher than the
          number of collectibles because one collectible may have multiple
          supported codes. Coverage does not guarantee every regional or
          packaging variant can be scanned.
        </Text>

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
            No {itemLabel} available for this series.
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
              `Check that the box is from ${series.name} (${series.Set}). Look for the square Data Matrix code on the packaging, not the retail barcode.`,
            ],
            [
              "Open Scan-Minifigs",
              "Open the Android app or launch the web scanner, allow camera access and align the code in good lighting.",
            ],
            [
              `Identify your ${itemSingular}`,
              `Confirm that the scan result belongs to ${series.name} and shows your target ${itemSingular}. Add it to your temporary web collection if you want to track it while shopping.`,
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
          question={`Can I scan every ${itemSingular} in ${series.name}?`}
          answer={`${series.scannableFigures} of ${total} ${itemLabel} have code mappings. A matching square Data Matrix code is required, and not every packaging variant is supported.`}
        />

        <FAQ
          question={`What if a ${series.name} box displays Unknown minifigure?`}
          answer="The scanner read a code but did not find a unique catalog match. Try another box with a readable Data Matrix code. Packaging from different regions or production runs can use different codes. If the issue persists, you can contact support."
        />

        <FAQ
          question="Does it work on iPhone and iPad?"
          answer="Yes. Use the free web scanner in a compatible browser and allow camera access. A native iOS or iPadOS app is not yet available."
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

      {nearbySeries.length > 0 && (
        <View style={s.section}>
          <Heading level={2}>Explore other scannable series</Heading>
          {nearbySeries.map((item) => (
            <Link
              key={item.Set}
              href={{
                pathname: "/series/[setNumber]",
                params: { setNumber: item.Set },
              }}
              style={s.link}
            >
              {item.name} ({item.Set}) →
            </Link>
          ))}
          <Link href="/series" style={s.link}>Browse all supported series →</Link>
        </View>
      )}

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
