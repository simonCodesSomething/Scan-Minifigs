import type { ApplicationUpdate } from "@/models/applicationUpdate";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const REQUEST_TIMEOUT_MS = 15_000;
const UPDATE_FIELDS =
  "id,title,description,category,app_version,published_at,link_url,sort_order";

export async function fetchApplicationUpdates(
  limit: number = 5,
  offset: number = 0,
): Promise<ApplicationUpdate[]> {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Missing Supabase environment variables.");
  }

  const params = new URLSearchParams({
    select: UPDATE_FIELDS,
    is_published: "eq.true",
    order: "published_at.desc,id.desc",
    limit: String(limit),
    offset: String(offset),
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/application_updates?${params.toString()}`,
      {
        method: "GET",
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
        },
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch application updates: ${response.status} ${response.statusText}`,
      );
    }

    const data: unknown = await response.json();

    if (
      !Array.isArray(data) ||
      !data.every(
        (update) =>
          update !== null &&
          typeof update === "object" &&
          typeof update.id === "string" &&
          typeof update.title === "string" &&
          typeof update.description === "string" &&
          typeof update.category === "string" &&
          typeof update.published_at === "string" &&
          (update.app_version === null ||
            typeof update.app_version === "string") &&
          (update.link_url === null || typeof update.link_url === "string") &&
          typeof update.sort_order === "number",
      )
    ) {
      throw new Error("Supabase returned invalid application update data.");
    }

    return data as ApplicationUpdate[];
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(
        "Application updates request timed out. Please try again.",
      );
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchLatestApplicationUpdate(): Promise<ApplicationUpdate | null> {
  const updates = await fetchApplicationUpdates(1);

  return updates[0] ?? null;
}
