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
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { PLASTIC_TYPES, calculateCredits } from '@/lib/constants';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface RequestOffsetFormProps {
  onSuccess?: () => void;
}

export const RequestOffsetForm = ({ onSuccess }: RequestOffsetFormProps) => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    quantity: '',
    plastic_category: '',
    description: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!profile) {
        throw new Error('Profile not loaded. Please refresh the page and try again.');
      }

      // Calculate required credits using centralized function
      const quantity = parseFloat(formData.quantity);
      const requestedCredits = calculateCredits(quantity);

      // Validation
      if (quantity <= 0) {
        throw new Error('Quantity must be greater than 0');
      }

      // Insert offset request using PROFILE ID (not user.id)
      const { error: insertError } = await supabase
        .from('offset_requests')
        .insert({
          company_id: profile.id, // ✅ FIXED: Using profile.id instead of user.id
          requested_credits: requestedCredits,
          allocated_credits: 0,
          plastic_category: formData.plastic_category,
          quantity_kg: quantity,
          description: formData.description || null,
          status: 'open',
        });

      if (insertError) throw insertError;

      toast.success('Offset request submitted successfully!', {
        description: `${requestedCredits.toFixed(2)} credits requested (${quantity} kg).`,
      });

      // Reset form
      setFormData({
        quantity: '',
        plastic_category: '',
        description: '',
      });

      onSuccess?.();
    } catch (error: any) {
      toast.error('Error submitting offset request', {
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Request Offset</CardTitle>
        <CardDescription>
          Request plastic credits to offset your company's plastic waste
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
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
              {formData.quantity && (
                <p className="text-sm text-muted-foreground">
                  Credits needed: {calculateCredits(parseFloat(formData.quantity)).toFixed(2)}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="plastic_category">Plastic Category *</Label>
              <Select
                value={formData.plastic_category}
                onValueChange={(value) =>
                  setFormData({ ...formData, plastic_category: value })
                }
                required
              >
                <SelectTrigger id="plastic_category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {PLASTIC_TYPES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Input
              id="description"
              type="text"
              placeholder="Additional details about this offset request..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              'Submit Request'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

