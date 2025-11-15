import { useState } from 'react';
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

interface CreateListaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (titulo: string) => void;
}

export const CreateListaDialog = ({ open, onOpenChange, onConfirm }: CreateListaDialogProps) => {
  const [titulo, setTitulo] = useState('');
  const [error, setError] = useState('');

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
    setTitulo('');
    setError('');
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setTitulo('');
      setError('');
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova Lista de Presentes</DialogTitle>
          <DialogDescription>
            Dê um nome para sua nova lista. Ex: "Natal 2025", "Aniversário"
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="titulo">Título da lista</Label>
            <Input
              id="titulo"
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
            Criar Lista
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
