-- Migração 1: Criar tabela de perfis
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  avatar_url text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Habilitar RLS
alter table public.profiles enable row level security;

-- Políticas RLS: qualquer pessoa autenticada pode ver perfis
create policy "Perfis são visíveis para usuários autenticados"
  on public.profiles for select
  to authenticated
  using (true);

-- Usuários podem inserir apenas seu próprio perfil
create policy "Usuários podem inserir seu próprio perfil"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

-- Usuários podem atualizar apenas seu próprio perfil
create policy "Usuários podem atualizar seu próprio perfil"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Trigger para atualizar updated_at
create trigger update_profiles_updated_at
  before update on public.profiles
  for each row
  execute function update_updated_at_column();

-- Migração 2: Função para criar perfil automaticamente
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, nome, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nome', 'Usuário'),
    coalesce(new.raw_user_meta_data->>'avatar_url', null)
  );
  return new;
end;
$$;

-- Trigger para executar a função ao criar usuário
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Migração 3: Adicionar coluna criado_por em presentes
alter table public.presentes
  add column criado_por uuid references public.profiles(id) on delete set null;

-- Atualizar RLS da tabela presentes
drop policy if exists "Anyone can insert presentes" on public.presentes;
drop policy if exists "Anyone can update presentes" on public.presentes;
drop policy if exists "Anyone can delete presentes" on public.presentes;
drop policy if exists "Anyone can view presentes" on public.presentes;

-- Usuários autenticados podem ver presentes
create policy "Usuários autenticados podem ver presentes"
  on public.presentes for select
  to authenticated
  using (true);

-- Usuários autenticados podem inserir presentes
create policy "Usuários autenticados podem inserir presentes"
  on public.presentes for insert
  to authenticated
  with check (auth.uid() = criado_por);

-- Usuários podem atualizar presentes
create policy "Usuários podem atualizar presentes"
  on public.presentes for update
  to authenticated
  using (true);

-- Usuários podem deletar apenas presentes que criaram
create policy "Usuários podem deletar seus próprios presentes"
  on public.presentes for delete
  to authenticated
  using (auth.uid() = criado_por);

-- Migração 4: Criar bucket de storage para avatares
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Política: qualquer pessoa autenticada pode fazer upload
create policy "Usuários autenticados podem fazer upload de avatares"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'avatars' and
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Política: avatares são publicamente visíveis
create policy "Avatares são publicamente visíveis"
on storage.objects for select
to public
using (bucket_id = 'avatars');

-- Política: usuários podem atualizar seus próprios avatares
create policy "Usuários podem atualizar seus próprios avatares"
on storage.objects for update
to authenticated
using (
  bucket_id = 'avatars' and
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Política: usuários podem deletar seus próprios avatares
create policy "Usuários podem deletar seus próprios avatares"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'avatars' and
  auth.uid()::text = (storage.foldername(name))[1]
);