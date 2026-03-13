import { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Modal } from '@/components/shared/Modal';
import { SkeletonLoader } from '@/components/shared/SkeletonLoader';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { CheckCircle2, XCircle, Eye, FileText } from 'lucide-react';

interface PendingUser {
  id: string;
  email: string;
  full_name: string;
  role: 'recycler' | 'company' | 'ngo';
  verified: boolean;
  created_at: string;
  verification_document: string | null;
}

export const UserManagement = () => {
  const [users, setUsers] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<PendingUser | null>(null);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    loadUsers();
    setupRealtimeSubscription();
  }, []);

  const loadUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('verified', false)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setUsers(data || []);
    } catch (error: any) {
      console.error('Error loading users:', error);
      toast.error('Error loading users', { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel('user_management_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
        },
        () => {
          loadUsers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleApprove = async (userId: string) => {
    setProcessingId(userId);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ verified: true })
        .eq('id', userId);

      if (error) throw error;

      toast.success('User approved successfully!');
      loadUsers();
    } catch (error: any) {
      toast.error('Error approving user', { description: error.message });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (profileId: string) => {
    setProcessingId(profileId);
    try {
      // ✅ FIXED: First get the auth user_id from the profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('id', profileId)
        .single();

      if (profileError) throw profileError;

      if (!profile?.user_id) {
        throw new Error('User ID not found in profile');
      }

      // Then delete the auth user using the correct user_id
      const { error } = await supabase.auth.admin.deleteUser(profile.user_id);

      if (error) throw error;

      toast.success('User rejected and removed');
      loadUsers();
    } catch (error: any) {
      toast.error('Error rejecting user', { description: error.message });
    } finally {
      setProcessingId(null);
    }
  };

  const getDocumentUrl = (path: string | null) => {
    if (!path) return null;
    const { data } = supabase.storage.from('verification-documents').getPublicUrl(path);
    return data.publicUrl;
  };

  if (loading) {
    return <SkeletonLoader variant="table" count={5} />;
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Pending User Approvals</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      No pending users
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.full_name || '-'}</TableCell>
                      <TableCell className="capitalize">{user.role}</TableCell>
                      <TableCell>
                        {format(new Date(user.created_at), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status="unverified" />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {user.verification_document && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedUser(user);
                                setDocModalOpen(true);
                              }}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View Doc
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleApprove(user.id)}
                            disabled={processingId === user.id}
                          >
                            <CheckCircle2 className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleReject(user.id)}
                            disabled={processingId === user.id}
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Modal
        open={docModalOpen}
        onOpenChange={setDocModalOpen}
        title="Verification Document"
        description={`Document for ${selectedUser?.email}`}
      >
        {selectedUser && selectedUser.verification_document && (
          <div className="space-y-4">
            {getDocumentUrl(selectedUser.verification_document) && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <FileText className="w-4 h-4" />
                  Document Preview
                </div>
                <iframe
                  src={getDocumentUrl(selectedUser.verification_document) || ''}
                  className="w-full h-96 border rounded-md"
                  title="Document Preview"
                />
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    const url = getDocumentUrl(selectedUser.verification_document);
                    if (url) window.open(url, '_blank');
                  }}
                >
                  Open in New Tab
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
};

