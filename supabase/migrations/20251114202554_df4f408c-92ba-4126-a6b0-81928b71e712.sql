-- Criar trigger para adicionar criador como owner automaticamente
CREATE TRIGGER trigger_nova_lista
  AFTER INSERT ON public.listas
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_nova_lista();