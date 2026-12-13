import type { Locale } from "./content";

export interface Testimonial {
  name: string;
  company: string;
  /** uploaded photo URL or a path under /public; empty = generic avatar */
  photo?: string;
  /** company logo, uploaded URL or a path under /public */
  logo?: string;
  /** optional voice note under /public, e.g. "/audio/sara.mp3" */
  audio?: string;
  role: Record<Locale, string>;
  quote: Record<Locale, string>;
  /** sample content: shown in development only, never in a production build */
  placeholder?: boolean;
}
