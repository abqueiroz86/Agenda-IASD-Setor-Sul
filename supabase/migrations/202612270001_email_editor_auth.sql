-- Add email-based editor authorization while preserving any existing phone entries.
alter table public.authorized_editors
  add column if not exists id uuid default gen_random_uuid(),
  add column if not exists email text;

update public.authorized_editors set id = gen_random_uuid() where id is null;
alter table public.authorized_editors alter column id set not null;

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conrelid = 'public.authorized_editors'::regclass and conname = 'authorized_editors_pkey'
  ) then
    alter table public.authorized_editors drop constraint authorized_editors_pkey;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.authorized_editors'::regclass and conname = 'authorized_editors_id_pkey'
  ) then
    alter table public.authorized_editors add constraint authorized_editors_id_pkey primary key (id);
  end if;
end $$;

alter table public.authorized_editors alter column phone drop not null;

create unique index if not exists authorized_editors_email_unique
  on public.authorized_editors (lower(email)) where email is not null;

create or replace function public.is_authorized_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.authorized_editors e
    where e.active = true and (
      (e.email is not null and lower(trim(e.email)) = lower(trim(coalesce(auth.jwt() ->> 'email', ''))))
      or
      (e.phone is not null and regexp_replace(e.phone, '[^0-9]', '', 'g') =
        regexp_replace(coalesce(auth.jwt() ->> 'phone', ''), '[^0-9]', '', 'g'))
    )
  );
$$;

drop policy if exists "Editors can read their own authorization" on public.authorized_editors;
create policy "Editors can read their own authorization" on public.authorized_editors
  for select to authenticated using (
    (email is not null and lower(trim(email)) = lower(trim(coalesce(auth.jwt() ->> 'email', ''))))
    or
    (phone is not null and regexp_replace(phone, '[^0-9]', '', 'g') =
      regexp_replace(coalesce(auth.jwt() ->> 'phone', ''), '[^0-9]', '', 'g'))
  );

-- Add or revoke editors from the Supabase Table Editor:
-- insert into public.authorized_editors (email, display_name) values ('editor@example.com', 'Nome');
-- Set active = false to revoke an editor without deleting the record.
