import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Plus, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { notificarWhatsApp } from "@/lib/whatsappNotifications";
import { formatPrecoInput } from "@/lib/priceUtils";

interface ProductPreview {
  titulo: string;
  imagem_url?: string;
  preco?: string;
  loja?: string;
  url_produto: string;
}

type ImageUploadMode = 'url' | 'file' | null;

interface AddProductFormProps {
  listaId: string;
  onSuccess: () => void;
}

export const AddProductForm = ({ listaId, onSuccess }: AddProductFormProps) => {
  const [url, setUrl] = useState("");
  const [notas, setNotas] = useState("");
  const [preview, setPreview] = useState<ProductPreview | null>(null);
  const [editedTitle, setEditedTitle] = useState("");
  const [editedPreco, setEditedPreco] = useState("");
  const [isScrapingLoading, setIsScrapingLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [imageUploadMode, setImageUploadMode] = useState<ImageUploadMode>(null);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const handleScrape = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!url.trim()) {
      toast({
        title: "URL necessária",
        description: "Por favor, cole o link do produto",
        variant: "destructive",
      });
      return;
    }

    setIsScrapingLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('scrape-product', {
        body: { url: url.trim() }
      });

      if (error) throw error;

      setPreview(data);
      setEditedTitle(data.titulo);
      // Formata o preço se vier do scraping
      setEditedPreco(data.preco ? formatPrecoInput(data.preco.replace(/\D/g, '')) : "");
      toast({
        title: "Produto encontrado!",
        description: "Confira os detalhes e adicione à sua lista",
      });
    } catch (error) {
      console.error('Erro ao buscar produto:', error);
      toast({
        title: "Erro ao buscar produto",
        description: "Verifique o link e tente novamente",
        variant: "destructive",
      });
    } finally {
      setIsScrapingLoading(false);
    }
  };

  const handleImageUpload = async () => {
    if (!uploadedFile) return null;

    setIsUploadingImage(true);
    try {
      const fileExt = uploadedFile.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(filePath, uploadedFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      toast({
        title: "Erro no upload",
        description: "Não foi possível fazer upload da imagem",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSave = async () => {
    if (!preview) return;

    setIsSaving(true);

    try {
      let finalImageUrl = preview.imagem_url;

      // Se não tem imagem do scraping, verificar se usuário adicionou manualmente
      if (!finalImageUrl) {
        if (imageUploadMode === 'url' && manualImageUrl.trim()) {
          finalImageUrl = manualImageUrl.trim();
        } else if (imageUploadMode === 'file' && uploadedFile) {
          finalImageUrl = await handleImageUpload();
        }
      }

      const { data, error } = await supabase
        .from('presentes')
        .insert({
          lista_id: listaId,
          url_produto: preview.url_produto,
          titulo: editedTitle.trim() || preview.titulo,
          imagem_url: finalImageUrl,
          preco: editedPreco.trim() || null,
          loja: preview.loja,
          notas: notas.trim() || null,
          criado_por: user?.id,
        })
        .select()
        .single();

      if (error) throw error;

      console.log('✅ Presente inserido com sucesso:', { 
        presente_id: data.id, 
        lista_id: listaId,
        titulo: data.titulo 
      });

      toast({
        title: "Presente adicionado!",
        description: "O produto foi salvo na sua lista",
      });

      // Notificar membros via WhatsApp
      try {
        console.log('🔔 Iniciando notificação WhatsApp...', { 
          presente_id: data.id, 
          lista_id: listaId,
          tipo: 'presente_adicionado'
        });
        
        await notificarWhatsApp('presente_adicionado', {
          presente_id: data.id,
          lista_id: listaId,
        });
        
        console.log('✅ Notificação WhatsApp enviada com sucesso');
        
        // Toast de debug (temporário)
        toast({
          title: "🔔 Debug: Notificação enviada",
          description: `Tipo: presente_adicionado | ID: ${data.id.substring(0, 8)}...`,
          duration: 2000,
        });
      } catch (notifError) {
        console.error('❌ Erro ao notificar WhatsApp:', notifError);
        // Toast de erro (temporário para debug)
        toast({
          title: "⚠️ Debug: Falha na notificação",
          description: "Verifique os logs do console",
          variant: "destructive",
          duration: 3000,
        });
        // Não bloqueia a operação principal
      }

      // Reset form
      setUrl("");
      setNotas("");
      setPreview(null);
      setEditedTitle("");
      setEditedPreco("");
      setImageUploadMode(null);
      setManualImageUrl("");
      setUploadedFile(null);
      onSuccess();
    } catch (error) {
      console.error('Erro ao salvar presente:', error);
      toast({
        title: "Erro ao salvar",
        description: "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (preview) {
    const hasImage = preview.imagem_url || manualImageUrl || uploadedFile;
    
    return (
      <Card className="p-6 border-2 border-primary/20 bg-gradient-to-br from-background to-secondary/30 shadow-[var(--shadow-card)] transition-all duration-300">
        <div className="space-y-4">
          <div className="flex items-start gap-4">
            {hasImage ? (
              <div className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 shadow-md">
                <img 
                  src={
                    preview.imagem_url || 
                    manualImageUrl || 
                    (uploadedFile ? URL.createObjectURL(uploadedFile) : '')
                  }
                  alt={preview.titulo}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-24 h-24 rounded-xl bg-muted flex items-center justify-center flex-shrink-0 shadow-md">
                <span className="text-muted-foreground text-xs">Sem imagem</span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <Input
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                className="text-lg font-semibold mb-2 border-border/50 focus:border-primary"
                placeholder="Título do produto"
              />
              <Input
                value={editedPreco}
                onChange={(e) => setEditedPreco(formatPrecoInput(e.target.value))}
                className="mb-2 border-border/50 focus:border-primary text-primary font-semibold"
                placeholder="R$ 0,00"
              />
              {preview.loja && (
                <p className="text-sm text-muted-foreground">
                  {preview.loja}
                </p>
              )}
            </div>
          </div>

          {!preview.imagem_url && !imageUploadMode && (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setImageUploadMode('url')}
                className="flex-1"
              >
                Adicionar URL da Imagem
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setImageUploadMode('file')}
                className="flex-1"
              >
                Fazer Upload
              </Button>
            </div>
          )}

          {imageUploadMode === 'url' && (
            <div className="space-y-2">
              <Input
                type="url"
                placeholder="https://exemplo.com/imagem.jpg"
                value={manualImageUrl}
                onChange={(e) => setManualImageUrl(e.target.value)}
                className="border-border/50 focus:border-primary"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setImageUploadMode(null);
                  setManualImageUrl("");
                }}
              >
                Cancelar
              </Button>
            </div>
          )}

          {imageUploadMode === 'file' && (
            <div className="space-y-2">
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setUploadedFile(e.target.files?.[0] || null)}
                className="border-border/50 focus:border-primary"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setImageUploadMode(null);
                  setUploadedFile(null);
                }}
              >
                Cancelar
              </Button>
            </div>
          )}

          <Textarea
            placeholder="Adicione notas (cor, tamanho, preferências...)"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            className="min-h-[80px] resize-none border-border/50 focus:border-primary"
          />

          <div className="flex gap-3">
            <Button
              onClick={handleSave}
              disabled={isSaving || isUploadingImage}
              className="flex-1 bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-md"
            >
              {isSaving || isUploadingImage ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isUploadingImage ? 'Fazendo upload...' : 'Salvando...'}
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Adicionar à Lista
                </>
              )}
            </Button>
            <Button
              onClick={() => {
                setPreview(null);
                setEditedTitle("");
                setEditedPreco("");
                setImageUploadMode(null);
                setManualImageUrl("");
                setUploadedFile(null);
              }}
              variant="outline"
              disabled={isSaving || isUploadingImage}
            >
              Cancelar
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 border-2 border-dashed border-border bg-gradient-to-br from-background to-muted/30 shadow-[var(--shadow-card)] transition-all duration-300 hover:border-primary/30">
      <form onSubmit={handleScrape} className="space-y-4">
        <div className="text-center mb-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-primary/10 to-accent/10 mb-3">
            <Plus className="w-6 h-6 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-1">
            Adicionar Presente
          </h2>
          <p className="text-sm text-muted-foreground">
            Cole o link de qualquer produto da internet
          </p>
        </div>

        <div className="space-y-3">
          <Input
            type="url"
            placeholder="https://exemplo.com/produto"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="h-12 border-border/50 focus:border-primary text-base"
            required
          />

          <Button
            type="submit"
            disabled={isScrapingLoading || !url.trim()}
            className="w-full h-12 bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-md text-base font-semibold"
          >
            {isScrapingLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Buscando informações...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-5 w-5" />
                Buscar Produto
              </>
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
};