-- Atualiza apenas os itens dos cultos padrão já salvos.
-- Mantém data, ancião, pregador, descrição e vínculo com o Google Agenda.
begin;

update public.services as s
set items = t.items,
    template_id = t.id,
    updated_at = now()
from public.service_templates as t
where t.service_type = s.service_type
  and s.service_type in ('saturday', 'sunday', 'wednesday');

commit;