import type { Student } from '@/types';

const byId = new Map<string, Student>();

export function indexStudents(students: Student[]) {
  students.forEach((s) => byId.set(s.id, s));
}

export function getStudent(id: string): Student | undefined {
  return byId.get(id) ?? undefined;
}

// This index is used by the remaining demo social features.
