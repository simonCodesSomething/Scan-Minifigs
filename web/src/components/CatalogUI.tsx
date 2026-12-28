
import { Link, usePathname, useRouter } from "expo-router";
import { WebsiteShareButton } from "./WebsiteShareButton";
import {
  Children,
  useState,
  type ReactNode,
} from "react";
import {
  isIosPopupDevice,
  resetIosInterestForTesting,
  useIosInterest,
} from "../hooks/useIosInterest";
import {
  iosModalSource,
  type IosModalSource,
} from "../hooks/useIosInterestImpression";
import { IosInterestPopup } from "./IosInterestPopup";
import { trackEvent, type SeriesConversionContext } from "../services/analytics";

import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { SITE } from "../config/site";
import { getScanningSupport } from "../utils/scanningCoverage";
import { colors as c } from "../styles/theme";

import type {
  CatalogMinifigure,
  CatalogSeries,
} from "../types/catalog";

import {
  ANALYTICS_CONFIG,
} from "../config/analytics";

import {
  useAnalyticsConsent,
} from "./AnalyticsConsent.web";

// Semantic HTML headings

export function Heading({
  children,
  level = 2,
  color,
}: {
  children: ReactNode;
  level?: 1 | 2 | 3;
  color?: string;
}) {
  const Tag =
    level === 1
      ? "h1"
      : level === 2
        ? "h2"
        : "h3";

  return (
    <Tag
      style={{
        margin: 0,
        padding: 0,
        color: color ?? c.text,
        fontSize:
          level === 1
            ? 34
            : level === 2
              ? 24
              : 17,
        fontWeight:
          level === 1 ? 800 : 700,
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        overflowWrap: "break-word",
      }}
    >
      {children}
    </Tag>
  );
}

// Series accent color

export const seriesAccent = (
  series: CatalogSeries,
): string => {
  const value =
    series.accent_color?.trim();

  return value &&
    /^#[0-9a-fA-F]{6}$/.test(value)
    ? value
    : "#38BDF8";
};

// Resolve catalog image URLs

export const imageUri = (
  path: string | null,
) =>
  !path
    ? undefined
    : /^https:\/\//i.test(path)
      ? path
      : `https://miyaurjujuibvcoyrncs.supabase.co/storage/v1/object/public/minifigs/${path
        .replace(/^\/+/, "")
        .replace(/^minifigs\//, "")}`;

// Native HTML image

function WebImage({
  uri,
  alt,
  eager = false,
  onError,
}: {
  uri: string;
  alt: string;
  eager?: boolean;
  onError?: () => void;
}) {
  return (
    <img
      src={uri}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={onError}
      style={{
        display: "block",
        width: "100%",
        height: "100%",
        minWidth: 0,
        minHeight: 0,
        objectFit: "contain",
      }}
    />
  );
}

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
  const [failedUri, setFailedUri] =
    useState<string | null>(null);

  const uri = imageUri(path);

  return (
    <View style={[s.imageBox, { height }]}>
      {uri && failedUri !== uri ? (
        <WebImage
          key={uri}
          uri={uri}
          alt={name}
          onError={() =>
            setFailedUri(uri)
          }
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
    series.group_image_url?.trim() ||
    null;

  const cover = series.imageURL;

  const [failedGroup, setFailedGroup] =
    useState<string | null>(null);

  const [failedCover, setFailedCover] =
    useState<string | null>(null);

  const useGroup =
    !!group && failedGroup !== group;

  const path =
    useGroup ? group : cover;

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
      {uri &&
        (useGroup || failedCover !== cover) ? (
        <WebImage
          key={uri}
          uri={uri}
          alt={`LEGO ${series.name} (${series.Set}) ${useGroup
            ? "complete collection"
            : "series cover"
            }`}
          eager={hero}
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


export function GooglePlayButton({ seriesContext }: { seriesContext?: SeriesConversionContext } = {}) {
  return (
    <a
      href={SITE.googlePlayUrl}
      aria-label="Get Scan-Minifigs on Google Play"
      onClick={() => {
        trackEvent("downloadAppClick", {
          platform: "android",
          store: "google_play",
          page_path: window.location.pathname,
          ...seriesContext,
        });
      }}
      style={{
        display: "flex",
        height: 46,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        textDecoration: "none",
        backgroundColor: "#000000",
        borderWidth: 1,
        borderStyle: "solid",
        borderColor: "#A6A6A6",
        borderRadius: 8,
        boxSizing: "border-box",
      }}
    >
      <img
        src="/google-play-badge.png"
        alt="Get it on Google Play"
        style={{
          display: "block",
          // Trim the badge artwork’s own border inside the responsive button.
          clipPath: "inset(31% 6%)",
          width: "110%",
          height: "auto",
          flexShrink: 0,
        }}
      />
    </a>
  );
}


// Web scanner button

export function WebScannerButton({ seriesContext }: { seriesContext?: SeriesConversionContext } = {}) {
  const router = useRouter();
  const { answer } = useIosInterest();
  const [promptSource, setPromptSource] = useState<IosModalSource | null>(null);

  return (
    <>
      <Link
        href="/scan"
        asChild
        onPress={(event) => {
          // This is a CTA click, not a completed scanner visit or scan.
          trackEvent("webScannerClick", {
            page_path: window.location.pathname,
            ...seriesContext,
          });
          if (answer !== null || !isIosPopupDevice() ||
              typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) {
            return;
          }
          event.preventDefault();
          setPromptSource(iosModalSource(window.location.pathname));
        }}
      >
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Launch Scan-Minifigs web scanner"
          style={{
            minHeight: 46,
            backgroundColor: "#7CC6FA",
            borderRadius: 8,
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <span className="sm-scanner-label">Web Scanner</span>
        </Pressable>
      </Link>
      {promptSource && (
        <IosInterestPopup
          source={promptSource}
          seriesContext={seriesContext}
          onContinue={() => {
            setPromptSource(null);
            router.navigate("/scan");
          }}
        />
      )}
    </>
  );
}

// Future Apple App Store placeholder

export function AppStorePlaceholder() {
  return (
    <div
      className="sm-app-store"
      aria-label="Scan-Minifigs is not yet available on the App Store"
    >
      <span>Not yet available</span>
      <strong>App Store</strong>
    </div>
  );
}

export function DownloadActions({ seriesContext }: { seriesContext?: SeriesConversionContext } = {}) {
  return (
    <div className="sm-download-actions">
      <GooglePlayButton seriesContext={seriesContext} />
      <AppStorePlaceholder />
      <WebScannerButton seriesContext={seriesContext} />
    </div>
  );
}

// Reusable responsive download CTA

export function DownloadCTA({
  accent = "#38BDF8",
  title = "Complete your collection",
  description = "Identify figures and avoid duplicates.",
  seriesContext,
}: {
  accent?: string;
  title?: string;
  description?: string;
  seriesContext?: SeriesConversionContext;
}) {
  const safeAccent =
    /^#[0-9a-fA-F]{6}$/.test(accent)
      ? accent
      : "#38BDF8";

  return (
    <div
      className="sm-download-cta"
      style={{
        width: "100%",
        boxSizing: "border-box",
        borderWidth: 1,
        borderStyle: "solid",
        borderColor: safeAccent,
        borderRadius: 14,
        backgroundColor:
          safeAccent + "18",
      }}
    >
      <div className="sm-download-content">
        <Heading level={2}>
          {title}
        </Heading>

        <Text style={s.body}>
          {description}
        </Text>
      </div>

      <DownloadActions seriesContext={seriesContext} />
    </div>
  );
}

// Website branding

function BrandLogo({
  size,
}: {
  size: number;
}) {
  return (
    <img
      src={SITE.paths.appIcon}
      alt="Scan-Minifigs app logo"
      width={size}
      height={size}
      style={{
        display: "block",
        width: size,
        height: size,
        borderRadius: 8,
        objectFit: "contain",
        flexShrink: 0,
      }}
    />
  );
}

// Website header

export function Header({ showShare = true }: { showShare?: boolean } = {}) {
  const pathname = usePathname();
  const route = pathname.replace(/\/+$/, "") || "/";
  const seriesMatch = /^\/series\/(\d+)$/.exec(route);
  const share = !showShare ? null
    : route === "/" ? <WebsiteShareButton key="home" surface="home" />
    : route === "/scan" ? <WebsiteShareButton key="scanner" surface="scanner" />
    : seriesMatch ? <WebsiteShareButton key={route} surface="series" setNumber={seriesMatch[1]} />
    : null;
  return (
    <header className="sm-site-header" data-share={share ? "true" : "false"}>
      <div className="sm-site-header-brand">
      <Link href="/" asChild>
        <Pressable style={s.brand}>
          <BrandLogo size={34} />

          <Text style={s.name}>
            {SITE.name}
          </Text>
        </Pressable>
      </Link>
      </div>

      <div className="sm-site-header-nav">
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
          href="/scan"
          style={s.link}
        >
          Scan Minifigures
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
      </div>
      {share && <div className="sm-site-header-share">{share}</div>}
    </header>
  );
}


function IosInterestResetButton() {
  const { answer } = useIosInterest();
  if (!answer) return null;

  return (
    <button
      type="button"
      onClick={resetIosInterestForTesting}
      style={{
        minHeight: 44,
        padding: "8px 14px",
        background: c.panel,
        color: c.amber,
        border: `1px solid ${c.border}`,
        borderRadius: 8,
        cursor: "pointer",
      }}
    >
      Reset iOS interest (dev)
    </button>
  );
}

// Website footer

export function Footer() {
  const {
    consentReady,
    openPreferences,
  } = useAnalyticsConsent();

  const showAnalyticsPreferences =
    consentReady &&
    (
      ANALYTICS_CONFIG.enabled ||
      (__DEV__ && ANALYTICS_CONFIG.debugEnabled)
    );

  return (
    <View style={s.footer}>
      <Link href="/" asChild>
        <Pressable style={s.brand}>
          <BrandLogo size={28} />

          <Text style={s.name}>
            {SITE.name}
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
          href="/scan"
          style={s.link}
        >
          Scan Minifigures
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

        {showAnalyticsPreferences && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Manage analytics preferences"
            onPress={openPreferences}
          >
            <Text style={s.link}>
              Analytics Preferences
            </Text>
          </Pressable>
        )}
      </View>

      {__DEV__ && <IosInterestResetButton />}

      <Text style={s.muted}>
        © {SITE.copyrightYear} {SITE.name}.
        LEGO®, the LEGO® logo, and LEGO®
        Minifigures are trademarks of the
        LEGO Group. Scan-Minifigs is an
        independent app and is not affiliated
        with, sponsored, authorized, or
        endorsed by the LEGO Group.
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
  const accent =
    seriesAccent(series);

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
            backgroundColor:
              accent + "18",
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

          <Heading level={3}>
            {series.name}
          </Heading>

          <ScanningSupportLabel series={series} />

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
      onPress={() => {
        trackEvent("viewMinifigure", {
          minifigure_id: figure.id,
          minifigure_name: figure.name ?? figure.id,
          set_number: figure.Set,
          can_scan: figure.canScan,
        });

        onPress();
      }}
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


// Shared scanning status for series cards, spotlight and details.

export function ScanningSupportLabel({ series }: { series: CatalogSeries }) {
  const support = getScanningSupport(series);
  const style = support.status === "full" ? s.green : support.status === "partial" ? s.warning : s.muted;
  return (
    <View style={{ gap: 4 }}>
      <Text style={style}>{support.label}</Text>
      <Text style={s.muted}>{support.supported}/{support.total} {support.itemLabel} with codes</Text>
    </View>
  );
}

// Scanning coverage statistics

export function ScanningCoverage({
  series,
}: {
  series: CatalogSeries;
}) {
  const support = getScanningSupport(series);
  const total = support.total;
  const itemLabel = support.itemLabel.charAt(0).toUpperCase() + support.itemLabel.slice(1);

  const metrics = [
    {
      value: total,
      label: itemLabel,
    },
    {
      value:
        `${support.supported}/${total}`,
      label: `${itemLabel} with codes`,
    },
    {
      value: support.status === "pending" ? 0 : series.uniqueCodes,
      label: "Known codes",
    },
  ];

  return (
    <View style={s.metrics}>
      {metrics.map(({ value, label }) => (
        <View
          key={label}
          style={s.metric}
        >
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

// Expandable, pre-rendered HTML FAQ

export function FAQ({
  question,
  answer,
}: {
  question: string;
  answer: string;
}) {
  const [open, setOpen] =
    useState(false);

  return (
    <details
      onToggle={(event) =>
        setOpen(
          event.currentTarget.open,
        )
      }
      style={{
        backgroundColor: c.panel,
        border: `1px solid ${c.border}`,
        borderRadius: 12,
        padding: 12,
        boxSizing: "border-box",
        width: "100%",
        color: c.text,
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      }}
    >
      <summary
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          cursor: "pointer",
          listStyle: "none",
          fontSize: 17,
          fontWeight: 700,
        }}
      >
        <span style={{ flex: 1 }}>
          {question}
        </span>

        <span
          aria-hidden="true"
          style={{
            color: c.blue,
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          {open ? "−" : "+"}
        </span>
      </summary>

      <div
        style={{
          marginTop: 10,
          color: c.muted,
          fontSize: 15,
          lineHeight: "24px",
        }}
      >
        {answer}
      </div>
    </details>
  );
}

// CSS-based responsive card grid.
//
// The browser determines the number of columns
// immediately, including during static rendering.
//
// No useWindowDimensions or hydration-dependent
// layout calculations are required.

export function Grid({
  children,
  columns = 4,
}: {
  children: ReactNode;
  columns?: number;
}) {
  const gridClass =
    columns === 3
      ? "sm-grid sm-grid-3"
      : "sm-grid sm-grid-4";

  return (
    <div className={gridClass}>
      {Children.map(
        children,
        (child) =>
          child == null
            ? null
            : (
              <div className="sm-grid-item">
                {child}
              </div>
            ),
      )}
    </div>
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

  warning: {
    fontSize: 12,
    color: "#FBBF24",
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

  // Retained shared CTA styles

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
});
