import { createClient } from '@supabase/supabase-js';

/**
 * The portfolio's Supabase project. The URL and publishable key are public by
 * design (they ship to every browser); what protects the data is Row Level
 * Security: anyone may read visible projects, only emails in `admins` may write.
 */
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://dugaveklgmyejuiynsao.supabase.co';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_t7oyBFGmMF087G6dyGynWQ_98Ef4ZxL';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export const BUCKET = 'portfolio';

/** The public site, for «عرض في الموقع» links. */
export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://portfolio-yaser17.vercel.app').replace(/\/$/, '');

/** Older images still live in the site's /public folder in the repo. */
export const REPO_PUBLIC = 'https://raw.githubusercontent.com/yaseruxui/MyPortfolio/main/portfolio/public/';
