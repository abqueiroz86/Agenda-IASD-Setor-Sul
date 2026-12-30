import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

function base64Url(value: Uint8Array): string {
  let binary = '';
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function encodeJson(value: unknown): string {
  return base64Url(new TextEncoder().encode(JSON.stringify(value)));
}

async function getGoogleAccessToken(): Promise<string> {
  const credentials = JSON.parse(Deno.env.get('GOOGLE_SERVICE_ACCOUNT_JSON') ?? '{}') as { client_email?: string; private_key?: string; token_uri?: string };
  if (!credentials.client_email || !credentials.private_key) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON não foi configurado.');
  const now = Math.floor(Date.now() / 1000);
  const header = encodeJson({ alg: 'RS256', typ: 'JWT' });
  const claims = encodeJson({ iss: credentials.client_email, scope: 'https://www.googleapis.com/auth/calendar.events', aud: credentials.token_uri ?? 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const unsigned = `${header}.${claims}`;
  const pem = credentials.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned)));
  const assertion = `${unsigned}.${base64Url(signature)}`;
  const response = await fetch(credentials.token_uri ?? 'https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion })
  });
  const result = await response.json() as { access_token?: string; error_description?: string };
  if (!response.ok || !result.access_token) throw new Error(result.error_description ?? 'Google não autorizou a sincronização.');
  return result.access_token;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return Response.json({ error: 'Método não permitido.' }, { status: 405, headers: corsHeaders });

  try {
    const authorization = request.headers.get('Authorization');
    if (!authorization) return Response.json({ error: 'Autenticação necessária.' }, { status: 401, headers: corsHeaders });
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authorization } } });
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData.user) return Response.json({ error: 'Sessão inválida.' }, { status: 401, headers: corsHeaders });
    const { data: isEditor, error: editorError } = await supabase.rpc('is_authorized_editor');
    if (editorError || !isEditor) return Response.json({ error: 'Usuário sem permissão para editar.' }, { status: 403, headers: corsHeaders });

    const { service_date } = await request.json() as { service_date?: string };
    if (!service_date || !/^\d{4}-\d{2}-\d{2}$/.test(service_date)) return Response.json({ error: 'Data do culto inválida.' }, { status: 400, headers: corsHeaders });
    const { data: service, error: queryError } = await supabase.from('services').select('google_event_id, ancient_name').eq('service_date', service_date).single();
    if (queryError || !service) return Response.json({ error: 'Roteiro do Supabase não encontrado.' }, { status: 404, headers: corsHeaders });
    if (!service.google_event_id) return Response.json({ error: 'Roteiro sem evento vinculado ao Google Agenda.' }, { status: 400, headers: corsHeaders });

    const calendarId = Deno.env.get('GOOGLE_CALENDAR_ID');
    if (!calendarId) throw new Error('GOOGLE_CALENDAR_ID não foi configurado.');
    const token = await getGoogleAccessToken();
    const eventUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(service.google_event_id)}`;
    const currentResponse = await fetch(eventUrl, { headers: { Authorization: `Bearer ${token}` } });
    const current = await currentResponse.json() as { description?: string };
    if (!currentResponse.ok) throw new Error('Google não encontrou o evento ou a conta de serviço não tem acesso de edição.');
    const marker = /^Anci\u00e3o respons\u00e1vel:.*$/m;
    const existingDescription = current.description?.replace(marker, '').trim() ?? '';
    const elderName = service.ancient_name?.trim();
    const line = elderName ? `Anci\u00e3o respons\u00e1vel: ${elderName}` : '';
    const description = [existingDescription, line].filter(Boolean).join('\n\n');
    const updateResponse = await fetch(`${eventUrl}?sendUpdates=none`, {
      method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ description })
    });
    if (!updateResponse.ok) throw new Error('Não foi possível atualizar a descrição do evento no Google Agenda.');
    return Response.json({ synced: true }, { headers: corsHeaders });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Erro ao sincronizar com o Google Agenda.' }, { status: 500, headers: corsHeaders });
  }
});
