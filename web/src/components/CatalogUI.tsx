
import { Link } from "expo-router";
import { useState, type ReactNode } from "react";
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { colors as c } from "../styles/theme";
import type {
  CatalogMinifigure,
  CatalogSeries,
} from "../types/catalog";

const play =
  "https://play.google.com/store/apps/details?id=com.simonreact.scanminifigs";

// Series accent color

export const seriesAccent = (
  series: CatalogSeries
): string => {
  const value = series.accent_color?.trim();

  return value && /^#[0-9a-fA-F]{6}$/.test(value)
    ? value
    : "#38BDF8";
};

// Resolve catalog image URLs

export const imageUri = (path: string | null) =>
  !path
    ? undefined
    : /^https:\/\//i.test(path)
      ? path
      : `https://miyaurjujuibvcoyrncs.supabase.co/storage/v1/object/public/minifigs/${path
          .replace(/^\/+/, "")
          .replace(/^minifigs\//, "")}`;

// Individual figure image

export function CatalogImage({
  path,
  name,
  height = 160,
}: {
  path: string | null;
  name: string;
  height?: number;
}) {
  const [failed, setFailed] = useState(false);
  const uri = imageUri(path);

  return (
    <View style={[s.imageBox, { height }]}>
      {uri && !failed ? (
        <Image
          accessibilityLabel={name}
          source={{ uri }}
          style={{
            width: "100%",
            height: "100%",
          }}
          resizeMode="contain"
          onError={() => setFailed(true)}
        />
      ) : (
        <Text
          style={[
            s.muted,
            { color: "#475569" },
          ]}
        >
          Image unavailable
        </Text>
      )}
    </View>
  );
}

// Series group image with original cover fallback

export function SeriesImage({
  series,
  hero = false,
}: {
  series: CatalogSeries;
  hero?: boolean;
}) {
  const group =
    series.group_image_url?.trim() || null;

  const cover = series.imageURL;

  const [failedGroup, setFailedGroup] =
    useState<string | null>(null);

  const [failedCover, setFailedCover] =
    useState<string | null>(null);

  const useGroup =
    !!group && failedGroup !== group;

  const path = useGroup ? group : cover;
  const uri = imageUri(path);

  return (
    <View
      style={{
        width: "100%",
        aspectRatio: hero ? 2 : 16 / 9,
        maxHeight: hero ? 420 : undefined,
        backgroundColor: useGroup
          ? "#FFFFFF"
          : "#0A2037",
        borderRadius: 12,
        overflow: "hidden",
        padding: hero ? 16 : 8,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {uri && (useGroup || failedCover !== cover) ? (
        <Image
          key={uri}
          accessibilityLabel={`${series.name} ${
            useGroup ? "group image" : "cover"
          }`}
          source={{ uri }}
          style={{
            width: "100%",
            height: "100%",
          }}
          resizeMode="contain"
          onError={() =>
            useGroup
              ? setFailedGroup(group)
              : setFailedCover(cover)
          }
        />
      ) : (
        <Text style={s.muted}>
          Image unavailable
        </Text>
      )}
    </View>
  );
}

// Google Play download button

export function GooglePlayButton() {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Get Scan-Minifigs on Google Play"
      onPress={() => Linking.openURL(play)}
      style={s.googlePlayButton}
    >
      <Image
        source={require("../../assets/branding/google-play-badge.png")}
        style={s.googlePlayImage}
        resizeMode="contain"
      />
    </Pressable>
  );
}

// Future Apple App Store placeholder

export function AppStorePlaceholder() {
  return (
    <View
      accessibilityLabel="Scan-Minifigs is not yet available on the App Store"
      style={s.appStorePlaceholder}
    >
      <Text style={s.appStoreCaption}>
        Not yet available
      </Text>

      <Text style={s.appStoreTitle}>
        App Store
      </Text>
    </View>
  );
}

// Reusable download CTA

export function DownloadCTA({
  accent = "#38BDF8",
  title = "Complete your collection",
  description = "Identify figures and avoid duplicates.",
}: {
  accent?: string;
  title?: string;
  description?: string;
}) {
  const { width } = useWindowDimensions();
  const isMobile = width < 760;

  const safeAccent =
    /^#[0-9a-fA-F]{6}$/.test(accent)
      ? accent
      : "#38BDF8";

  return (
    <View
      style={[
        s.downloadCTA,
        {
          borderColor: safeAccent,
          backgroundColor: safeAccent + "18",
          flexDirection: isMobile
            ? "column"
            : "row",
          alignItems: isMobile
            ? "flex-start"
            : "center",
        },
      ]}
    >
      {/* Heading and description */}

      <View
        style={[
          s.downloadContent,
          !isMobile && { flex: 1 },
        ]}
      >
        <Text style={s.heading}>
          {title}
        </Text>

        <Text style={s.body}>
          {description}
        </Text>
      </View>

      {/* Platform download badges */}

      <View
        style={[
          s.downloadActions,
          isMobile && {
            width: "100%",
            justifyContent: "flex-start",
          },
        ]}
      >
        <GooglePlayButton />

        <AppStorePlaceholder />
      </View>
    </View>
  );
}

// Website header


export function Header() {
  return (
    <View style={s.header}>
      <Link href="/" asChild>
        <Pressable style={s.brand}>
          <Image
            source={require("../../assets/branding/app-icon.png")}
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
            }}
          />

          <Text style={s.name}>
            Scan-Minifigs
          </Text>
        </Pressable>
      </Link>

      <View style={s.nav}>
        <Link
          href="/"
          style={s.link}
        >
          Home
        </Link>

        <Link
          href="/series"
          style={s.link}
        >
          Series
        </Link>

        <Link
          href="/privacy-policy"
          style={s.link}
        >
          Privacy Policy
        </Link>

        <Link
          href="/support"
          style={s.link}
        >
          Support
        </Link>
      </View>
    </View>
  );
}


// Website footer


export function Footer() {
  return (
    <View style={s.footer}>
      <Link href="/" asChild>
        <Pressable style={s.brand}>
          <Image
            source={require("../../assets/branding/app-icon.png")}
            style={{
              width: 28,
              height: 28,
              borderRadius: 7,
            }}
          />

          <Text style={s.name}>
            Scan-Minifigs
          </Text>
        </Pressable>
      </Link>

      <View style={s.nav}>
        <Link
          href="/"
          style={s.link}
        >
          Home
        </Link>

        <Link
          href="/series"
          style={s.link}
        >
          Series
        </Link>

        <Link
          href="/privacy-policy"
          style={s.link}
        >
          Privacy Policy
        </Link>

        <Link
          href="/support"
          style={s.link}
        >
          Support
        </Link>
      </View>

      <Text style={s.muted}>
        © 2026 Scan-Minifigs. LEGO®, the LEGO® logo,
        and LEGO® Minifigures are trademarks of the
        LEGO Group. Scan-Minifigs is an independent
        app and is not affiliated with, sponsored,
        authorized, or endorsed by the LEGO Group.
      </Text>
    </View>
  );
}


// Shared page layout

export function Page({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ScrollView
      style={{
        flex: 1,
        backgroundColor: c.background,
      }}
      contentContainerStyle={{
        flexGrow: 1,
      }}
    >
      <Header />

      <View style={s.page}>
        {children}
      </View>

      <Footer />
    </ScrollView>
  );
}

// Series directory card

export function SeriesCard({
  series,
}: {
  series: CatalogSeries;
}) {
  const accent = seriesAccent(series);

  return (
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
          s.card,
          {
            borderColor: accent,
            borderTopWidth: 5,
            padding: 0,
            gap: 0,
            overflow: "hidden",
          },
        ])}
      >
        <View
          style={{
            padding: 8,
            backgroundColor: "#FFFFFF",
          }}
        >
          <SeriesImage series={series} />
        </View>

        <View
          style={{
            padding: 14,
            gap: 9,
            backgroundColor: accent + "18",
            flex: 1,
          }}
        >
          <Text
            style={[
              s.eyebrow,
              { color: accent },
            ]}
          >
            LEGO SET {series.Set}
            {series.release_year
              ? ` · ${series.release_year}`
              : ""}
          </Text>

          <Text style={s.name}>
            {series.name}
          </Text>

          <Text style={s.green}>
            {series.scannableFigures}/
            {series.total_figures ??
              series.catalogedFigures}{" "}
            figures with codes
          </Text>

          <Text
            style={[
              s.link,
              {
                color: accent,
                marginTop: "auto",
              },
            ]}
          >
            Explore series →
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}

// Individual minifigure card

export function MinifigureCard({
  figure,
  onPress,
}: {
  figure: CatalogMinifigure;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={s.card}
    >
      <CatalogImage
        key={figure.image}
        path={figure.image}
        name={figure.name ?? figure.id}
      />

      <Text style={s.name}>
        {figure.name ?? figure.id}
      </Text>

      <Text
        style={
          figure.canScan
            ? s.green
            : s.muted
        }
      >
        {figure.canScan
          ? "✓ Code mapping available"
          : "Scanning pending"}
      </Text>
    </Pressable>
  );
}

// Scanning coverage statistics

export function ScanningCoverage({
  series,
}: {
  series: CatalogSeries;
}) {
  const total =
    series.total_figures ??
    series.catalogedFigures;

  const metrics = [
    {
      value: total,
      label: "Figures",
    },
    {
      value: `${series.scannableFigures}/${total}`,
      label: "Figures with codes",
    },
    {
      value: series.uniqueCodes,
      label: "Known codes",
    },
  ];

  return (
    <View style={s.metrics}>
      {metrics.map(({ value, label }) => (
        <View key={label} style={s.metric}>
          <Text style={s.number}>
            {value}
          </Text>

          <Text
            style={[
              s.muted,
              { textAlign: "center" },
            ]}
          >
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

// Expandable FAQ

export function FAQ({
  question,
  answer,
}: {
  question: string;
  answer: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <View style={s.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{
          expanded: open,
        }}
        onPress={() => setOpen(!open)}
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <Text
          style={[
            s.name,
            { flex: 1 },
          ]}
        >
          {question}
        </Text>

        <Text style={s.link}>
          {open ? "−" : "+"}
        </Text>
      </Pressable>

      {open && (
        <Text style={s.body}>
          {answer}
        </Text>
      )}
    </View>
  );
}

// Responsive card grid

export function Grid({
  children,
  columns = 4,
}: {
  children: ReactNode[];
  columns?: number;
}) {
  const { width } = useWindowDimensions();

  const count =
    columns === 3
      ? width < 540
        ? 1
        : width < 900
          ? 2
          : 3
      : width < 600
        ? 2
        : columns;

  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        marginHorizontal: -6,
      }}
    >
      {children.map((child, i) => (
        <View
          key={i}
          style={{
            width: `${100 / count}%`,
            padding: 6,
          }}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

// Shared styles

export const s = StyleSheet.create({
  header: {
    padding: 18,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    borderBottomWidth: 1,
    borderColor: c.border,
  },

  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  nav: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 18,
  },

  page: {
    width: "100%",
    maxWidth: 1100,
    alignSelf: "center",
    padding: 22,
    gap: 24,
    flexGrow: 1,
  },

  footer: {
    borderTopWidth: 1,
    borderColor: c.border,
    padding: 22,
    gap: 12,
  },

  title: {
    fontSize: 34,
    fontWeight: "800",
    color: c.text,
  },

  heading: {
    fontSize: 24,
    fontWeight: "700",
    color: c.text,
  },

  name: {
    fontSize: 17,
    fontWeight: "700",
    color: c.text,
  },

  body: {
    fontSize: 15,
    lineHeight: 24,
    color: c.muted,
  },

  muted: {
    fontSize: 12,
    color: c.muted,
  },

  link: {
    fontSize: 14,
    color: c.blue,
    fontWeight: "600",
  },

  eyebrow: {
    fontSize: 12,
    color: c.blue,
    fontWeight: "700",
    letterSpacing: 1,
  },

  green: {
    fontSize: 12,
    color: c.green,
    fontWeight: "600",
  },

  card: {
    backgroundColor: c.panel,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    padding: 12,
    gap: 10,
    flex: 1,
  },

  imageBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 9,
    padding: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  metrics: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    backgroundColor: c.panel,
  },

  metric: {
    flex: 1,
    padding: 12,
    alignItems: "center",
    gap: 5,
  },

  number: {
    fontSize: 25,
    fontWeight: "800",
    color: c.text,
  },

  note: {
    backgroundColor: "#172A3E",
    borderLeftWidth: 3,
    borderColor: c.amber,
    padding: 14,
    borderRadius: 8,
  },

  section: {
    gap: 12,
  },

  input: {
    padding: 13,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    color: c.text,
    backgroundColor: c.panel,
  },

  button: {
    padding: 12,
    backgroundColor: "#154575",
    borderRadius: 8,
    alignSelf: "flex-start",
  },

  disclaimer: {
    borderTopWidth: 1,
    borderColor: c.border,
    paddingTop: 16,
    paddingBottom: 4,
  },

  disclaimerText: {
    fontSize: 12,
    lineHeight: 19,
    color: c.muted,
    textAlign: "center",
  },

  // Download CTA styles

  downloadCTA: {
    width: "100%",
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 16,
    justifyContent: "space-between",
  },

  downloadContent: {
    gap: 6,
  },

  downloadActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 12,
  },

  // Google Play badge
  // Compensates for the PNG's apparent transparent padding

  googlePlayButton: {
    width: 150,
    height: 46,
    overflow: "hidden",
    alignSelf: "flex-start",
    alignItems: "center",
    justifyContent: "center",
  },

  googlePlayImage: {
    width: 195,
    height: 70,
    transform: [{ scale: 1.65 }],
  },

  // App Store placeholder
  // Matches the Google Play button dimensions

  appStorePlaceholder: {
    width: 150,
    height: 46,
    borderWidth: 1,
    borderColor: "#475569",
    borderRadius: 7,
    backgroundColor: "#1E293B",
    alignItems: "center",
    justifyContent: "center",
  },

  appStoreCaption: {
    color: "#94A3B8",
    fontSize: 10,
    fontWeight: "500",
  },

  appStoreTitle: {
    color: "#94A3B8",
    fontSize: 18,
    fontWeight: "600",
  },
});
