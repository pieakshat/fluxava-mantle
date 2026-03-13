import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface NFTCardProps {
  id: string;
  name: string;
  image: string;
  description?: string;
  weight?: number;
  plasticType?: string;
  status?: 'minted' | 'pending' | 'verified';
  credits?: number;
  timestamp?: string;
  onView?: () => void;
}

export const NFTCard = ({
  id,
  name,
  image,
  description,
  weight,
  plasticType,
  status = 'minted',
  credits,
  timestamp,
  onView,
}: NFTCardProps) => {
  const statusConfig = {
    minted: {
      label: 'Minted',
      className: 'badge-minted',
      icon: null,
    },
    pending: {
      label: 'Pending',
      className: 'badge-pending',
      icon: null,
    },
    verified: {
      label: 'Verified',
      className: 'badge-verified',
      icon: null,
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div className="card-interactive group animate-fade-in-up">
      {/* Image Section */}
      <div className="relative aspect-square overflow-hidden rounded-t-xl bg-muted">
        <img
          src={image}
          alt={name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        {/* Status Badge */}
        <div className="absolute top-3 right-3">
          <div className={config.className}>
            {Icon && <Icon className="w-3 h-3" />}
            {config.label}
          </div>
        </div>

        {/* Hover Overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <Button
            onClick={onView}
            className="bg-white/90 backdrop-blur-sm text-foreground hover:bg-white shadow-elevated"
          >
            View Details
            <ArrowUpRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>

      {/* Content Section */}
      <div className="p-5 space-y-3">
        <div>
          <h3 className="font-medium text-lg mb-1 line-clamp-1">{name}</h3>
          {description && (
            <p className="text-sm text-muted-foreground line-clamp-2">{description}</p>
          )}
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-2 gap-3">
          {weight && (
            <div className="space-y-1">
              <p className="text-2xs text-muted-foreground uppercase tracking-wide">Weight</p>
              <p className="text-sm font-medium">{weight} kg</p>
            </div>
          )}
          {plasticType && (
            <div className="space-y-1">
              <p className="text-2xs text-muted-foreground uppercase tracking-wide">Type</p>
              <p className="text-sm font-medium">{plasticType}</p>
            </div>
          )}
          {credits !== undefined && (
            <div className="space-y-1">
              <p className="text-2xs text-muted-foreground uppercase tracking-wide">Credits</p>
              <p className="text-sm font-medium text-primary">{credits}</p>
            </div>
          )}
          {timestamp && (
            <div className="space-y-1">
              <p className="text-2xs text-muted-foreground uppercase tracking-wide">Minted</p>
              <p className="text-sm font-medium">{new Date(timestamp).toLocaleDateString()}</p>
            </div>
          )}
        </div>

        {/* Token ID */}
        <div className="pt-3 border-t border-border">
          <p className="text-2xs text-muted-foreground">Token ID</p>
          <p className="font-mono text-xs text-foreground/80 mt-1">#{id}</p>
        </div>
      </div>
    </div>
  );
};
