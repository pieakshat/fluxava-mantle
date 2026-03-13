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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { FileUploader } from '@/components/shared/FileUploader';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2, Plus, ArrowRight, ArrowLeft, CheckCircle2, Coins } from 'lucide-react';
import { PLASTIC_TYPES, calculateCredits } from '@/lib/constants';
import { log } from '@/lib/logger';
import { cn } from '@/lib/utils';

interface NewEventDialogProps {
    trigger?: React.ReactNode;
    onSuccess?: () => void;
}

export function NewEventDialog({ trigger, onSuccess }: NewEventDialogProps) {
    const { profile } = useAuth();
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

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

    const resetForm = () => {
        setFormData({
            input_weight: '',
            output_weight: '',
            plastic_type: '',
            location: '',
            batch_note: '',
        });
        setPhoto1(null);
        setPhoto2(null);
        setStep(1);
        setSuccess(false);
    };

    const handleOpenChange = (newOpen: boolean) => {
        setOpen(newOpen);
        if (!newOpen) {
            // Reset after close animation
            setTimeout(resetForm, 200);
        }
    };

    const canProceedStep1 =
        formData.input_weight &&
        formData.output_weight &&
        formData.plastic_type &&
        formData.location &&
        parseFloat(formData.output_weight) <= parseFloat(formData.input_weight);

    const canSubmit = canProceedStep1 && photo1 && photo2;

    const handleSubmit = async () => {
        if (!canSubmit) return;
        setLoading(true);

        try {
            if (!profile) {
                throw new Error('Unable to load your profile');
            }

            const inputWeight = parseFloat(formData.input_weight);
            const outputWeight = parseFloat(formData.output_weight);

            if (outputWeight > inputWeight) {
                throw new Error('Output weight cannot exceed input weight');
            }

            if (inputWeight <= 0 || outputWeight <= 0) {
                throw new Error('Weights must be greater than 0');
            }

            // Upload photos
            let photo1Url = null;
            let photo2Url = null;

            if (photo1) {
                const photo1Ext = photo1.name.split('.').pop();
                const photo1Path = `${profile.user_id}/${Date.now()}_photo1.${photo1Ext}`;
                const { data: upload1, error: upload1Error } = await supabase.storage
                    .from('recycling-proofs')
                    .upload(photo1Path, photo1);

                if (upload1Error) throw upload1Error;
                photo1Url = upload1.path;
            }

            if (photo2) {
                const photo2Ext = photo2.name.split('.').pop();
                const photo2Path = `${profile.user_id}/${Date.now()}_photo2.${photo2Ext}`;
                const { data: upload2, error: upload2Error } = await supabase.storage
                    .from('recycling-proofs')
                    .upload(photo2Path, photo2);

                if (upload2Error) throw upload2Error;
                photo2Url = upload2.path;
            }

            const photoUrls = [photo1Url, photo2Url].filter(Boolean) as string[];

            const { error: insertError } = await supabase
                .from('recycling_events')
                .insert({
                    plant_id: profile.id,
                    input_weight: inputWeight,
                    output_weight: outputWeight,
                    plastic_type: formData.plastic_type,
                    location: formData.location,
                    note: formData.batch_note || null,
                    photo_urls: photoUrls,
                });

            if (insertError) throw insertError;

            setSuccess(true);
            toast.success('Event recorded!', {
                description: `${outputWeight.toFixed(2)} kg submitted for verification`,
            });

            onSuccess?.();

            // Auto-close after showing success
            setTimeout(() => {
                handleOpenChange(false);
            }, 2000);

        } catch (error: any) {
            toast.error('Error creating event', {
                description: error.message,
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button
                        size="lg"
                        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-105 z-50"
                        title="Record New Event"
                    >
                        <Plus className="h-6 w-6" />
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                {success ? (
                    <div className="flex flex-col items-center justify-center py-8 space-y-4">
                        <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center animate-in zoom-in">
                            <CheckCircle2 className="w-8 h-8 text-green-500" />
                        </div>
                        <div className="text-center space-y-2">
                            <h3 className="text-lg font-semibold">Event Recorded!</h3>
                            <p className="text-muted-foreground">
                                {parseFloat(formData.output_weight).toFixed(2)} kg submitted
                            </p>
                            <div className="flex items-center justify-center gap-2 text-primary font-medium">
                                <Coins className="w-4 h-4" />
                                <span>{getEstimatedCredits()} credits pending</span>
                            </div>
                        </div>
                    </div>
                ) : (
                    <>
                        <DialogHeader>
                            <DialogTitle>Record Recycling Event</DialogTitle>
                            <DialogDescription>
                                Step {step} of 2: {step === 1 ? 'Event Details' : 'Upload Proofs'}
                            </DialogDescription>
                        </DialogHeader>

                        {/* Step Indicator */}
                        <div className="flex gap-2 mb-4">
                            <div className={cn(
                                "flex-1 h-1 rounded-full transition-colors",
                                step >= 1 ? "bg-primary" : "bg-muted"
                            )} />
                            <div className={cn(
                                "flex-1 h-1 rounded-full transition-colors",
                                step >= 2 ? "bg-primary" : "bg-muted"
                            )} />
                        </div>

                        {step === 1 ? (
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="input_weight">Input Weight (kg)</Label>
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
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="output_weight">Output Weight (kg)</Label>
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
                                        />
                                    </div>
                                </div>

                                {formData.output_weight && (
                                    <div className="p-3 bg-primary/10 rounded-lg flex items-center gap-2">
                                        <Coins className="w-4 h-4 text-primary" />
                                        <span className="text-sm">
                                            Estimated credits: <strong>{getEstimatedCredits()}</strong>
                                        </span>
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="plastic_type">Plastic Type</Label>
                                        <Select
                                            value={formData.plastic_type}
                                            onValueChange={(value) =>
                                                setFormData({ ...formData, plastic_type: value })
                                            }
                                        >
                                            <SelectTrigger id="plastic_type">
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
                                        <Label htmlFor="location">Location</Label>
                                        <Input
                                            id="location"
                                            type="text"
                                            placeholder="City, Country"
                                            value={formData.location}
                                            onChange={(e) =>
                                                setFormData({ ...formData, location: e.target.value })
                                            }
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="batch_note">Note (Optional)</Label>
                                    <Textarea
                                        id="batch_note"
                                        placeholder="Additional details..."
                                        value={formData.batch_note}
                                        onChange={(e) =>
                                            setFormData({ ...formData, batch_note: e.target.value })
                                        }
                                        rows={2}
                                    />
                                </div>

                                <Button
                                    className="w-full"
                                    onClick={() => setStep(2)}
                                    disabled={!canProceedStep1}
                                >
                                    Continue <ArrowRight className="ml-2 h-4 w-4" />
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <FileUploader
                                        label="Proof Photo 1"
                                        onFileSelect={setPhoto1}
                                        accept="image/*"
                                        maxSize={5}
                                    />
                                    <FileUploader
                                        label="Proof Photo 2"
                                        onFileSelect={setPhoto2}
                                        accept="image/*"
                                        maxSize={5}
                                    />
                                </div>

                                <div className="p-3 bg-muted/50 rounded-lg text-sm text-muted-foreground">
                                    Upload before/after photos of the recycling process for verification.
                                </div>

                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        className="flex-1"
                                        onClick={() => setStep(1)}
                                    >
                                        <ArrowLeft className="mr-2 h-4 w-4" /> Back
                                    </Button>
                                    <Button
                                        className="flex-1"
                                        onClick={handleSubmit}
                                        disabled={!canSubmit || loading}
                                    >
                                        {loading ? (
                                            <>
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                Submitting...
                                            </>
                                        ) : (
                                            'Submit Event'
                                        )}
                                    </Button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
