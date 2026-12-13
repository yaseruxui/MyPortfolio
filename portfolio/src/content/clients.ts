import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import type { Locale } from "@/types/content";
import { dbList } from "@/lib/db";

/** A logo in the "Trusted by" strip, managed from the dashboard («شعارات العملاء»). */
export interface Client {
  name: Record<Locale, string>;
  /** uploaded logo URL, or a path under /public */
  logo: string;
}

/** Visible clients in dashboard order; none (section hidden) if the database can't be reached. */
export const getClients = cache(async (): Promise<Client[]> => {
  try {
    return (await dbList<Client>("clients")).filter((c) => c.logo);
  } catch (e) {
    unstable_rethrow(e);
    console.error("[clients] database unavailable", e);
    return [];
  }
});
