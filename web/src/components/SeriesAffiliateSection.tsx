import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { supabase } from "../services/supabase";
import { colors as c } from "../styles/theme";
import type { CatalogSeries } from "../types/catalog";
import { Heading, s } from "./CatalogUI";

type AffiliateSettings = {
    enabled: boolean;
    campaign_id: string;
    marketplace: string;
    base_url: string;
    site_id: string;
    mkcid: string;
    mkrid: string;
    toolid: string;
    mkevt: string;
};

export function buildSeriesAffiliateUrl(
    settings: AffiliateSettings,
    series: Pick<CatalogSeries, "Set" | "name">,
): string | null {
    if (
        settings.enabled !== true ||
        settings.marketplace !== "US" ||
        settings.base_url !== "https://www.ebay.com/sch/i.html" ||
        settings.site_id !== "0" ||
        settings.mkcid !== "1" ||
        settings.mkrid !== "711-53200-19255-0" ||
        settings.toolid !== "10001" ||
        settings.mkevt !== "1" ||
        typeof settings.campaign_id !== "string" ||
        !/^\d{10}$/.test(settings.campaign_id) ||
        typeof series.Set !== "string" ||
        !/^\d{4,8}$/.test(series.Set) ||
        typeof series.name !== "string" ||
        !series.name.trim()
    ) {
        return null;
    }

    const url = new URL(settings.base_url);
    url.searchParams.set("_nkw", `LEGO ${series.Set} ${series.name.trim()}`);
    url.searchParams.set("mkcid", settings.mkcid);
    url.searchParams.set("mkrid", settings.mkrid);
    url.searchParams.set("siteid", settings.site_id);
    url.searchParams.set("campid", settings.campaign_id);
    url.searchParams.set("customid", `series${series.Set}`);
    url.searchParams.set("toolid", settings.toolid);
    url.searchParams.set("mkevt", settings.mkevt);
    return url.toString();
}

export default function SeriesAffiliateSection({
    series,
}: {
    series: Pick<CatalogSeries, "Set" | "name">;
}) {
    const [settings, setSettings] = useState<AffiliateSettings | null>(null);

    useEffect(() => {
        let active = true;
        let pending = false;

        async function refresh() {
            if (pending) return;
            pending = true;
            try {
                const { data, error } = await supabase
                    .from("affiliate_settings")
                    .select("enabled,campaign_id,marketplace,base_url,site_id,mkcid,mkrid,toolid,mkevt")
                    .eq("provider", "ebay")
                    .eq("platform", "website")
                    .maybeSingle();

                if (active) {
                    setSettings(error || !data ? null : data as AffiliateSettings);
                }
            } catch {
                if (active) setSettings(null);
            } finally {
                pending = false;
            }
        }

        // Effects run only in the browser, so disabled or unavailable settings
        // never add commercial links to the static export.
        void refresh();

        // Recheck when returning to the page and periodically while visible.
        const onFocus = () => { void refresh(); };
        const interval = window.setInterval(() => {
            if (document.visibilityState === "visible") void refresh();
        }, 60_000);
        window.addEventListener("focus", onFocus);

        return () => {
            active = false;
            window.clearInterval(interval);
            window.removeEventListener("focus", onFocus);
        };
    }, []);

    const href = settings ? buildSeriesAffiliateUrl(settings, series) : null;
    if (!href) return null;

    return (
        <View
            style={{
                gap: 10,
                backgroundColor: c.panel,
                borderColor: c.border,
                borderWidth: 1,
                borderRadius: 12,
                padding: 16,
            }}
        >
            <Heading level={2}>Complete your collection</Heading>
            <Text style={s.body}>
                Looking for individual collectibles or the complete series?
            </Text>
            <Text style={[s.muted, { lineHeight: 19 }]}>
                As an eBay Partner Network affiliate, we may earn a commission from qualifying purchases.
            </Text>
            <a
                href={href}
                target="_blank"
                rel="sponsored noopener"
                aria-label="Browse on eBay (affiliate link, opens in a new tab)"
                style={{
                    display: "inline-flex",
                    alignSelf: "flex-start",
                    alignItems: "center",
                    padding: "12px 16px",
                    borderRadius: 8,
                    border: `1px solid ${c.border}`,
                    backgroundColor: "#154575",
                    color: c.text,
                    fontSize: 14,
                    fontWeight: 600,
                    textDecoration: "none",
                }}
            >
                Browse on eBay ↗
            </a>
        </View>
    );
}
