
import {
    ActivityIndicator,
    Text,
} from "react-native";

import type {
    Metadata,
} from "expo-router/server";

import {
    Grid,
    Heading,
    Page,
    SeriesCard,
    s,
} from "../../components/CatalogUI";

import {
    useCatalog,
} from "../../components/useCatalog";

import {
    createSeriesDirectoryMetadata,
} from "../../config/seo";

import {
    colors as c,
} from "../../styles/theme";

// Static SEO metadata.

export function generateMetadata(): Metadata {
  return createSeriesDirectoryMetadata();
}

// Supported series directory.

export default function SeriesDirectory() {
  const {
    data,
    loading,
    error,
  } = useCatalog();

  return (
    <Page>
      <Text style={s.eyebrow}>
        SCAN. IDENTIFY. COLLECT.
      </Text>

      <Heading level={1}>
        Scannable LEGO® series
      </Heading>

      <Text style={s.body}>
        Explore compatible series and discover
        their figures.
      </Text>

      {loading ? (
        <ActivityIndicator
          color={c.blue}
        />
      ) : error ? (
        <Text style={s.body}>
          {error}
        </Text>
      ) : (
        <>
          <Text style={s.muted}>
            {data.length} supported series
          </Text>

          <Grid columns={3}>
            {data.map((series) => (
              <SeriesCard
                key={series.id}
                series={series}
              />
            ))}
          </Grid>
        </>
      )}
    </Page>
  );
}
