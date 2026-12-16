import { useCallback, useEffect, useRef, useState } from "react";

const KEY = "scan-minifigs.hunt.v1";
export const HUNT_EXPIRY_MS = 24 * 60 * 60 * 1000;

type Hunt = { collected: Record<string, true>; lastActivityAt: number };
const empty = (): Hunt => ({ collected: {}, lastActivityAt: 0 });

function valid(raw: string | null): Hunt {
  if (!raw) return empty();
  try {
    const value = JSON.parse(raw);
    const now = Date.now();
    if (
      !Number.isFinite(value.lastActivityAt) ||
      value.lastActivityAt > now ||
      now - value.lastActivityAt >= HUNT_EXPIRY_MS
    )
      return empty();
    // Migrate existing quantity-based hunts without extending their expiry.
    const source = value.collected ?? value.quantities;
    if (!source || typeof source !== "object" || Array.isArray(source))
      return empty();
    const collected = Object.fromEntries(
      Object.entries(source)
        .filter(
          ([id, q]) =>
            id &&
            (q === true ||
              (typeof q === "number" && Number.isSafeInteger(q) && q > 0)),
        )
        .map(([id]) => [id, true]),
    ) as Record<string, true>;
    return Object.keys(collected).length
      ? { collected, lastActivityAt: value.lastActivityAt }
      : empty();
  } catch {
    return empty();
  }
}

export function useHuntSession() {
  const [hunt, setHunt] = useState<Hunt>(empty);
  const [ready, setReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const current = useRef<Hunt>(empty());
  const hydrated = useRef(false);

  const commit = useCallback((next: Hunt) => {
    current.current = next;
    setHunt(next);
    try {
      if (Object.keys(next.collected).length)
        window.sessionStorage.setItem(KEY, JSON.stringify(next));
      else window.sessionStorage.removeItem(KEY);
    } catch {
      setStorageAvailable(false);
    }
  }, []);

  const expire = useCallback(() => {
    const value = current.current;
    if (
      value.lastActivityAt &&
      (Date.now() - value.lastActivityAt >= HUNT_EXPIRY_MS ||
        value.lastActivityAt > Date.now())
    )
      commit(empty());
  }, [commit]);

  useEffect(() => {
    try {
      commit(valid(window.sessionStorage.getItem(KEY)));
    } catch {
      setStorageAvailable(false);
    }
    hydrated.current = true;
    setReady(true);
    const check = () => expire();
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      hydrated.current = false;
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [commit, expire]);

  useEffect(() => {
    if (!hunt.lastActivityAt) return;
    const timer = window.setTimeout(
      expire,
      Math.max(0, hunt.lastActivityAt + HUNT_EXPIRY_MS - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [hunt.lastActivityAt, expire]);

  const touch = useCallback(() => {
    if (!hydrated.current) return;
    expire();
    if (Object.keys(current.current.collected).length)
      commit({ ...current.current, lastActivityAt: Date.now() });
  }, [commit, expire]);

  const toggleCollected = useCallback(
    (id: string) => {
      if (!hydrated.current || !id) return;
      expire();
      const collected = { ...current.current.collected };
      if (Object.prototype.hasOwnProperty.call(collected, id))
        delete collected[id];
      else
        Object.defineProperty(collected, id, {
          value: true,
          enumerable: true,
          configurable: true,
          writable: true,
        });
      commit(
        Object.keys(collected).length
          ? { collected, lastActivityAt: Date.now() }
          : empty(),
      );
    },
    [commit, expire],
  );

  const endHunt = useCallback(() => commit(empty()), [commit]);
  return {
    collected: hunt.collected,
    ready,
    storageAvailable,
    toggleCollected,
    touch,
    endHunt,
    expire,
  };
}
