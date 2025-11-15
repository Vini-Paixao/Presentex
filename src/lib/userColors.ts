/**
 * Gera uma cor consistente baseada no ID do usuário
 * Útil para diferenciar visualmente usuários em gráficos e listas
 */
export const getUserColor = (userId: string): string => {
  const colors = [
    'hsl(var(--primary))',
    'hsl(var(--accent))',
    'hsl(220, 70%, 50%)', // Azul
    'hsl(280, 70%, 50%)', // Roxo
    'hsl(160, 70%, 50%)', // Verde
    'hsl(30, 70%, 50%)',  // Laranja
  ];
  
  // Hash simples do ID para escolher cor consistente
  const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
};
