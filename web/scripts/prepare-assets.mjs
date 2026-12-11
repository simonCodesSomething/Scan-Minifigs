import {
    copyFileSync,
    existsSync,
    mkdirSync,
    readFileSync,
    writeFileSync,
} from "node:fs";

import path from "node:path";
import { fileURLToPath } from "node:url";

// Project directories.

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));

const WEB_DIR = path.resolve(SCRIPT_DIR, "..");

const ROOT_DIR = path.resolve(WEB_DIR, "..");

const DIST_DIR = path.join(WEB_DIR, "dist");

const DOCS_DIR = path.join(ROOT_DIR, "docs");

const PUBLIC_DIR = path.join(WEB_DIR, "public");

// Validate build prerequisites.

function validateBuild() {
  const requiredFiles = [
    "index.html",
    "sitemap.xml",
    ".nojekyll",
    "404.html",
    "app-icon.png",
    "google-play-badge.png",
    "favicon.ico",
  ];

  for (const relativeFile of requiredFiles) {
    const file = path.join(DIST_DIR, relativeFile);

    if (!existsSync(file)) {
      throw new Error(`Missing required build file: ${relativeFile}`);
    }
  }
}

// Derive the production domain from
// the exported homepage canonical URL.

function getSiteOrigin() {
  const html = readFileSync(path.join(DIST_DIR, "index.html"), "utf8");

  const tags = html.match(/<link\b[^>]*>/gi) ?? [];

  const canonicalTag = tags.find((tag) => /\brel=["']canonical["']/i.test(tag));

  const canonical = canonicalTag?.match(/\bhref=["']([^"']+)["']/i)?.[1];

  if (!canonical) {
    throw new Error("Homepage canonical URL is missing.");
  }

  const url = new URL(canonical);

  if (
    url.protocol !== "https:" ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(`Invalid canonical URL: ${canonical}`);
  }

  return url.origin;
}

// Generate robots.txt.

function createRobotsTxt(origin) {
  const content = [
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");

  writeFileSync(path.join(DIST_DIR, "robots.txt"), content, "utf8");

  console.log("[Assets] Created robots.txt");
}

// Prepare the GitHub Pages custom domain.

function createCname(origin) {
  const hostname = new URL(origin).hostname;

  const existingCname = path.join(DOCS_DIR, "CNAME");

  if (existsSync(existingCname)) {
    const existingDomain = readFileSync(existingCname, "utf8").trim();

    if (existingDomain.toLowerCase() !== hostname.toLowerCase()) {
      throw new Error(
        `Custom domain mismatch. ` +
          `Existing: ${existingDomain}. ` +
          `Expected: ${hostname}.`,
      );
    }
  }

  writeFileSync(path.join(DIST_DIR, "CNAME"), `${hostname}\n`, "utf8");

  console.log(`[Assets] Prepared CNAME: ${hostname}`);
}

// Validate Google advertising publisher entries.

function hasGooglePublisher(content, directOnly = false) {
  const relationship = directOnly ? "DIRECT" : "(DIRECT|RESELLER)";

  const pattern = new RegExp(
    `^\\s*google\\.com\\s*,\\s*pub-\\d+\\s*,\\s*${relationship}\\s*,\\s*f08c47fec0942fa0\\s*$`,
    "i",
  );

  return content.split(/\r?\n/).some((line) => pattern.test(line));
}

// Preserve the existing AdMob publisher
// configuration without hardcoding publisher IDs.

function copyAppAdsTxt() {
  const source = path.join(DOCS_DIR, "app-ads.txt");

  const destination = path.join(DIST_DIR, "app-ads.txt");

  if (!existsSync(source)) {
    throw new Error(
      "Existing docs/app-ads.txt is missing. " +
        "AdMob configuration must be preserved.",
    );
  }

  const content = readFileSync(source, "utf8").trim();

  if (!content) {
    throw new Error("Existing app-ads.txt is empty.");
  }

  if (!hasGooglePublisher(content)) {
    throw new Error("No valid Google publisher entry found in app-ads.txt.");
  }

  copyFileSync(source, destination);

  console.log("[Assets] Preserved existing app-ads.txt");
}

// Prepare the AdSense website publisher configuration.
// This file authorizes advertising sellers but does
// not enable or display advertisements.

function copyAdsTxt() {
  const source = path.join(PUBLIC_DIR, "ads.txt");

  const destination = path.join(DIST_DIR, "ads.txt");

  if (!existsSync(source)) {
    throw new Error(
      "Missing web/public/ads.txt. " +
        "AdSense publisher configuration must be preserved.",
    );
  }

  const content = readFileSync(source, "utf8").trim();

  if (!content) {
    throw new Error("Existing ads.txt is empty.");
  }

  if (!hasGooglePublisher(content, true)) {
    throw new Error("No valid direct Google publisher entry found in ads.txt.");
  }

  copyFileSync(source, destination);

  console.log("[Assets] Prepared AdSense ads.txt");
}

// Preserve legacy branding image URLs.

function preserveLegacyAssets() {
  const files = ["app-icon.png", "google-play-badge.png"];

  const destinationDirectory = path.join(DIST_DIR, "assets");

  mkdirSync(destinationDirectory, { recursive: true });

  for (const filename of files) {
    const legacySource = path.join(DOCS_DIR, "assets", filename);

    const currentSource = path.join(DIST_DIR, filename);

    const source = existsSync(legacySource) ? legacySource : currentSource;

    const destination = path.join(destinationDirectory, filename);

    copyFileSync(source, destination);

    console.log(`[Assets] Preserved /assets/${filename}`);
  }
}

// Validate final deployment assets.

function validateDeploymentAssets(origin) {
  const files = [
    "index.html",
    "404.html",
    "sitemap.xml",
    "robots.txt",
    "app-ads.txt",
    "ads.txt",
    "CNAME",
    ".nojekyll",
    "favicon.ico",
    "app-icon.png",
    "google-play-badge.png",
    "assets/app-icon.png",
    "assets/google-play-badge.png",
  ];

  const results = files.map((relativeFile) => {
    const file = path.join(DIST_DIR, relativeFile);

    if (!existsSync(file)) {
      throw new Error(`Missing deployment asset: ${relativeFile}`);
    }

    return {
      file: relativeFile,
      status: "PASS",
    };
  });

  const robots = readFileSync(path.join(DIST_DIR, "robots.txt"), "utf8");

  if (!robots.includes(`Sitemap: ${origin}/sitemap.xml`)) {
    throw new Error("Incorrect sitemap URL in robots.txt.");
  }

  // Verify that the AdMob file remains unchanged.

  const originalAppAds = readFileSync(path.join(DOCS_DIR, "app-ads.txt"));

  const deployedAppAds = readFileSync(path.join(DIST_DIR, "app-ads.txt"));

  if (!originalAppAds.equals(deployedAppAds)) {
    throw new Error("app-ads.txt differs from the original.");
  }

  // Verify that the AdSense file remains unchanged.

  const originalAds = readFileSync(path.join(PUBLIC_DIR, "ads.txt"));

  const deployedAds = readFileSync(path.join(DIST_DIR, "ads.txt"));

  if (!originalAds.equals(deployedAds)) {
    throw new Error("ads.txt differs from the original.");
  }

  return results;
}

// Main preparation workflow.

function main() {
  console.log("\n[Assets] Preparing deployment assets...\n");

  validateBuild();

  const origin = getSiteOrigin();

  createRobotsTxt(origin);
  createCname(origin);
  copyAppAdsTxt();
  copyAdsTxt();
  preserveLegacyAssets();

  const results = validateDeploymentAssets(origin);

  console.log("\n[Assets] Deployment asset validation\n");

  console.table(results);

  console.log("\n[Assets] Preparation summary");

  console.log({
    site: origin,
    validatedAssets: results.length,
    robotsTxt: true,
    sitemap: true,
    customDomain: true,
    appAdsPreserved: true,
    adsTxtPreserved: true,
    legacyAssetsPreserved: true,
    noJekyll: true,
    outputDirectory: DIST_DIR,
  });

  console.log("\n[Assets] Deployment assets prepared successfully.\n");
}

try {
  main();
} catch (error) {
  console.error(
    "\n[Assets] Preparation failed:",
    error instanceof Error ? error.message : error,
  );

  process.exitCode = 1;
}
