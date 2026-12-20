
import { supabase } from '@/lib/supabase';

type GeneralKind =
  | 'friend-request'
  | 'friend-accepted'
  | 'achievement'
  | 'review'
  | 'message';

export type NotificationKind =
  | GeneralKind
  | 'meetup-updated'
  | 'meetup-cancelled';

export interface NotificationItem {
  id: string;
  source: 'general' | 'meetup';
  kind: NotificationKind;
  entityId: string;
  meetupTitle?: string;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationFeed {
  items: NotificationItem[];
  unread: number;
}

interface GeneralRow {
  id: string;
  kind: GeneralKind;
  entity_id: string;
  created_at: string;
  read_at: string | null;
}

interface MeetupRow {
  id: string;
  kind: 'updated' | 'cancelled';
  meetup_id: string;
  meetup_title: string;
  created_at: string;
  read_at: string | null;
}

// Load persistent activity notifications.
// Messages are handled separately by the messaging system.

export async function getNotificationFeed(
  userId: string
): Promise<NotificationFeed> {
  const [
    general,
    meetups,
    generalUnread,
    meetupUnread,
  ] = await Promise.all([

    supabase
      .from('notifications')
      .select('id, kind, entity_id, created_at, read_at')
      .eq('recipient_id', userId)
      .neq('kind', 'message')
      .order('created_at', { ascending: false })
      .limit(30),

    supabase
      .from('meetup_notifications')
      .select('id, kind, meetup_id, meetup_title, created_at, read_at')
      .eq('recipient_id', userId)
      .order('created_at', { ascending: false })
      .limit(30),

    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_id', userId)
      .neq('kind', 'message')
      .is('read_at', null),

    supabase
      .from('meetup_notifications')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_id', userId)
      .is('read_at', null),

  ]);

  if (general.error) throw general.error;
  if (meetups.error) throw meetups.error;
  if (generalUnread.error) throw generalUnread.error;
  if (meetupUnread.error) throw meetupUnread.error;

  const generalItems: NotificationItem[] =
    ((general.data ?? []) as GeneralRow[]).map((row) => ({
      id: row.id,
      source: 'general',
      kind: row.kind,
      entityId: row.entity_id,
      createdAt: row.created_at,
      readAt: row.read_at,
    }));

  const meetupItems: NotificationItem[] =
    ((meetups.data ?? []) as MeetupRow[]).map((row) => ({
      id: row.id,
      source: 'meetup',
      kind:
        row.kind === 'cancelled'
          ? 'meetup-cancelled'
          : 'meetup-updated',
      entityId: row.meetup_id,
      meetupTitle: row.meetup_title,
      createdAt: row.created_at,
      readAt: row.read_at,
    }));

  const items = [...generalItems, ...meetupItems]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )
    .slice(0, 30);

  return {
    items,
    unread:
      (generalUnread.count ?? 0) +
      (meetupUnread.count ?? 0),
  };
}

// Mark one activity notification as read.

export async function markNotificationRead(
  notification: NotificationItem,
  userId: string
): Promise<void> {
  if (notification.readAt) return;

  if (notification.source === 'meetup') {
    const { error } = await supabase.rpc(
      'read_meetup_notification',
      {
        p_id: notification.id,
      }
    );

    if (error) throw error;

    return;
  }

  const { error } = await supabase
    .from('notifications')
    .update({
      read_at: new Date().toISOString(),
    })
    .eq('id', notification.id)
    .eq('recipient_id', userId)
    .is('read_at', null);

  if (error) throw error;
}

// Mark all activity notifications as read.
// This does not mark private chat messages as read.

export async function markAllNotificationsRead(
  userId: string
): Promise<void> {
  const meetupIds: string[] = [];
  const pageSize = 100;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('meetup_notifications')
      .select('id')
      .eq('recipient_id', userId)
      .is('read_at', null)
      .order('id')
      .range(offset, offset + pageSize - 1);

    if (error) throw error;

    const rows = data ?? [];

    meetupIds.push(...rows.map((row) => row.id));

    if (rows.length < pageSize) break;
  }

  const { error } = await supabase
    .from('notifications')
    .update({
      read_at: new Date().toISOString(),
    })
    .eq('recipient_id', userId)
    .neq('kind', 'message')
    .is('read_at', null);

  if (error) throw error;

  for (let i = 0; i < meetupIds.length; i += 10) {
    await Promise.all(
      meetupIds.slice(i, i + 10).map(async (id) => {
        const { error } = await supabase.rpc(
          'read_meetup_notification',
          {
            p_id: id,
          }
        );

        if (error) throw error;
      })
    );
  }
}
