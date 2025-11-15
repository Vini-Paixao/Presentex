import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/UserAvatar';
import { Upload, Crop } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface ProfileAvatarDialogProps {
  isOpen: boolean;
  onClose: () => void;
  avatarUrl?: string;
  nome: string;
  onUploadNew: (file: File) => void;
  onCropExisting: () => void;
}

export const ProfileAvatarDialog = ({
  isOpen,
  onClose,
  avatarUrl,
  nome,
  onUploadNew,
  onCropExisting,
}: ProfileAvatarDialogProps) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      onUploadNew(file);
      onClose();
      e.target.value = '';
    }
  };

  const handleCropClick = () => {
    onCropExisting();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Foto de Perfil</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center gap-6 py-4">
          <UserAvatar
            avatarUrl={avatarUrl}
            nome={nome}
            size="large"
            className="h-32 w-32 text-3xl"
          />

          <div className="flex flex-col gap-2 w-full">
            <label htmlFor="upload-new-avatar">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => document.getElementById('upload-new-avatar')?.click()}
              >
                <Upload className="mr-2 h-4 w-4" />
                Carregar Nova Foto
              </Button>
            </label>
            <Input
              id="upload-new-avatar"
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />

            {avatarUrl && (
              <Button
                variant="outline"
                className="w-full"
                onClick={handleCropClick}
              >
                <Crop className="mr-2 h-4 w-4" />
                Editar Foto Atual
              </Button>
            )}

            <Button
              variant="ghost"
              className="w-full"
              onClick={onClose}
            >
              Cancelar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
