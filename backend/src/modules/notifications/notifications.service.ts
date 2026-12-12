import { Prisma, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/AppError.js';
import type { ListNotificationsQuery, SendNotificationInput } from './notifications.schemas.js';

function formatNotification(
  row: {
    id: string;
    userId: string;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: Date;
    user?: { id: string; fullName: string; email: string; role: UserRole };
  },
  channel: 'EMAIL' | 'SMS' | 'IN_APP' = 'IN_APP',
) {
  return {
    id: row.id,
    recipientUserId: row.userId,
    channel,
    subject: row.title,
    message: row.message,
    status: row.isRead ? ('READ' as const) : ('SENT' as const),
    sentAt: row.createdAt.toISOString(),
    readAt: row.isRead ? row.createdAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    recipientUser: row.user,
  };
}

export async function listNotifications(
  query: ListNotificationsQuery,
  requester: { userId: string; role: UserRole },
) {
  const where: Prisma.NotificationWhereInput = {};

  if (requester.role === UserRole.MEMBER) {
    where.userId = requester.userId;
  }
  if (query.status === 'READ') {
    where.isRead = true;
  } else if (query.status === 'UNREAD') {
    where.isRead = false;
  }

  const rows = await prisma.notification.findMany({
    where,
    take: query.limit,
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: { id: true, fullName: true, email: true, role: true },
      },
    },
  });

  return rows.map((r) => formatNotification(r, query.channel ?? 'IN_APP'));
}

export async function dispatchNotification(input: SendNotificationInput, actorId: string) {
  const recipient = await prisma.user.findUnique({ where: { id: input.recipientUserId } });
  if (!recipient) {
    throw new AppError('Recipient user not found', 404, 'USER_NOT_FOUND');
  }

  const created = await prisma.notification.create({
    data: {
      userId: recipient.id,
      title: input.subject,
      message: input.message,
      isRead: false,
    },
    include: {
      user: {
        select: { id: true, fullName: true, email: true, role: true },
      },
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId,
      action: 'NOTIFICATION_SENT',
      entityType: 'Notification',
      entityId: created.id,
      metadata: {
        recipientEmail: recipient.email,
        channel: input.channel,
        subject: input.subject,
      },
    },
  });

  return formatNotification(created, input.channel);
}

export async function markNotificationRead(
  notificationId: string,
  requester: { userId: string; role: UserRole },
) {
  const item = await prisma.notification.findUnique({ where: { id: notificationId } });
  if (!item) {
    throw new AppError('Notification not found', 404, 'NOTIFICATION_NOT_FOUND');
  }

  if (requester.role === UserRole.MEMBER && item.userId !== requester.userId) {
    throw new AppError('Cannot access another user’s notification', 403, 'FORBIDDEN');
  }

  const updated = await prisma.notification.update({
    where: { id: item.id },
    data: { isRead: true },
  });

  return formatNotification(updated, 'IN_APP');
}