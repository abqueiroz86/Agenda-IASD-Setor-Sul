create extension if not exists pgcrypto;

create table if not exists public.service_templates (
  id uuid primary key default gen_random_uuid(),
  service_type text not null unique check (service_type in ('saturday', 'sunday', 'wednesday')),
  label text not null,
  title text not null,
  starts_at time,
  ends_at time,
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  active boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  service_date date not null unique,
  service_type text not null check (service_type in ('saturday', 'sunday', 'wednesday', 'other')),
  template_id uuid references public.service_templates(id) on delete set null,
  google_event_id text unique,
  title text not null,
  starts_at time,
  ends_at time,
  location text not null default 'IASD Setor Sul',
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.authorized_editors (
  phone text primary key check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  display_name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.is_authorized_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.authorized_editors e
    where e.active = true
      and regexp_replace(e.phone, '[^0-9]', '', 'g') =
          regexp_replace(coalesce(auth.jwt() ->> 'phone', ''), '[^0-9]', '', 'g')
  );
$$;

grant execute on function public.is_authorized_editor() to anon, authenticated;
alter table public.service_templates enable row level security;
alter table public.services enable row level security;
alter table public.authorized_editors enable row level security;

drop policy if exists "Anyone can read active templates" on public.service_templates;
create policy "Anyone can read active templates" on public.service_templates
  for select to anon, authenticated using (active = true);

drop policy if exists "Anyone can read services" on public.services;
create policy "Anyone can read services" on public.services
  for select to anon, authenticated using (true);

drop policy if exists "Authorized editors can create services" on public.services;
create policy "Authorized editors can create services" on public.services
  for insert to authenticated with check (public.is_authorized_editor());

drop policy if exists "Authorized editors can update services" on public.services;
create policy "Authorized editors can update services" on public.services
  for update to authenticated using (public.is_authorized_editor()) with check (public.is_authorized_editor());

drop policy if exists "Authorized editors can delete services" on public.services;
create policy "Authorized editors can delete services" on public.services
  for delete to authenticated using (public.is_authorized_editor());

drop policy if exists "Authorized editors can update templates" on public.service_templates;
create policy "Authorized editors can update templates" on public.service_templates
  for update to authenticated using (public.is_authorized_editor()) with check (public.is_authorized_editor());

drop policy if exists "Editors can read their own authorization" on public.authorized_editors;
create policy "Editors can read their own authorization" on public.authorized_editors
  for select to authenticated using (
    regexp_replace(phone, '[^0-9]', '', 'g') =
    regexp_replace(coalesce(auth.jwt() ->> 'phone', ''), '[^0-9]', '', 'g')
  );

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists service_templates_touch_updated_at on public.service_templates;
create trigger service_templates_touch_updated_at before update on public.service_templates
for each row execute function public.touch_updated_at();
drop trigger if exists services_touch_updated_at on public.services;
create trigger services_touch_updated_at before update on public.services
for each row execute function public.touch_updated_at();

insert into public.service_templates (service_type, label, title, starts_at, ends_at, items, sort_order)
values
('saturday', 'Sábado', 'Sábado de adoração', '08:50', '11:55', '[
  {"title":"Equipe de louvor","detail":"Marcelo, Álvaro filho e Isa · Instrumentistas: Alex","icon":"♫","kind":"feature"},
  {"time":"08:50","title":"Louvores de prelúdio","detail":"32 — Brilha Jesus\n31 — Jesus, Tu és a minha vida\n41 — Chuva de Bênçãos","icon":"♪"},
  {"title":"Vinheta de abertura E.S.","detail":"Abertura da Escola Sabatina","icon":"▶"},
  {"time":"09:00 – 09:03","title":"Boas-vindas","icon":"✳"},
  {"time":"09:04 – 09:07","title":"Hino inicial (em pé)","detail":"301 — Toma, ó Deus, meu coração","icon":"♫"},
  {"time":"09:08","title":"Oração inicial (joelhos)","icon":"♡"},
  {"time":"09:09 – 09:12","title":"Informativo Mundial das Missões","detail":"Telão","icon":"▤"},
  {"time":"09:15 – 09:20","title":"Introdução da lição","icon":"▤"},
  {"time":"45 min","title":"Recapitulação da lição nas classes","icon":"◷"},
  {"time":"10:00 – 10:03","title":"Agradecimentos","icon":"♡"},
  {"time":"10:05 – 10:10","title":"Mensagem musical","detail":"Marcelo","icon":"♫"},
  {"time":"10:11 – 10:14","title":"Entrada das crianças","icon":"✳"},
  {"time":"10:15 – 10:17","title":"Oração final (em pé)","icon":"♡"},
  {"time":"10:18","title":"Louvores de preparação para o culto","detail":"170 — Oh, que Belo Hino Deus me Deu\n212 — Bendita Segurança","icon":"♫"},
  {"time":"10:32","title":"Início do culto","detail":"Doxologia\nTu és — Ministério de Louvor, com entrada à plataforma\nOração de invocação — Pregador","icon":"✳","kind":"feature"},
  {"time":"10:37","title":"Boas-vindas","icon":"✳"},
  {"title":"Hino inicial","detail":"314 — Se Ele não for o Primeiro","icon":"♫"},
  {"time":"10:42","title":"Oração intercessora","icon":"♡"},
  {"time":"10:45","title":"Provai e Vede e ofertas","icon":"♡"},
  {"time":"10:50","title":"Adoração infantil","detail":"5 minutos · 587 — Chegou a hora de adorar ao Senhor","icon":"✳"},
  {"time":"10:55","title":"Mensagem musical","detail":"Alex","icon":"♫"},
  {"time":"11:00","title":"Pregação","icon":"☼","kind":"feature"},
  {"time":"11:45","title":"Hino final","detail":"132 — Pra quem nada tem","icon":"♫"},
  {"time":"11:50","title":"Oração final","icon":"♡"},
  {"time":"11:55","title":"Encerramento","detail":"Saída da igreja","icon":"✳"}
]'::jsonb, 1),
('sunday', 'Domingo', 'Culto de domingo', '18:45', '20:00', '[
  {"time":"18:45","title":"Momentos de louvor","detail":"Hino 11 — Maior que tudo\nHino 64 — Vaso Novo\nHino 403 — Renova-me","icon":"♫"},
  {"time":"18:55","title":"Hino inicial","detail":"240 — Brilhar por Ti","icon":"♫"},
  {"time":"19:06","title":"Oração de joelhos","icon":"♡"},
  {"time":"19:10","title":"Mensagem musical","detail":"Núbia","icon":"♫"},
  {"time":"19:15","title":"Pregação","detail":"Ronaldo","icon":"☼","kind":"feature"},
  {"time":"19:55","title":"Mensagem musical","detail":"Núbia","icon":"♫"},
  {"time":"20:00","title":"Oração final","icon":"♡"}
]'::jsonb, 2),
('wednesday', 'Quarta', 'Culto de quarta-feira', '19:45', '21:00', '[
  {"time":"19:45","title":"Momentos de louvor","detail":"Hino 11 — Maior que tudo\nHino 64 — Vaso Novo\nHino 403 — Renova-me","icon":"♫"},
  {"time":"20:05","title":"Hino inicial","detail":"240 — Brilhar por Ti","icon":"♫"},
  {"time":"20:10","title":"Oração de invocação","icon":"♡"},
  {"time":"20:12","title":"Pedidos de oração da igreja","icon":"♡"},
  {"time":"20:25","title":"Oração intercessora de joelhos","icon":"♡"},
  {"time":"20:30","title":"Pregação","detail":"Ronaldo","icon":"☼","kind":"feature"},
  {"time":"21:00","title":"Oração final","icon":"♡"}
]'::jsonb, 3)
on conflict (service_type) do nothing;

-- Configure números E.164, por exemplo +5511999999999, apenas no painel SQL do projeto.
-- insert into public.authorized_editors (phone, display_name) values ('+55DDDNÚMERO', 'Nome');
