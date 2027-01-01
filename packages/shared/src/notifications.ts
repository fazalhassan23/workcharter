import { z } from 'zod';

export const notificationKindSchema = z.enum(['ASSIGNED', 'MENTIONED', 'COMMENTED', 'CHANGED']);
export type NotificationKind = z.infer<typeof notificationKindSchema>;

export const notificationSchema = z.object({
  id: z.string(),
  kind: notificationKindSchema,
  actor: z.string(),
  itemKey: z.string(),
  itemTitle: z.string(),
  createdAt: z.string(),
  read: z.boolean(),
});
export type Notification = z.infer<typeof notificationSchema>;

export const watchSchema = z.object({ watching: z.boolean() });
export type Watch = z.infer<typeof watchSchema>;

/** How each kind of notification reads, between the actor and the item. */
export const NOTIFICATION_PHRASES: Record<NotificationKind, string> = {
  ASSIGNED: 'assigned you to',
  MENTIONED: 'mentioned you on',
  COMMENTED: 'commented on',
  CHANGED: 'changed',
};
