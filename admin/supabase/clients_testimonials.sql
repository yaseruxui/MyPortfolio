-- Client logos strip + testimonials, edited from the admin dashboard and read
-- by the site. Same shape and rules as `projects`: anyone reads visible rows,
-- only emails in `admins` (is_admin()) write.
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  position int not null default 0,
  hidden boolean not null default false,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.testimonials (like public.clients including all);

do $$
declare t text;
begin
  foreach t in array array['clients', 'testimonials'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.touch_updated_at()', t || '_touch', t);
    execute format('create policy "public reads visible" on public.%I for select to anon, authenticated using (hidden = false or public.is_admin())', t);
    execute format('create policy "admins insert" on public.%I for insert to authenticated with check (public.is_admin())', t);
    execute format('create policy "admins update" on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('create policy "admins delete" on public.%I for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;
