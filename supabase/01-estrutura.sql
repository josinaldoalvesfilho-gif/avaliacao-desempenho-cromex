-- Rode no SQL Editor do Supabase.
-- Só quem está em "participantes" lê e grava o preenchimento.

create table public.participantes (
  email text primary key check (email = lower(email))
);
alter table public.participantes enable row level security;
revoke all on public.participantes from anon, authenticated;

create table public.estado_prototipo (
  id text primary key check (id = 'compartilhado'),
  dados jsonb not null check (octet_length(dados::text) < 1000000),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid()
);
alter table public.estado_prototipo enable row level security;
revoke all on public.estado_prototipo from anon, authenticated;
grant select, insert, update on public.estado_prototipo to authenticated;

create function public.participa() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.participantes
    where email = lower(auth.jwt() ->> 'email')
  );
$$;
revoke all on function public.participa() from public, anon;
grant execute on function public.participa() to authenticated;

create policy "participante lê" on public.estado_prototipo
  for select to authenticated using ((select public.participa()));
create policy "participante cria" on public.estado_prototipo
  for insert to authenticated with check ((select public.participa()));
create policy "participante altera" on public.estado_prototipo
  for update to authenticated
  using ((select public.participa())) with check ((select public.participa()));

create function public.marca_alteracao() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := auth.uid();
  return new;
end;
$$;
create trigger marca_alteracao before insert or update on public.estado_prototipo
  for each row execute function public.marca_alteracao();

-- Depois, inclua quem pode entrar, em minúsculas:
-- insert into public.participantes (email) values ('pessoa@exemplo.com');
