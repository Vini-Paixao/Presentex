-- ============================================
-- FIX: Corrigir erro de duplicação em lista_membros durante signup
-- ============================================

-- Problema: Durante o cadastro, a função handle_nova_lista() tenta inserir
-- o owner em lista_membros, mas se a transação falhar e for reexecutada,
-- causa violação da constraint única (lista_id, user_id)

-- Solução: Usar ON CONFLICT DO NOTHING para ignorar inserções duplicadas
CREATE OR REPLACE FUNCTION public.handle_nova_lista()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Adicionar criador como owner na tabela lista_membros
  -- Usar ON CONFLICT para evitar erros de duplicação
  INSERT INTO public.lista_membros (lista_id, user_id, papel)
  VALUES (NEW.id, NEW.user_id, 'owner')
  ON CONFLICT (lista_id, user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$;

-- Comentário explicativo
COMMENT ON FUNCTION public.handle_nova_lista() IS 
'Adiciona o criador da lista como owner em lista_membros. Usa ON CONFLICT para evitar erros de duplicação durante transações que falham e são reexecutadas.';
