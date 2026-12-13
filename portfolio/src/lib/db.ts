/**
 * The Supabase project the admin dashboard (../admin) edits. The URL and
 * publishable key are public by design; Row Level Security only lets
 * visitors read rows that aren't hidden.
 */
export const SUPABASE_URL = process.env.SUPABASE_URL || "https://dugaveklgmyejuiynsao.supabase.co";
export const SUPABASE_KEY = process.env.SUPABASE_KEY || "sb_publishable_t7oyBFGmMF087G6dyGynWQ_98Ef4ZxL";

/** GET /rest/v1/<query>, never cached, so dashboard edits show on the next page load. */
export async function dbSelect<T>(query: string): Promise<T[]> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${query}`, {
    headers: { apikey: SUPABASE_KEY },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`${query.split("?")[0]}: ${res.status} ${await res.text()}`);
  return (await res.json()) as T[];
}

/** Visible rows of a dashboard list table (clients, testimonials), in dashboard order. */
export function dbList<T>(table: "clients" | "testimonials"): Promise<T[]> {
  return dbSelect<{ data: T }>(`${table}?select=data&hidden=eq.false&order=position.asc,created_at.asc`).then((rows) =>
    rows.map((r) => r.data),
  );
}
