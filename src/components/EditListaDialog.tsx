import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface EditListaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentTitulo: string;
  onConfirm: (novoTitulo: string) => void;
}

export const EditListaDialog = ({ open, onOpenChange, currentTitulo, onConfirm }: EditListaDialogProps) => {
  const [titulo, setTitulo] = useState(currentTitulo);
  const [error, setError] = useState('');

  useEffect(() => {
    setTitulo(currentTitulo);
  }, [currentTitulo]);

  const handleConfirm = () => {
    const tituloTrimmed = titulo.trim();
    
    if (!tituloTrimmed) {
      setError('O título é obrigatório');
      return;
    }

    if (tituloTrimmed.length < 3) {
      setError('O título deve ter pelo menos 3 caracteres');
      return;
    }

    if (tituloTrimmed.length > 100) {
      setError('O título deve ter no máximo 100 caracteres');
      return;
    }

    onConfirm(tituloTrimmed);
    setError('');
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setTitulo(currentTitulo);
      setError('');
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar Lista</DialogTitle>
          <DialogDescription>
            Altere o nome da sua lista
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="titulo-edit">Título da lista</Label>
            <Input
              id="titulo-edit"
              placeholder="Ex: Natal 2025"
              value={titulo}
              onChange={(e) => {
                setTitulo(e.target.value);
                setError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleConfirm();
                }
              }}
              maxLength={100}
            />
            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
            <p className="text-xs text-muted-foreground">
              {titulo.length}/100 caracteres
            </p>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm}>
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
