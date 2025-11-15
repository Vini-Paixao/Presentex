/**
 * Converte string de preço para número
 * Suporta formatos: "R$ 99,90", "99.90", "R$99,90", "99,90"
 */
export const parsePreco = (preco?: string): number => {
  if (!preco) return 0;
  
  // Remove "R$", espaços e converte vírgula para ponto
  const numeroLimpo = preco
    .replace(/R\$/g, '')
    .replace(/\s/g, '')
    .replace(/\./g, '') // Remove pontos de milhar
    .replace(/,/g, '.'); // Converte vírgula decimal para ponto
  
  const valor = parseFloat(numeroLimpo);
  return isNaN(valor) ? 0 : valor;
};

/**
 * Formata número como preço brasileiro (R$ 1.234,56)
 */
export const formatPreco = (valor: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valor);
};

/**
 * Formata valor enquanto usuário digita (com R$ e vírgulas)
 * Uso: no onChange do input
 */
export const formatPrecoInput = (value: string): string => {
  // Remove tudo que não é número
  const numeros = value.replace(/\D/g, '');
  
  if (!numeros) return '';
  
  // Converte para número e divide por 100 (para ter centavos)
  const valorNumerico = parseInt(numeros) / 100;
  
  // Formata como moeda brasileira
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valorNumerico);
};
