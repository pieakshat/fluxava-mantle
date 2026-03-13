import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { FileUploader } from '@/components/shared/FileUploader';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

const industryTypes = [
    'FMCG',
    'Logistics',
    'Packaging',
    'Manufacturing',
    'Retail',
    'Food & Beverage',
    'Other',
];

export const CompanySignupForm = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        companyName: '',
        registrationNo: '',
        industryType: '',
        contactPerson: '',
        phone: '',
        plasticOutput: '',
    });
    const [businessLicenseFile, setBusinessLicenseFile] = useState<File | null>(null);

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

            if (!businessLicenseFile) {
                throw new Error('Please upload your business license');
            }

            // Create auth user
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email: formData.email,
                password: formData.password,
                options: {
                    data: {
                        full_name: formData.contactPerson,
                        role: 'company',
                    },
                },
            });

            if (authError) throw authError;
            if (!authData.user) throw new Error('Failed to create user');

            // Upload business license
            let businessLicenseUrl = null;
            if (businessLicenseFile) {
                const fileExt = businessLicenseFile.name.split('.').pop();
                const filePath = `${authData.user.id}/business_license.${fileExt}`;

                const { error: uploadError } = await supabase.storage
                    .from('company-documents')
                    .upload(filePath, businessLicenseFile);

                if (uploadError) throw uploadError;
                businessLicenseUrl = filePath;
            }

            // Create profile
            const { error: profileError } = await supabase.from('profiles').insert({
                user_id: authData.user.id,
                role: 'company',
                email: formData.email,
                organization_name: formData.companyName,
                contact_person: formData.contactPerson,
                phone: formData.phone,
                verified: false,
                registration_no: formData.registrationNo,
                industry_type: formData.industryType,
                plastic_output_quarterly: parseFloat(formData.plasticOutput) || null,
                business_license_url: businessLicenseUrl,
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
                <CardTitle>Company / Producer Registration</CardTitle>
                <CardDescription>
                    Register your company to declare plastic output and offset your footprint
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="companyName">Company Name *</Label>
                            <Input
                                id="companyName"
                                value={formData.companyName}
                                onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="registrationNo">Registration No. *</Label>
                            <Input
                                id="registrationNo"
                                value={formData.registrationNo}
                                onChange={(e) => setFormData({ ...formData, registrationNo: e.target.value })}
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="industryType">Industry Type *</Label>
                        <Select
                            value={formData.industryType}
                            onValueChange={(value) => setFormData({ ...formData, industryType: value })}
                            required
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select industry type" />
                            </SelectTrigger>
                            <SelectContent>
                                {industryTypes.map((type) => (
                                    <SelectItem key={type} value={type}>
                                        {type}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="contactPerson">Contact Person Name *</Label>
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
                        <Label htmlFor="plasticOutput">Approx. Plastic Output / Quarter (kg)</Label>
                        <Input
                            id="plasticOutput"
                            type="number"
                            value={formData.plasticOutput}
                            onChange={(e) => setFormData({ ...formData, plasticOutput: e.target.value })}
                            placeholder="Optional"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Business License *</Label>
                        <FileUploader
                            accept=".pdf,.jpg,.jpeg,.png"
                            maxSize={5}
                            onFileSelect={(file) => setBusinessLicenseFile(file)}
                            label=""
                        />
                        <p className="text-xs text-muted-foreground">
                            Upload your business license (PDF, JPG, PNG - max 5MB)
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
