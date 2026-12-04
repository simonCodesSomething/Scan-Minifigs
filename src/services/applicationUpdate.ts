import type { ApplicationUpdate } from "@/models/applicationUpdate";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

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

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/application_updates?${params.toString()}`,
    {
      method: "GET",
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
      },
    },
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch application updates: ${response.status} ${response.statusText}`,
    );
  }

  return (await response.json()) as ApplicationUpdate[];
}

export async function fetchLatestApplicationUpdate(): Promise<ApplicationUpdate | null> {
  const updates = await fetchApplicationUpdates(1);

  return updates[0] ?? null;
}
