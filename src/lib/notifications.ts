import { supabase } from './supabase';
import { log } from './logger';

export interface CreateNotificationParams {
  userId: string;
  profileId: string;
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  category?: 'general' | 'recycling' | 'credits' | 'marketplace' | 'compliance' | 'system';
  link?: string;
  metadata?: Record<string, any>;
}

/**
 * Create a notification for a user
 */
export const createNotification = async (params: CreateNotificationParams) => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: params.userId,
        profile_id: params.profileId,
        title: params.title,
        message: params.message,
        type: params.type || 'info',
        category: params.category || 'general',
        link: params.link,
        metadata: params.metadata,
      })
      .select()
      .single();

    if (error) throw error;

    log.info('Notification created:', data);
    return { data, error: null };
  } catch (error) {
    log.error('Error creating notification:', error);
    return { data: null, error };
  }
};

/**
 * Create bulk notifications for multiple users
 */
export const createBulkNotifications = async (notifications: CreateNotificationParams[]) => {
  try {
    const notificationsData = notifications.map(n => ({
      user_id: n.userId,
      profile_id: n.profileId,
      title: n.title,
      message: n.message,
      type: n.type || 'info',
      category: n.category || 'general',
      link: n.link,
      metadata: n.metadata,
    }));

    const { data, error } = await supabase
      .from('notifications')
      .insert(notificationsData)
      .select();

    if (error) throw error;

    log.info(`Created ${data.length} notifications`);
    return { data, error: null };
  } catch (error) {
    log.error('Error creating bulk notifications:', error);
    return { data: null, error };
  }
};

/**
 * Notify all admins about a system event
 */
export const notifyAdmins = async (
  title: string,
  message: string,
  type: 'info' | 'success' | 'warning' | 'error' = 'info',
  link?: string
) => {
  try {
    // Get all admin profiles
    const { data: adminProfiles, error: fetchError } = await supabase
      .from('profiles')
      .select('id, user_id')
      .eq('role', 'admin');

    if (fetchError) throw fetchError;

    if (!adminProfiles || adminProfiles.length === 0) {
      log.warn('No admin profiles found');
      return { data: null, error: null };
    }

    const notifications = adminProfiles.map(profile => ({
      userId: profile.user_id,
      profileId: profile.id,
      title,
      message,
      type,
      category: 'system' as const,
      link,
    }));

    return await createBulkNotifications(notifications);
  } catch (error) {
    log.error('Error notifying admins:', error);
    return { data: null, error };
  }
};

/**
 * Notify user about recycling event status change
 */
export const notifyRecyclingEventStatus = async (
  userId: string,
  profileId: string,
  status: string,
  weight: number,
  plasticType: string
) => {
  const statusMessages: Record<string, { title: string; message: string; type: 'info' | 'success' | 'warning' | 'error' }> = {
    pending: {
      title: 'Recycling Event Submitted',
      message: `Your recycling event for ${weight} kg of ${plasticType} has been submitted for verification.`,
      type: 'info',
    },
    verified: {
      title: 'Recycling Event Verified',
      message: `Your recycling event for ${weight} kg of ${plasticType} has been verified. Credits are being minted.`,
      type: 'success',
    },
    rejected: {
      title: 'Recycling Event Rejected',
      message: `Your recycling event for ${weight} kg of ${plasticType} was rejected. Please check the details and resubmit.`,
      type: 'warning',
    },
  };

  const statusInfo = statusMessages[status] || statusMessages.pending;

  return await createNotification({
    userId,
    profileId,
    title: statusInfo.title,
    message: statusInfo.message,
    type: statusInfo.type,
    category: 'recycling',
    link: '/recycler/credit-history',
  });
};

/**
 * Notify user about credit minting completion
 */
export const notifyCreditMinting = async (
  userId: string,
  profileId: string,
  credits: number,
  transactionHash?: string
) => {
  return await createNotification({
    userId,
    profileId,
    title: 'Credits Minted Successfully',
    message: `${credits} plastic credits have been minted to your wallet.`,
    type: 'success',
    category: 'credits',
    link: '/recycler/credit-history',
    metadata: {
      credits,
      transactionHash,
    },
  });
};

/**
 * Notify user about offset request status
 */
export const notifyOffsetRequest = async (
  userId: string,
  profileId: string,
  action: 'created' | 'fulfilled' | 'cancelled',
  quantityKg: number
) => {
  const messages = {
    created: {
      title: 'Offset Request Created',
      message: `Your offset request for ${quantityKg} kg has been created and is open for recyclers.`,
      type: 'info' as const,
    },
    fulfilled: {
      title: 'Offset Request Fulfilled',
      message: `Your offset request for ${quantityKg} kg has been fulfilled. The certificate is ready.`,
      type: 'success' as const,
    },
    cancelled: {
      title: 'Offset Request Cancelled',
      message: `Your offset request for ${quantityKg} kg has been cancelled.`,
      type: 'warning' as const,
    },
  };

  const messageInfo = messages[action];

  return await createNotification({
    userId,
    profileId,
    title: messageInfo.title,
    message: messageInfo.message,
    type: messageInfo.type,
    category: 'marketplace',
    link: '/company/request-offset',
  });
};

/**
 * Notify user about pickup request status
 */
export const notifyPickupRequest = async (
  userId: string,
  profileId: string,
  status: 'pending' | 'accepted' | 'rejected' | 'completed',
  quantityRequested: number
) => {
  const statusMessages = {
    pending: {
      title: 'Pickup Request Submitted',
      message: `Your pickup request for ${quantityRequested} kg has been submitted to the NGO.`,
      type: 'info' as const,
    },
    accepted: {
      title: 'Pickup Request Accepted',
      message: `Your pickup request for ${quantityRequested} kg has been accepted by the NGO.`,
      type: 'success' as const,
    },
    rejected: {
      title: 'Pickup Request Rejected',
      message: `Your pickup request for ${quantityRequested} kg has been rejected by the NGO.`,
      type: 'warning' as const,
    },
    completed: {
      title: 'Pickup Completed',
      message: `The pickup of ${quantityRequested} kg has been completed successfully.`,
      type: 'success' as const,
    },
  };

  const statusInfo = statusMessages[status];

  return await createNotification({
    userId,
    profileId,
    title: statusInfo.title,
    message: statusInfo.message,
    type: statusInfo.type,
    category: 'marketplace',
    link: '/recycler/ngo-marketplace',
  });
};
