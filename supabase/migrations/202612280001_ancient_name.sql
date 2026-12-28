alter table public.services
  add column if not exists ancient_name text;

comment on column public.services.ancient_name is
  'Ancião responsável pelo culto. O app lê este campo do Supabase; Google Calendar contém apenas uma cópia de fallback.';
