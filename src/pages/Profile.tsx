/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { UserAvatar } from '@/components/UserAvatar';
import { ArrowLeft, LogOut } from 'lucide-react';
import { AvatarCropDialog } from '@/components/AvatarCropDialog';
import { ProfileAvatarDialog } from '@/components/ProfileAvatarDialog';

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { profile, user, signOut, refreshProfile } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [nome, setNome] = useState(profile?.nome || '');
  const [telefone, setTelefone] = useState(profile?.telefone || '');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [isCropDialogOpen, setIsCropDialogOpen] = useState(false);
  const [isAvatarDialogOpen, setIsAvatarDialogOpen] = useState(false);
  const [isEditingExisting, setIsEditingExisting] = useState(false);

  const formatarTelefone = (valor: string) => {
    // Remove tudo que não é número
    const apenasNumeros = valor.replace(/\D/g, '');
    
    // Aplica máscara (XX) XXXXX-XXXX
    if (apenasNumeros.length <= 10) {
      return apenasNumeros
        .replace(/(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{4})(\d)/, '$1-$2');
    }
    
    return apenasNumeros
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d)/, '$1-$2')
      .replace(/(-\d{4})\d+?$/, '$1');
  };

  const validarTelefone = (tel: string): boolean => {
    const apenasNumeros = tel.replace(/\D/g, '');
    return apenasNumeros.length === 11;
  };

  const handleTelefoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatarTelefone(e.target.value);
    setTelefone(formatted);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // Validar telefone se foi preenchido
    if (telefone && !validarTelefone(telefone)) {
      toast({
        title: 'Telefone inválido',
        description: 'Digite um telefone válido no formato (XX) XXXXX-XXXX',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      // Salvar apenas números do telefone no banco
      const telefoneNumeros = telefone.replace(/\D/g, '');
      
      const { error } = await supabase
        .from('profiles')
        .update({ 
          nome: nome.trim(),
          telefone: telefoneNumeros || null 
        })
        .eq('id', user.id);

      if (error) throw error;

      await refreshProfile();
      toast({
        title: 'Perfil atualizado!',
        description: 'Suas informações foram salvas.',
      });
    } catch (error: any) {
      toast({
        title: 'Erro ao atualizar perfil',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const validateImageFile = (file: File): boolean => {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast({
        title: 'Formato inválido',
        description: 'Use apenas JPG, PNG ou WEBP',
        variant: 'destructive',
      });
      return false;
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast({
        title: 'Arquivo muito grande',
        description: 'O arquivo deve ter no máximo 5MB',
        variant: 'destructive',
      });
      return false;
    }

    return true;
  };

  const handleUploadNewPhoto = (file: File) => {
    if (!validateImageFile(file)) {
      return;
    }
    
    setSelectedImageFile(file);
    setIsEditingExisting(false);
    setIsCropDialogOpen(true);
  };

  const handleCropExistingPhoto = () => {
    setSelectedImageFile(null);
    setIsEditingExisting(true);
    setIsCropDialogOpen(true);
  };

  const handleAvatarUpload = async (croppedBlob: Blob) => {
    if (!user) return;

    setIsUploadingAvatar(true);
    try {
      const fileName = `${user.id}/${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, croppedBlob, {
          contentType: 'image/jpeg',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;

      await refreshProfile();
      toast({
        title: 'Avatar atualizado!',
        description: 'Sua foto foi alterada com sucesso.',
      });
    } catch (error: any) {
      toast({
        title: 'Erro ao fazer upload',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted p-4">
      <div className="max-w-2xl mx-auto pt-8">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar para Lista
        </Button>

        <Card>
          <CardHeader>
            <CardTitle>Meu Perfil</CardTitle>
            <CardDescription>Gerencie suas informações pessoais</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col items-center space-y-4">
              <button
                onClick={() => setIsAvatarDialogOpen(true)}
                className="transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-full"
                type="button"
              >
                <UserAvatar
                  avatarUrl={profile?.avatar_url}
                  nome={profile?.nome || 'Usuário'}
                  size="large"
                  className="cursor-pointer"
                />
              </button>
              <p className="text-sm text-muted-foreground">
                {isUploadingAvatar ? 'Fazendo upload...' : 'Clique na foto para alterar'}
              </p>
            </div>

            <ProfileAvatarDialog
              isOpen={isAvatarDialogOpen}
              onClose={() => setIsAvatarDialogOpen(false)}
              avatarUrl={profile?.avatar_url}
              nome={profile?.nome || 'Usuário'}
              onUploadNew={handleUploadNewPhoto}
              onCropExisting={handleCropExistingPhoto}
            />

            <AvatarCropDialog
              imageFile={selectedImageFile}
              imageUrl={isEditingExisting ? profile?.avatar_url : undefined}
              isOpen={isCropDialogOpen}
              onClose={() => {
                setIsCropDialogOpen(false);
                setSelectedImageFile(null);
                setIsEditingExisting(false);
              }}
              onSave={handleAvatarUpload}
            />

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome</Label>
                <Input
                  id="nome"
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  O email não pode ser alterado
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="telefone">Telefone (opcional)</Label>
                <Input
                  id="telefone"
                  type="tel"
                  placeholder="(31) 99999-9999"
                  value={telefone}
                  onChange={handleTelefoneChange}
                  maxLength={15}
                />
                <p className="text-xs text-muted-foreground">
                  Usado para receber notificações via WhatsApp
                </p>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={isLoading} className="flex-1">
                  {isLoading ? 'Salvando...' : 'Salvar Alterações'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSignOut}
                  className="flex gap-2"
                >
                  <LogOut className="h-4 w-4" />
                  Sair
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Profile;
