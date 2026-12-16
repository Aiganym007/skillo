import type { Student, MatchResult } from '@/types';

const byId = new Map<string, Student>();

export function indexStudents(students: Student[]) {
  students.forEach((s) => byId.set(s.id, s));
}

export function getStudent(id: string): Student | undefined {
  return byId.get(id) ?? undefined;
}

const overlap = <T,>(a: T[], b: T[]) => a.filter((x) => b.includes(x));

export function computeMatch(me: Student, other: Student): MatchResult {
  const sharedInterests = overlap(me.interests.map(lower), other.interests.map(lower));
  const youCanLearn = overlap(other.skillsToTeach.map(lower), me.skillsToLearn.map(lower));
  const youCanTeach = overlap(other.skillsToLearn.map(lower), me.skillsToTeach.map(lower));
  const sharedDays = overlap(me.availability, other.availability);

  let score = 20;
  if (sharedInterests.length) score += Math.min(sharedInterests.length * 12, 30);
  if (youCanLearn.length) score += 25;
  if (youCanTeach.length) score += 15;
  score += Math.min(sharedDays.length * 3, 10);
  if (me.university === other.university) score += 5;

  return {
    student: other,
    score: Math.min(score, 99),
    sharedInterests,
    youCanLearn,
    youCanTeach,
    sharedDays,
  };
}

const lower = (s: string) => s.trim().toLowerCase();
