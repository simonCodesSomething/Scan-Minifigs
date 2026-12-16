import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(SCRIPT_DIR, "..");
const DIST_DIR = path.join(WEB_DIR, "dist");
const CATALOG_FILE = path.join(WEB_DIR, "src", "generated", "catalog.json");

function validateBuild() {
  if (!existsSync(DIST_DIR)) {
    throw new Error("Static export directory not found. Run npx expo export --platform web first.");
  }
  if (!existsSync(path.join(DIST_DIR, "index.html"))) throw new Error("Homepage index.html is missing.");
  if (!existsSync(CATALOG_FILE)) {
    throw new Error("Catalog snapshot is missing. Run node scripts/generate-catalog.mjs first.");
  }
}

function loadCatalog() {
  const snapshot = JSON.parse(readFileSync(CATALOG_FILE, "utf8"));
  if (!Array.isArray(snapshot.series) || snapshot.series.length === 0) {
    throw new Error("Catalog snapshot contains no series.");
  }
  const setNumbers = snapshot.series.map((series) => String(series.Set));
  for (const setNumber of setNumbers) {
    if (!/^\d+$/.test(setNumber)) throw new Error(`Invalid set number: ${setNumber}`);
  }
  if (new Set(setNumbers).size !== setNumbers.length) {
    throw new Error("Duplicate set numbers found in catalog.");
  }
  return snapshot;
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

function getRouteFiles(route) {
  if (route === "/") {
    const homepage = path.join(DIST_DIR, "index.html");
    return { source: homepage, destination: homepage };
  }
  const relativeRoute = route.replace(/^\/+|\/+$/g, "");
  return {
    source: path.join(DIST_DIR, `${relativeRoute}.html`),
    destination: path.join(DIST_DIR, relativeRoute, "index.html"),
  };
}

function validateRoutes(routes) {
  for (const route of routes) {
    const { source, destination } = getRouteFiles(route);
    if (!existsSync(source) && !existsSync(destination)) {
      throw new Error(`Missing exported route: ${route}`);
    }
    if (source !== destination && existsSync(source) && existsSync(destination)) {
      throw new Error(`Conflicting exported files for ${route}. Run a fresh static export before continuing.`);
    }
  }
}

// Normalize flat exported HTML to directory-based public URLs.
function normalizeRoute(route) {
  const { source, destination } = getRouteFiles(route);
  if (source === destination || existsSync(destination)) return false;
  mkdirSync(path.dirname(destination), { recursive: true });
  renameSync(source, destination);
  console.log(`[Pages] Normalized ${route}`);
  return true;
}

// Preserve external links, query strings, fragments, and asset URLs.
function normalizeInternalLinks(html, routes) {
  const routeMap = new Map();
  for (const route of routes) {
    if (route === "/") continue;
    const withoutSlash = route.replace(/\/$/, "");
    routeMap.set(withoutSlash, route);
    routeMap.set(`${withoutSlash}.html`, route);
  }
  let updatedLinks = 0;
  const updatedHtml = html.replace(/<a\b[^>]*>/gi, (anchor) =>
    anchor.replace(/(\s)href=(["'])([^"']*)\2/i, (original, whitespace, quote, href) => {
      const match = href.match(/^([^?#]+)(.*)$/);
      if (!match) return original;
      const [, pathname, suffix] = match;
      const normalized = routeMap.get(pathname);
      if (!normalized) return original;
      updatedLinks++;
      return `${whitespace}href=${quote}${normalized}${suffix}${quote}`;
    }),
  );
  return { html: updatedHtml, updatedLinks };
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
  const homepage = readFileSync(path.join(DIST_DIR, "index.html"), "utf8");
  const canonical = getCanonicalUrl(homepage);
  if (!canonical) throw new Error("Homepage canonical URL is missing.");
  const url = new URL(canonical);
  if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash) {
    throw new Error(`Invalid homepage canonical URL: ${canonical}`);
  }
  return url.origin;
}

function validatePage(html, route, origin) {
  const expectedCanonical = `${origin}${route}`;
  const canonical = getCanonicalUrl(html);
  if (canonical !== expectedCanonical) {
    throw new Error(`Canonical mismatch for ${route}. Expected ${expectedCanonical}, received ${canonical}`);
  }
  if (!/<title>[^<]+<\/title>/i.test(html)) throw new Error(`Missing page title: ${route}`);
  if (!/<meta\b[^>]*name=["']description["'][^>]*>/i.test(html)) {
    throw new Error(`Missing meta description: ${route}`);
  }
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  const hasNoIndex = metaTags.some((tag) =>
    /\bname=["'](?:robots|googlebot)["']/i.test(tag) &&
    /\bcontent=["'][^"']*\b(?:noindex|none)\b/i.test(tag),
  );
  if (hasNoIndex) throw new Error(`Unexpected noindex directive: ${route}`);
  const h1Count = (html.match(/<h1(?:\s|>)/gi) ?? []).length;
  if (h1Count !== 1) throw new Error(`Expected one H1 for ${route}, found ${h1Count}.`);
}

function prepare404Page() {
  const destination = path.join(DIST_DIR, "404.html");
  if (existsSync(destination)) {
    console.log("[Pages] 404.html already exists.");
    return;
  }
  const candidates = [path.join(DIST_DIR, "+not-found.html"), path.join(DIST_DIR, "+not-found", "index.html")];
  const source = candidates.find((file) => existsSync(file));
  if (source) {
    copyFileSync(source, destination);
  } else {
    writeFileSync(destination, `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport"
    content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, follow">
  <title>Page Not Found | Scan-Minifigs</title>
  <style>
    body {
      background: #061426;
      color: #F1F5F9;
      font-family: system-ui, sans-serif;
      text-align: center;
      padding: 60px 20px;
    }
    a {
      color: #7CC6FA;
    }
  </style>
</head>
<body>
  <h1>Page not found</h1>
  <p>The requested page could not be found.</p>
  <p><a href="/">Return to Scan-Minifigs</a></p>
  <p><a href="/series/">Browse supported series</a></p>
</body>
</html>`, "utf8");
  }
  console.log("[Pages] Prepared 404.html");
}

function removeInternalRoutes() {
  const internalFiles = ["_sitemap.html", "_sitemap/index.html", "series/[setNumber].html", "series/[setNumber]/index.html"];
  for (const relativeFile of internalFiles) {
    const file = path.join(DIST_DIR, relativeFile);
    if (existsSync(file)) {
      rmSync(file);
      console.log(`[Pages] Removed internal route: ${relativeFile}`);
    }
  }
  for (const relativeFile of ["+not-found.html", "+not-found/index.html"]) {
    const file = path.join(DIST_DIR, relativeFile);
    if (existsSync(file)) rmSync(file);
  }
  for (const relativeDirectory of ["_sitemap", "+not-found", "series/[setNumber]"]) {
    const directory = path.join(DIST_DIR, relativeDirectory);
    if (existsSync(directory) && readdirSync(directory).length === 0) {
      rmSync(directory, { recursive: true });
    }
  }
}

function createNoJekyll() {
  writeFileSync(path.join(DIST_DIR, ".nojekyll"), "");
  console.log("[Pages] Created .nojekyll");
}

function validateAssets() {
  const requiredFiles = ["app-icon.png", "google-play-badge.png", "favicon.ico"];
  for (const relativeFile of requiredFiles) {
    if (!existsSync(path.join(DIST_DIR, relativeFile))) {
      throw new Error(`Missing public asset: ${relativeFile}`);
    }
  }
  if (!existsSync(path.join(DIST_DIR, "_expo"))) throw new Error("Missing Expo JavaScript assets.");
  console.log("[Pages] Required public assets validated.");
}

function main() {
  console.log("\n[Pages] Preparing static website for GitHub Pages...\n");
  validateBuild();
  const snapshot = loadCatalog();
  const routes = getPublicRoutes(snapshot);
  const origin = getSiteOrigin();
  validateRoutes(routes);
  validateAssets();
  // Validate all HTML before changing any exported files.
  for (const route of routes) {
    const { source, destination } = getRouteFiles(route);
    validatePage(readFileSync(existsSync(source) ? source : destination, "utf8"), route, origin);
  }
  let normalizedRoutes = 0;
  let updatedLinks = 0;
  for (const route of routes) {
    if (normalizeRoute(route)) normalizedRoutes++;
    const { destination } = getRouteFiles(route);
    const result = normalizeInternalLinks(readFileSync(destination, "utf8"), routes);
    if (result.updatedLinks > 0) writeFileSync(destination, result.html, "utf8");
    updatedLinks += result.updatedLinks;
  }
  prepare404Page();
  removeInternalRoutes();
  createNoJekyll();
  const results = routes.map((route) => {
    const { destination } = getRouteFiles(route);
    validatePage(readFileSync(destination, "utf8"), route, origin);
    return { route, file: path.relative(DIST_DIR, destination), status: "PASS" };
  });
  console.log("\n[Pages] Public route validation\n");
  console.table(results);
  console.log("\n[Pages] Preparation summary");
  console.log({
    site: origin,
    publishedSeries: snapshot.series.length,
    publicPages: routes.length,
    normalizedRoutes,
    updatedInternalLinks: updatedLinks,
    custom404: true,
    noJekyll: true,
    outputDirectory: DIST_DIR,
  });
  console.log("\n[Pages] Website preparation completed successfully.\n");
}

try {
  main();
} catch (error) {
  console.error("\n[Pages] Preparation failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
