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
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2, FileText, Upload, CheckCircle2 } from 'lucide-react';

interface DeclarePlasticOutputFormProps {
  onSuccess?: () => void;
}

const REPORTING_PERIODS = [
  'Q1 2024',
  'Q2 2024',
  'Q3 2024',
  'Q4 2024',
  'Q1 2025',
  'Q2 2025',
  'Q3 2025',
  'Q4 2025',
];

export const DeclarePlasticOutputForm = ({ onSuccess }: DeclarePlasticOutputFormProps) => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    reporting_period: '',
    plastic_output: '',
  });
  const [proofFile, setProofFile] = useState<File | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!profile) {
        throw new Error('Profile not loaded');
      }

      // Upload proof file if provided
      let proofUrl = null;
      if (proofFile) {
        const proofExt = proofFile.name.split('.').pop();
        const proofPath = `${profile.user_id}/${Date.now()}_proof.${proofExt}`;
        const { data: upload, error: uploadError } = await supabase.storage
          .from('plastic-reports')
          .upload(proofPath, proofFile);

        if (uploadError) throw uploadError;
        proofUrl = upload.path;
      }

      // Insert plastic report
      const { error: insertError } = await supabase
        .from('plastic_reports')
        .insert({
          company_id: profile.id,
          reporting_period: formData.reporting_period,
          plastic_output: parseFloat(formData.plastic_output),
          proof_document: proofUrl,
        });

      if (insertError) throw insertError;

      toast.success('Plastic output declared successfully!');

      // Reset form
      setFormData({
        reporting_period: '',
        plastic_output: '',
      });
      setProofFile(null);

      onSuccess?.();
    } catch (error: any) {
      toast.error('Error declaring plastic output', {
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-border/40">
      <CardHeader className="space-y-1 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <FileText className="w-4.5 h-4.5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-xl font-semibold">Declare Plastic Output</CardTitle>
            <CardDescription className="text-sm mt-0.5">
              Report your company's plastic waste generation for compliance tracking
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="reporting_period" className="text-sm font-medium">
              Reporting Period <span className="text-destructive">*</span>
            </Label>
            <Select
              value={formData.reporting_period}
              onValueChange={(value) =>
                setFormData({ ...formData, reporting_period: value })
              }
              required
            >
              <SelectTrigger id="reporting_period" className="h-10">
                <SelectValue placeholder="Select reporting period" />
              </SelectTrigger>
              <SelectContent>
                {REPORTING_PERIODS.map((period) => (
                  <SelectItem key={period} value={period}>
                    {period}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="plastic_output" className="text-sm font-medium">
              Plastic Output (kg) <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Input
                id="plastic_output"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.plastic_output}
                onChange={(e) =>
                  setFormData({ ...formData, plastic_output: e.target.value })
                }
                className="h-10 pr-12"
                required
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                kg
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium">
              Proof Document (Optional)
            </Label>
            <FileUploader
              label=""
              onFileSelect={setProofFile}
              accept=".pdf,.jpg,.jpeg,.png"
              maxSize={10}
            />
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Submit Report
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

