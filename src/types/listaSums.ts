export interface SomaPorUsuario {
  usuario_id: string;
  usuario_nome: string;
  usuario_avatar?: string;
  total: number;
  quantidade_produtos: number;
  percentual: number; // % do total
}

export interface SomaLista {
  total_geral: number;
  somas_por_usuario: SomaPorUsuario[];
  quantidade_total_produtos: number;
}
