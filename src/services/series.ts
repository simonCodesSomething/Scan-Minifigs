const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const REQUEST_TIMEOUT_MS = 15_000;

async function requestSeriesData<T>(
  path: string,
  readResponse: (response: Response) => Promise<T>,
  options: RequestInit = {},
): Promise<T> {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Missing Supabase environment variables.");
  }

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error("Supabase request timed out. Please try again."));
        controller.abort();
      }, REQUEST_TIMEOUT_MS);
    });

    const request = async (): Promise<T> => {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
        ...options,
        signal: controller.signal,
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Accept: "application/json",
          ...(options.headers ?? {}),
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Supabase request failed: ${response.status} ${response.statusText}` +
            (errorText ? ` - ${errorText}` : ""),
        );
      }

      return await readResponse(response);
    };

    return await Promise.race([request(), timeout]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

async function readSeriesRows(response: Response) {
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Supabase returned invalid series data.");
  }
  return data;
}

export async function getSeries() {
  return requestSeriesData(
    "series?status=eq.available&select=*",
    readSeriesRows,
  );
}

export async function getSeriesById(id: string) {
  const data = await requestSeriesData(
    `series?id=eq.${encodeURIComponent(id)}&select=*`,
    readSeriesRows,
  );

  // REST returns an array, so return the first match.
  return data.length > 0 ? data[0] : null;
}

export async function getMinifigureCount(): Promise<number> {
  return requestSeriesData(
    "minifigures?select=id",
    async (response) => {
      const contentRange = response.headers.get("Content-Range");
      const count = contentRange ? parseInt(contentRange.split("/")[1], 10) : 0;
      return Number.isFinite(count) ? count : 0;
    },
    {
      method: "HEAD",
      headers: { Prefer: "count=exact" },
    },
  );
}
