
import type {
    PropsWithChildren,
} from "react";

import {
    ScrollViewStyleReset,
    useServerDocumentContext,
} from "expo-router/html";

import {
    SITE,
    siteUrl,
} from "../config/site";

type RootHtmlProps = PropsWithChildren<{
  pathname?: string;
}>;

export default function Root({
  children,
  pathname,
}: RootHtmlProps) {
  const {
    headNodes,
    bodyNodes,
    htmlAttributes,
    bodyAttributes,
  } = useServerDocumentContext();

  const isHomepage =
    pathname === "/";

  const applicationSchema = {
    "@context": "https://schema.org",

    "@type": "SoftwareApplication",

    name: SITE.name,

    url: siteUrl(),

    image: siteUrl(
      SITE.paths.appIcon,
    ),

    description: SITE.description,

    operatingSystem: "Android",

    applicationCategory:
      "UtilitiesApplication",

    downloadUrl:
      SITE.googlePlayUrl,

    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  return (
    <html
      {...htmlAttributes}
      lang="en"
    >
      <head>
        <meta charSet="utf-8" />

        <meta
          name="viewport"
          content="width=device-width, initial-scale=1"
        />

        <ScrollViewStyleReset />

        <style>
          {`
            body {
              background-color: ${SITE.themeColor};
            }
          `}
        </style>

        {isHomepage && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(
                applicationSchema,
              ).replace(
                /</g,
                "\\u003c",
              ),
            }}
          />
        )}

        {headNodes}
      </head>

      <body {...bodyAttributes}>
        {children}

        {bodyNodes}
      </body>
    </html>
  );
}
