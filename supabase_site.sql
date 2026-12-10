-- whiteprints.pt — base de dados do site (correr no SQL Editor do Supabase da app)
--
-- O site vive num «compartimento» próprio da base de dados: o esquema «site».
-- Assim, quando correm o supabase_setup.sql da APP (que retira todas as permissões
-- públicas do esquema «public»), o site já NÃO é afetado.
--
-- Este ficheiro é seguro de repetir: não apaga textos, trabalhos nem pedidos.
-- Na primeira vez, MUDA as tabelas antigas do site (public.site_*) para o esquema «site»,
-- com todos os dados lá dentro.
--
-- ⚠ Passo obrigatório uma vez no painel do Supabase:
--   Integrations → Data API → Settings → «Exposed schemas» → acrescentar  site  → Save.
--   (em versões antigas do painel: Project Settings → API → «Exposed schemas»)
--
-- Quem pode alterar: só utilizadores com sessão iniciada (as contas do André e da Marina;
-- o registo de novas contas está desligado no Supabase).

create schema if not exists site;
grant usage on schema site to anon, authenticated;

-- 1) Mudar as tabelas antigas (se existirem) para o esquema «site», com os dados
do $$
declare t text;
begin
  foreach t in array array['site_textos','site_trabalhos','site_pedidos'] loop
    if to_regclass('public.' || t) is not null and to_regclass('site.' || t) is null then
      execute format('alter table public.%I set schema site', t);
    end if;
  end loop;
end $$;

-- 2) Tabelas (só são criadas se ainda não existirem)
create table if not exists site.site_textos (
  chave text primary key,
  valor text not null default '',
  atualizado_em timestamptz not null default now()
);

create table if not exists site.site_trabalhos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null default '',
  categoria text not null default '',
  imagem text,                      -- caminho no Storage (bucket «site»)
  ordem integer not null default 0,
  visivel boolean not null default true,
  criado_em timestamptz not null default now()
);

create table if not exists site.site_pedidos (     -- pedidos antigos do formulário grande (só consulta)
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  detalhes text not null check (char_length(detalhes) between 1 and 4000),
  email text not null check (char_length(email) between 3 and 200),
  telefone text not null check (char_length(telefone) between 6 and 40),
  prazo date,
  whatsapp boolean not null default false,
  precisa_design boolean not null default false,
  visto boolean not null default false
);

alter table site.site_textos enable row level security;
alter table site.site_trabalhos enable row level security;
alter table site.site_pedidos enable row level security;

-- 3) Regras: o público só LÊ textos e trabalhos visíveis; só vocês alteram
drop policy if exists "site_textos ler" on site.site_textos;
create policy "site_textos ler" on site.site_textos for select using (true);
drop policy if exists "site_textos editar" on site.site_textos;
create policy "site_textos editar" on site.site_textos for all to authenticated using (true) with check (true);

drop policy if exists "site_trabalhos ler" on site.site_trabalhos;
create policy "site_trabalhos ler" on site.site_trabalhos for select using (visivel or auth.role() = 'authenticated');
drop policy if exists "site_trabalhos editar" on site.site_trabalhos;
create policy "site_trabalhos editar" on site.site_trabalhos for all to authenticated using (true) with check (true);

drop policy if exists "site_pedidos enviar" on site.site_pedidos;
drop policy if exists "site_pedidos gerir" on site.site_pedidos;
create policy "site_pedidos gerir" on site.site_pedidos for all to authenticated using (true) with check (true);

-- 4) Permissões (no esquema «site»: o SQL da app não mexe aqui)
grant select on site.site_textos, site.site_trabalhos to anon;
revoke insert on site.site_pedidos from anon;
grant all on site.site_textos, site.site_trabalhos, site.site_pedidos to authenticated;

-- 5) Imagens: bucket público «site» (fotos dos trabalhos e imagem de partilha)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site', 'site', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true;

drop policy if exists "site imagens ler" on storage.objects;
create policy "site imagens ler" on storage.objects for select using (bucket_id = 'site');
drop policy if exists "site imagens enviar" on storage.objects;
create policy "site imagens enviar" on storage.objects for insert to authenticated with check (bucket_id = 'site');
drop policy if exists "site imagens alterar" on storage.objects;
create policy "site imagens alterar" on storage.objects for update to authenticated using (bucket_id = 'site');
drop policy if exists "site imagens apagar" on storage.objects;
create policy "site imagens apagar" on storage.objects for delete to authenticated using (bucket_id = 'site');

-- 6) «Receber formulário» no site → igual a carregar em «Novo pedido» na app:
--    cria (ou encontra) o cliente pelo email, cria o trabalho «Pedido recebido» com link,
--    e envia automaticamente ao cliente o email com o link pedido.html para preencher.
--    Se a mesma pessoa pedir outra vez nas 24 h seguintes e ainda não preencheu, reenvia o mesmo link.
--    A função fica no esquema «site» mas trabalha com as tabelas da app (clientes, trabalhos…).
DROP FUNCTION IF EXISTS public.wp_site_submit(text, jsonb);
DROP FUNCTION IF EXISTS public.wp_site_request(text, text, text);
CREATE OR REPLACE FUNCTION site.wp_site_request(p_name text, p_email text, p_website text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_name text := left(btrim(coalesce(p_name, '')), 200);
    v_email text := lower(btrim(coalesce(p_email, '')));
    v_client bigint; v_id bigint; v_ref text; v_token text; v_app text; v_link text; v_ok boolean;
    v_origem constant text := 'Pedido feito no site whiteprints.pt.';
BEGIN
    IF coalesce(p_website, '') <> '' THEN RAISE EXCEPTION 'Pedido inválido.'; END IF;
    IF v_name = '' THEN RAISE EXCEPTION 'Indique o seu nome.'; END IF;
    IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'Indique um email válido.'; END IF;
    IF (SELECT count(*) FROM jobs WHERE notes = v_origem AND created_at > now() - interval '10 minutes') >= 10 THEN
        RAISE EXCEPTION 'Recebemos muitos pedidos neste momento. Tente daqui a alguns minutos ou escreva para info@whiteprints.pt.';
    END IF;

    SELECT value INTO v_app FROM app_settings WHERE key = 'app_url';
    v_app := rtrim(coalesce(nullif(btrim(v_app), ''), 'https://app.whiteprints.pt'), '/');
    v_ok := EXISTS (SELECT 1 FROM app_settings WHERE key = 'email_fn_url') AND EXISTS (SELECT 1 FROM app_settings WHERE key = 'email_secret');

    -- cliente: pelo email (cliente ou contacto); senão cria um novo
    SELECT id INTO v_client FROM clients WHERE lower(btrim(email)) = v_email ORDER BY id LIMIT 1;
    IF v_client IS NULL THEN SELECT client_id INTO v_client FROM contacts WHERE lower(btrim(email)) = v_email ORDER BY id LIMIT 1; END IF;
    IF v_client IS NULL THEN
        INSERT INTO clients (name, email, source, status) VALUES (v_name, v_email, 'formulario', 'lead') RETURNING id INTO v_client;
    END IF;

    -- já pediu há pouco e ainda não preencheu? reenvia o mesmo link
    SELECT id, reference, public_token INTO v_id, v_ref, v_token FROM jobs
     WHERE client_id = v_client AND status = 'Pedido recebido' AND request_at IS NULL AND notes = v_origem
       AND created_at > now() - interval '24 hours' AND public_token IS NOT NULL
     ORDER BY created_at DESC LIMIT 1;
    IF v_id IS NULL THEN
        v_token := wp_new_token();
        INSERT INTO jobs (reference, client_id, category, status, public_token, notes)
        VALUES (wp_next_job_number(), v_client, 'outro', 'Pedido recebido', v_token, v_origem)
        RETURNING id, reference INTO v_id, v_ref;
        PERFORM wp_notify('pedido_site', v_id, 'Novo contacto do site · #' || v_ref || ' ' || v_name,
            v_name || ' · ' || v_email || E'\n' ||
            CASE WHEN v_ok THEN 'O link do pedido foi enviado automaticamente por email.'
                 ELSE 'ATENÇÃO: o email automático não está configurado — envie o link a partir do trabalho.' END);
    END IF;

    v_link := v_app || '/pedido.html?t=' || v_token;
    PERFORM wp_email_client(v_email, 'O seu pedido — whiteprints',
        'Olá ' || v_name || E',\n\nObrigado pelo seu contacto. Para prepararmos o seu orçamento, pedimos que preencha este pedido (demora cerca de 2 minutos):\n' ||
        v_link || E'\n\nObrigado,\nA equipa whiteprints');
    RETURN jsonb_build_object('ok', true, 'reference', v_ref, 'email_enviado', v_ok);
END $$;

REVOKE ALL ON FUNCTION site.wp_site_request(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION site.wp_site_request(text, text, text) TO anon, authenticated;

-- 7) Avisar a API das mudanças
notify pgrst, 'reload schema';
