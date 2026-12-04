-- Migração: agendamento de posts no Instagram (publicados pelo cron /api/instagram/publicar)
create table if not exists public.instagram_agendamentos (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamp with time zone default now() not null,
  cliente text not null,
  ig_user_id text not null,
  titulo text,
  imagem_url text not null,
  storage_path text,
  legenda text not null default '',
  publicar_em timestamp with time zone not null,
  status text not null default 'agendado',
  media_id text,
  permalink text,
  publicado_em timestamp with time zone,
  erro text,
  constraint instagram_agendamentos_status_check check (status in ('agendado', 'publicando', 'publicado', 'erro', 'cancelado'))
);
create index if not exists instagram_agendamentos_fila_idx on public.instagram_agendamentos(status, publicar_em);
alter table public.instagram_agendamentos enable row level security;
drop policy if exists "Dono acessa direto" on public.instagram_agendamentos;
create policy "Dono acessa direto" on public.instagram_agendamentos for all to authenticated
  using (public.eh_dono()) with check (public.eh_dono());
