import { supabase } from '@/lib/supabase';

export interface ReviewRow {
  id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string;
  created_at: string;
  updated_at: string;
}

export interface Review extends ReviewRow {
  studentName: string | null;
}

export interface ReviewCandidate {
  id: string;
  full_name: string;
}

export interface ReviewInput {
  rating: number;
  comment: string;
}

export interface ReviewOverview {
  received: Review[];
  sent: Review[];
  candidates: ReviewCandidate[];
  averageRating: number | null;
  reviewCount: number;
}

export async function getReviewOverview(
  userId: string
): Promise<ReviewOverview> {

  const [received, sent, candidates, rating] =
    await Promise.all([
      supabase
        .from('reviews')
        .select('*')
        .eq('reviewee_id', userId)
        .order('created_at', { ascending: false }),

      supabase
        .from('reviews')
        .select('*')
        .eq('reviewer_id', userId)
        .order('created_at', { ascending: false }),

      supabase.rpc('get_skillo_review_candidates'),

      supabase
        .from('student_ratings')
        .select('average_rating, review_count')
        .eq('student_id', userId)
        .maybeSingle(),
    ]);

  if (received.error) throw received.error;
  if (sent.error) throw sent.error;
  if (candidates.error) throw candidates.error;
  if (rating.error) throw rating.error;

  const receivedRows = (received.data ?? []) as ReviewRow[];
  const sentRows = (sent.data ?? []) as ReviewRow[];

  const studentIds = [
    ...new Set([
      ...receivedRows.map((row) => row.reviewer_id),
      ...sentRows.map((row) => row.reviewee_id),
    ]),
  ];

  const names = new Map<string, string>();

  if (studentIds.length > 0) {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', studentIds);

    if (error) throw error;

    (data ?? []).forEach((student) => {
      if (student.full_name) {
        names.set(student.id, student.full_name);
      }
    });
  }

  return {
    received: receivedRows.map((row) => ({
      ...row,
      studentName: names.get(row.reviewer_id) ?? null,
    })),

    sent: sentRows.map((row) => ({
      ...row,
      studentName: names.get(row.reviewee_id) ?? null,
    })),

    candidates: (candidates.data ?? []) as ReviewCandidate[],

    averageRating: rating.data
      ? Number(rating.data.average_rating)
      : null,

    reviewCount: rating.data
      ? Number(rating.data.review_count)
      : 0,
  };
}

export async function createReview(
  revieweeId: string,
  input: ReviewInput
): Promise<void> {

  const { error } = await supabase
    .from('reviews')
    .insert({
      reviewee_id: revieweeId,
      rating: input.rating,
      comment: input.comment,
    })
    .select('id')
    .single();

  if (error) throw error;
}

export async function updateReview(
  reviewId: string,
  input: ReviewInput
): Promise<void> {

  const { error } = await supabase
    .from('reviews')
    .update({
      rating: input.rating,
      comment: input.comment,
    })
    .eq('id', reviewId)
    .select('id')
    .single();

  if (error) throw error;
}

export async function deleteReview(
  reviewId: string
): Promise<void> {

  const { error } = await supabase
    .from('reviews')
    .delete()
    .eq('id', reviewId)
    .select('id')
    .single();

  if (error) throw error;
}