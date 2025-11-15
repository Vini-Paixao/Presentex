import { useMemo } from 'react';
import { parsePreco } from '@/lib/priceUtils';
import { SomaLista, SomaPorUsuario } from '@/types/listaSums';

interface Criador {
  id: string;
  nome: string;
  avatar_url?: string;
}

interface Presente {
  preco?: string;
  criador?: Criador;
}

/**
 * Hook para calcular somas de presentes por usuário
 * Agrupa produtos por criador e calcula valores totais
 */
export const useListaSums = (presentes: Presente[]): SomaLista => {
  return useMemo(() => {
    // Agrupar por usuário e calcular somas
    const somasPorUsuario = new Map<string, SomaPorUsuario>();
    let totalGeral = 0;

    presentes.forEach(presente => {
      const valor = parsePreco(presente.preco);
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

        const soma = somasPorUsuario.get(usuarioId)!;
        soma.total += valor;
        soma.quantidade_produtos += 1;
      }
    });

    // Calcular percentuais
    const somasArray = Array.from(somasPorUsuario.values()).map(soma => ({
      ...soma,
      percentual: totalGeral > 0 ? (soma.total / totalGeral) * 100 : 0
    }));

    return {
      total_geral: totalGeral,
      somas_por_usuario: somasArray,
      quantidade_total_produtos: presentes.length
    };
  }, [presentes]);
};
