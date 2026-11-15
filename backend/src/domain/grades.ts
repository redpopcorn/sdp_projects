// Pure domain utilities for academic grading

export const GRADE_POINTS: Record<string, number> = {
  'A+': 4.0,
  A: 4.0,
  'A-': 3.7,
  'B+': 3.3,
  B: 3.0,
  'B-': 2.7,
  'C+': 2.3,
  C: 2.0,
  'C-': 1.7,
  'D+': 1.3,
  D: 1.0,
  'D-': 0.7,
  F: 0.0,
  TR: 4.0, // Transfer credit satisfies prerequisites
  P: 2.0, // Pass
  W: 0.0, // Withdrawn - non-credit
  I: 0.0, // Incomplete
};

export function gradeToPoints(grade: string | null | undefined): number {
  if (!grade) return 0.0;
  const normalized = grade.trim().toUpperCase();
  return GRADE_POINTS[normalized] ?? 0.0;
}

export function isNonPassingGrade(grade: string | null | undefined): boolean {
  if (!grade) return true;
  const normalized = grade.trim().toUpperCase();
  return normalized === 'F' || normalized === 'W' || normalized === 'I';
}

export function satisfiesMinGrade(
  studentGrade: string | null | undefined,
  minGrade: string = 'C'
): boolean {
  if (!studentGrade) return false;
  const normalizedStudent = studentGrade.trim().toUpperCase();
  const normalizedMin = minGrade.trim().toUpperCase();

  if (isNonPassingGrade(normalizedStudent)) {
    return false;
  }

  if (normalizedStudent === 'TR') {
    return true; // Transfer credit satisfies minimum grade requirement
  }

  const studentPoints = gradeToPoints(normalizedStudent);
  const minPoints = gradeToPoints(normalizedMin);

  return studentPoints >= minPoints;
}

export function calculateGPA(
  gradedEnrollments: Array<{ grade: string | null; credits: number }>
): number {
  let totalPoints = 0;
  let totalCredits = 0;

  for (const enr of gradedEnrollments) {
    if (!enr.grade) continue;
    const g = enr.grade.trim().toUpperCase();
    if (g === 'TR' || g === 'W' || g === 'P' || g === 'I') continue;

    const points = gradeToPoints(g);
    totalPoints += points * enr.credits;
    totalCredits += enr.credits;
  }

  if (totalCredits === 0) return 0.0;
  return Math.round((totalPoints / totalCredits) * 100) / 100;
}
