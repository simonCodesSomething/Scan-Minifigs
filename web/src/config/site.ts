export const SITE = {
  name: "Scan-Minifigs",

  url: "https://scanminifigsapp.com",

  themeColor: "#061426",

  title: "LEGO Minifigure Scanner & Collection Tracker | Scan-Minifigs",

  description:
    "Free LEGO minifigure scanner for Android. Identify compatible mystery box Data Matrix codes, track your collection and avoid buying duplicates.",

  googlePlayUrl:
    "https://play.google.com/store/apps/details?id=com.simonreact.scanminifigs",

  appStoreUrl: null as string | null,

  supportEmail: "developersims@icloud.com",

  buyMeACoffeeUrl: "https://buymeacoffee.com/scodesomething",

  copyrightYear: 2026,

  paths: {
    home: "/",
    series: "/series/",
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
