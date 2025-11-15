import { Gift, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyListasStateProps {
  onCreateClick: () => void;
}

export const EmptyListasState = ({ onCreateClick }: EmptyListasStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <Gift className="w-20 h-20 text-muted-foreground/50 mb-4" />
      <h2 className="text-2xl font-semibold mb-2">Nenhuma lista criada</h2>
      <p className="text-muted-foreground mb-6 max-w-md">
        Comece criando sua primeira lista de presentes para organizar 
        seus desejos por ocasião ou categoria.
      </p>
      <Button onClick={onCreateClick} size="lg">
        <Plus className="w-5 h-5 mr-2" />
        Criar Primeira Lista
      </Button>
    </div>
  );
};
