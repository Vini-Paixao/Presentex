-- Adicionar foreign key constraint entre presentes e listas
ALTER TABLE public.presentes
ADD CONSTRAINT presentes_lista_id_fkey
FOREIGN KEY (lista_id)
REFERENCES public.listas(id)
ON DELETE CASCADE;