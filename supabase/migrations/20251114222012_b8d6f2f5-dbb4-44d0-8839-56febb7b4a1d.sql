-- Remover política restritiva atual de INSERT em lista_membros
DROP POLICY IF EXISTS "Owners podem adicionar membros" ON public.lista_membros;

-- Criar política que permite ao criador da lista adicionar membros
CREATE POLICY "Criador da lista pode adicionar membros"
ON public.lista_membros
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.listas
    WHERE listas.id = lista_membros.lista_id
    AND listas.user_id = auth.uid()
  )
);

-- Criar política que permite owners existentes adicionar membros
CREATE POLICY "Owners existentes podem adicionar membros"
ON public.lista_membros
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.lista_membros lm
    WHERE lm.lista_id = lista_membros.lista_id
    AND lm.user_id = auth.uid()
    AND lm.papel = 'owner'
  )
);