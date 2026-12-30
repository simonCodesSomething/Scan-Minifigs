import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { trackEvent } from "../services/analytics";
import { supabase } from "../services/supabase";
import { colors as c } from "../styles/theme";
import type { CatalogSeries } from "../types/catalog";
import { s } from "./CatalogUI";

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
    series: Pick<CatalogSeries, "Set" | "name" | "id">;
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

    const trackAffiliateClick = () => {
        trackEvent("affiliateClick", {
            provider: "ebay",
            series_id: series.id,
            set_number: series.Set,
            placement: "series_details",
        });
    };

    return (
        <View
            style={{
                borderTopWidth: 1,
                borderColor: c.border,
                padding: 12,
                gap: 6,
            }}
        >
            <Text style={s.name}>Complete your collection</Text>
            <Text style={s.body}>
                Looking for individual collectibles or the complete series?
            </Text>
            <a
                href={href}
                target="_blank"
                rel="sponsored noopener"
                onClick={trackAffiliateClick}
                onAuxClick={(event) => {
                    if (event.button === 1) trackAffiliateClick();
                }}
                aria-label="Browse on eBay (affiliate link, opens in a new tab)"
                style={{
                    alignSelf: "flex-start",
                    color: c.blue,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
                    fontSize: 14,
                    fontWeight: 600,
                    lineHeight: "20px",
                    textDecoration: "underline",
                }}
            >
                Browse on eBay ↗
            </a>
            <Text style={[s.muted, { lineHeight: 17 }]}>
                As an eBay Partner Network affiliate, we may earn a commission from qualifying purchases.
            </Text>
        </View>
    );
}
