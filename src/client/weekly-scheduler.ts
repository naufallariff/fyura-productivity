import { requestJson } from "./http";

export async function listScheduleResource<T>(
  resource: "weekly-schedule" | "categories",
  signal: AbortSignal,
) {
  const items: T[] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ limit: "100" });
    if (cursor) query.set("cursor", cursor);
    const page: { items: T[]; nextCursor: string | null } = await requestJson(
      `/api/v1/${resource}?${query}`,
      { signal },
    );
    items.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return items;
}
