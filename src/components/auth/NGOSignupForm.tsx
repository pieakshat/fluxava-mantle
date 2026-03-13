import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileUploader } from '@/components/shared/FileUploader';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

export const NGOSignupForm = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        organizationName: '',
        registeredId: '',
        contactPerson: '',
        phone: '',
        operationalAreas: '',
        monthlyCollectionVolume: '',
    });
    const [registrationProofFile, setRegistrationProofFile] = useState<File | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // Validation
            if (formData.password !== formData.confirmPassword) {
                throw new Error('Passwords do not match');
            }

            if (formData.password.length < 6) {
                throw new Error('Password must be at least 6 characters');
            }

            // Create auth user
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email: formData.email,
                password: formData.password,
                options: {
                    data: {
                        full_name: formData.contactPerson,
                        role: 'ngo',
                    },
                },
            });

            if (authError) throw authError;
            if (!authData.user) throw new Error('Failed to create user');

            // Upload registration proof if provided
            let registrationProofUrl = null;
            if (registrationProofFile) {
                const fileExt = registrationProofFile.name.split('.').pop();
                const filePath = `${authData.user.id}/registration_proof.${fileExt}`;

                const { error: uploadError } = await supabase.storage
                    .from('ngo-documents')
                    .upload(filePath, registrationProofFile);

                if (uploadError) throw uploadError;
                registrationProofUrl = filePath;
            }

            // Create profile
            const { error: profileError } = await supabase.from('profiles').insert({
                user_id: authData.user.id,
                role: 'ngo',
                email: formData.email,
                organization_name: formData.organizationName,
                contact_person: formData.contactPerson,
                phone: formData.phone,
                verified: false,
                registered_id: formData.registeredId || null,
                operational_areas: formData.operationalAreas,
                monthly_collection_volume: parseFloat(formData.monthlyCollectionVolume) || null,
                registration_document_url: registrationProofUrl,
            });

            if (profileError) throw profileError;

            toast.success('Registration Submitted!', {
                description: 'Your application is pending admin approval. You will receive an email once approved.',
            });

            navigate('/pending');
        } catch (error: any) {
            console.error('Signup error:', error);
            toast.error('Signup Failed', {
                description: error.message || 'An error occurred during signup',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card className="w-full max-w-2xl">
            <CardHeader>
                <CardTitle>NGO / Collector Registration</CardTitle>
                <CardDescription>
                    Register your organization to connect waste collection with recycling facilities
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="organizationName">Organization Name *</Label>
                            <Input
                                id="organizationName"
                                value={formData.organizationName}
                                onChange={(e) => setFormData({ ...formData, organizationName: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="registeredId">Registered ID</Label>
                            <Input
                                id="registeredId"
                                value={formData.registeredId}
                                onChange={(e) => setFormData({ ...formData, registeredId: e.target.value })}
                                placeholder="If available"
                            />
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="contactPerson">Primary Contact *</Label>
                            <Input
                                id="contactPerson"
                                value={formData.contactPerson}
                                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="phone">Contact Phone *</Label>
                            <Input
                                id="phone"
                                type="tel"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="email">Contact Email *</Label>
                        <Input
                            id="email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="operationalAreas">Operational Areas *</Label>
                        <Textarea
                            id="operationalAreas"
                            value={formData.operationalAreas}
                            onChange={(e) => setFormData({ ...formData, operationalAreas: e.target.value })}
                            placeholder="e.g., Dubai, Sharjah, Abu Dhabi"
                            required
                            rows={3}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="monthlyCollectionVolume">Average Monthly Collection Volume (kg) *</Label>
                        <Input
                            id="monthlyCollectionVolume"
                            type="number"
                            value={formData.monthlyCollectionVolume}
                            onChange={(e) => setFormData({ ...formData, monthlyCollectionVolume: e.target.value })}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Registration Proof (Optional)</Label>
                        <FileUploader
                            accept=".pdf,.jpg,.jpeg,.png"
                            maxSize={5}
                            onFileSelect={(file) => setRegistrationProofFile(file)}
                            label=""
                        />
                        <p className="text-xs text-muted-foreground">
                            Upload registration proof if available (PDF, JPG, PNG - max 5MB)
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="password">Password *</Label>
                            <Input
                                id="password"
                                type="password"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                required
                                minLength={6}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="confirmPassword">Confirm Password *</Label>
                            <Input
                                id="confirmPassword"
                                type="password"
                                value={formData.confirmPassword}
                                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                required
                                minLength={6}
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
                            'Submit Registration'
                        )}
                    </Button>

                    <p className="text-sm text-center text-muted-foreground">
                        Already have an account?{' '}
                        <Button
                            variant="link"
                            className="p-0 h-auto"
                            onClick={() => navigate('/login')}
                            type="button"
                        >
                            Sign in
                        </Button>
                    </p>
                </form>
            </CardContent>
        </Card>
    );
};
