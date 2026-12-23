
import {
    ActivityIndicator,
    Text,
} from "react-native";

import type { Metadata } from "expo-router/server";

import AdBanner from "../../components/AdBanner.web";

import {
    Grid,
    Heading,
    Page,
    SeriesCard,
    s,
} from "../../components/CatalogUI";

import { useCatalog } from "../../components/useCatalog";

import {
    createSeriesDirectoryMetadata,
} from "../../config/seo";

import { colors as c } from "../../styles/theme";

// Static SEO metadata.

export function generateMetadata(): Metadata {
  return createSeriesDirectoryMetadata();
}

// Supported series directory.

export default function SeriesDirectory() {
  const { data, loading, error } = useCatalog();

  const firstGroup = data.slice(0, 6);
  const secondGroup = data.slice(6);

  return (
    <Page>
      <Text style={s.eyebrow}>
        SCAN. IDENTIFY. COLLECT.
      </Text>

      <Heading level={1}>
        LEGO® collectible series
      </Heading>

      <Text style={s.body}>
        Explore minifigures and Mighty Machines, including series with scanning support pending.
      </Text>

      {loading ? (
        <ActivityIndicator color={c.blue} />
      ) : error ? (
        <Text style={s.body}>
          {error}
        </Text>
      ) : (
        <>
          <Text style={s.muted}>
            {data.length} series · {data.filter((series) => series.can_scan && series.uniqueCodes > 0).length} with scanning support
          </Text>

          {/* Upper directory advertisement */}

          {data.length > 0 && (
            <AdBanner placement="seriesDirectoryUpper" />
          )}

          {/* First group of series */}

          <Grid columns={3}>
            {firstGroup.map((series) => (
              <SeriesCard
                key={series.id}
                series={series}
              />
            ))}
          </Grid>

          {/* Remaining supported series */}

          {secondGroup.length > 0 && (
            <>
              {/* Mid-directory advertisement */}

              <AdBanner placement="seriesDirectoryMid" />

              <Grid columns={3}>
                {secondGroup.map((series) => (
                  <SeriesCard
                    key={series.id}
                    series={series}
                  />
                ))}
              </Grid>
            </>
          )}
        </>
      )}
    </Page>
  );
}
