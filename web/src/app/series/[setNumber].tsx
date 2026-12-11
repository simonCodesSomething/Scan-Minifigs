
import {
    Link,
    useLocalSearchParams,
} from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    CatalogImage,
    DownloadCTA,
    FAQ,
    GooglePlayButton,
    Grid,
    MinifigureCard,
    Page,
    s,
    ScanningCoverage,
    seriesAccent,
    SeriesImage,
} from "../../components/CatalogUI";

import { useCatalog } from "../../components/useCatalog";
import { colors as c } from "../../styles/theme";
import type { CatalogMinifigure } from "../../types/catalog";

export default function SeriesPage() {
  const { setNumber } =
    useLocalSearchParams<{ setNumber: string }>();

  const { data, loading, error } = useCatalog();

  const [selected, setSelected] =
    useState<CatalogMinifigure | null>(null);

  const series = data.find(
    (item) => item.Set === setNumber
  );

  // Loading and error states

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

          <Text
            accessibilityRole="header"
            style={s.title}
          >
            LEGO® {series.name} Scanner
          </Text>

          <Text style={s.green}>
            Compatible codes supported
          </Text>

          <Text style={s.body}>
            Discover what's inside compatible mystery
            boxes before you buy. Scan Data Matrix
            codes and track your collection with
            Scan-Minifigs.
          </Text>

          <GooglePlayButton />

          <Text style={s.muted}>
            Free on Android · Contains ads
          </Text>
        </View>

        <SeriesImage
          series={series}
          hero
        />
      </View>

      {/* Scanning coverage statistics */}
            <View style={s.section}>
        <Text
          style={[
            s.eyebrow,
            { color: accent },
          ]}
        >
          EXPLORE THE COLLECTION
        </Text>

        <Text
          accessibilityRole="header"
          style={s.heading}
        >
          Meet all {series.catalogedFigures} figures
        </Text>

      <ScanningCoverage series={series} />

      {/* Individual minifigure gallery */}



        <Grid>
          {figures.map((figure) => (
            <MinifigureCard
              key={figure.id}
              figure={figure}
              onPress={() => setSelected(figure)}
            />
          ))}
        </Grid>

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
        <Text
          accessibilityRole="header"
          style={s.heading}
        >
          How to scan {series.name}
        </Text>

        <Grid columns={3}>
          {[
            [
              "Find the packaging code",
              "Look for the square Data Matrix code on the box.",
            ],
            [
              "Open Scan-Minifigs",
              "Use the Android scanner in good lighting.",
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

              <Text style={s.name}>
                {title}
              </Text>

              <Text style={s.body}>
                {body}
              </Text>
            </View>
          ))}
        </Grid>
      </View>

      {/* Frequently asked questions */}

      <View style={s.section}>
        <Text
          accessibilityRole="header"
          style={s.heading}
        >
          Frequently asked questions
        </Text>

        <FAQ
          question={`Can I scan every figure in ${series.name}?`}
          answer={`${
            series.scannableFigures
          } of ${
            series.total_figures ??
            series.catalogedFigures
          } figures have code mappings. Not every packaging variant is necessarily supported.`}
        />

        <FAQ
          question="What is the set number?"
          answer={`The set number is ${series.Set}.`}
        />

        <FAQ
          question="Does it work on iPhone?"
          answer="Scan-Minifigs is currently available on Android. A browser scanner is planned but not available yet."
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
        visible={!!selected}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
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
            style={[
              s.card,
              {
                flex: 0,
                width: "100%",
                maxWidth: 400,
                maxHeight: "90%",
              },
            ]}
          >
            <ScrollView>
              <Pressable
                accessibilityRole="button"
                onPress={() => setSelected(null)}
                style={{
                  alignSelf: "flex-end",
                  padding: 8,
                }}
              >
                <Text style={s.link}>
                  Close ×
                </Text>
              </Pressable>

              {selected && (
                <View style={{ gap: 12 }}>
                  <CatalogImage
                    key={selected.image}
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
                    {selected.name ?? selected.id}
                  </Text>

                  <Text
                    style={
                      selected.canScan
                        ? s.green
                        : s.muted
                    }
                  >
                    {selected.canScan
                      ? "Code mapping available"
                      : "Scanning pending"}
                  </Text>

                  <GooglePlayButton />
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Page>
  );
}
