-- ============================================
-- FASE 1: SISTEMA DE COMPARTILHAMENTO DE LISTAS
-- ============================================

-- 1.1 Criar ENUM para papéis na lista
CREATE TYPE public.papel_lista AS ENUM ('owner', 'editor');

-- 1.2 Criar tabela de membros das listas
CREATE TABLE public.lista_membros (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lista_id UUID NOT NULL REFERENCES public.listas(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  papel public.papel_lista NOT NULL DEFAULT 'editor',
  adicionado_em TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(lista_id, user_id)
);

-- 1.3 Habilitar RLS na tabela lista_membros
ALTER TABLE public.lista_membros ENABLE ROW LEVEL SECURITY;

-- 1.4 Migrar owners existentes para lista_membros
INSERT INTO public.lista_membros (lista_id, user_id, papel)
SELECT id, user_id, 'owner'::papel_lista
FROM public.listas
WHERE user_id IS NOT NULL;

-- 1.5 Criar função helper para verificar acesso (SECURITY DEFINER para evitar recursão RLS)
CREATE OR REPLACE FUNCTION public.user_tem_acesso_lista(_user_id UUID, _lista_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.lista_membros
    WHERE lista_id = _lista_id
      AND user_id = _user_id
  );
$$;

-- 1.6 ATUALIZAR RLS POLICIES PARA LISTAS (usar a função helper)
DROP POLICY IF EXISTS "Usuários podem ver suas próprias listas" ON public.listas;
DROP POLICY IF EXISTS "Usuários podem criar suas próprias listas" ON public.listas;
DROP POLICY IF EXISTS "Usuários podem atualizar suas próprias listas" ON public.listas;
DROP POLICY IF EXISTS "Usuários podem deletar suas próprias listas" ON public.listas;

CREATE POLICY "Usuários podem ver listas compartilhadas com eles"
ON public.listas
FOR SELECT
TO authenticated
USING (public.user_tem_acesso_lista(auth.uid(), id));

CREATE POLICY "Usuários podem criar suas próprias listas"
ON public.listas
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owners podem atualizar listas"
ON public.listas
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.lista_membros
    WHERE lista_id = listas.id
      AND user_id = auth.uid()
      AND papel = 'owner'
  )
);

CREATE POLICY "Owners podem deletar listas"
ON public.listas
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.lista_membros
    WHERE lista_id = listas.id
      AND user_id = auth.uid()
      AND papel = 'owner'
  )
);

-- 1.7 ATUALIZAR RLS POLICIES PARA PRESENTES (membros podem ver/editar)
DROP POLICY IF EXISTS "Usuários autenticados podem ver presentes" ON public.presentes;
DROP POLICY IF EXISTS "Usuários autenticados podem inserir presentes" ON public.presentes;
DROP POLICY IF EXISTS "Usuários podem atualizar presentes" ON public.presentes;
DROP POLICY IF EXISTS "Usuários podem deletar seus próprios presentes" ON public.presentes;

CREATE POLICY "Membros da lista podem ver presentes"
ON public.presentes
FOR SELECT
TO authenticated
USING (public.user_tem_acesso_lista(auth.uid(), lista_id));

CREATE POLICY "Membros da lista podem inserir presentes"
ON public.presentes
FOR INSERT
TO authenticated
WITH CHECK (
  public.user_tem_acesso_lista(auth.uid(), lista_id)
  AND auth.uid() = criado_por
);

CREATE POLICY "Membros da lista podem atualizar presentes"
ON public.presentes
FOR UPDATE
TO authenticated
USING (public.user_tem_acesso_lista(auth.uid(), lista_id));

CREATE POLICY "Criadores podem deletar seus próprios presentes"
ON public.presentes
FOR DELETE
TO authenticated
USING (auth.uid() = criado_por);

-- 1.8 RLS POLICIES PARA LISTA_MEMBROS
CREATE POLICY "Membros podem ver outros membros da mesma lista"
ON public.lista_membros
FOR SELECT
TO authenticated
USING (public.user_tem_acesso_lista(auth.uid(), lista_id));

CREATE POLICY "Owners podem adicionar membros"
ON public.lista_membros
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.lista_membros
    WHERE lista_id = lista_membros.lista_id
      AND user_id = auth.uid()
      AND papel = 'owner'
  )
);

CREATE POLICY "Owners podem remover membros"
ON public.lista_membros
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.lista_membros lm
    WHERE lm.lista_id = lista_membros.lista_id
      AND lm.user_id = auth.uid()
      AND lm.papel = 'owner'
  )
);

-- 1.9 Atualizar trigger para adicionar owner automaticamente ao criar lista
CREATE OR REPLACE FUNCTION public.handle_nova_lista()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Adicionar criador como owner na tabela lista_membros
  INSERT INTO public.lista_membros (lista_id, user_id, papel)
  VALUES (NEW.id, NEW.user_id, 'owner');
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_lista_created ON public.listas;
CREATE TRIGGER on_lista_created
  AFTER INSERT ON public.listas
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_nova_lista();

-- 1.10 Adicionar coluna email ao profiles para facilitar convites
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;

-- 1.11 Atualizar função handle_new_user para incluir email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, avatar_url, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', 'Usuário'),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NULL),
    NEW.email
  );
  RETURN NEW;
END;
$$;

-- 1.12 Atualizar emails dos profiles existentes
UPDATE public.profiles
SET email = auth.users.email
FROM auth.users
WHERE profiles.id = auth.users.id
  AND profiles.email IS NULL;