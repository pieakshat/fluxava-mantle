import { useState, useEffect } from 'react';
import { Layout } from '@/components/shared/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';
import { supabase, mapRoleFromDatabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { Loader2, Camera, Save, Mail, Phone, Building, MapPin, Shield } from 'lucide-react';
import { getPublicUrl, uploadFile } from '@/lib/storage-setup';

export default function ProfilePage() {
  const { profile, avatarUrl, refreshProfile, loading } = useAuth();
  const [saving, setSaving] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    organization_name: '',
    contact_person: '',
    phone: '',
    facility_address: '',
    operational_areas: '',
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        organization_name: profile.organization_name || '',
        contact_person: profile.contact_person || '',
        phone: profile.phone || '',
        facility_address: profile.facility_address || '',
        operational_areas: profile.operational_areas || '',
      });
      
      if (avatarUrl) {
        setAvatarPreview(avatarUrl);
      }
    }
  }, [profile, avatarUrl]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    if (!profile) return;
    
    setSaving(true);
    try {
      let avatarUrl = profile.avatar_url;

      // Upload new avatar if selected
      if (avatarFile) {
        const ext = avatarFile.name.split('.').pop();
        const avatarPath = `${profile.user_id}/avatar.${ext}`;
        
        try {
          await uploadFile('avatars', avatarPath, avatarFile, { upsert: true });
          avatarUrl = avatarPath;
        } catch (uploadError: any) {
          // If bucket doesn't exist, show helpful error
          if (uploadError.message?.includes('not found')) {
            toast.error('Storage not initialized', {
              description: 'Please contact an administrator to set up storage buckets.',
            });
            setSaving(false);
            return;
          }
          throw uploadError;
        }
      }

      // Update profile
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          organization_name: formData.organization_name,
          contact_person: formData.contact_person,
          phone: formData.phone,
          facility_address: formData.facility_address,
          operational_areas: formData.operational_areas,
          avatar_url: avatarUrl,
        })
        .eq('id', profile.id);

      if (updateError) throw updateError;

      toast.success('Profile updated successfully!');
      await refreshProfile();
      setAvatarFile(null);
    } catch (error: any) {
      toast.error('Error updating profile', { description: error.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Profile">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout title="Profile">
        <Card>
          <CardHeader>
            <CardTitle>Profile Not Found</CardTitle>
            <CardDescription>Unable to load your profile information</CardDescription>
          </CardHeader>
        </Card>
      </Layout>
    );
  }

  const roleLabel = mapRoleFromDatabase(profile.role);
  const initials = profile.contact_person
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'U';

  return (
    <Layout title="Profile">
      <div className="space-y-6">
        {/* Profile Header Card */}
        <Card>
          <CardHeader>
            <div className="flex items-start gap-6">
              <div className="relative">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={avatarPreview || undefined} alt={profile.contact_person} />
                  <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
                </Avatar>
                <label
                  htmlFor="avatar-upload"
                  className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-2 cursor-pointer hover:bg-primary/90 transition-colors"
                >
                  <Camera className="h-4 w-4" />
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarChange}
                  />
                </label>
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold">{profile.contact_person}</h2>
                  <Badge variant={profile.verified ? 'default' : 'secondary'}>
                    {profile.verified ? (
                      <>
                        <Shield className="h-3 w-3 mr-1" />
                        Verified
                      </>
                    ) : (
                      'Pending Verification'
                    )}
                  </Badge>
                </div>
                <p className="text-muted-foreground capitalize">{roleLabel}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Mail className="h-4 w-4" />
                    {profile.email}
                  </span>
                  {profile.phone && (
                    <span className="flex items-center gap-1">
                      <Phone className="h-4 w-4" />
                      {profile.phone}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Edit Profile Card */}
        <Card>
          <CardHeader>
            <CardTitle>Edit Profile</CardTitle>
            <CardDescription>Update your profile information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="organization_name">
                  <Building className="h-4 w-4 inline mr-2" />
                  Organization Name
                </Label>
                <Input
                  id="organization_name"
                  value={formData.organization_name}
                  onChange={(e) =>
                    setFormData({ ...formData, organization_name: e.target.value })
                  }
                  placeholder="Your organization name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact_person">
                  Contact Person
                </Label>
                <Input
                  id="contact_person"
                  value={formData.contact_person}
                  onChange={(e) =>
                    setFormData({ ...formData, contact_person: e.target.value })
                  }
                  placeholder="Full name"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">
                <Phone className="h-4 w-4 inline mr-2" />
                Phone Number
              </Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+1 (555) 000-0000"
              />
            </div>

            {(profile.role === 'recycling_plant' || profile.role === 'ngo') && (
              <div className="space-y-2">
                <Label htmlFor="facility_address">
                  <MapPin className="h-4 w-4 inline mr-2" />
                  Facility Address
                </Label>
                <Textarea
                  id="facility_address"
                  value={formData.facility_address}
                  onChange={(e) =>
                    setFormData({ ...formData, facility_address: e.target.value })
                  }
                  placeholder="Street address, city, state, zip code"
                  rows={3}
                />
              </div>
            )}

            {profile.role === 'ngo' && (
              <div className="space-y-2">
                <Label htmlFor="operational_areas">Operational Areas</Label>
                <Textarea
                  id="operational_areas"
                  value={formData.operational_areas}
                  onChange={(e) =>
                    setFormData({ ...formData, operational_areas: e.target.value })
                  }
                  placeholder="List the areas where your organization operates"
                  rows={3}
                />
              </div>
            )}

            <Separator />

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => refreshProfile()}>
                Reset
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Account Information */}
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>Read-only account details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">User ID</Label>
                <p className="font-mono text-sm mt-1">{profile.user_id}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Account Created</Label>
                <p className="text-sm mt-1">
                  {profile.created_at
                    ? new Date(profile.created_at).toLocaleDateString()
                    : 'N/A'}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Email</Label>
                <p className="text-sm mt-1">{profile.email}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Role</Label>
                <p className="text-sm mt-1 capitalize">{roleLabel}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}