-- Dropar a foreign key incorreta que aponta para auth.users
ALTER TABLE public.lista_membros 
DROP CONSTRAINT IF EXISTS lista_membros_user_id_fkey;

-- Criar a foreign key correta apontando para profiles
ALTER TABLE public.lista_membros
ADD CONSTRAINT lista_membros_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES public.profiles(id) 
ON DELETE CASCADE;