update public.service_templates
set starts_at = '18:45',
    ends_at = '20:00',
    items = $items$[
      {"time":"18:45","title":"Momentos de louvor","detail":"Hino\nHino\nHino","icon":"\u266b"},
      {"time":"18:55","title":"Hino inicial","icon":"\u266b"},
      {"time":"19:05","title":"Ora\u00e7\u00e3o (joelhos)","icon":"\u2661"},
      {"time":"19:10","title":"Mensagem musical","icon":"\u266b"},
      {"time":"19:15","title":"Prega\u00e7\u00e3o","icon":"\u2600","kind":"feature"},
      {"time":"19:55","title":"Mensagem musical","icon":"\u266b"},
      {"time":"20:00","title":"Ora\u00e7\u00e3o final (Pregador)","icon":"\u2661"}
    ]$items$::jsonb,
    updated_at = now()
where service_type = 'sunday';