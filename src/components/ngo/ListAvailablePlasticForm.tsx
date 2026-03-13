import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileUploader } from '@/components/shared/FileUploader';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface ListAvailablePlasticFormProps {
  onSuccess?: () => void;
}

const PLASTIC_TYPES = ['PET', 'HDPE', 'PVC', 'LDPE', 'PP', 'PS', 'Mixed', 'Other'];

export const ListAvailablePlasticForm = ({ onSuccess }: ListAvailablePlasticFormProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    type: '',
    quantity: '',
    region: '',
    availability_date: '',
    description: '',
  });
  const [proofFile, setProofFile] = useState<File | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get user's profile ID
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (profileError || !profile) {
        throw new Error('Profile not found. Please contact support.');
      }

      // Upload proof file if provided
      let proofUrl = null;
      if (proofFile) {
        const proofExt = proofFile.name.split('.').pop();
        const proofPath = `${user.id}/${Date.now()}_proof.${proofExt}`;
        const { data: upload, error: uploadError } = await supabase.storage
          .from('ngo-proofs')
          .upload(proofPath, proofFile);

        if (uploadError) throw uploadError;
        proofUrl = upload.path;
      }

      // Insert NGO listing with profile ID
      const { error: insertError } = await supabase
        .from('ngo_plastic_offers')
        .insert({
          ngo_id: profile.id,
          plastic_type: formData.type,
          quantity: parseFloat(formData.quantity),
          location: formData.region,
          availability_date: formData.availability_date || null,
          proof_photo_url: proofUrl,
          status: 'available',
        });

      if (insertError) throw insertError;

      toast.success('Plastic listing created successfully!');

      // Reset form
      setFormData({
        type: '',
        quantity: '',
        region: '',
        availability_date: '',
        description: '',
      });
      setProofFile(null);

      onSuccess?.();
    } catch (error: any) {
      toast.error('Error creating listing', {
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>List Available Plastic</CardTitle>
        <CardDescription>
          List plastic waste available for collection by recycling plants
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="type">Plastic Type *</Label>
              <Select
                value={formData.type}
                onValueChange={(value) => setFormData({ ...formData, type: value })}
                required
              >
                <SelectTrigger id="type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {PLASTIC_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity (kg) *</Label>
              <Input
                id="quantity"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.quantity}
                onChange={(e) =>
                  setFormData({ ...formData, quantity: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="region">Region *</Label>
              <Input
                id="region"
                type="text"
                placeholder="City, Country"
                value={formData.region}
                onChange={(e) =>
                  setFormData({ ...formData, region: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="availability_date">Availability Date</Label>
              <Input
                id="availability_date"
                type="date"
                value={formData.availability_date}
                onChange={(e) =>
                  setFormData({ ...formData, availability_date: e.target.value })
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Input
              id="description"
              type="text"
              placeholder="Additional details..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
            />
          </div>

          <div className="space-y-2">
            <FileUploader
              label="Proof Document (Optional)"
              onFileSelect={setProofFile}
              accept=".pdf,.jpg,.jpeg,.png"
              maxSize={10}
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              'Create Listing'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

