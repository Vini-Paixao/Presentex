import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { UserAvatar } from '@/components/UserAvatar';
import { formatPreco } from '@/lib/priceUtils';
import { SomaLista } from '@/types/listaSums';

interface ListaStatsProps {
  somaLista: SomaLista;
  variant?: 'compact' | 'detailed';
}

export const ListaStats = ({ somaLista, variant = 'detailed' }: ListaStatsProps) => {
  // Layout compacto para card de lista
  if (variant === 'compact') {
    return (
      <div className="space-y-2">
        {/* Total Geral */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Valor Total</span>
          <span className="font-bold text-primary">
            {formatPreco(somaLista.total_geral)}
          </span>
        </div>

        {/* Somas por Usuário */}
        {somaLista.somas_por_usuario.length > 0 && (
          <div className="space-y-1">
            {somaLista.somas_por_usuario.map(soma => (
              <div key={soma.usuario_id} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <UserAvatar 
                    avatarUrl={soma.usuario_avatar} 
                    nome={soma.usuario_nome}
                    size="tiny"
                  />
                  <span className="text-muted-foreground">{soma.usuario_nome}</span>
                </div>
                <span className="font-semibold">{formatPreco(soma.total)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Layout detalhado para página de lista
  return (
    <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20 animate-fade-in">
      <CardContent className="pt-6">
        {/* Total Geral Destacado */}
        <div className="text-center mb-6">
          <p className="text-sm text-muted-foreground mb-1">Valor Total da Lista</p>
          <h3 className="text-4xl font-bold text-primary">
            {formatPreco(somaLista.total_geral)}
          </h3>
          <p className="text-xs text-muted-foreground mt-1">
            {somaLista.quantidade_total_produtos} {somaLista.quantidade_total_produtos === 1 ? 'produto adicionado' : 'produtos adicionados'}
          </p>
        </div>

        {/* Divisor */}
        {somaLista.somas_por_usuario.length > 1 && <Separator className="my-4" />}

        {/* Contribuições por Usuário */}
        {somaLista.somas_por_usuario.length > 1 ? (
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-muted-foreground">
              Contribuições por Pessoa
            </h4>
            
            {somaLista.somas_por_usuario.map((soma) => (
              <div key={soma.usuario_id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <UserAvatar 
                      avatarUrl={soma.usuario_avatar}
                      nome={soma.usuario_nome}
                      size="small"
                    />
                    <div>
                      <p className="font-semibold text-sm">{soma.usuario_nome}</p>
                      <p className="text-xs text-muted-foreground">
                        {soma.quantidade_produtos} {soma.quantidade_produtos === 1 ? 'produto' : 'produtos'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg">{formatPreco(soma.total)}</p>
                    <p className="text-xs text-muted-foreground">
                      {soma.percentual.toFixed(1)}% do total
                    </p>
                  </div>
                </div>
                
                {/* Barra de Progresso */}
                <Progress 
                  value={soma.percentual} 
                  className="h-2"
                />
              </div>
            ))}
          </div>
        ) : somaLista.somas_por_usuario.length === 1 && (
          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              Todos os produtos foram adicionados por {somaLista.somas_por_usuario[0].usuario_nome}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
