-- Primeiro, remover listas órfãs (sem user_id)
-- Isso é necessário porque não podemos garantir qual usuário deveria ser o dono
DELETE FROM public.listas WHERE user_id IS NULL;

-- Tornar user_id obrigatório na tabela listas
ALTER TABLE public.listas
ALTER COLUMN user_id SET NOT NULL;