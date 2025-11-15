import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Plus, User, LogOut } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { UserAvatar } from '@/components/UserAvatar';
import { ListaCard } from '@/components/ListaCard';
import { CreateListaDialog } from '@/components/CreateListaDialog';
import { EditListaDialog } from '@/components/EditListaDialog';
import { EmptyListasState } from '@/components/EmptyListasState';
import { Skeleton } from '@/components/ui/skeleton';
import { notificarWhatsApp } from '@/lib/whatsappNotifications';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SomaLista } from '@/types/listaSums';
import { useListaSums } from '@/hooks/useListaSums';

interface Criador {
  id: string;
  nome: string;
  avatar_url?: string;
}

interface Presente {
  id: string;
  preco?: string;
  foi_comprado: boolean;
  criador?: Criador;
}

interface ListaComContagem {
  id: string;
  titulo: string;
  created_at: string;
  total_presentes: number;
  presentes_comprados: number;
  presentes: Presente[];
  soma_lista: SomaLista;
  total_membros: number;
}

const Listas = () => {
  const [listas, setListas] = useState<ListaComContagem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingLista, setEditingLista] = useState<{ id: string; titulo: string } | null>(null);
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const fetchListas = async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      
      // Buscar todas as listas onde o usuário é membro (através de lista_membros)
      // @ts-ignore
      const { data: membrosData, error: membrosError } = await (supabase as any)
        .from('lista_membros')
        .select('lista_id')
        .eq('user_id', user.id);

      if (membrosError) throw membrosError;

      if (!membrosData || membrosData.length === 0) {
        setListas([]);
        setIsLoading(false);
        return;
      }

      // @ts-ignore
      const listaIds = membrosData.map((m: any) => m.lista_id);

      // @ts-ignore
      const { data: listasData, error: listasError } = await (supabase as any)
        .from('listas')
        .select('*')
        .in('id', listaIds)
        .order('created_at', { ascending: false });

      if (listasError) throw listasError;

      // Para cada lista, buscar presentes completos com criador
      const listasComContagem: ListaComContagem[] = [];
      
      for (const lista of (listasData || [])) {
        const { data: presentes, error: presentesError } = await supabase
          .from('presentes')
          .select(`
            id,
            preco,
            foi_comprado,
            criador:profiles!criado_por(id, nome, avatar_url)
          `)
          .eq('lista_id', lista.id);

        if (presentesError) {
          console.error('Erro ao buscar presentes:', presentesError);
          listasComContagem.push({
            ...lista,
            total_presentes: 0,
            presentes_comprados: 0,
            presentes: [],
            soma_lista: {
              total_geral: 0,
              somas_por_usuario: [],
              quantidade_total_produtos: 0
            },
            total_membros: 0
          });
          continue;
        }

        const presentesArray = (presentes || []) as Presente[];
        const total = presentesArray.length;
        const comprados = presentesArray.filter(p => p.foi_comprado).length;
        
        // Calcular somas usando hook helper
        const somaLista: SomaLista = {
          total_geral: 0,
          somas_por_usuario: [],
          quantidade_total_produtos: total
        };
        
        // Calcular manualmente aqui já que não podemos usar hook dentro de loop
        const somasPorUsuario = new Map();
        let totalGeral = 0;
        
        presentesArray.forEach(presente => {
          const precoNum = parseFloat(
            (presente.preco || '0')
              .replace(/R\$/g, '')
              .replace(/\s/g, '')
              .replace(/\./g, '')
              .replace(/,/g, '.')
          );
          const valor = isNaN(precoNum) ? 0 : precoNum;
          totalGeral += valor;

          if (presente.criador) {
            const usuarioId = presente.criador.id;
            
            if (!somasPorUsuario.has(usuarioId)) {
              somasPorUsuario.set(usuarioId, {
                usuario_id: usuarioId,
                usuario_nome: presente.criador.nome,
                usuario_avatar: presente.criador.avatar_url,
                total: 0,
                quantidade_produtos: 0,
                percentual: 0
              });
            }

            const soma = somasPorUsuario.get(usuarioId);
            soma.total += valor;
            soma.quantidade_produtos += 1;
          }
        });

        const somasArray = Array.from(somasPorUsuario.values()).map(soma => ({
          ...soma,
          percentual: totalGeral > 0 ? (soma.total / totalGeral) * 100 : 0
        }));

        somaLista.total_geral = totalGeral;
        somaLista.somas_por_usuario = somasArray;

        // Buscar total de membros da lista
        const { count: totalMembros } = await supabase
          .from("lista_membros" as any)
          .select("*", { count: "exact", head: true })
          .eq("lista_id", lista.id);

        listasComContagem.push({
          ...lista,
          total_presentes: total,
          presentes_comprados: comprados,
          presentes: presentesArray,
          soma_lista: somaLista,
          total_membros: totalMembros || 0
        });
      }

      setListas(listasComContagem);
    } catch (error) {
      console.error('Erro ao buscar listas:', error);
      toast({
        title: 'Erro ao carregar listas',
        description: 'Tente novamente mais tarde',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchListas();
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const handleCreateLista = async (titulo: string) => {
    if (!user) return;

    try {
      const urlSecreta = `lista-${Math.random().toString(36).substr(2, 10)}`;
      
      const { data, error } = await supabase
        .from('listas')
        .insert({
          titulo: titulo.trim(),
          url_secreta: urlSecreta,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Lista criada com sucesso!',
        description: 'Comece a adicionar presentes',
      });

      // Notificar membros via WhatsApp
      notificarWhatsApp('lista_criada', {
        lista_id: data.id,
      });

      setIsCreateDialogOpen(false);
      navigate(`/lista/${data.id}`);
    } catch (error) {
      console.error('Erro ao criar lista:', error);
      toast({
        title: 'Erro ao criar lista',
        description: 'Tente novamente',
        variant: 'destructive',
      });
    }
  };

  const handleEditLista = async (listaId: string, novoTitulo: string) => {
    if (!user) return;

    try {
      // @ts-ignore
      const { error } = await (supabase as any)
        .from('listas')
        .update({ titulo: novoTitulo.trim() })
        .eq('id', listaId)
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: 'Lista atualizada!',
      });

      setEditingLista(null);
      fetchListas();
    } catch (error) {
      console.error('Erro ao atualizar lista:', error);
      toast({
        title: 'Erro ao atualizar lista',
        description: 'Tente novamente',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteLista = async (listaId: string) => {
    if (!user) return;

    try {
      // @ts-ignore
      const { error } = await (supabase as any)
        .from('listas')
        .delete()
        .eq('id', listaId)
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: 'Lista excluída',
        description: 'A lista e seus presentes foram removidos',
      });

      fetchListas();
    } catch (error) {
      console.error('Erro ao deletar lista:', error);
      toast({
        title: 'Erro ao excluir lista',
        description: 'Tente novamente',
        variant: 'destructive',
      });
    }
  };

  const handleViewLista = (listaId: string) => {
    navigate(`/lista/${listaId}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Minhas Listas</h1>
            <p className="text-sm text-muted-foreground">
              Organize seus presentes por ocasião
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <Button
              onClick={() => setIsCreateDialogOpen(true)}
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              Nova Lista
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="cursor-pointer">
                  {profile && (
                    <UserAvatar 
                      avatarUrl={profile.avatar_url || undefined}
                      nome={profile.nome}
                      size="medium"
                    />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  {profile?.nome}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/profile')}>
                  <User className="mr-2 h-4 w-4" />
                  Meu Perfil
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="container max-w-6xl mx-auto px-4 py-8">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-64 w-full" />
            ))}
          </div>
        ) : listas.length === 0 ? (
          <EmptyListasState onCreateClick={() => setIsCreateDialogOpen(true)} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listas.map((lista) => (
              <ListaCard
                key={lista.id}
                lista={lista}
                onEdit={() => setEditingLista({ id: lista.id, titulo: lista.titulo })}
                onDelete={() => handleDeleteLista(lista.id)}
                onView={() => handleViewLista(lista.id)}
              />
            ))}
          </div>
        )}
      </main>

      <CreateListaDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onConfirm={handleCreateLista}
      />

      {editingLista && (
        <EditListaDialog
          open={!!editingLista}
          onOpenChange={(open) => !open && setEditingLista(null)}
          currentTitulo={editingLista.titulo}
          onConfirm={(novoTitulo) => handleEditLista(editingLista.id, novoTitulo)}
        />
      )}
    </div>
  );
};

export default Listas;
