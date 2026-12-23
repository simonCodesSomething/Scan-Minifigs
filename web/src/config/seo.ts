import type { Metadata } from "expo-router/server";

import { seriesUrl, SITE, siteUrl } from "./site";

import type { CatalogSeries } from "../types/catalog";

type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
};

// Resolve catalog image URLs.

function resolveImage(path: string | null | undefined): string | undefined {
  if (!path) {
    return undefined;
  }

  if (/^https:\/\//i.test(path)) {
    return path;
  }

  return (
    "https://miyaurjujuibvcoyrncs.supabase.co" +
    "/storage/v1/object/public/minifigs/" +
    path.replace(/^\/+/, "").replace(/^minifigs\//, "")
  );
}

// Shared page metadata.

export function createPageMetadata({
  title,
  description,
  path,
  image,
  imageAlt,
}: PageMetadataOptions): Metadata {
  const canonical = siteUrl(path);

  const socialImage = image ?? siteUrl(SITE.paths.appIcon);

  return {
    title,
    description,
    applicationName: SITE.name,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      title,
      description,
      url: canonical,
      images: [
        {
          url: socialImage,
          alt: imageAlt ?? SITE.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [socialImage],
    },
    other: {
      "theme-color": SITE.themeColor,
    },
  };
}

// Homepage metadata.

export function createHomeMetadata(): Metadata {
  return createPageMetadata({
    title: SITE.title,
    description: SITE.description,
    path: SITE.paths.home,
    imageAlt: "Scan-Minifigs app logo",
  });
}

// Web scanner metadata.

export function createScannerMetadata(): Metadata {
  return createPageMetadata({
    title: "Free Online LEGO Minifigure & Mighty Machines Scanner | Scan-Minifigs",
    description:
      "Scan supported LEGO minifigure and Mighty Machines Data Matrix codes directly in your browser on iPhone or Android. Identify mystery boxes for free. No app download required.",
    path: SITE.paths.scan,
    imageAlt: "Scan-Minifigs online LEGO minifigure scanner",
  });
}

// Series directory metadata.

export function createSeriesDirectoryMetadata(): Metadata {
  return createPageMetadata({
    title: "LEGO Minifigure & Mighty Machines Catalog | Scan-Minifigs",
    description:
      "Explore LEGO Minifigure and Mighty Machines series. Browse collectibles, Data Matrix scanning coverage, set numbers and collection guides.",
    path: SITE.paths.series,
  });
}

// Individual series metadata.

export function createSeriesMetadata(series: CatalogSeries): Metadata {
  const total = series.total_figures ?? series.catalogedFigures;

  const scannable = series.can_scan && series.uniqueCodes > 0;
  const itemLabel = series.Set === "42233" || series.Set === "42243" ? "vehicles" : series.Set === "71049" || series.Set === "71055" ? "cars" : "figures";
  const title = `LEGO ${series.name} (${series.Set}) ${scannable ? "Scanner" : "Collection"} | Scan-Minifigs`;

  const description =
    `Explore LEGO ${series.name} (${series.Set}). ` +
    (scannable
      ? `${series.scannableFigures} of ${total} ${itemLabel} have Data Matrix code mappings. Scan mystery boxes on iPhone or Android.`
      : `Browse ${total} ${itemLabel} in the collection. Scanning support is pending.`);

  const image =
    resolveImage(series.group_image_url) ?? resolveImage(series.imageURL);

  return createPageMetadata({
    title,
    description,
    path: new URL(seriesUrl(series.Set)).pathname,
    image,
    imageAlt: `LEGO ${series.name} (${series.Set}) collection`,
  });
}

// Support page metadata.

export function createSupportMetadata(): Metadata {
  return createPageMetadata({
    title: "LEGO Minifigure Scanner Help & Support | Scan-Minifigs",
    description:
      "Get help with the Scan-Minifigs LEGO minifigure scanner, supported Data Matrix codes, collection tracking, app settings and troubleshooting.",
    path: SITE.paths.support,
  });
}

// Privacy policy metadata.

export function createPrivacyMetadata(): Metadata {
  return createPageMetadata({
    title: "Privacy Policy | Scan-Minifigs",
    description:
      "Privacy Policy for Scan-Minifigs: mobile and browser camera access, temporary collections, analytics, notifications, advertising and data storage.",
    path: SITE.paths.privacyPolicy,
  });
}
