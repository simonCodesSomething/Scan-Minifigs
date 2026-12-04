# Scan-Minifigs

**Scan it. Find it. Collect it.**

Scan-Minifigs is an independent mobile app for LEGO® minifigure collectors. Scan supported Data Matrix codes on collectible minifigure boxes to identify their contents before opening them, explore the catalog, and manage your collection.

[![Google Play](https://img.shields.io/badge/Google%20Play-Available-34A853?logo=googleplay&logoColor=white)](https://play.google.com/store/apps/details?id=com.simonreact.scanminifigs)
![Expo](https://img.shields.io/badge/Expo-SDK%2057-000020?logo=expo)
![React Native](https://img.shields.io/badge/React%20Native-0.86.3-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Backend-Supabase-3ECF8E?logo=supabase&logoColor=white)

**[Download on Google Play](https://play.google.com/store/apps/details?id=com.simonreact.scanminifigs) · [Official website and support](https://simoncodesomething.github.io/Scan-Minifigs/)**

## Project Status

Scan-Minifigs is a production Android application under active development. New minifigure series and verified scanning codes are added as information becomes available.

The `main` branch represents the production baseline. Release branches are used to develop, test and prepare upcoming versions before publication. Refer to Google Play for the currently available public version.

## Features

| Feature                 | Description                                                                                                            |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Data Matrix scanning    | Identify supported minifigures using the device camera without opening their boxes.                                    |
| Camera controls         | Continuous scanning, flash, haptic feedback and zoom where supported.                                                  |
| Collection management   | Track owned minifigures, quantities and duplicates.                                                                    |
| Catalog browsing        | Explore minifigures by series and release year, including older non-scannable series.                                  |
| Favorites               | Bookmark minifigures for quick access.                                                                                 |
| Collection progress     | Track collecting progress across the catalog and individual series.                                                    |
| Recent discoveries      | Quickly revisit the most recently scanned minifigure.                                                                  |
| Catalog synchronization | Receive updated series, images and verified code mappings without requiring a new app release for each catalog change. |
| Push notifications      | Receive catalog announcements when notifications are enabled.                                                          |
| Application updates     | Stay informed about new series, scanning availability, features and improvements.                                      |

### Supported Minifigures

Scanning support begins with compatible Data Matrix packaging from LEGO Collectible Minifigures Series 25 (71045) onward. Not every box or production run contains a supported code. Scanning availability depends on verified code mappings, packaging and region.

The catalog also includes older series for browsing and collection tracking, as well as upcoming series where information is available. Upcoming or catalog-only entries do not imply that scanning is supported.

### How to Scan

1. Open the **Scan** screen.
2. Point the camera at the Data Matrix code on a supported minifigure box.
3. Allow Scan-Minifigs to match the code against its catalog.
4. Review the identified minifigure and add it to your collection if desired.

## Technology Stack

| Layer                   | Technology                                                                |
| ----------------------- | ------------------------------------------------------------------------- |
| Mobile framework        | React Native 0.86.3, React 19.2.3                                         |
| Development platform    | Expo SDK 57                                                               |
| Language                | TypeScript 6                                                              |
| Navigation              | Expo Router                                                               |
| Camera                  | Expo Camera                                                               |
| State management        | Zustand                                                                   |
| Local persistence       | AsyncStorage, Expo SecureStore                                            |
| Backend                 | Supabase, PostgreSQL, Edge Functions                                      |
| Notifications           | Expo Notifications, Expo Push Service, Firebase Cloud Messaging (Android) |
| Advertising             | Google AdMob                                                              |
| Optional in-app support | Expo IAP / Google Play Billing                                            |
| Android builds          | Gradle, Android Gradle Plugin, R8                                         |
| Version control         | Git and GitHub                                                            |

## Application Architecture

```mermaid
flowchart TD
    UI[React Native / Expo UI] --> Camera[Camera and Data Matrix scanner]
    UI --> Store[Zustand stores]
    Camera --> Store
    Store <--> Local[Local catalog and collection storage]
    Store <--> API[Supabase catalog and metadata API]
    UI --> Updates[Application updates and version policy]
    Updates --> API
    API --> DB[(PostgreSQL)]
    DB --> Edge[Notification Edge Functions]
    Edge --> Push[Expo Push Service / FCM]
    Push --> UI
```

### Catalog and Local Storage

Supabase provides the remotely managed catalog, series information, Data Matrix mappings, application announcements and version policy. The client keeps a local catalog cache and uses catalog metadata to determine when synchronization is required.

Collection quantities, favorites and recent scans are maintained locally on the device. Local collection storage is not an account-based cloud backup service.

### Push Notification Infrastructure

- Registers eligible installations with the backend when notification permissions allow.
- Associates Expo push tokens with installation-specific registration information.
- Uses server-side Edge Functions to dispatch published announcements configured for notification delivery.
- Processes push receipts and handles invalid tokens.
- Refreshes catalog data in response to supported notification and application lifecycle events.

Catalog changes and notification publication are managed separately. Updating a catalog record does not automatically require broadcasting a push notification.

### Security and Privacy

- Client requests use a Supabase publishable key, with database access governed by appropriate permissions and Row Level Security policies.
- Privileged credentials and notification dispatch remain server-side.
- Installation registration secrets are protected using secure local storage and server-side verification.
- Camera access is used for scanning; notification permissions are requested for push announcements.
- Advertising is integrated with consent and privacy choices, and optional support purchases use Google Play Billing.

For current information about data collection, processing and privacy choices, refer to the Privacy Policy linked from the [official website](https://simoncodesomething.github.io/Scan-Minifigs/).

## Project Structure

Key source locations (abridged):

```text
Scan-Minifigs/
├── android/                 # Native Android project and build configuration
├── assets/                  # Application assets
├── src/
│   ├── app/                 # Expo Router routes and application components
│   │   ├── (tabs)/          # Main tab screens
│   │   └── _layout.tsx      # Root application layout
│   ├── models/              # TypeScript data models
│   ├── services/            # Catalog and application services
│   ├── store/               # Zustand state management
│   └── styles/              # Shared theme and screen styles
├── app.json                 # Expo application configuration
├── package.json             # Dependencies and scripts
├── tsconfig.json            # TypeScript configuration
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm compatible with the project's Expo SDK
- Git
- Android Studio, Android SDK and a compatible JDK
- Android emulator or physical Android device
- Access to an appropriately configured Supabase backend
- Native configuration for services such as Firebase, advertising and billing as needed

### Clone and install

```bash
git clone https://github.com/simonCodesSomething/Scan-Minifigs.git
cd Scan-Minifigs
npm ci
```

### Environment configuration

Create a local `.env` file in the project root:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Expo public environment variables are included in the client bundle and are not suitable for secrets. Never place Supabase secret or service-role keys, Firebase service account private keys, signing passwords or webhook secrets in client configuration or commit them to GitHub.

A working local installation also requires the appropriate native service configuration and backend schema. The environment variables alone do not provision the backend or production services.

### Run on Android

Start an Android emulator or connect a development device, then run:

```bash
npx expo run:android
```

For subsequent JavaScript and TypeScript changes, use the existing compatible development build:

```bash
npx expo start --dev-client
```

Expo Go is not the intended environment for testing all native integrations, including remote Android push notifications, AdMob and in-app billing.

### Validate the project

```bash
npx tsc --noEmit
npx expo doctor
```

## Android Release Workflow

Production Android releases are generated locally as signed Android App Bundles (AABs) and distributed through Google Play Console.

1. Create a release branch from the production baseline.
2. Implement changes and complete functional and regression testing.
3. Update the app version and Android version code in `app.json` and `android/app/build.gradle`.
4. Verify the release signing configuration and production environment.
5. Generate the signed AAB.
6. Upload to Google Play Console and submit for review. Use Managed Publishing when publication needs to be held until a planned release date.
7. Publish after approval, merge the release changes and tag the corresponding release commit.
8. Update the backend version policy after the new version is publicly available.

```bash
npx tsc --noEmit
cd android
./gradlew bundleRelease
```

Bundle output (from the repository root):

```text
android/app/build/outputs/bundle/release/app-release.aab
```

A production signing configuration is required. Keep upload keystores and signing credentials outside source control. The native Android project is maintained directly; avoid unnecessary Expo prebuild regeneration that could overwrite native configuration.

### Release Optimization

Release builds use R8 code minification and optimization, resource shrinking and optimized resource shrinking. Native build-tool upgrades are evaluated separately to reduce compatibility risk.

### Application Version Policy

The backend maintains minimum and latest supported application versions. This allows update recommendations or minimum-version enforcement when needed, without requiring every release to be mandatory.

## Regression Testing Checklist

- [ ] App launches and catalog initializes successfully.
- [ ] Camera permissions, scanning and unknown-code handling work.
- [ ] Camera settings, flash, zoom and overlay dismissal work where supported.
- [ ] Collection quantities, favorites and recent scans persist after restart.
- [ ] Catalog browsing, filters and collection progress display correctly.
- [ ] Catalog synchronization works with cached and updated data.
- [ ] Published announcements display and refresh correctly; drafts remain hidden.
- [ ] Notification registration, delivery and catalog refresh work on a physical device.
- [ ] Advertising consent, privacy choices and banner placement work correctly.
- [ ] Optional support purchase flow opens correctly.
- [ ] About screen displays the installed application version.
- [ ] Version-policy behavior and release configuration are correct.
- [ ] TypeScript validation passes and temporary test data is removed.
- [ ] Signed release build passes relevant physical-device regression tests.

## Roadmap

Potential future improvements include expanded verified Data Matrix coverage, additional series, enhanced scanning performance, improved collection statistics, collection backup options and evaluation of an iOS release. Roadmap items are not commitments or currently available features.

## Feedback and Support

For application support, bug reports or feature suggestions, visit the [official website](https://simoncodesomething.github.io/Scan-Minifigs/) or open a [GitHub issue](https://github.com/simonCodesSomething/Scan-Minifigs/issues).

When reporting an issue, include the application version, device model, Android version, steps to reproduce the issue and relevant screenshots or sanitized logs. Do not include private credentials, push tokens or other sensitive information.

## Disclaimer

LEGO® is a trademark of the LEGO Group, which does not sponsor, authorize or endorse Scan-Minifigs. Scan-Minifigs is an independent, unofficial application created for collectors. LEGO product names, trademarks and other intellectual property remain the property of their respective owners.

---

**Scan-Minifigs — Scan it. Find it. Collect it.**
