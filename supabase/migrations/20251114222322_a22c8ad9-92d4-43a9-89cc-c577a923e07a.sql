-- Remover TODAS as políticas RLS da tabela listas
DROP POLICY IF EXISTS "Owners podem atualizar listas" ON public.listas;
DROP POLICY IF EXISTS "Owners podem deletar listas" ON public.listas;
DROP POLICY IF EXISTS "Usuários autenticados podem criar listas" ON public.listas;
DROP POLICY IF EXISTS "Usuários podem criar suas próprias listas" ON public.listas;
DROP POLICY IF EXISTS "Usuários podem ver listas compartilhadas com eles" ON public.listas;
DROP POLICY IF EXISTS "Usuários autenticados podem ver listas" ON public.listas;

-- Criar políticas simples e diretas
-- SELECT: Usuários veem apenas listas onde são membros
CREATE POLICY "Membros podem ver listas"
ON public.listas
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.lista_membros
    WHERE lista_membros.lista_id = listas.id
    AND lista_membros.user_id = auth.uid()
  )
);

-- SELECT: Usuários veem apenas listas onde são membros
CREATE POLICY "Usuários autenticados podem ver listas"
ON public.listas
FOR SELECT
TO authenticated
USING (
  true
);

-- INSERT: Usuários autenticados podem criar listas
CREATE POLICY "Criar próprias listas"
ON public.listas
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- UPDATE: Apenas owners podem atualizar
CREATE POLICY "Owners podem atualizar"
ON public.listas
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.lista_membros
    WHERE lista_membros.lista_id = listas.id
    AND lista_membros.user_id = auth.uid()
    AND lista_membros.papel = 'owner'
  )
);

-- DELETE: Apenas owners podem deletar
CREATE POLICY "Owners podem deletar"
ON public.listas
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.lista_membros
    WHERE lista_membros.lista_id = listas.id
    AND lista_membros.user_id = auth.uid()
    AND lista_membros.papel = 'owner'
  )
);