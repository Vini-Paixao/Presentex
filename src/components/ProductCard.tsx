import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Check, Trash2, StickyNote, Edit } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/UserAvatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { EditProductDialog } from "@/components/EditProductDialog";
import { notificarWhatsApp } from "@/lib/whatsappNotifications";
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

interface Criador {
  id: string;
  nome: string;
  avatar_url?: string;
}

interface ProductCardProps {
  id: string;
  titulo: string;
  imagem_url?: string;
  preco?: string;
  loja?: string;
  url_produto: string;
  foi_comprado: boolean;
  notas?: string;
  criado_por?: string;
  criador?: Criador;
  listaId: string;
  onUpdate: () => void;
}

export const ProductCard = ({
  id,
  titulo,
  imagem_url,
  preco,
  loja,
  url_produto,
  foi_comprado,
  notas,
  criado_por,
  criador,
  listaId,
  onUpdate,
}: ProductCardProps) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const isOwner = user?.id === criado_por;

  const handleToggleComprado = async () => {
    try {
      const novoStatus = !foi_comprado;
      
      const { error } = await supabase
        .from('presentes')
        .update({ foi_comprado: novoStatus })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: foi_comprado ? "Desmarcado" : "Marcado como comprado!",
        description: foi_comprado 
          ? "O presente voltou para a lista" 
          : "Obrigado por contribuir! ❤️",
      });

      // Notificar via WhatsApp se foi marcado como comprado
      if (novoStatus) {
        notificarWhatsApp('presente_comprado', {
          presente_id: id,
          lista_id: listaId,
        });
      }

      onUpdate();
    } catch (error) {
      console.error('Erro ao atualizar presente:', error);
      toast({
        title: "Erro ao atualizar",
        description: "Tente novamente",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    try {
      console.log('Tentando deletar presente:', id, 'criado_por:', criado_por, 'user.id:', user?.id);
      
      // Notificar via WhatsApp ANTES de deletar (enquanto o produto ainda existe)
      await notificarWhatsApp('presente_removido', {
        presente_id: id,
        lista_id: listaId,
      });

      const { error } = await supabase
        .from('presentes')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Erro do Supabase:', error);
        throw error;
      }

      toast({
        title: "Presente removido",
        description: "O item foi excluído da lista",
      });

      setIsDeleteDialogOpen(false);
      onUpdate();
    } catch (error: any) {
      console.error('Erro ao deletar presente:', error);
      toast({
        title: "Erro ao remover",
        description: error.message || "Verifique suas permissões",
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <Card 
        className={cn(
          "group overflow-hidden border-border/50 bg-card transition-all duration-300 hover:shadow-[var(--shadow-card)] hover:-translate-y-1",
          foi_comprado && "opacity-60"
        )}
      >
        <div className="relative aspect-square overflow-hidden bg-muted">
          {criador && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="absolute top-2 right-2 z-10">
                    <UserAvatar
                      avatarUrl={criador.avatar_url}
                      nome={criador.nome}
                      size="small"
                      className="ring-2 ring-background shadow-lg"
                    />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Adicionado por {criador.nome}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        {imagem_url ? (
          <img 
            src={imagem_url} 
            alt={titulo}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <span className="text-4xl">🎁</span>
          </div>
        )}
        
        {foi_comprado && (
          <div className="absolute inset-0 bg-foreground/20 backdrop-blur-[2px] flex items-center justify-center">
            <div className="bg-primary text-primary-foreground px-4 py-2 rounded-full font-semibold flex items-center gap-2 shadow-lg">
              <Check className="w-5 h-5" />
              Comprado
            </div>
          </div>
        )}
      </div>

      <div className="p-4 space-y-3">
        <div className="space-y-1">
          <h3 className="font-semibold text-foreground line-clamp-2 leading-snug min-h-[2.5rem]">
            {titulo}
          </h3>
          
          <div className="flex items-center justify-between">
            {preco && (
              <p className="text-lg font-bold text-primary">
                {preco}
              </p>
            )}
            {loja && (
              <Badge variant="secondary" className="text-xs">
                {loja}
              </Badge>
            )}
          </div>
        </div>

        {notas && (
          <div className="bg-muted/50 rounded-lg p-2.5 text-sm text-muted-foreground flex items-start gap-2">
            <StickyNote className="w-4 h-4 mt-0.5 flex-shrink-0 text-primary" />
            <p className="line-clamp-2">{notas}</p>
          </div>
        )}

        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <Button
              onClick={() => window.open(url_produto, '_blank')}
              variant="outline"
              size="sm"
              className="col-span-2 hover:border-primary hover:text-primary"
            >
              <ExternalLink className="w-4 h-4 mr-1.5" />
              Ver Produto
            </Button>
            
            <Button
              onClick={handleToggleComprado}
              variant={foi_comprado ? "secondary" : "default"}
              size="sm"
              className={cn(
                foi_comprado ? "" : "bg-gradient-to-r from-primary to-accent hover:opacity-90"
              )}
            >
              <Check className="w-4 h-4" />
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {isOwner && (
              <Button
                onClick={() => setIsEditDialogOpen(true)}
                variant="outline"
                size="sm"
                className="hover:border-primary hover:text-primary"
              >
                <Edit className="w-4 h-4 mr-1.5" />
                Editar
              </Button>
            )}
            <Button
              onClick={() => setIsDeleteDialogOpen(true)}
              variant="ghost"
              size="sm"
              disabled={!user || !isOwner}
              className={cn(
                "text-destructive hover:text-destructive hover:bg-destructive/10",
                !isOwner && "col-span-2",
                (!user || !isOwner) && "opacity-50 cursor-not-allowed"
              )}
            >
              <Trash2 className="w-4 h-4 mr-1.5" />
              Remover
            </Button>
          </div>
        </div>
      </div>
    </Card>

    <EditProductDialog
      presente={{
        id,
        titulo,
        preco,
        loja,
        notas,
        imagem_url,
        url_produto,
      }}
      isOpen={isEditDialogOpen}
      onClose={() => setIsEditDialogOpen(false)}
      onSave={onUpdate}
    />

    <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta ação não pode ser desfeita. O presente "{titulo}" será removido permanentemente da lista.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Sim, remover
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
};