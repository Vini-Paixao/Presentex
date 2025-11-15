import { useState } from "react";
import { Gift, MoreVertical, Edit, Trash2, ArrowRight, Users } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { ListaStats } from '@/components/ListaStats';
import { ListaMembrosDialog } from '@/components/ListaMembrosDialog';
import { SomaLista } from '@/types/listaSums';

interface ListaCardProps {
  lista: {
    id: string;
    titulo: string;
    created_at: string;
    total_presentes: number;
    presentes_comprados: number;
    soma_lista: SomaLista;
    total_membros?: number;
  };
  onEdit: () => void;
  onDelete: () => void;
  onView: () => void;
}

export const ListaCard = ({ lista, onEdit, onDelete, onView }: ListaCardProps) => {
  const [showMembrosDialog, setShowMembrosDialog] = useState(false);
  
  const progressValue = lista.total_presentes > 0 
    ? (lista.presentes_comprados / lista.total_presentes) * 100 
    : 0;

  return (
    <>
      <Card className="hover:shadow-lg transition-shadow">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-primary" />
              <CardTitle className="text-lg">{lista.titulo}</CardTitle>
              {lista.total_membros && lista.total_membros > 1 && (
                <Badge variant="secondary" className="gap-1">
                  <Users className="h-3 w-3" />
                  {lista.total_membros}
                </Badge>
              )}
            </div>
            
            <AlertDialog>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setShowMembrosDialog(true)}>
                    <Users className="w-4 h-4 mr-2" />
                    Compartilhar
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onEdit}>
                    <Edit className="w-4 h-4 mr-2" />
                    Editar
                  </DropdownMenuItem>
                  <AlertDialogTrigger asChild>
                    <DropdownMenuItem className="text-destructive">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Excluir
                    </DropdownMenuItem>
                  </AlertDialogTrigger>
                </DropdownMenuContent>
              </DropdownMenu>

              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir lista?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação não pode ser desfeita. A lista "{lista.titulo}" e seus{' '}
                    {lista.total_presentes} presente(s) serão removidos permanentemente.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Excluir
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total de presentes</span>
              <span className="font-semibold">{lista.total_presentes}</span>
            </div>
            
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Comprados</span>
              <span className="font-semibold text-primary">
                {lista.presentes_comprados}
              </span>
            </div>
            
            <Progress value={progressValue} className="h-2" />
            
            {lista.soma_lista && lista.soma_lista.quantidade_total_produtos > 0 && (
              <>
                <Separator className="my-3" />
                <ListaStats somaLista={lista.soma_lista} variant="compact" />
              </>
            )}
          </div>
        </CardContent>

        <CardFooter>
          <Button onClick={onView} className="w-full gap-2">
            Ver Lista
            <ArrowRight className="w-4 h-4" />
          </Button>
        </CardFooter>
      </Card>

      {/* Dialog de Membros */}
      <ListaMembrosDialog
        open={showMembrosDialog}
        onOpenChange={setShowMembrosDialog}
        listaId={lista.id}
        listaTitulo={lista.titulo}
      />
    </>
  );
};
