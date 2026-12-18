import { useSyncExternalStore } from "react";

export type IosInterestSource = "homepage" | "scanner" | "popup";

// Only the scanner button popup is device-specific. Inline campaigns are universal.
export function isIosPopupDevice(
  device: Pick<Navigator, "userAgent" | "platform" | "maxTouchPoints"> | undefined =
    typeof window === "undefined" ? undefined : window.navigator,
): boolean {
  if (!device) return false;

  const { userAgent, platform, maxTouchPoints } = device;
  if (/iPhone|iPad|iPod/i.test(userAgent)) return true;

  // Desktop-mode Safari on iPad can identify itself as a Mac.
  return (platform === "MacIntel" || /Macintosh/i.test(userAgent)) && maxTouchPoints > 1;
}

const key = "scan-minifigs.ios-interest.v1";
const listeners = new Set<() => void>();
// Existing positive responses are stored as the placement where they were made.
type IosInterestResponse = IosInterestSource | "not-interested";
let fallback: IosInterestResponse | null = null;

function parseAnswer(value: string | null): IosInterestResponse | null {
  return value === "homepage" || value === "scanner" ||
    value === "popup" || value === "not-interested" ? value : null;
}

function readResponse() {
  try {
    return parseAnswer(window.localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function saveResponse(answer: IosInterestResponse) {
  try {
    window.localStorage.setItem(key, answer);
  } catch {
    fallback = answer;
    try {
      window.sessionStorage.setItem(key, answer);
    } catch {
      // In-memory suppression still works when both stores are blocked.
    }
  }
}

function subscribe(listener: () => void) {
  // Carry over answers saved by the previous, tab-only campaign.
  if (!listeners.size) {
    try {
      const previous = parseAnswer(window.sessionStorage.getItem(key));
      if (previous && !readResponse()) saveResponse(previous);
      if (previous && !fallback) window.sessionStorage.removeItem(key);
    } catch {
      // Session storage is optional.
    }
  }
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function recordResponse(answer: IosInterestResponse) {
  if (readResponse()) return false;
  saveResponse(answer);
  listeners.forEach((listener) => listener());
  return true;
}

export function resetIosInterestForTesting() {
  if (!__DEV__) return;

  fallback = null;
  for (const store of ["localStorage", "sessionStorage"] as const) {
    try {
      window[store].removeItem(key);
    } catch {
      // One store may be blocked while the other is available.
    }
  }
  listeners.forEach((listener) => listener());
}

export function useIosInterest() {
  const answer = useSyncExternalStore(subscribe, readResponse, () => undefined);
  return { answer, recordResponse };
}
