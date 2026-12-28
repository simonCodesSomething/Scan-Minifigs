import { useEffect, useRef, useState } from "react";
import { supabase } from "../services/supabase";
import { SITE } from "../config/site";
import { colors as c } from "../styles/theme";

type ApplicationUpdate = {
  id: string;
  title: string;
  description: string;
  published_at: string;
  link_url: string | null;
};

const LIMIT = 5;
const CACHE_DURATION = 5 * 60 * 1000;
let cached: ApplicationUpdate[] = [];
let lastFetchedAt = 0;
let pending: Promise<ApplicationUpdate[]> | null = null;

function validUpdate(value: unknown): value is ApplicationUpdate {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<ApplicationUpdate>;
  return typeof row.id === "string" && typeof row.title === "string" &&
    typeof row.description === "string" && typeof row.published_at === "string" &&
    Number.isFinite(Date.parse(row.published_at)) &&
    (row.link_url === null || typeof row.link_url === "string");
}

async function fetchUpdates(): Promise<ApplicationUpdate[]> {
  if (lastFetchedAt && Date.now() - lastFetchedAt < CACHE_DURATION) return cached;
  if (pending) return pending;
  pending = (async () => {
    // Same public table as Android; never request drafts or future announcements.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const { data, error } = await supabase
        .from("application_updates")
        .select("id,title,description,published_at,link_url")
        .eq("is_published", true)
        .lte("published_at", new Date().toISOString())
        .order("published_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(LIMIT)
        .abortSignal(controller.signal);
      if (error) throw error;
      cached = (data ?? []).filter(validUpdate);
      lastFetchedAt = Date.now();
      return cached;
    } finally {
      clearTimeout(timer);
    }
  })().finally(() => { pending = null; });
  return pending;
}

function safeLink(link: string | null): string | null {
  if (!link || !link.trim()) return null;
  try {
    const url = new URL(link, SITE.url);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function displayDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  }).format(new Date(value));
}

export function ApplicationUpdatesCarousel() {
  const [updates, setUpdates] = useState<ApplicationUpdate[]>([]);
  const [selected, setSelected] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let active = true;
    fetchUpdates().then(rows => {
      if (active) {
        setUpdates(rows);
        setSelected(0);
      }
    }).catch(error => {
      if (__DEV__) console.warn("[Application Updates] Refresh failed.", error);
      if (active) {
        setUpdates(cached);
        setSelected(0);
      }
    });
    return () => { active = false; };
  }, []);

  if (!updates.length) return null;

  function move(delta: number) {
    setSelected(current => Math.max(0, Math.min(updates.length - 1, current + delta)));
  }

  return (
    <section className="sm-updates" aria-label="Application updates">
      <div className="sm-updates-header">
        <h2 style={{ color: c.text, fontSize: 24, fontWeight: 700, margin: 0 }}>Application Updates</h2>
        {updates.length > 1 && (
          <div className="sm-updates-nav">
            <button type="button" aria-label="Previous update" disabled={selected === 0} onClick={() => move(-1)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            </button>
            <button type="button" aria-label="Next update" disabled={selected === updates.length - 1} onClick={() => move(1)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </button>
          </div>
        )}
      </div>
      <div className="sm-update-stack" aria-live="polite"
        onTouchStart={event => {
          const point = event.touches[0];
          if (point) touchStart.current = { x: point.clientX, y: point.clientY };
        }}
        onTouchCancel={() => { touchStart.current = null; }}
        onTouchEnd={event => {
          const start = touchStart.current;
          const point = event.changedTouches[0];
          touchStart.current = null;
          if (!start || !point) return;
          const dx = point.clientX - start.x;
          const dy = point.clientY - start.y;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
        }}
      >
        {updates.slice(selected, selected + 1).map(update => {
          const link = safeLink(update.link_url);
          return (
            <article className="sm-update-card" key={update.id}>
              <time dateTime={update.published_at}>{displayDate(update.published_at)}</time>
              <h3>{update.title}</h3>
              <p>{update.description}</p>
              {link && <a href={link}>Learn more →</a>}
            </article>
          );
        })}
      </div>
      {updates.length > 1 && (
        <div className="sm-update-dots" aria-label="Choose an update">
          {updates.map((update, index) => (
            <button key={update.id} type="button" aria-label={`View update ${index + 1}: ${update.title}`}
              aria-current={index === selected ? "true" : undefined}
              onClick={() => setSelected(index)} />
          ))}
        </div>
      )}
    </section>
  );
}
