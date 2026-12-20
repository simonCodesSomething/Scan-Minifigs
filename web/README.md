# Scan-Minifigs Web

The official web catalog for Scan-Minifigs, a free LEGO
minifigure scanner and collection tracker for Android.

Production website: https://scanminifigsapp.com/

## Features

- Browse supported LEGO minifigure series.
- View individual minifigures and collection images.
- Check Data Matrix scanning coverage.
- Browse catalog data without installing the Android app.
- Access support and privacy information.
- Responsive desktop, tablet and mobile layouts.
- Search engine optimized static HTML pages.
- Automatically generated XML sitemap.

Browser-based scanning is planned for a future release.

## Technology Stack

- Expo
- Expo Router
- React Native Web
- React
- TypeScript
- CSS media queries
- Supabase
- GitHub Pages
- Node.js

## Project Structure

    web/
    ├── assets/
    │   └── branding/
    ├── public/
    ├── scripts/
    │   ├── generate-catalog.mjs
    │   ├── prepare-pages.mjs
    │   ├── generate-sitemap.mjs
    │   └── prepare-assets.mjs
    ├── src/
    │   ├── app/
    │   │   ├── index.tsx
    │   │   ├── _layout.tsx
    │   │   ├── +html.tsx
    │   │   ├── series/
    │   │   ├── support/
    │   │   └── privacy-policy/
    │   ├── components/
    │   ├── config/
    │   ├── generated/
    │   ├── services/
    │   ├── styles/
    │   └── types/
    ├── .env.example
    ├── .gitignore
    ├── app.json
    ├── package.json
    └── tsconfig.json

## Local Development

### Prerequisites

- Node.js 24
- npm
- Python 3 for local production preview
- Access to the Scan-Minifigs Supabase project

### Environment Configuration

Create a `.env.local` file using `.env.example`
as a template.

    EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_publishable_key

Only use a Supabase publishable key intended for
public client applications.

Never use a service-role key or secret key in
the web application.

Environment files containing actual configuration
must not be committed to Git.

### Install Dependencies

Run from the web directory:

    npm ci

### Start Development Server

    npm run web

To specify a port and clear the Metro cache:

    npx expo start --web --port 8081 --clear

## iOS interest analytics

The campaign calls the shared GA4 service with one parameter, `source`.
The browser remembers an answer independently of analytics consent.
An answer given before consent or tag readiness is never queued or replayed.

| Event | When it fires |
| --- | --- |
| `ios_interest_impression` | The unanswered prompt is visible in the foreground. Count once per inline page visit or popup presentation. |
| `ios_interest_click` | The visitor first selects “I'm interested in an iOS app”. |
| `ios_interest_dismiss` | The visitor selects “Not interested” or the popup closes unanswered. Blocked attempts to close it and automatic navigation after a response do not count. |

| Source | Placement |
| --- | --- |
| `homepage_inline` | Homepage card |
| `scanner_inline` | Scanner card |
| `homepage_modal` | Automatic homepage popup or Web Scanner button on the homepage |
| `series_modal` | Web Scanner button on a series page |
| `scanner_modal` | Automatic popup on the scanner page before starting the camera |

The popup source is captured before navigation. Opening the scanner
does not change the attribution of the response.

The automatic popup appears after five foreground seconds for unanswered iOS/iPadOS visitors, after the analytics preference banner has been resolved. The scanner popup is eligible only before camera activation, once the catalog and collection are ready, and while the collection panel is closed. The manual Web Scanner button remains available. Automatic popups close without navigation; the manual popup continues to the scanner.

### Testing the campaign

Local previews and the development host default to console logging.
Development builds include **Reset iOS interest (dev)** in the footer
after an answer. It preserves analytics preferences and the scanner collection.

To test [DebugView](https://support.google.com/analytics/answer/7201382)
with the shared GA4 property, first confirm the property's **Exclude Developer
Traffic** filter is active and has taken effect. Google [allows 24–36 hours
for filter changes](https://support.google.com/analytics/answer/13296662).
Debug mode sends real events. The filter controls their exclusion from reports.

1. Open `https://dev.scanminifigsapp.com/?ga_debug=1` in a fresh tab and accept
   website analytics. The flag enables debugging for that tab only and never
   grants consent. It has no effect on localhost or the production site.
2. In the linked Firebase console open **Analytics → DebugView**, or use
   **Admin → Data display → DebugView** in GA4. Select the test device.
3. Scroll to the card or tap Web Scanner on an iOS or iPadOS device. Check
   the event names and sources above. Reset before testing a second response.
4. Withdraw consent in Analytics Preferences and confirm new events stop.
   Console output alone does not confirm delivery.
5. Open `https://dev.scanminifigsapp.com/?ga_debug=0` in the same tab
   to return to console logging, or close the tab.

## Catalog Architecture

The web catalog shares the existing Scan-Minifigs
Supabase database with the Android application.

The following tables provide catalog information:

- series
- minifigures
- minifigures_codes
- catalog_metadata

The website only publishes available series with
scanning support and valid code mappings.

The web application uses public read access.
Database writes are not required for catalog browsing.

### Catalog Snapshot

The production build generates a catalog snapshot at:

    src/generated/catalog.json

The snapshot includes:

- Published series information
- Individual minifigure information
- Image URLs
- Scanning coverage statistics
- Catalog metadata timestamps

Actual Data Matrix codes and Supabase credentials
are not included in the generated snapshot.

The snapshot is intentionally tracked in Git and
provides initial catalog content for static rendering.

### Runtime Catalog Refresh

The website initially renders using the generated
catalog snapshot.

After initialization, it attempts to retrieve updated
catalog information from Supabase.

Runtime refreshes are restricted to published series
that already have generated static routes.

The application uses an in-memory five-minute cache
and deduplicates concurrent catalog requests.

If a refresh fails, the existing catalog remains
available for browsing.

New series require a fresh production build before
their public website routes become available.

## Responsive Design

Responsive layouts are controlled by:

    src/styles/responsive.css

CSS media queries control:

- Homepage hero layout
- Illustrative phone preview
- Latest series spotlight
- Series directory grids
- Individual minifigure galleries
- Download call-to-action sections

CSS-based responsiveness avoids relying on
JavaScript viewport calculations for the initial layout.

Shared component styling is maintained in:

    src/styles/home.ts
    src/styles/legal.ts
    src/styles/theme.ts

## SEO Architecture

Website configuration is centralized in:

    src/config/site.ts

Page-specific SEO metadata is maintained in:

    src/config/seo.ts

The production website includes:

- Static HTML for every published series
- Unique page titles and descriptions
- Canonical URLs
- Open Graph metadata
- Twitter sharing metadata
- Semantic HTML headings
- Native HTML images and alternative text
- Crawlable navigation links
- Pre-rendered FAQ content
- SoftwareApplication structured data
- Automatically generated sitemap.xml
- robots.txt
- Branded favicon

## Production Build

Run from the web directory:

    npm run build

The production build executes the following steps
in sequence:

1. Generate the latest catalog snapshot.
2. Run TypeScript validation.
3. Export the static website.
4. Normalize GitHub Pages routes.
5. Generate the XML sitemap.
6. Prepare deployment assets.

The build stops if any step fails.

Production output is generated in:

    web/dist/

## Build Commands

    npm run typecheck
    npm run catalog:generate
    npm run export:web
    npm run pages:prepare
    npm run sitemap:generate
    npm run assets:prepare
    npm run build

## Production Preview

After completing a production build:

    npm run preview

Open:

    http://localhost:8082/

Example routes:

    http://localhost:8082/series/
    http://localhost:8082/series/71054/
    http://localhost:8082/support/
    http://localhost:8082/privacy-policy/
    http://localhost:8082/sitemap.xml
    http://localhost:8082/robots.txt
    http://localhost:8082/app-ads.txt

The preview server remains running until stopped
with Ctrl+C.

## GitHub Pages Deployment

The production build prepares directory-based URLs
compatible with GitHub Pages.

Example:

    /series/71054/

Corresponding generated file:

    dist/series/71054/index.html

The deployment output includes:

- Static HTML pages
- Expo JavaScript and CSS assets
- sitemap.xml
- robots.txt
- app-ads.txt
- CNAME
- .nojekyll
- 404.html
- Public branding images
- Legacy branding image paths

The existing AdMob publisher configuration is
preserved from the repository's docs/app-ads.txt.

Production domain:

    scanminifigsapp.com

Running the production build does not deploy the
website automatically.

GitHub Actions deployment automation will be
configured separately.

## Release Validation

Before deploying a production build, verify:

- TypeScript validation passes.
- Catalog generation succeeds.
- All published static routes exist.
- Canonical URLs match public routes.
- Each public page contains one H1 heading.
- Sitemap entries are unique.
- Desktop and mobile layouts render correctly.
- Individual minifigure images load correctly.
- Minifigure detail modals open and close.
- FAQ sections expand correctly.
- Direct URL navigation and refreshing work.
- Google Play links open the correct listing.
- Support and privacy pages are accessible.
- AdMob publisher configuration is preserved.

Image usage permissions and privacy disclosures
must also be reviewed before production publication.

## Repository Guidelines

Commit:

- Application source files
- Production build scripts
- Package lock file
- Public branding assets
- Generated catalog snapshot
- Environment configuration template

Do not commit:

- node_modules/
- dist/
- .expo/
- .env.local
- Environment files containing credentials
- Temporary catalog files
- Test output

The web project is isolated from the Android
application. Web-specific changes should not
modify existing Android application files.

## Android Application

Google Play:

https://play.google.com/store/apps/details?id=com.simonreact.scanminifigs

## Support

Email: developersims@icloud.com

Website: https://scanminifigsapp.com/support/

Buy Me a Coffee:

https://buymeacoffee.com/scodesomething

## Disclaimer

LEGO, the LEGO logo and LEGO Minifigures are
trademarks of the LEGO Group.

Scan-Minifigs is an independent application and
is not affiliated with, sponsored, authorized,
or endorsed by the LEGO Group.

Code mappings do not guarantee compatibility
with every packaging variant or region.
