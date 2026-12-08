-- whiteprints.pt — tabelas do site (correr no SQL Editor do Supabase da app)
-- Seguro de repetir: não apaga nada.
-- Quem pode alterar: só utilizadores com sessão iniciada (as contas do André e da Marina;
-- o registo de novas contas está desligado no Supabase).

-- 1) Textos do site (cada linha é um texto: chave → valor)
create table if not exists public.site_textos (
  chave text primary key,
  valor text not null default '',
  atualizado_em timestamptz not null default now()
);

-- 2) Trabalhos da faixa «02 Trabalhos»
create table if not exists public.site_trabalhos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null default '',
  categoria text not null default '',
  imagem text,                      -- caminho no Storage (bucket «site»)
  ordem integer not null default 0,
  visivel boolean not null default true,
  criado_em timestamptz not null default now()
);

-- 3) Pedidos de orçamento enviados pelo formulário do site
create table if not exists public.site_pedidos (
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

alter table public.site_textos enable row level security;
alter table public.site_trabalhos enable row level security;
alter table public.site_pedidos enable row level security;

-- Leitura pública dos textos e dos trabalhos visíveis
drop policy if exists "site_textos ler" on public.site_textos;
create policy "site_textos ler" on public.site_textos for select using (true);
drop policy if exists "site_textos editar" on public.site_textos;
create policy "site_textos editar" on public.site_textos for all to authenticated using (true) with check (true);

drop policy if exists "site_trabalhos ler" on public.site_trabalhos;
create policy "site_trabalhos ler" on public.site_trabalhos for select using (visivel or auth.role() = 'authenticated');
drop policy if exists "site_trabalhos editar" on public.site_trabalhos;
create policy "site_trabalhos editar" on public.site_trabalhos for all to authenticated using (true) with check (true);

-- Pedidos: qualquer visitante pode ENVIAR; só vocês podem ver, marcar e apagar
drop policy if exists "site_pedidos enviar" on public.site_pedidos;
create policy "site_pedidos enviar" on public.site_pedidos for insert to anon, authenticated with check (visto = false);
drop policy if exists "site_pedidos gerir" on public.site_pedidos;
create policy "site_pedidos gerir" on public.site_pedidos for all to authenticated using (true) with check (true);

grant select on public.site_textos, public.site_trabalhos to anon;
grant insert on public.site_pedidos to anon;
grant all on public.site_textos, public.site_trabalhos, public.site_pedidos to authenticated;

-- 4) Imagens: bucket público «site» (fotos dos trabalhos e imagem de partilha)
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
