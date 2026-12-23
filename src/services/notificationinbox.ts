export interface InboxNotification {
  id: string;
  title: string;
  description: string;
  category: string;
  published_at: string;
  link_url: string | null;
}

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const INBOX_LIMIT = 50;

export async function fetchNotificationInbox(): Promise<InboxNotification[]> {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Missing Supabase environment variables.");
  }

  const params = new URLSearchParams({
    select: "id,title,description,category,published_at,link_url",
    order: "published_at.desc,id.desc",
    limit: String(INBOX_LIMIT),
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/notification_inbox?${params.toString()}`,
      {
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      throw new Error(`Notification inbox request failed: ${response.status}`);
    }

    const data: unknown = await response.json();
    if (
      !Array.isArray(data) ||
      !data.every(
        (item) =>
          item !== null &&
          typeof item === "object" &&
          typeof item.id === "string" &&
          typeof item.title === "string" &&
          typeof item.description === "string" &&
          typeof item.category === "string" &&
          typeof item.published_at === "string" &&
          (item.link_url === null || typeof item.link_url === "string"),
      )
    ) {
      throw new Error("Invalid notification inbox response.");
    }

    return data as InboxNotification[];
  } finally {
    clearTimeout(timeout);
  }
}
