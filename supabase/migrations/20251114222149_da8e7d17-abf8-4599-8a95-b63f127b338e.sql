-- Remover política atual de INSERT em listas
DROP POLICY IF EXISTS "Usuários podem criar suas próprias listas" ON public.listas;

-- Criar nova política de INSERT mais permissiva para usuários autenticados
CREATE POLICY "Usuários autenticados podem criar listas"
ON public.listas
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);