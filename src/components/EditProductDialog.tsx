import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Upload, Link as LinkIcon } from 'lucide-react';
import { formatPrecoInput } from '@/lib/priceUtils';

interface Presente {
  id: string;
  titulo: string;
  preco?: string;
  loja?: string;
  notas?: string;
  imagem_url?: string;
  url_produto: string;
}

interface EditProductDialogProps {
  presente: Presente;
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export const EditProductDialog = ({ presente, isOpen, onClose, onSave }: EditProductDialogProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  
  const [titulo, setTitulo] = useState(presente.titulo);
  // Formata o preço inicial se existir
  const [preco, setPreco] = useState(
    presente.preco ? formatPrecoInput(presente.preco.replace(/\D/g, '')) : ''
  );
  const [loja, setLoja] = useState(presente.loja || '');
  const [notas, setNotas] = useState(presente.notas || '');
  const [imageUploadMode, setImageUploadMode] = useState<'url' | 'file' | null>(null);
  const [manualImageUrl, setManualImageUrl] = useState('');

  const handleImageUpload = async (file: File) => {
    setIsUploadingImage(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(fileName);

      return publicUrl;
    } catch (error: any) {
      toast({
        title: 'Erro ao fazer upload',
        description: error.message,
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      let finalImageUrl = presente.imagem_url;

      if (imageUploadMode === 'url' && manualImageUrl.trim()) {
        finalImageUrl = manualImageUrl.trim();
      } else if (imageUploadMode === 'file') {
        const fileInput = document.getElementById('edit-file-upload') as HTMLInputElement;
        const file = fileInput?.files?.[0];
        if (file) {
          const uploadedUrl = await handleImageUpload(file);
          if (uploadedUrl) finalImageUrl = uploadedUrl;
        }
      }

      const { error } = await supabase
        .from('presentes')
        .update({
          titulo: titulo.trim(),
          preco: preco.trim() || null,
          loja: loja.trim() || null,
          notas: notas.trim() || null,
          imagem_url: finalImageUrl,
        })
        .eq('id', presente.id);

      if (error) throw error;

      toast({
        title: 'Presente atualizado!',
        description: 'As alterações foram salvas.',
      });
      onSave();
      onClose();
    } catch (error: any) {
      toast({
        title: 'Erro ao atualizar',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Presente</DialogTitle>
          <DialogDescription>Faça as alterações desejadas e salve.</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-titulo">Título</Label>
            <Input
              id="edit-titulo"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Título do produto"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-preco">Preço</Label>
              <Input
                id="edit-preco"
                value={preco}
                onChange={(e) => setPreco(formatPrecoInput(e.target.value))}
                placeholder="R$ 0,00"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-loja">Loja</Label>
              <Input
                id="edit-loja"
                value={loja}
                onChange={(e) => setLoja(e.target.value)}
                placeholder="Nome da loja"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Imagem Atual</Label>
            {presente.imagem_url && (
              <img
                src={presente.imagem_url}
                alt="Preview"
                className="w-full h-48 object-cover rounded-md"
              />
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setImageUploadMode(imageUploadMode === 'url' ? null : 'url')}
              >
                <LinkIcon className="mr-2 h-4 w-4" />
                {imageUploadMode === 'url' ? 'Cancelar' : 'Alterar URL'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setImageUploadMode(imageUploadMode === 'file' ? null : 'file')}
                disabled={isUploadingImage}
              >
                <Upload className="mr-2 h-4 w-4" />
                {imageUploadMode === 'file' ? 'Cancelar' : 'Fazer Upload'}
              </Button>
            </div>
            
            {imageUploadMode === 'url' && (
              <Input
                placeholder="Cole a URL da nova imagem"
                value={manualImageUrl}
                onChange={(e) => setManualImageUrl(e.target.value)}
              />
            )}
            
            {imageUploadMode === 'file' && (
              <Input
                id="edit-file-upload"
                type="file"
                accept="image/*"
                disabled={isUploadingImage}
              />
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-notas">Notas</Label>
            <Textarea
              id="edit-notas"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Adicione observações sobre o presente..."
              rows={3}
            />
          </div>

          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={isLoading || isUploadingImage}>
              {isLoading ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
