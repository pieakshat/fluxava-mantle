import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { PLASTIC_TYPES, calculateCredits } from '@/lib/constants';
import { log } from '@/lib/logger';

interface NewRecyclingEventFormProps {
  onSuccess?: () => void;
}

export const NewRecyclingEventForm = ({ onSuccess }: NewRecyclingEventFormProps) => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    input_weight: '',
    output_weight: '',
    plastic_type: '',
    location: '',
    batch_note: '',
  });
  const [photo1, setPhoto1] = useState<File | null>(null);
  const [photo2, setPhoto2] = useState<File | null>(null);

  const getEstimatedCredits = () => {
    const outputWeight = parseFloat(formData.output_weight) || 0;
    return calculateCredits(outputWeight).toFixed(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!profile) {
        throw new Error('Unable to load your profile');
      }

      // ✅ CRITICAL VALIDATION: Output weight cannot exceed input weight
      const inputWeight = parseFloat(formData.input_weight);
      const outputWeight = parseFloat(formData.output_weight);

      if (outputWeight > inputWeight) {
        throw new Error('Output weight cannot exceed input weight. Please check your measurements.');
      }

      if (inputWeight <= 0 || outputWeight <= 0) {
        throw new Error('Weights must be greater than 0');
      }

      // Validate that both photos are provided
      if (!photo1 || !photo2) {
        throw new Error('Both proof photos are required');
      }

      // Upload photos to Supabase storage
      let photo1Url = null;
      let photo2Url = null;

      if (photo1) {
        const photo1Ext = photo1.name.split('.').pop();
        const photo1Path = `${profile.user_id}/${Date.now()}_photo1.${photo1Ext}`;
        log.debug('Uploading photo1', { path: photo1Path });
        const { data: upload1, error: upload1Error } = await supabase.storage
          .from('recycling-proofs')
          .upload(photo1Path, photo1);

        if (upload1Error) {
          log.error('Photo1 upload failed', upload1Error);
          throw upload1Error;
        }
        photo1Url = upload1.path;
        log.info('Photo1 uploaded successfully', { url: photo1Url });
      }

      if (photo2) {
        const photo2Ext = photo2.name.split('.').pop();
        const photo2Path = `${profile.user_id}/${Date.now()}_photo2.${photo2Ext}`;
        log.debug('Uploading photo2', { path: photo2Path });
        const { data: upload2, error: upload2Error } = await supabase.storage
          .from('recycling-proofs')
          .upload(photo2Path, photo2);

        if (upload2Error) {
          log.error('Photo2 upload failed', upload2Error);
          throw upload2Error;
        }
        photo2Url = upload2.path;
        log.info('Photo2 uploaded successfully', { url: photo2Url });
      }

      // Insert recycling event using DB schema
      const photoUrls = [photo1Url, photo2Url].filter(Boolean) as string[];

      const insertData = {
        plant_id: profile.id,
        input_weight: inputWeight,
        output_weight: outputWeight,
        plastic_type: formData.plastic_type,
        location: formData.location,
        note: formData.batch_note || null,
        photo_urls: photoUrls,
      };

      log.debug('Inserting recycling event', insertData);

      const { data: insertedData, error: insertError } = await supabase
        .from('recycling_events')
        .insert(insertData)
        .select();

      log.debug('Recycling event insert result', { success: !!insertedData, hasError: !!insertError });

      if (insertError) throw insertError;

      toast.success('Recycling event submitted!', {
        description: `${outputWeight.toFixed(2)} kg recorded. Credits will be minted after verification.`,
      });

      // Reset form
      setFormData({
        input_weight: '',
        output_weight: '',
        plastic_type: '',
        location: '',
        batch_note: '',
      });
      setPhoto1(null);
      setPhoto2(null);

      onSuccess?.();
    } catch (error: any) {
      toast.error('Error creating recycling event', {
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>New Recycling Event</CardTitle>
        <CardDescription>
          Record a new plastic recycling event to earn credits
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="input_weight">Input Weight (kg) *</Label>
              <Input
                id="input_weight"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.input_weight}
                onChange={(e) =>
                  setFormData({ ...formData, input_weight: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="output_weight">Output Weight (kg) *</Label>
              <Input
                id="output_weight"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.output_weight}
                onChange={(e) =>
                  setFormData({ ...formData, output_weight: e.target.value })
                }
                required
              />
              {formData.output_weight && (
                <p className="text-sm text-muted-foreground">
                  Credits to be minted: {getEstimatedCredits()}
                </p>
              )}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="plastic_type">Plastic Type *</Label>
              <Select
                value={formData.plastic_type}
                onValueChange={(value) =>
                  setFormData({ ...formData, plastic_type: value })
                }
                required
              >
                <SelectTrigger id="plastic_type">
                  <SelectValue placeholder="Select plastic type" />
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
              <Label htmlFor="location">Location *</Label>
              <Input
                id="location"
                type="text"
                placeholder="City, Country"
                value={formData.location}
                onChange={(e) =>
                  setFormData({ ...formData, location: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="batch_note">Batch Note (Optional)</Label>
            <Textarea
              id="batch_note"
              placeholder="Additional notes about this batch..."
              value={formData.batch_note}
              onChange={(e) =>
                setFormData({ ...formData, batch_note: e.target.value })
              }
              rows={3}
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <FileUploader
                label="Proof Photo 1 *"
                onFileSelect={setPhoto1}
                accept="image/*"
                maxSize={5}
              />
            </div>
            <div className="space-y-2">
              <FileUploader
                label="Proof Photo 2 *"
                onFileSelect={setPhoto2}
                accept="image/*"
                maxSize={5}
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              'Submit Recycling Event'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

