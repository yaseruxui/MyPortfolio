/** Rows of the `clients` and `testimonials` tables (the `data` column). The site keeps a copy of these types. */
export interface Bi {
    ar: string;
    en: string;
}

export interface ClientData {
    name: Bi;
    /** uploaded logo URL (or a path under the site's /public) */
    logo: string;
}

export interface TestimonialData {
    name: string;
    company: string;
    role: Bi;
    quote: Bi;
    /** person's photo, optional */
    photo?: string;
    /** company logo, optional */
    logo?: string;
}
