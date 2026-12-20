import { supabase } from '@/lib/supabase';

export interface AdminUser {
  id: string;
  full_name: string;
  university: string | null;
  degree: string | null;
  setup_complete: boolean;
  created_at: string;
  role: 'student' | 'admin';
}

export interface AdminMeetup {
  id: string;
  title: string;
  category: string;
  starts_at: string;
  cancelled_at: string | null;
  organizer_name: string | null;
}

export interface AdminReview {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
  reviewer_name: string | null;
  reviewee_name: string | null;
}

export interface AdminSnapshot {
  counts: {
    users: number;
    meetups: number;
    reviews: number;
    announcements: number;
  };
  users: AdminUser[];
  meetups: AdminMeetup[];
  reviews: AdminReview[];
}

export interface AnnouncementInput {
  title_en: string;
  title_ru: string;
  title_kk: string;
  body_en: string;
  body_ru: string;
  body_kk: string;
  is_published: boolean;
}

export interface Announcement extends AnnouncementInput {
  id: string;
  created_at: string;
  updated_at: string;
}

// Protected admin dashboard data

export async function getAdminSnapshot(): Promise<AdminSnapshot> {
  const { data, error } = await supabase.rpc(
    'get_skillo_admin_snapshot'
  );

  if (error) throw error;

  if (!data) {
    throw new Error('Admin data is unavailable');
  }

  return data as AdminSnapshot;
}

// Read announcements

export async function getAnnouncements(
  publishedOnly = false
): Promise<Announcement[]> {

  let query = supabase
    .from('announcements')
    .select('*')
    .order('created_at', { ascending: false });

  if (publishedOnly) {
    query = query.eq('is_published', true);
  }

  const { data, error } = await query.limit(
    publishedOnly ? 5 : 100
  );

  if (error) throw error;

  return (data ?? []) as Announcement[];
}

// Create announcement

export async function createAnnouncement(
  input: AnnouncementInput
): Promise<void> {

  const { error } = await supabase
    .from('announcements')
    .insert(input)
    .select('id')
    .single();

  if (error) throw error;
}

// Update announcement

export async function updateAnnouncement(
  id: string,
  input: AnnouncementInput
): Promise<void> {

  const { error } = await supabase
    .from('announcements')
    .update(input)
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw error;
}

// Delete announcement

export async function deleteAnnouncement(
  id: string
): Promise<void> {

  const { error } = await supabase
    .from('announcements')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw error;
}

// Moderate reviews

export async function deleteAdminReview(
  id: string
): Promise<void> {

  const { error } = await supabase
    .from('reviews')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw error;
}