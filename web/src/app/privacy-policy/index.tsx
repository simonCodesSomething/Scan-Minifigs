
import type { ReactNode } from "react";

import {
  Linking,
  Text,
  View,
} from "react-native";

import type { Metadata } from "expo-router/server";

import {
  createPrivacyMetadata,
} from "../../config/seo";

export function generateMetadata(): Metadata {
  return createPrivacyMetadata();
}

import {
  Heading,
  Page,
  s,
} from "../../components/CatalogUI";

import {
  legalStyles as l,
} from "../../styles/legal";

function Paragraph({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Text style={l.paragraph}>
      {children}
    </Text>
  );
}

function PolicyCard({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <View style={l.card}>
      {title && (
        <Text style={s.name}>
          {title}
        </Text>
      )}

      {children}
    </View>
  );
}

function PolicySection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={l.section}>
      <Heading level={2}>
        {title}
      </Heading>

      {children}
    </View>
  );
}

function PolicyLink({
  url,
  children,
}: {
  url: string;
  children: ReactNode;
}) {
  return (
    <Text
      accessibilityRole="link"
      style={l.link}
      onPress={() =>
        Linking.openURL(url)
      }
    >
      {children}
    </Text>
  );
}

function Bullet({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <View style={l.bullet}>
      <Text style={l.bulletSymbol}>
        •
      </Text>

      <View style={l.bulletContent}>
        <Paragraph>
          {children}
        </Paragraph>
      </View>
    </View>
  );
}

export default function PrivacyPolicyScreen() {
  return (
    <>

      <Page>
        <View style={l.container}>
          {/* Page introduction */}

          <View style={l.intro}>
            <Text style={s.eyebrow}>
              SCAN-MINIFIGS
            </Text>

            <Text
              accessibilityRole="header"
              style={s.title}
            >
              Privacy Policy
            </Text>

            <Text style={s.body}>
              How the Scan-Minifigs mobile app and website
              collect, use, and protect information.
            </Text>
          </View>

          {/* Privacy introduction */}

          <PolicyCard title="Your Privacy">
            <Paragraph>
              Scan-Minifigs is designed to help
              you identify and manage your LEGO
              Minifigure collection.
            </Paragraph>

            <Paragraph>
              We aim to collect and process only
              the information necessary to operate
              and improve the app and website.
            </Paragraph>

            <Text style={l.updated}>
              Last updated: December 16, 2026
            </Text>
          </PolicyCard>

          {/* Website privacy */}

          <PolicySection title="Website Privacy and Catalog Browsing">
            <PolicyCard title="Website Functionality">
              <Paragraph>
                The Scan-Minifigs website provides access to
                publicly available minifigure catalog information
                without requiring a user account.
              </Paragraph>

              <Paragraph>
                The website also offers an optional browser-based
                scanner and temporary collection without requiring
                an account. Camera access is requested only when
                you choose to enable the scanner. The website does
                not register push notification tokens or synchronize
                your collection with the mobile app. The mobile app
                disclosures below describe features of supported
                versions of the mobile application.
              </Paragraph>
            </PolicyCard>

            <PolicyCard title="Hosting and Catalog Services">
              <Paragraph>
                The website is hosted using GitHub Pages and
                retrieves catalog information and images from
                Supabase. These providers may process technical
                information, including IP addresses, browser
                information and request metadata, to deliver
                content, maintain security and operate their services.
              </Paragraph>

              <Paragraph>
                Technical information may be retained by these
                providers according to their own privacy policies
                and retention practices. For more information:
              </Paragraph>

              <Bullet>
                <PolicyLink url="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
                  GitHub General Privacy Statement
                </PolicyLink>
              </Bullet>

              <Bullet>
                <PolicyLink url="https://supabase.com/privacy">
                  Supabase Privacy Policy
                </PolicyLink>
              </Bullet>
            </PolicyCard>

            <PolicyCard title="Browser Storage and Cookies">
              <Paragraph>
                Catalog information may be temporarily cached in
                browser memory to improve performance. Your browser
                may also cache website resources according to its
                settings. The web scanner also uses browser session storage
                for its temporary collection, as described in the Web Scanner
                (Beta) section below.
              </Paragraph>

              <Paragraph>
                When website advertising and privacy management
                features are enabled, Google and its advertising
                partners may use cookies, local storage, web beacons,
                and similar technologies to provide advertising
                services and remember privacy preferences.
              </Paragraph>

              <Paragraph>
                These technologies may be used to deliver
                advertisements, measure advertising performance,
                prevent fraud and abuse, and support personalized
                advertising where permitted by applicable requirements
                and your privacy choices.
              </Paragraph>

              <Paragraph>
                You can manage cookies through your browser settings.
                Blocking or deleting cookies may affect certain
                website features and saved privacy preferences.
              </Paragraph>
            </PolicyCard>

            <PolicyCard title="Website Advertising and Google AdSense">
              <Paragraph>
                The Scan-Minifigs website may display advertisements
                through Google AdSense when website advertising is
                enabled. Google AdSense is separate from the Google
                AdMob advertising service used in the mobile app.
              </Paragraph>

              <Paragraph>
                Google and third-party advertising vendors may collect
                or process information when advertising services are
                initialized or advertisements are requested or
                displayed.
              </Paragraph>

              <Paragraph>
                This information may include:
              </Paragraph>

              <Bullet>
                IP addresses and approximate geographic location.
              </Bullet>

              <Bullet>
                Browser information, device information, cookies,
                and other online identifiers.
              </Bullet>

              <Bullet>
                Website visits, advertisement impressions,
                clicks, and interactions with advertisements.
              </Bullet>

              <Bullet>
                Advertising performance, diagnostic information,
                and fraud prevention information.
              </Bullet>

              <Paragraph>
                Google and its advertising partners may use
                advertising cookies and other identifiers to
                personalize advertisements based on visits to this
                website and other websites, subject to applicable
                requirements and your privacy choices.
              </Paragraph>

              <Paragraph>
                Third-party advertising providers may place or read
                cookies in your browser, use web beacons, or process
                IP addresses and other identifiers when providing
                advertising services.
              </Paragraph>

              <Paragraph>
                For more information about Google's advertising
                technologies and privacy practices, please review:
              </Paragraph>

              <Bullet>
                <PolicyLink url="https://policies.google.com/privacy">
                  Google Privacy Policy
                </PolicyLink>
              </Bullet>

              <Bullet>
                <PolicyLink url="https://policies.google.com/technologies/partner-sites">
                  How Google uses information from sites or apps
                  that use its services
                </PolicyLink>
              </Bullet>

              <Bullet>
                <PolicyLink url="https://myadcenter.google.com/">
                  Google My Ad Center
                </PolicyLink>
              </Bullet>

              <Bullet>
                <PolicyLink url="https://www.aboutads.info/choices/">
                  Digital Advertising Alliance Privacy Choices
                </PolicyLink>
              </Bullet>
            </PolicyCard>

            <PolicyCard title="Website Consent and Privacy Choices">
              <Paragraph>
                When enabled, Scan-Minifigs uses Google's Privacy
                &amp; Messaging consent management platform to
                communicate applicable advertising privacy choices
                to website visitors.
              </Paragraph>

              <Paragraph>
                Visitors in the European Economic Area, United
                Kingdom, and Switzerland may be presented with
                options to provide or decline consent and manage
                advertising privacy preferences.
              </Paragraph>

              <Paragraph>
                Visitors in applicable US states may be provided
                with privacy options, including the ability to
                opt out of the sale or sharing of personal
                information or targeted advertising, where
                applicable.
              </Paragraph>

              <Paragraph>
                Where available, visitors can revisit their
                privacy choices or withdraw previously provided
                consent through the privacy settings or activation
                link displayed on the website.
              </Paragraph>

              <Paragraph>
                Advertising consent is not required to browse
                the Scan-Minifigs catalog. Declining personalized
                advertising may still result in eligible
                non-personalized or limited advertisements,
                depending on applicable requirements and privacy
                preferences.
              </Paragraph>

              <Paragraph>
                Information about participating advertising
                partners and their processing purposes may be
                available through the consent management
                interface.
              </Paragraph>

              <Paragraph>
                You may contact us using the email address in
                the Contact section for assistance with applicable
                privacy rights or requests.
              </Paragraph>
            </PolicyCard>


            <PolicyCard title="Website Analytics">
              <Paragraph>
                When enabled, Scan-Minifigs uses Google
                Analytics 4 (GA4) to understand how visitors
                use the website and improve its content,
                functionality, and performance.
              </Paragraph>

              <Paragraph>
                Website analytics is optional and is only
                initialized after you grant analytics consent.
                Declining analytics does not prevent you
                from using the website.
              </Paragraph>

              <Paragraph>
                Analytics information may include:
              </Paragraph>

              <Bullet>
                Website pages visited and navigation activity.
              </Bullet>

              <Bullet>
                Traffic sources and referring websites.
              </Bullet>

              <Bullet>
                Browser, device, and approximate geographic
                information.
              </Bullet>

              <Bullet>
                Interactions with LEGO series and minifigure
                catalog entries.
              </Bullet>

              <Bullet>
                Clicks on Google Play download buttons
                and website support options.
              </Bullet>

              <Bullet>
                Website engagement and usage statistics.
              </Bullet>

              <Paragraph>
                Google Analytics may use cookies and similar
                identifiers to measure website activity.
                Scan-Minifigs does not intentionally send
                personal contact information or individual
                collection data to website analytics.
              </Paragraph>

              <Paragraph>
                You can change or withdraw your analytics
                consent at any time using the Analytics
                Preferences option in the website footer.
                Withdrawing consent disables further analytics
                collection and attempts to remove accessible
                analytics cookies from your browser.
              </Paragraph>

              <Paragraph>
                Analytics consent is managed separately
                from advertising consent. Accepting analytics
                does not constitute acceptance of personalized
                advertising.
              </Paragraph>

              <Paragraph>
                For additional information, please review:
              </Paragraph>

              <Bullet>
                <PolicyLink url="https://policies.google.com/privacy">
                  Google Privacy Policy
                </PolicyLink>
              </Bullet>

              <Bullet>
                <PolicyLink url="https://policies.google.com/technologies/partner-sites">
                  How Google uses information from sites
                  or apps that use its services
                </PolicyLink>
              </Bullet>
            </PolicyCard>



            <PolicyCard title="External Websites and Contact">
              <Paragraph>
                The website links to external services, including
                Google Play and Buy Me a Coffee. When you follow these
                links, those services operate under their own privacy
                policies and terms.
              </Paragraph>

              <Paragraph>
                If you contact us by email, we receive your email
                address, message and any information you voluntarily
                provide. We use this information to respond to your
                inquiry and maintain relevant support correspondence.
                Please avoid sending unnecessary sensitive information.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Browser scanner privacy */}

          <PolicySection title="Web Scanner (Beta)">
            <PolicyCard title="Camera Permission and Local Processing">
              <Paragraph>
                The web scanner uses your device camera to read Data
                Matrix codes on compatible LEGO Minifigure packaging.
                Camera access requires your browser's permission.
                You may decline access, pause the camera, or revoke
                permission through your browser or device settings.
                Catalog browsing remains available without camera access.
              </Paragraph>

              <Paragraph>
                Camera frames and code recognition are processed locally
                in your browser. Scan-Minifigs does not upload or retain
                camera photographs or videos. Recognized codes are matched
                locally against downloaded catalog mappings; individual
                scanned code values are not sent to our catalog service
                as part of the identification process.
              </Paragraph>
            </PolicyCard>

            <PolicyCard title="Catalog Access and Internet Connection">
              <Paragraph>
                Internet access is needed to load the scanner and its
                catalog information, including code mappings and figure
                images from Supabase. Hosting and catalog providers may
                process technical request information as described in
                Website Privacy and Catalog Browsing above. No user
                account is required to scan or use the temporary collection.
              </Paragraph>
            </PolicyCard>

            <PolicyCard title="Temporary Collection and Data Retention">
              <Paragraph>
                When browser storage is available, the web scanner uses
                session storage to keep identifiers of minifigures you
                add to your temporary collection and a timestamp used to
                measure inactivity. This information remains in your
                browser and is not uploaded to Scan-Minifigs or synchronized
                with the mobile app or other devices.
              </Paragraph>

              <Paragraph>
                The temporary collection expires after 24 hours of
                inactivity. Recognized scans and collection changes may
                renew the inactivity period. Expired information is cleared
                when the scanner checks for expiration, including when it
                resumes or is reopened. Cleanup may occur later if the
                browser is closed, suspended, or otherwise unable to run
                the scanner.
              </Paragraph>

              <Paragraph>
                Session storage is normally limited to the browser tab
                or session. Closing the tab, ending the browser session,
                clearing site data, or browser storage restrictions may
                remove the collection sooner. Browser session restoration
                may preserve it until the next expiration check. If storage
                is unavailable, collection information may be lost on refresh.
                The web scanner is not intended for permanent collection storage.
              </Paragraph>
            </PolicyCard>

            <PolicyCard title="Collection Deletion and Analytics Choices">
              <Paragraph>
                You can remove individual figures or use Clear Collection
                to delete the temporary collection from the scanner. You
                can also clear website data using your browser settings.
                These actions do not delete information independently
                processed by hosting or analytics providers.
              </Paragraph>

              <Paragraph>
                Website analytics is optional and subject to the existing
                analytics consent preferences. If scanner usage analytics
                is enabled, it may measure general scanner interactions
                and usage outcomes. Camera images, raw scanned codes and
                individual temporary collection contents are not intended
                to be included in analytics. Declining analytics does not
                prevent use of the scanner or temporary collection.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Mobile app information collection */}

          <PolicySection title="Mobile App Information We Collect">
            <PolicyCard title="Camera Access">
              <Paragraph>
                Scan-Minifigs requests access to
                your device camera so the app can
                scan Data Matrix codes on supported
                Minifigure packaging.
              </Paragraph>

              <Paragraph>
                Camera access is used for scanning
                and is not used to identify you or
                collect photographs or videos for
                storage by Scan-Minifigs.
              </Paragraph>
            </PolicyCard>

            <PolicyCard title="Collection Information">
              <Paragraph>
                The app stores information about
                Minifigures you have added to your
                collection, including quantities
                and scan history.
              </Paragraph>

              <Paragraph>
                This information is stored locally
                on your device and is not
                transmitted to Scan-Minifigs'
                servers as part of the normal
                collection functionality.
              </Paragraph>
            </PolicyCard>

            <PolicyCard title="Scanned Codes">
              <Paragraph>
                When you scan a Data Matrix code,
                the code is used to identify the
                corresponding Minifigure in the
                app's catalog.
              </Paragraph>

              <Paragraph>
                The scanned code may be retained
                locally as part of your scan
                history.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Supabase catalog */}

          <PolicySection title="Catalog Data and Supabase">
            <PolicyCard>
              <Paragraph>
                Scan-Minifigs uses Supabase to
                host catalog information used
                by the app.
              </Paragraph>

              <Paragraph>
                This catalog may include
                Minifigure IDs, series IDs,
                names, images, set information,
                and Data Matrix code mappings.
              </Paragraph>

              <Paragraph>
                The app accesses this information
                through the Supabase REST API.
              </Paragraph>

              <Paragraph>
                The catalog is application data
                and is not intended to contain
                your personal collection
                information.
              </Paragraph>

              <Paragraph>
                Requests to the catalog service
                may involve technical information
                such as IP addresses and request
                metadata processed by the hosting
                provider. The app does not send
                your personal collection to
                Supabase as part of normal
                catalog access.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Push notifications */}

          <PolicySection title="Push Notifications">
            <PolicyCard>
              <Paragraph>
                Scan-Minifigs offers optional
                notifications about catalog
                updates, new sets, and scanning
                codes. Notifications are not
                required to use the app's core
                features.
              </Paragraph>

              <Paragraph>
                To register and deliver
                notifications, the app sends an
                Expo push token, a randomly
                generated installation identifier,
                device platform, app version, and
                registration status to our
                Supabase backend. Registration
                and last-seen timestamps are also
                stored. These identifiers
                distinguish app installations
                without requiring a user account.
              </Paragraph>

              <Paragraph>
                A randomly generated installation
                secret authenticates registration
                changes. It is stored in secure
                device storage and transmitted
                over HTTPS for verification; the
                backend stores a cryptographic
                hash of the secret. Short-lived
                recovery challenges may be used
                to verify ownership of an existing
                push token when installation
                credentials change.
              </Paragraph>

              <Paragraph>
                Notifications are delivered using
                Expo Push Service and Firebase
                Cloud Messaging on Android, or
                Apple Push Notification service
                where iOS notifications are
                supported. These services process
                notification delivery identifiers
                and message data to route
                notifications to your device.
              </Paragraph>

              <Paragraph>
                Notification registration records
                may be retained while needed for
                delivery and maintenance. Tokens
                reported as no longer registered
                may be removed. Delivery receipt
                records are removed after
                processing or scheduled expiration
                cleanup. Recovery challenges become
                eligible for daily cleanup after
                24 hours, and registration and
                recovery rate-limit records after
                seven days. Cleanup may occur later
                than these thresholds depending on
                the scheduled job and its successful
                execution.
              </Paragraph>

              <Paragraph>
                You can decline notification
                permission or change it in your
                device settings at any time.
                Turning notifications off does not
                automatically delete your existing
                server-side registration.
                Uninstalling the app may also
                leave a registration until it is
                removed during maintenance. You may
                contact the developer to request
                deletion of your notification
                registration information.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Information not collected */}

          <PolicySection title="Information We Do Not Collect">
            <PolicyCard>
              <Paragraph>
                Scan-Minifigs does not require
                you to create an account to use
                the app.
              </Paragraph>

              <Paragraph>
                We do not intentionally collect
                your name, email address, phone
                number, or home address through
                the app.
              </Paragraph>

              <Paragraph>
                We do not intentionally collect
                photographs or videos from your
                camera.
              </Paragraph>

              <Paragraph>
                Scan-Minifigs does not directly
                collect or store your payment
                card information. Payment
                information for support purchases
                is handled by Google Play and its
                payment providers.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Information usage */}

          <PolicySection title="How Information Is Used">
            <PolicyCard title="App Functionality">
              <Paragraph>
                Information is used to provide
                scanning, identification,
                collection tracking, and series
                browsing functionality.
              </Paragraph>
            </PolicyCard>

            <PolicyCard title="Catalog Updates">
              <Paragraph>
                The app may retrieve updated
                catalog information from our
                Supabase backend so that supported
                Minifigures and Data Matrix
                mappings can be updated without
                requiring a new app release.
                Push notifications may alert users
                to these updates and trigger a
                catalog refresh.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Local storage */}

          <PolicySection title="Local Storage">
            <PolicyCard>
              <Paragraph>
                Scan-Minifigs stores certain app
                information locally on your
                device, including collection
                quantities and scan history.
              </Paragraph>

              <Paragraph>
                This local information is used
                to preserve your collection
                between app sessions. Installation
                credentials and notification
                registration state are also
                stored in secure device storage.
              </Paragraph>

              <Paragraph>
                Deleting the app or clearing
                its stored data may permanently
                remove locally stored collection
                information.
              </Paragraph>

              <Paragraph>
                Removing collection entries or
                clearing app data affects locally
                stored information; it does not
                automatically delete information
                processed independently by
                advertising or payment providers,
                or notification registrations
                stored on our backend.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Third-party services */}

          <PolicySection title="Third-Party Services">
            <PolicyCard>
              <Paragraph>
                Scan-Minifigs may use third-party
                services to operate parts of
                the app.
              </Paragraph>

              <Paragraph>
                These services may include
                Supabase for application data
                hosting and notification
                registration, Expo Push Service
                and Firebase Cloud Messaging for
                notification delivery (and Apple
                Push Notification service where
                supported), Google Mobile Ads for
                advertising, and Google Play
                services for app distribution and
                processing optional in-app support
                purchases.
              </Paragraph>

              <Paragraph>
                Google Play may process transaction
                and billing information when you
                make an optional support purchase.
                Scan-Minifigs does not receive or
                store your payment card information.
              </Paragraph>

              <Paragraph>
                Third-party services operate under
                their own privacy policies and
                terms.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Advertising */}

          <PolicySection title="Advertising and Google Mobile Ads">
            <PolicyCard title="Advertising Services">
              <Paragraph>
                Scan-Minifigs may display
                advertisements through Google
                AdMob in supported versions of
                the app on Android and, when
                available, iOS.
              </Paragraph>

              <Paragraph>
                Google Mobile Ads SDK may
                automatically collect and process
                certain information when
                advertising features are enabled
                and advertisements are requested
                or displayed.
              </Paragraph>

              <Paragraph>
                This information may include:
              </Paragraph>

              <Bullet>
                <Text style={{ fontWeight: "700" }}>
                  IP address:
                </Text>{" "}
                May be used to estimate a device's
                general location and support
                advertising delivery.
              </Bullet>

              <Bullet>
                <Text style={{ fontWeight: "700" }}>
                  Device identifiers:
                </Text>{" "}
                Such as advertising IDs and other
                device identifiers, subject to
                device settings and applicable
                consent requirements.
              </Bullet>

              <Bullet>
                <Text style={{ fontWeight: "700" }}>
                  App interactions:
                </Text>{" "}
                Such as app launches, advertisement
                impressions, taps, and interactions
                with ads.
              </Bullet>

              <Bullet>
                <Text style={{ fontWeight: "700" }}>
                  Diagnostic and performance
                  information:
                </Text>{" "}
                Such as crash information, app
                launch times, and SDK performance
                information.
              </Bullet>

              <Bullet>
                <Text style={{ fontWeight: "700" }}>
                  Advertising information:
                </Text>{" "}
                Such as advertisements delivered
                and interactions with those
                advertisements.
              </Bullet>

              <Paragraph>
                Google and its advertising partners
                may use this information to deliver
                advertisements, measure advertising
                performance, prevent fraud and
                abuse, and improve advertising
                services.
              </Paragraph>

              <Paragraph>
                Depending on applicable consent
                requirements, user choices, and
                device settings, information may
                also be used to provide personalized
                advertising. Where required, consent
                choices will be requested before
                applicable advertising technologies
                are used.
              </Paragraph>

              <Paragraph>
                Users may manage advertising
                preferences through available consent
                options, their device settings,
                and Google's advertising controls.
              </Paragraph>

              <Paragraph>
                Google Mobile Ads is a third-party
                service. Information processed
                through its SDK is subject to
                Google's privacy policies and
                applicable terms.
              </Paragraph>

              <Paragraph>
                For more information, please review:
              </Paragraph>

              <Bullet>
                <PolicyLink url="https://policies.google.com/privacy">
                  Google Privacy Policy
                </PolicyLink>
              </Bullet>

              <Bullet>
                <PolicyLink url="https://policies.google.com/technologies/partner-sites">
                  How Google uses information from
                  sites or apps that use its services
                </PolicyLink>
              </Bullet>

              <Bullet>
                <PolicyLink url="https://adssettings.google.com/">
                  Google Ads Settings
                </PolicyLink>
              </Bullet>
            </PolicyCard>
          </PolicySection>

          {/* Optional support purchases */}

          <PolicySection title="Optional Support">
            <PolicyCard>
              <Paragraph>
                Scan-Minifigs may offer an optional
                in-app support purchase through
                Google Play Billing. These purchases
                are intended to allow users to
                voluntarily support the development,
                maintenance, and continued
                improvement of the app.
              </Paragraph>

              <Paragraph>
                Payment, transaction, account,
                billing, and related information
                associated with a support purchase
                is handled by Google Play and its
                payment providers. Scan-Minifigs
                does not directly collect or store
                payment card information.
              </Paragraph>

              <Paragraph>
                Optional support purchases are
                subject to Google's applicable
                terms, privacy policies, and
                payment policies.
              </Paragraph>

              <Paragraph>
                Support purchases are voluntary
                and are not required to use Scan
                Minifigs or its core features.
                A support purchase does not unlock
                additional features, content, or
                services within the app unless
                explicitly stated otherwise.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Data security */}

          <PolicySection title="Data Security">
            <PolicyCard>
              <Paragraph>
                We take reasonable steps to protect
                information used by Scan Minifigs.
              </Paragraph>

              <Paragraph>
                However, no electronic storage
                system or method of transmission
                over the internet can be guaranteed
                to be completely secure.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Children's privacy */}

          <PolicySection title="Children's Privacy">
            <PolicyCard>
              <Paragraph>
                Scan-Minifigs is not intended
                to collect personal information
                from children.
              </Paragraph>

              <Paragraph>
                The app does not require an account
                or submission of personal
                information to use its core
                scanning and collection features.
              </Paragraph>

              <Paragraph>
                Scan-Minifigs is intended for users
                aged 18 and older and is not
                directed to children.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* User choices */}

          <PolicySection title="Your Choices">
            <PolicyCard>
              <Paragraph>
                You can choose whether to grant
                camera permission. Without camera
                permission, the scanning
                functionality will not be available.
                For the web scanner, camera permission can also
                be managed in your browser or device settings.
                You can clear the temporary web collection at any
                time without affecting your mobile app collection.
              </Paragraph>

              <Paragraph>
                You can manage notification
                permissions in your device settings.
                Declining or disabling notifications
                does not prevent use of the core
                scanning, collection, or browsing
                features.
              </Paragraph>

              <Paragraph>
                You can also choose whether to make
                an optional support purchase
                through Google Play.
              </Paragraph>

              <Paragraph>
                Where advertising consent options
                are provided, you can review and
                make choices about the processing
                of information for advertising.
                You can also manage available
                advertising preferences through
                your device settings and Google's
                advertising controls.
              </Paragraph>

              <Paragraph>
                Where available, you can review
                or update advertising consent
                preferences through the app’s
                Privacy Choices option. Information
                processed by third-party services
                may be subject to their own
                retention and privacy practices.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Policy changes */}

          <PolicySection title="Changes to This Policy">
            <PolicyCard>
              <Paragraph>
                This Privacy Policy may be updated
                from time to time as the app, website,
                their services, or applicable requirements
                change.
              </Paragraph>

              <Paragraph>
                The updated policy will be made
                available within the app and on
                this website.
              </Paragraph>
            </PolicyCard>
          </PolicySection>

          {/* Contact */}

          <PolicySection title="Contact">
            <PolicyCard>
              <Paragraph>
                If you have questions about this Privacy Policy,
                how Scan-Minifigs handles information, website
                advertising privacy choices, or wish to exercise
                applicable privacy rights or request deletion of
                notification registration information, please
                contact us at:
              </Paragraph>

              <Paragraph>
                <PolicyLink url="mailto:developersims@icloud.com">
                  developersims@icloud.com
                </PolicyLink>
              </Paragraph>

              <Paragraph>
                We may need additional information
                to identify the relevant registration
                and verify a deletion request.
                If you continue using notifications,
                the app may register again.
                Information processed independently
                by third-party services is subject
                to their respective privacy and
                retention practices.
              </Paragraph>
            </PolicyCard>
          </PolicySection>
        </View>
      </Page>
    </>
  );
}
