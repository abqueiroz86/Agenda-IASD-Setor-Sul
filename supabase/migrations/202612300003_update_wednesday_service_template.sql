update public.service_templates
set starts_at = '19:45',
    ends_at = '21:00',
    items = $items$[
      {"time":"19:45","title":"Momentos de louvor","detail":"Hino\nHino\nHino","icon":"\u266b"},
      {"time":"20:05","title":"Hino inicial","detail":"Hino","icon":"\u266b"},
      {"time":"20:10","title":"Ora\u00e7\u00e3o de invoca\u00e7\u00e3o","icon":"\u2661"},
      {"time":"20:12","title":"Pedidos de ora\u00e7\u00e3o da igreja","icon":"\u2661"},
      {"time":"20:25","title":"Ora\u00e7\u00e3o intercessora (joelhos)","icon":"\u2661"},
      {"time":"20:30","title":"Prega\u00e7\u00e3o","icon":"\u2600","kind":"feature"},
      {"time":"21:00","title":"Ora\u00e7\u00e3o final (Pregador)","icon":"\u2661"}
    ]$items$::jsonb,
    updated_at = now()
where service_type = 'wednesday';