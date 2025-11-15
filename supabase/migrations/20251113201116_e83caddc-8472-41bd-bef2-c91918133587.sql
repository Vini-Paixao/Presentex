-- Adicionar campo telefone na tabela profiles
ALTER TABLE public.profiles 
ADD COLUMN telefone text;

-- Criar índice para melhor performance
CREATE INDEX idx_profiles_telefone ON public.profiles(telefone);

-- Comentário para documentação
COMMENT ON COLUMN public.profiles.telefone IS 
'Número de telefone do usuário no formato brasileiro sem DDI (ex: 31999999999)';