import { supabase } from '@/lib/supabase';

export interface LearningGoal {
  id: string;
  user_id: string;
  skill: string;
  milestone: string;
  deadline: string;
  progress: number;
  created_at: string;
  completed_at: string | null;
}

export interface GoalInput {
  skill: string;
  milestone: string;
  deadline: string;
  progress: number;
}

export async function getLearningGoals(): Promise<LearningGoal[]> {
  const { data, error } = await supabase
    .from('learning_goals')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []) as LearningGoal[];
}

export async function createLearningGoal(
  goal: GoalInput
): Promise<LearningGoal> {
  const { data, error } = await supabase
    .from('learning_goals')
    .insert(goal)
    .select()
    .single();

  if (error) throw error;

  return data as LearningGoal;
}

export async function updateLearningGoal(
  id: string,
  goal: GoalInput
): Promise<LearningGoal> {
  const { data, error } = await supabase
    .from('learning_goals')
    .update(goal)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  return data as LearningGoal;
}

export async function deleteLearningGoal(
  id: string
): Promise<void> {
  const { error } = await supabase
    .from('learning_goals')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw error;
}
export interface AchievementProgress {
  id: string;
  name: string;
  description: string;
  icon: string;
  metric: string;
  target: number;
  progress: number;
  earned: boolean;
  earnedAt: string | null;
}

export async function getAchievementProgress():
  Promise<AchievementProgress[]> {

  const [definitions, earned, completed] = await Promise.all([
    supabase
      .from('achievements')
      .select('*')
      .eq('metric', 'completed_goals')
      .order('target', { ascending: true }),

    supabase
      .from('user_achievements')
      .select('achievement_id, earned_at'),

    supabase
      .from('learning_goals')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq('progress', 100),
  ]);

  if (definitions.error) throw definitions.error;
  if (earned.error) throw earned.error;
  if (completed.error) throw completed.error;

  const completedCount = completed.count ?? 0;

  const earnedMap = new Map<string, string>(
    (earned.data ?? []).map((item) => [
      item.achievement_id,
      item.earned_at,
    ] as const)
  );

  return (definitions.data ?? []).map((achievement) => {
    const earnedAt = earnedMap.get(achievement.id) ?? null;

    return {
      id: achievement.id,
      name: achievement.name,
      description: achievement.description,
      icon: achievement.icon,
      metric: achievement.metric,
      target: achievement.target,
      progress: earnedAt
        ? achievement.target
        : Math.min(completedCount, achievement.target),
      earned: earnedAt !== null,
      earnedAt,
    };
  });
}