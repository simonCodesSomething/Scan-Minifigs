export const SITE = {
  name: "Scan-Minifigs",

  url: "https://scanminifigsapp.com",

  themeColor: "#061426",

  title: "Free LEGO Minifigure Scanner for iPhone & Android | Scan-Minifigs",

  description:
    "Scan LEGO minifigure mystery boxes on iPhone, Android or your browser. Identify Data Matrix codes, track your collection and avoid duplicates.",

  googlePlayUrl:
    "https://play.google.com/store/apps/details?id=com.simonreact.scanminifigs",

  appStoreUrl: null as string | null,

  supportEmail: "developersims@icloud.com",

  buyMeACoffeeUrl: "https://buymeacoffee.com/scodesomething",

  copyrightYear: 2026,

  paths: {
    home: "/",
    series: "/series/",
    scan: "/scan/",
    support: "/support/",
    privacyPolicy: "/privacy-policy/",
    appIcon: "/app-icon.png",
  },
} as const;

// Generate an absolute website URL.

export function siteUrl(path: string = "/"): string {
  const base = SITE.url.replace(/\/+$/, "");

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${base}${normalizedPath}`;
}

// Generate a series page URL.

export function seriesUrl(setNumber: string): string {
  return siteUrl(`/series/${encodeURIComponent(setNumber)}/`);
}
