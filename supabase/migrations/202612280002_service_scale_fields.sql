alter table public.services
  add column if not exists description text,
  add column if not exists preacher_name text;

comment on column public.services.description is 'Descrição curta do culto exibida na escala mensal.';
comment on column public.services.preacher_name is 'Pregador responsável pelo culto.';
