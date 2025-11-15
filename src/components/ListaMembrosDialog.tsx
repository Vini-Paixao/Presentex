import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { notificarWhatsApp } from "@/lib/whatsappNotifications";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserAvatar } from "@/components/UserAvatar";
import { toast } from "sonner";
import { X, UserPlus, Crown, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Membro {
  id: string;
  user_id: string;
  papel: "owner" | "editor";
  adicionado_em: string;
  profiles: {
    id: string;
    nome: string;
    avatar_url: string | null;
    email: string | null;
  };
}

interface UsuarioDisponivel {
  id: string;
  nome: string;
  avatar_url: string | null;
  email: string | null;
}

interface ListaMembrosDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listaId: string;
  listaTitulo: string;
}

export const ListaMembrosDialog = ({
  open,
  onOpenChange,
  listaId,
  listaTitulo,
}: ListaMembrosDialogProps) => {
  const { user } = useAuth();
  const [membros, setMembros] = useState<Membro[]>([]);
  const [usuariosDisponiveis, setUsuariosDisponiveis] = useState<UsuarioDisponivel[]>([]);
  const [filtroUsuarios, setFiltroUsuarios] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [membroParaRemover, setMembroParaRemover] = useState<Membro | null>(null);

  useEffect(() => {
    if (open) {
      fetchMembros();
      fetchUsuariosDisponiveis();
    }
  }, [open, listaId]);

  const fetchMembros = async () => {
    try {
      const { data, error } = await supabase
        .from("lista_membros" as any)
        .select(`
          *,
          profiles!lista_membros_user_id_fkey (
            id,
            nome,
            avatar_url,
            email
          )
        `)
        .eq("lista_id", listaId)
        .order("papel", { ascending: false })
        .order("adicionado_em", { ascending: true });

      if (error) throw error;
      setMembros(data as any || []);
    } catch (error: any) {
      console.error("Erro ao buscar membros:", error);
      toast.error("Erro ao carregar membros da lista");
    }
  };

  const fetchUsuariosDisponiveis = async () => {
    try {
      // @ts-ignore - Tipos do Supabase podem estar desatualizados
      const { data, error } = await supabase
        .from("profiles")
        .select("id, nome, avatar_url, email")
        .order("nome", { ascending: true });

      if (error) throw error;

      // Filtrar usuários que já são membros ou o usuário atual
      const idsMembroAtuais = membros.map(m => m.user_id);
      const disponveis = ((data as any) || []).filter(
        (u: any) => !idsMembroAtuais.includes(u.id) && u.id !== user?.id
      );

      setUsuariosDisponiveis(disponveis as any);
    } catch (error: any) {
      console.error("Erro ao buscar usuários:", error);
    }
  };

  const handleAdicionarMembro = async (usuario: UsuarioDisponivel) => {
    setIsLoading(true);
    try {
      const { error: insertError } = await supabase
        .from("lista_membros" as any)
        .insert({
          lista_id: listaId,
          user_id: usuario.id,
          papel: "editor",
        });

      if (insertError) throw insertError;

      toast.success(`${usuario.nome} foi adicionado à lista!`);
      
      // Enviar notificação por WhatsApp
      try {
        await notificarWhatsApp('lista_compartilhada', {
          lista_id: listaId,
          membro_id: usuario.id,
        });
        console.log('✅ Notificação de compartilhamento enviada com sucesso');
      } catch (notifError) {
        console.error('⚠️ Erro ao enviar notificação WhatsApp:', notifError);
        // Não bloqueia o fluxo se a notificação falhar
      }
      
      await fetchMembros();
      await fetchUsuariosDisponiveis();
    } catch (error: any) {
      console.error("Erro ao convidar:", error);
      toast.error("Erro ao adicionar membro");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemover = async (membro: Membro) => {
    try {
      const { error } = await supabase
        .from("lista_membros" as any)
        .delete()
        .eq("id", membro.id);

      if (error) throw error;

      toast.success(`${membro.profiles.nome} foi removido da lista`);
      fetchMembros();
    } catch (error: any) {
      console.error("Erro ao remover membro:", error);
      toast.error("Erro ao remover membro");
    } finally {
      setMembroParaRemover(null);
    }
  };

  // Determinar o papel do usuário atual
  const userPapel = membros.find((m) => m.user_id === user?.id)?.papel;
  const isOwner = userPapel === "owner";

  // Filtrar usuários disponíveis pela busca
  const usuariosFiltrados = usuariosDisponiveis.filter(u =>
    u.nome.toLowerCase().includes(filtroUsuarios.toLowerCase()) ||
    u.email?.toLowerCase().includes(filtroUsuarios.toLowerCase())
  );

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Membros da Lista</DialogTitle>
            <DialogDescription>{listaTitulo}</DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Adicionar Usuários - Somente para owners */}
            {isOwner && usuariosDisponiveis.length > 0 && (
              <div className="space-y-3">
                <Label>Adicionar membro</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar usuário por nome ou email..."
                    value={filtroUsuarios}
                    onChange={(e) => setFiltroUsuarios(e.target.value)}
                    className="pl-9"
                  />
                </div>
                
                <ScrollArea className="h-[200px] border rounded-md">
                  <div className="p-2 space-y-2">
                    {usuariosFiltrados.length > 0 ? (
                      usuariosFiltrados.map((usuario) => (
                        <div
                          key={usuario.id}
                          className="flex items-center justify-between p-3 rounded-lg hover:bg-accent/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <UserAvatar
                              avatarUrl={usuario.avatar_url}
                              nome={usuario.nome}
                              size="small"
                            />
                            <div>
                              <p className="text-sm font-medium">{usuario.nome}</p>
                              <p className="text-xs text-muted-foreground">{usuario.email}</p>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => handleAdicionarMembro(usuario)}
                            disabled={isLoading}
                          >
                            <UserPlus className="h-4 w-4" />
                          </Button>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-8">
                        {filtroUsuarios ? "Nenhum usuário encontrado" : "Nenhum usuário disponível"}
                      </p>
                    )}
                  </div>
                </ScrollArea>
              </div>
            )}

            {/* Lista de Membros */}
            <div className="space-y-3">
              <Label>Membros atuais</Label>
              {membros.length > 0 ? (
                <div className="space-y-2">
                  {membros.map((membro) => (
                    <div
                      key={membro.id}
                      className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/5 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          avatarUrl={membro.profiles.avatar_url}
                          nome={membro.profiles.nome}
                          size="small"
                        />
                        <div>
                          <p className="font-medium text-sm">
                            {membro.profiles.nome}
                            {membro.user_id === user?.id && (
                              <span className="text-muted-foreground ml-1">(você)</span>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {membro.profiles.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {membro.papel === "owner" ? (
                          <Badge variant="secondary" className="gap-1">
                            <Crown className="h-3 w-3" />
                            Dono
                          </Badge>
                        ) : (
                          <>
                            <Badge variant="outline">Editor</Badge>
                            {isOwner && membro.user_id !== user?.id && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => setMembroParaRemover(membro)}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-sm text-muted-foreground py-8">
                  Nenhum membro nesta lista
                </p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de Confirmação de Remoção */}
      <AlertDialog
        open={!!membroParaRemover}
        onOpenChange={(open) => !open && setMembroParaRemover(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover membro?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover{" "}
              <strong>{membroParaRemover?.profiles.nome}</strong> desta lista?
              Ele não poderá mais ver ou adicionar produtos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => membroParaRemover && handleRemover(membroParaRemover)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
