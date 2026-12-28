# Agenda IASD Setor Sul

PWA Angular para consultar a programação dos cultos, ver a escala mensal e editar roteiros por data. A Google Agenda identifica os eventos; o Supabase guarda os modelos padrão e as versões editadas.

## Requisitos

- Node.js e npm
- Projeto Supabase com Data API e Row Level Security habilitados
- Projeto Google Cloud com a Google Calendar API ativada
- Uma agenda Google com permissão de leitura pública para a consulta feita pelo app

## Instalação local

```powershell
npm.cmd install
npm.cmd start
```

Abra `http://localhost:4200`.

Para testar em um celular na mesma rede Wi-Fi do computador:

```powershell
npm.cmd run start:lan
```

Descubra o IPv4 do computador com `ipconfig` e abra `http://IP-DO-PC:4200` no celular. O IP local pode mudar ao reconectar à rede.

## Configuração do Google Agenda

Em `src/environments/environment.ts`, configure:

```ts
export const environment = {
  supabaseUrl: 'https://SEU_PROJECT_REF.supabase.co',
  supabaseAnonKey: 'SUA_CHAVE_PUBLICAVEL_SUPABASE',
  googleCalendarId: 'ID_DA_AGENDA',
  googleCalendarApiKey: 'SUA_CHAVE_DE_API_GOOGLE'
};
```

Ative a Google Calendar API no Google Cloud. Restrinja a chave à Google Calendar API e aos referenciadores HTTP usados pelo app, por exemplo `http://localhost:4200/*` e `http://IP-DO-PC:4200/*`. Ao publicar, inclua também o domínio HTTPS de produção.

A agenda precisa permitir leitura pública de eventos para ser consultada usando a chave de API. A visão mensal mostra todos os eventos da agenda; a visão do roteiro seleciona eventos relacionados a culto, adoração ou Escola Sabatina.

## Configuração do Supabase

Execute as migrações em `supabase/migrations` pelo SQL Editor ou usando a Supabase CLI, em ordem de nome:

1. `202612260001_initial_program_schema.sql`
2. `202612270001_email_editor_auth.sql`
3. `202612280001_ancient_name.sql`
4. `202612280002_service_scale_fields.sql`

Cadastre editores em `public.authorized_editors` pelo Table Editor ou SQL:

```sql
insert into public.authorized_editors (email, display_name)
values ('editor@example.com', 'Nome do editor');
```

Deixe `active` como `true`. Para revogar acesso, altere `active` para `false`. As políticas RLS autorizam alterações com base no e-mail autenticado.

O login usa um link mágico por e-mail. O SMTP padrão do Supabase é limitado e serve para testes; configure SMTP próprio para enviar links a todos os editores. Em **Authentication → URL Configuration → Redirect URLs**, adicione o endereço local usado no teste e o endereço de produção.

## Sincronização do ancião com o Google Agenda

O nome canônico é salvo no campo `services.ancient_name` do Supabase e é sempre lido dali pelo app. A Edge Function `supabase/functions/sync-calendar-elder` copia esse nome para a descrição do evento como fallback.

Para ativar essa cópia:

1. Crie uma conta de serviço no Google Cloud e compartilhe a agenda com o e-mail dela, dando permissão para alterar eventos.
2. Implante a função `sync-calendar-elder` no projeto Supabase.
3. Cadastre `GOOGLE_CALENDAR_ID` e `GOOGLE_SERVICE_ACCOUNT_JSON` como secrets da função no Supabase.

O JSON da conta de serviço é secreto. Nunca o coloque em `src/environments`, no bundle Angular ou no Git. A chave de API do Google Calendar e a chave publicável do Supabase são usadas no navegador; mantenha a chave Google limitada por API e referenciador. Nunca use a chave `service_role` no frontend.

## Dados e comportamento

- `service_templates`: modelos padrão de sábado, domingo e quarta.
- `services`: roteiro, descrição, data, `ancient_name`, pregador e referência ao evento Google para cada culto editado.
- `authorized_editors`: e-mails autorizados a editar.
- A escala mensal alinha os dias aos eventos da Google Agenda e combina cada evento com os dados do Supabase pela data.
- O roteiro editado é salvo no Supabase. A descrição do Google Agenda recebe apenas a cópia de fallback do ancião responsável.
- A PWA usa o service worker configurado pelo Angular para os arquivos da aplicação.

## Build

```powershell
npm.cmd run build
```

## Estrutura principal

```text
src/app/                     Interface, repositório Supabase e Google Calendar
src/environments/            URLs e chaves públicas do cliente
public/                      Manifesto e recursos da PWA
supabase/migrations/         Esquema, dados padrão e políticas RLS
supabase/functions/          Sincronização segura com o Google Calendar
```
