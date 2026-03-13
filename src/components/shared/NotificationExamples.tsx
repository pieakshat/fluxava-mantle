/**
 * Example: How to trigger notifications from your components
 * 
 * This file demonstrates how to use the notification system
 * throughout your application.
 */

import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { 
  createNotification,
  notifyRecyclingEventStatus,
  notifyCreditMinting,
  notifyOffsetRequest,
  notifyPickupRequest,
  notifyAdmins,
} from '@/lib/notifications';
import { toast } from '@/hooks/use-toast';

export const NotificationExamples = () => {
  const { user, profile } = useAuth();

  // Example 1: Create a custom notification
  const handleCustomNotification = async () => {
    if (!user || !profile) return;

    await createNotification({
      userId: user.id,
      profileId: profile.id,
      title: 'Custom Notification',
      message: 'This is a custom notification triggered manually',
      type: 'info',
      category: 'general',
      link: '/dashboard',
    });

    toast({
      title: 'Success',
      description: 'Custom notification created',
    });
  };

  // Example 2: Notify about recycling event
  const handleRecyclingNotification = async () => {
    if (!user || !profile) return;

    await notifyRecyclingEventStatus(
      user.id,
      profile.id,
      'verified',
      150, // 150 kg
      'PET'
    );

    toast({
      title: 'Success',
      description: 'Recycling event notification sent',
    });
  };

  // Example 3: Notify about credit minting
  const handleCreditNotification = async () => {
    if (!user || !profile) return;

    await notifyCreditMinting(
      user.id,
      profile.id,
      100, // 100 credits
      '0x1234567890abcdef' // transaction hash
    );

    toast({
      title: 'Success',
      description: 'Credit minting notification sent',
    });
  };

  // Example 4: Notify about offset request
  const handleOffsetNotification = async () => {
    if (!user || !profile) return;

    await notifyOffsetRequest(
      user.id,
      profile.id,
      'created',
      500 // 500 kg
    );

    toast({
      title: 'Success',
      description: 'Offset request notification sent',
    });
  };

  // Example 5: Notify about pickup request
  const handlePickupNotification = async () => {
    if (!user || !profile) return;

    await notifyPickupRequest(
      user.id,
      profile.id,
      'accepted',
      250 // 250 kg
    );

    toast({
      title: 'Success',
      description: 'Pickup request notification sent',
    });
  };

  // Example 6: Notify all admins
  const handleAdminNotification = async () => {
    await notifyAdmins(
      'System Alert',
      'This is a system-wide notification for all administrators',
      'warning',
      '/admin/dashboard'
    );

    toast({
      title: 'Success',
      description: 'Admin notification sent',
    });
  };

  return (
    <div className="space-y-4 p-6">
      <h2 className="text-2xl font-bold mb-4">Notification System Examples</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Button onClick={handleCustomNotification} variant="outline">
          Send Custom Notification
        </Button>

        <Button onClick={handleRecyclingNotification} variant="outline">
          Send Recycling Notification
        </Button>

        <Button onClick={handleCreditNotification} variant="outline">
          Send Credit Notification
        </Button>

        <Button onClick={handleOffsetNotification} variant="outline">
          Send Offset Notification
        </Button>

        <Button onClick={handlePickupNotification} variant="outline">
          Send Pickup Notification
        </Button>

        <Button onClick={handleAdminNotification} variant="outline">
          Send Admin Notification
        </Button>
      </div>

      <div className="mt-8 p-4 bg-muted rounded-lg">
        <h3 className="font-semibold mb-2">Usage in Your Code:</h3>
        <pre className="text-xs overflow-x-auto">
{`// Import the notification function
import { notifyCreditMinting } from '@/lib/notifications';

// Use it in your component
const handleMintCredits = async () => {
  // ... your minting logic ...
  
  // Notify the user
  await notifyCreditMinting(
    userId,
    profileId,
    creditAmount,
    transactionHash
  );
};`}
        </pre>
      </div>
    </div>
  );
};
