import webpush from 'web-push';

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  badgeCount?: number;
}

export function isWebPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
      process.env.VAPID_PRIVATE_KEY &&
      process.env.VAPID_SUBJECT
  );
}

export async function sendWebPush(
  subscription: webpush.PushSubscription,
  payload: PushPayload
): Promise<boolean> {
  if (!isWebPushConfigured()) return false;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );
  await webpush.sendNotification(subscription, JSON.stringify(payload));
  return true;
}
