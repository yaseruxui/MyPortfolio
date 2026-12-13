import type { Locale } from "@/types/content";
import data from "./clients.json";

export interface Client {
  name: Record<Locale, string>;
  /** logo under /public, e.g. "images/clients/dal.webp" */
  logo: string;
}

export const CLIENTS = data as Client[];
