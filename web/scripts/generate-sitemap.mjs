import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(SCRIPT_DIR, "..");
const DIST_DIR = path.join(WEB_DIR, "dist");
const CATALOG_FILE = path.join(WEB_DIR, "src", "generated", "catalog.json");
const SITEMAP_FILE = path.join(DIST_DIR, "sitemap.xml");

function validateBuild() {
  if (!existsSync(DIST_DIR)) {
    throw new Error("Static export directory not found.");
  }
  if (!existsSync(CATALOG_FILE)) {
    throw new Error("Catalog snapshot is missing.");
  }
  if (!existsSync(path.join(DIST_DIR, ".nojekyll"))) {
    throw new Error("Run prepare-pages.mjs before generating the sitemap.");
  }
}

function loadCatalog() {
  const snapshot = JSON.parse(readFileSync(CATALOG_FILE, "utf8"));
  if (!Array.isArray(snapshot.series) || snapshot.series.length === 0) {
    throw new Error("Catalog snapshot contains no published series.");
  }
  const setNumbers = snapshot.series.map((series) => String(series.Set));
  for (const setNumber of setNumbers) {
    if (!/^\d+$/.test(setNumber)) {
      throw new Error(`Invalid set number: ${setNumber}`);
    }
  }
  if (new Set(setNumbers).size !== setNumbers.length) {
    throw new Error("Duplicate set numbers found.");
  }
  return snapshot;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getCanonicalUrl(html) {
  const tags = html.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    if (!/\brel=["']canonical["']/i.test(tag)) continue;
    const href = tag.match(/\bhref=["']([^"']+)["']/i);
    if (href) return href[1];
  }
  return null;
}

function getSiteOrigin() {
  const homepage = path.join(DIST_DIR, "index.html");
  if (!existsSync(homepage)) throw new Error("Homepage index.html is missing.");
  const canonical = getCanonicalUrl(readFileSync(homepage, "utf8"));
  if (!canonical) throw new Error("Homepage canonical URL is missing.");
  const url = new URL(canonical);
  if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash) {
    throw new Error(`Invalid homepage canonical: ${canonical}`);
  }
  return url.origin;
}

function getPublicRoutes(snapshot) {
  return [
    "/",
    "/series/",
    "/scan/",
    ...snapshot.series.map((series) => `/series/${series.Set}/`),
    "/support/",
    "/privacy-policy/",
  ];
}

function getPageFile(route) {
  if (route === "/") return path.join(DIST_DIR, "index.html");
  return path.join(DIST_DIR, route.replace(/^\/+|\/+$/g, ""), "index.html");
}

function validatePage(route, origin) {
  const file = getPageFile(route);
  if (!existsSync(file)) throw new Error(`Missing public page: ${route}`);
  const html = readFileSync(file, "utf8");
  const canonical = getCanonicalUrl(html);
  const expectedCanonical = `${origin}${route}`;
  if (canonical !== expectedCanonical) {
    throw new Error(`Canonical mismatch for ${route}. Expected ${expectedCanonical}, received ${canonical}`);
  }
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  const hasNoIndex = metaTags.some((tag) =>
    /\bname=["'](?:robots|googlebot)["']/i.test(tag) &&
    /\bcontent=["'][^"']*\b(?:noindex|none)\b/i.test(tag),
  );
  if (hasNoIndex) throw new Error(`Cannot include noindex page: ${route}`);
  return canonical;
}

// lastmod is omitted because per-page modification dates are not tracked.
function buildSitemap(urls) {
  const entries = urls.map((url) =>
    ["  <url>", `    <loc>${escapeXml(url)}</loc>`, "  </url>"].join("\n"),
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");
}

function main() {
  console.log("\n[Sitemap] Generating XML sitemap...\n");
  validateBuild();
  const snapshot = loadCatalog();
  const origin = getSiteOrigin();
  const routes = getPublicRoutes(snapshot);
  const urls = routes.map((route) => validatePage(route, origin));
  if (new Set(urls).size !== urls.length) throw new Error("Duplicate sitemap URLs detected.");
  if (urls.length > 50000) throw new Error("Sitemap exceeds the 50,000 URL limit.");
  const xml = buildSitemap(urls);
  if (Buffer.byteLength(xml, "utf8") > 50 * 1024 * 1024) {
    throw new Error("Sitemap exceeds the 50 MB limit.");
  }
  writeFileSync(SITEMAP_FILE, xml, "utf8");
  console.table(urls.map((url) => ({ url, status: "PASS" })));
  console.log("\n[Sitemap] Generation summary");
  console.log({
    site: origin,
    publishedSeries: snapshot.series.length,
    totalUrls: urls.length,
    duplicateUrls: 0,
    sitemapUrl: `${origin}/sitemap.xml`,
    outputFile: SITEMAP_FILE,
    sizeBytes: Buffer.byteLength(xml, "utf8"),
  });
  console.log("\n[Sitemap] XML sitemap generated successfully.\n");
}

try {
  main();
} catch (error) {
  console.error("\n[Sitemap] Generation failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
