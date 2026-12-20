
import { supabase } from '@/lib/supabase';

import type {
  ReviewRow,
  ReviewCandidate,
} from '@/services/reviews';

export interface PeerReviewOverview {
  averageRating: number | null;
  reviewCount: number;
  ownReview: ReviewRow | null;
  canReview: boolean;
}

export async function getPeerReviewOverview(
  viewerId: string,
  peerId: string
): Promise<PeerReviewOverview> {

  const [rating, ownReview, candidates] =
    await Promise.all([

      supabase
        .from('student_ratings')
        .select('average_rating, review_count')
        .eq('student_id', peerId)
        .maybeSingle(),

      supabase
        .from('reviews')
        .select('*')
        .eq('reviewer_id', viewerId)
        .eq('reviewee_id', peerId)
        .maybeSingle(),

      supabase.rpc('get_skillo_review_candidates'),

    ]);

  if (rating.error) throw rating.error;
  if (ownReview.error) throw ownReview.error;
  if (candidates.error) throw candidates.error;

  const reviewCount = Number(
    rating.data?.review_count ?? 0
  );

  const averageRating =
    rating.data?.average_rating == null ||
    reviewCount === 0
      ? null
      : Number(rating.data.average_rating);

  const eligibleStudents =
    (candidates.data ?? []) as ReviewCandidate[];

  return {
    averageRating,

    reviewCount,

    ownReview:
      (ownReview.data as ReviewRow | null) ?? null,

    canReview:
      viewerId !== peerId &&
      eligibleStudents.some(
        (student) => student.id === peerId
      ),
  };
}
