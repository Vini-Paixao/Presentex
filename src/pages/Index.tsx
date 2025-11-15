import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { AddProductForm } from "@/components/AddProductForm";
import { ProductCard } from "@/components/ProductCard";
import { Heart, Sparkles, User, LogOut, ArrowLeft, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNavigate, useParams } from "react-router-dom";
import { useListaSums } from "@/hooks/useListaSums";
import { ListaStats } from "@/components/ListaStats";
import { ListaMembrosDialog } from "@/components/ListaMembrosDialog";
import { toast } from "sonner";
import { ProtectedRoute } from "@/components/ProtectedRoute";

interface Criador {
  id: string;
  nome: string;
  avatar_url?: string;
}

interface Presente {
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
}

interface Lista {
  id: string;
  titulo: string;
}

const Index = () => {
  const [lista, setLista] = useState<Lista | null>(null);
  const [presentes, setPresentes] = useState<Presente[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showMembrosDialog, setShowMembrosDialog] = useState(false);
  const { profile, signOut, user } = useAuth();
  const navigate = useNavigate();
  const { listaId } = useParams<{ listaId: string }>();
  
  // Calcular somas dos produtos
  const somaLista = useListaSums(presentes);

  const fetchLista = async () => {
    if (!listaId || !user) return;

    try {
      // Verificar se o usuário tem acesso à lista
      // @ts-ignore - Tipos do Supabase não atualizados
      const { data: acessoData } = await supabase.rpc("user_tem_acesso_lista", {
        _user_id: user.id,
        _lista_id: listaId,
      });

      if (!acessoData) {
        toast.error("Você não tem acesso a esta lista");
        navigate("/");
        return;
      }

      // @ts-ignore - TypeScript issue com tipos complexos do Supabase
      const { data, error } = await supabase
        .from('listas')
        .select('*')
        .eq('id', listaId)
        .maybeSingle() as { data: Lista | null; error: any };

      if (error) {
        console.error('Erro ao carregar lista:', error);
        toast.error("Erro ao carregar lista");
        navigate('/');
        return;
      }

      if (!data) {
        toast.error("Lista não encontrada");
        navigate('/');
        return;
      }

      setLista(data);
    } catch (error) {
      console.error('Erro ao carregar lista:', error);
      toast.error("Erro ao carregar lista");
      navigate('/');
    }
  };

  const fetchPresentes = async () => {
    if (!lista?.id) return;

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('presentes')
        .select(`
          *,
          criador:profiles!criado_por(id, nome, avatar_url)
        `)
        .eq('lista_id', lista.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPresentes(data || []);
    } catch (error) {
      console.error('Erro ao carregar presentes:', error);
      toast.error("Erro ao carregar presentes. Tente recarregar a página");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  useEffect(() => {
    if (listaId && user) {
      fetchLista();
    }
  }, [listaId, user]);

  useEffect(() => {
    if (lista) {
      fetchPresentes();
    }
  }, [lista]);

  const presentesDisponiveis = presentes.filter(p => !p.foi_comprado);
  const presentesComprados = presentes.filter(p => p.foi_comprado);

  return (
    <div className="min-h-screen bg-[var(--gradient-subtle)]">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-sm sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button 
                variant="ghost" 
                onClick={() => navigate('/')}
                size="icon"
                className="mr-2"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-accent/20">
                <Heart className="w-6 h-6 text-primary fill-current" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                  {lista?.titulo || "Lista de Presentes"}
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 sm:w-4 sm:h-4" />
                  Adicione seus presentes favoritos
                </p>
              </div>
            </div>
            
            {profile && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <UserAvatar
                      avatarUrl={profile.avatar_url}
                      nome={profile.nome}
                      size="small"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium">{profile.nome}</p>
                      <p className="text-xs text-muted-foreground">Minha Conta</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/profile')}>
                    <User className="mr-2 h-4 w-4" />
                    Meu Perfil
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    Sair
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Estatísticas da Lista */}
        {presentes.length > 0 && somaLista.total_geral > 0 && (
          <div className="mb-8">
            <ListaStats somaLista={somaLista} variant="detailed" />
          </div>
        )}

        {/* Add Product Form */}
        <div className="mb-12">
          {lista && (
            <AddProductForm 
              listaId={lista.id} 
              onSuccess={fetchPresentes}
            />
          )}
        </div>

        {/* Products Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square rounded-xl" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : presentes.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-muted mb-4">
              <span className="text-5xl">🎁</span>
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">
              Nenhum presente ainda
            </h3>
            <p className="text-muted-foreground">
              Comece adicionando o primeiro presente à sua lista!
            </p>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Available Presents */}
            {presentesDisponiveis.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
                  <span className="inline-block w-1 h-6 bg-gradient-to-b from-primary to-accent rounded-full" />
                  Presentes Disponíveis
                  <span className="text-lg text-muted-foreground font-normal">
                    ({presentesDisponiveis.length})
                  </span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {presentesDisponiveis.map((presente) => (
                    <ProductCard
                      key={presente.id}
                      {...presente}
                      listaId={listaId!}
                      onUpdate={fetchPresentes}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Purchased Presents */}
            {presentesComprados.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
                  <span className="inline-block w-1 h-6 bg-muted rounded-full" />
                  Presentes Comprados
                  <span className="text-lg text-muted-foreground font-normal">
                    ({presentesComprados.length})
                  </span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {presentesComprados.map((presente) => (
                    <ProductCard
                      key={presente.id}
                      {...presente}
                      listaId={listaId!}
                      onUpdate={fetchPresentes}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 mt-16 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-muted-foreground">
          <p className="flex items-center justify-center gap-2">
            Feito com <Heart className="w-4 h-4 text-primary fill-current" /> para nosso futuro
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;