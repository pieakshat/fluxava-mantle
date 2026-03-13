import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { initializeStorageBuckets } from '@/lib/storage-setup';
import { Loader2, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

export const StorageSetup = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message?: string } | null>(null);

  const handleInitialize = async () => {
    setLoading(true);
    setResult(null);

    try {
      const response = await initializeStorageBuckets();
      
      if (response.success) {
        setResult({
          success: true,
          message: 'Storage buckets initialized successfully! Check the console for details.',
        });
        toast.success('Storage buckets ready!');
      } else {
        setResult({
          success: false,
          message: 'Failed to initialize some storage buckets. Check console for errors.',
        });
        toast.error('Storage initialization incomplete');
      }
    } catch (error: any) {
      setResult({
        success: false,
        message: error.message || 'An error occurred during initialization',
      });
      toast.error('Initialization failed', { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Storage Buckets Setup</CardTitle>
        <CardDescription>
          Initialize storage buckets for file uploads. This only needs to be done once.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>One-time Setup</AlertTitle>
          <AlertDescription>
            This will create the following storage buckets:
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li><strong>recycling-proofs</strong> - For recycling event photos (public, 5MB limit)</li>
              <li><strong>company-documents</strong> - For company licenses (private, 10MB limit)</li>
              <li><strong>ngo-documents</strong> - For NGO documents (private, 10MB limit)</li>
              <li><strong>plant-documents</strong> - For recycling plant licenses (private, 10MB limit)</li>
              <li><strong>avatars</strong> - For user profile pictures (public, 2MB limit)</li>
            </ul>
            <p className="mt-2 text-sm">
              If buckets already exist, this operation will skip them safely.
            </p>
          </AlertDescription>
        </Alert>

        {result && (
          <Alert variant={result.success ? 'default' : 'destructive'}>
            {result.success ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
            <AlertTitle>{result.success ? 'Success' : 'Error'}</AlertTitle>
            <AlertDescription>{result.message}</AlertDescription>
          </Alert>
        )}

        <Button onClick={handleInitialize} disabled={loading} className="w-full">
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Initializing Storage Buckets...
            </>
          ) : (
            'Initialize Storage Buckets'
          )}
        </Button>

        <div className="text-sm text-muted-foreground">
          <p className="font-medium mb-2">Troubleshooting:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>If you get permission errors, ensure you're logged in as an admin</li>
            <li>Check the browser console (F12) for detailed error messages</li>
            <li>Buckets can also be created manually in the Supabase dashboard</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};