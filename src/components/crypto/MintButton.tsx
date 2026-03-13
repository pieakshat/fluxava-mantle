import { Upload, Image as ImageIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useState } from 'react';

interface MintButtonProps {
  onMint?: (data: MintData) => Promise<void>;
  disabled?: boolean;
}

interface MintData {
  name: string;
  description: string;
  image: File | null;
  attributes: Record<string, string>;
}

export const MintButton = ({ onMint, disabled }: MintButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinting, setIsMinting] = useState(false);
  const [formData, setFormData] = useState<MintData>({
    name: '',
    description: '',
    image: null,
    attributes: {},
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData((prev) => ({ ...prev, image: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleMint = async () => {
    if (!formData.name || !formData.image) return;

    setIsMinting(true);
    try {
      await onMint?.(formData);
      setIsOpen(false);
      // Reset form
      setFormData({
        name: '',
        description: '',
        image: null,
        attributes: {},
      });
      setImagePreview(null);
    } catch (error) {
      console.error('Minting failed:', error);
    } finally {
      setIsMinting(false);
    }
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        disabled={disabled}
        className="btn-primary group"
      >
        Mint NFT
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-2xl glass-card animate-scale-in">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div>
                <h2 className="text-2xl font-light">Mint New NFT</h2>
                <p className="text-sm text-muted-foreground">
                  Create your plastic credit NFT
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-muted-foreground hover:text-foreground transition-colors text-2xl leading-none"
            >
              ×
            </button>
          </div>
        </div>

        {/* Form */}
        <div className="p-6 space-y-6 max-h-[calc(100vh-16rem)] overflow-y-auto no-scrollbar">
          {/* Image Upload */}
          <div className="space-y-2">
            <Label>Proof Image *</Label>
            <div className="relative">
              {imagePreview ? (
                <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-border group">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setImagePreview(null);
                        setFormData((prev) => ({ ...prev, image: null }));
                      }}
                    >
                      Change Image
                    </Button>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full aspect-video border-2 border-dashed border-border rounded-xl hover:border-primary/50 transition-colors cursor-pointer group">
                  <div className="flex flex-col items-center justify-center py-8 space-y-3">
                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <ImageIcon className="w-8 h-8 text-primary" />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-medium">Click to upload image</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        PNG, JPG, WebP up to 5MB
                      </p>
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="nft-name">NFT Name *</Label>
            <Input
              id="nft-name"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="e.g., Plastic Credit #1234"
              className="input-crypto"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="nft-description">Description</Label>
            <Textarea
              id="nft-description"
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Describe your plastic recycling event..."
              className="input-crypto min-h-[100px] resize-none"
            />
          </div>

          {/* Attributes (could be expanded) */}
          <div className="space-y-3">
            <Label>Attributes</Label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Weight (kg)</p>
                <Input
                  type="number"
                  placeholder="1000"
                  className="input-crypto"
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      attributes: { ...prev.attributes, weight: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Plastic Type</p>
                <Input
                  placeholder="PET"
                  className="input-crypto"
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      attributes: { ...prev.attributes, type: e.target.value },
                    }))
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-border flex gap-3">
          <Button
            variant="ghost"
            onClick={() => setIsOpen(false)}
            disabled={isMinting}
            className="flex-1 btn-ghost"
          >
            Cancel
          </Button>
          <Button
            onClick={handleMint}
            disabled={!formData.name || !formData.image || isMinting}
            className="flex-1 btn-primary"
          >
            {isMinting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Minting...
              </>
            ) : (
              <>
                Mint NFT
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
