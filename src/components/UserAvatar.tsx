import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

interface UserAvatarProps {
  avatarUrl?: string;
  nome: string;
  size?: 'tiny' | 'small' | 'medium' | 'large';
  className?: string;
}

const sizeClasses = {
  tiny: 'h-5 w-5 text-[10px]',
  small: 'h-8 w-8 text-xs',
  medium: 'h-10 w-10 text-sm',
  large: 'h-16 w-16 text-lg',
};

export const UserAvatar = ({ avatarUrl, nome, size = 'medium', className }: UserAvatarProps) => {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Avatar className={cn(sizeClasses[size], className)}>
      {avatarUrl && <AvatarImage src={avatarUrl} alt={nome} />}
      <AvatarFallback className="bg-primary text-primary-foreground">
        {getInitials(nome)}
      </AvatarFallback>
    </Avatar>
  );
};
