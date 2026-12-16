import type { CSSProperties } from "react";
import { useState } from "react";
import type { ScannerLookup, ScannerMatch } from "../services/catalog";

export const huntCard: CSSProperties = {
    background: "#0E2842",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: "#284864",
    borderRadius: 12,
    padding: 12,
    color: "#F1F5F9",
};
export const huntButton: CSSProperties = {
    minHeight: 44,
    padding: "8px 14px",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: "#34516A",
    borderRadius: 10,
    background: "#18354E",
    color: "#F1F5F9",
    fontWeight: 700,
    fontSize: 15,
    cursor: "pointer",
};
export const primaryButton: CSSProperties = {
    ...huntButton,
    background: "#7CC6FA",
    color: "#061426",
    borderColor: "#7CC6FA",
};

export function groupHuntSeries(lookup: ScannerLookup | null) {
    const groups = new Map<
        string,
        {
            series: ScannerMatch["series"];
            figures: Map<string, ScannerMatch["minifigure"]>;
        }
    >();
    for (const match of lookup?.values() ?? []) {
        let group = groups.get(match.series.id);
        if (!group) {
            group = { series: match.series, figures: new Map() };
            groups.set(match.series.id, group);
        }
        group.figures.set(match.minifigure.id, match.minifigure);
    }
    return [...groups.values()].sort(
        (a, b) => Number(b.series.Set) - Number(a.series.Set),
    );
}
export function HuntProgress({
    name,
    unique,
    total,
}: {
    name: string;
    unique: number;
    total: number;
}) {
    return (
        <>
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                    fontWeight: 700,
                }}
            >
                <span>{name}</span>
                <span style={{ color: "#7CC6FA" }}>
                    {unique}/{total}
                </span>
            </div>
            <div
                role="progressbar"
                aria-label={name}
                aria-valuemin={0}
                aria-valuemax={total || 1}
                aria-valuenow={unique}
                style={{
                    height: 7,
                    background: "#284864",
                    borderRadius: 10,
                    overflow: "hidden",
                    margin: "9px 0",
                }}
            >
                <div
                    style={{
                        height: "100%",
                        width: `${total ? Math.min(100, (unique / total) * 100) : 0}%`,
                        background: unique === total && total > 0 ? "#86EFAC" : "#7CC6FA",
                    }}
                />
            </div>
            <div style={{ color: "#AFC4DB", fontSize: 12 }}>
                {total > 0 && unique === total
                    ? "Full set found!"
                    : `${Math.max(0, total - unique)} figures remaining`}
            </div>
        </>
    );
}

type Props = {
    lookup: ScannerLookup | null;
    collected: Record<string, true>;
    seriesId: string | null;
    onChange: (id: string) => void;
    onBack: () => void;
    onEnd: () => void;
    storageAvailable: boolean;
};
export default function HuntPanel({
    lookup,
    collected,
    seriesId,
    onChange,
    onBack,
    onEnd,
    storageAvailable,
}: Props) {
    const [confirm, setConfirm] = useState(false);
    const groups = groupHuntSeries(lookup);
    const visible = groups.filter(
        (g) =>
            g.series.id === seriesId ||
            [...g.figures.keys()].some((id) => collected[id] === true),
    );
    const total = Object.keys(collected).length;
    return (
        <section style={{ display: "grid", gap: 12 }}>
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                }}
            >
                <h1 style={{ margin: 0, fontSize: 22 }}>My Collection</h1>
            </div>
            {!visible.length && (
                <div style={huntCard}>
                    Scan a box and add a minifigure to start your collection.
                </div>
            )}
            {visible.map((g) => {
                const figures = [...g.figures.values()].sort((a, b) =>
                    (a.name ?? "").localeCompare(b.name ?? ""),
                );
                const unique = figures.filter((f) => collected[f.id] === true).length;
                const count = Math.max(figures.length, g.series.total_figures ?? 0);
                return (
                    <section key={g.series.id} style={huntCard}>
                        <HuntProgress name={g.series.name} unique={unique} total={count} />
                        {figures.map((f) => {
                            const q = collected[f.id] === true;
                            return (
                                <div
                                    key={f.id}
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 8,
                                        padding: "8px 0",
                                        borderTop: "1px solid #284864",
                                        marginTop: 6,
                                    }}
                                >
                                    {f.image && (
                                        <img
                                            src={f.image}
                                            alt=""
                                            loading="lazy"
                                            style={{
                                                width: 38,
                                                height: 48,
                                                objectFit: "contain",
                                                background: "#FFFFFF",
                                                borderRadius: 6,
                                                padding: 3,
                                                boxSizing: "border-box",
                                                flexShrink: 0,
                                            }}
                                        />
                                    )}
                                    <span
                                        style={{
                                            flex: 1,
                                            minWidth: 0,
                                            color: q ? "#F1F5F9" : "#AFC4DB",
                                            overflowWrap: "anywhere",
                                        }}
                                    >
                                        {q ? "✓ " : ""}
                                        {f.name ?? "Minifigure"}
                                    </span>
                                    {q ? (
                                        <button
                                            type="button"
                                            style={{
                                                ...huntButton,
                                                color: "#86EFAC",
                                                borderColor: "#86EFAC",
                                                background: "#123B30",
                                            }}
                                            aria-label={`Remove ${f.name} from collection`}
                                            aria-pressed={true}
                                            onClick={() => onChange(f.id)}
                                        >
                                            ✓ Collected
                                        </button>
                                    ) : (
                                        <span style={{ color: "#AFC4DB", fontSize: 12 }}>
                                            Needed
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                        {count > figures.length && (
                            <p style={{ fontSize: 12, color: "#AFC4DB" }}>
                                {count - figures.length} figures do not have a unique scanning
                                code in the current catalog.
                            </p>
                        )}
                    </section>
                );
            })}
            <button style={primaryButton} onClick={onBack}>
                Continue Scanning
            </button>
            {confirm ? (
                <div role="alert" style={huntCard}>
                    <strong>Clear this collection?</strong>
                    <p>
                        All {total} tracked minifigures will be cleared. This cannot be
                        undone.
                    </p>
                    <div style={{ display: "flex", gap: 8 }}>
                        <button style={huntButton} onClick={() => setConfirm(false)}>
                            Cancel
                        </button>
                        <button style={{ ...huntButton, color: "#FCA5A5" }} onClick={onEnd}>
                            Clear Collection
                        </button>
                    </div>
                </div>
            ) : (
                <button
                    style={{ ...huntButton, color: "#FCA5A5" }}
                    onClick={() => setConfirm(true)}
                >
                    Clear Collection
                </button>
            )}
            <p
                style={{
                    margin: 0,
                    color: "#AFC4DB",
                    fontSize: 12,
                    textAlign: "center",
                }}
            >
                {storageAvailable
                    ? "Your collection is temporarily stored in this browser session and expires after 24 hours of inactivity."
                    : "Browser storage is unavailable. Your collection may be lost if you refresh or leave this page."}
            </p>
        </section>
    );
}
