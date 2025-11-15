-- Adicionar coluna user_id para vincular listas aos usuários
ALTER TABLE public.listas 
ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Criar índice para melhorar performance de consultas
CREATE INDEX idx_listas_user_id ON public.listas(user_id);

-- Atualizar a lista existente para o primeiro usuário
UPDATE public.listas 
SET user_id = (SELECT id FROM auth.users ORDER BY created_at ASC LIMIT 1)
WHERE url_secreta = 'nossa-lista-especial';

-- Remover políticas antigas
DROP POLICY IF EXISTS "Anyone can view listas" ON public.listas;
DROP POLICY IF EXISTS "Anyone can insert listas" ON public.listas;

-- Política: Usuários podem ver apenas suas próprias listas
CREATE POLICY "Usuários podem ver suas próprias listas"
ON public.listas
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Política: Usuários podem criar suas próprias listas
CREATE POLICY "Usuários podem criar suas próprias listas"
ON public.listas
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Política: Usuários podem atualizar suas próprias listas
CREATE POLICY "Usuários podem atualizar suas próprias listas"
ON public.listas
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Política: Usuários podem deletar suas próprias listas
CREATE POLICY "Usuários podem deletar suas próprias listas"
ON public.listas
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Função para criar lista padrão
CREATE OR REPLACE FUNCTION public.handle_new_user_lista()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Criar lista padrão "Minha Lista de Presentes"
  INSERT INTO public.listas (user_id, titulo, url_secreta)
  VALUES (
    NEW.id,
    'Minha Lista de Presentes',
    concat('lista-', substr(md5(random()::text), 1, 10))
  );
  RETURN NEW;
END;
$$;

-- Trigger que executa após criação do perfil
CREATE TRIGGER on_user_profile_created_create_default_lista
AFTER INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user_lista();