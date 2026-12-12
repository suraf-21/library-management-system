import { z } from 'zod';

export const channelEnum = z.enum(['EMAIL', 'SMS', 'IN_APP']);
export const notificationFilterStatusEnum = z.enum(['UNREAD', 'READ']);

export const listNotificationsQuerySchema = z.object({
  status: notificationFilterStatusEnum.optional(),
  channel: channelEnum.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(25),
});

export const sendNotificationSchema = z.object({
  recipientUserId: z.string().uuid('Valid recipientUserId is required'),
  channel: channelEnum.default('IN_APP'),
  subject: z.string().trim().min(2).max(160),
  message: z.string().trim().min(3).max(1000),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;
export type SendNotificationInput = z.infer<typeof sendNotificationSchema>;