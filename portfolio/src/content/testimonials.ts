import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import type { Testimonial } from "@/types/extras";
import { dbList } from "@/lib/db";
import data from "./testimonials.json";

/* Placeholder testimonials are for previewing the layout locally; they are
   dropped from production builds so sample quotes never go live. */
const fallback = () =>
  (data as Testimonial[]).filter((t) => !t.placeholder || process.env.NODE_ENV !== "production");

/**
 * Testimonials are managed from the dashboard («آراء العملاء»). Until the first
 * one is added there (or if the database can't be reached), the bundled
 * testimonials.json is used, which in production means none.
 */
export const getTestimonials = cache(async (): Promise<Testimonial[]> => {
  try {
    const rows = await dbList<Testimonial>("testimonials");
    return rows.length ? rows : fallback();
  } catch (e) {
    unstable_rethrow(e);
    console.error("[testimonials] database unavailable, using testimonials.json", e);
    return fallback();
  }
});
