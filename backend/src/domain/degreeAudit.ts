import {
  DomainStudent,
  DomainProgram,
  DomainCourse,
  DomainEnrollment,
  DomainRequirementWithCourses,
  DegreeAuditResult,
  RequirementAuditStatus,
} from './types.js';
import { calculateGPA, satisfiesMinGrade } from './grades.js';

/**
 * Performs a deterministic degree audit for a student against their program requirements.
 * Pure TypeScript implementation (no DB or LLM dependencies - Non-Negotiable Rule 4).
 *
 * Rules:
 * - Uses Enrollments as the sole source of truth (Non-Negotiable Rule 2).
 * - Avoids double-counting courses across requirements by prioritizing CORE and specific requirements first.
 * - Handles "Pick N of M" requirements via minCourses and requiredCredits.
 * - Accurately calculates remaining credits, GPA, and graduation readiness.
 */
export function auditDegree(
  student: DomainStudent,
  program: DomainProgram,
  requirementsWithCourses: DomainRequirementWithCourses[],
  allCourses: DomainCourse[],
  enrollments: DomainEnrollment[]
): DegreeAuditResult {
  const courseLookup = new Map<string, DomainCourse>(
    allCourses.map((c) => [c.id, c])
  );

  // 1. Identify distinct passed courses for this student
  // In case of repeated courses, take the passing attempt with highest grade
  const completedCoursesMap = new Map<string, DomainEnrollment>();
  const gradedEnrollments: Array<{ grade: string | null; credits: number }> = [];

  for (const enr of enrollments) {
    if (enr.studentId !== student.id) continue;

    if (enr.status === 'COMPLETED' || enr.status === 'TRANSFER') {
      const course = courseLookup.get(enr.courseId);
      if (!course) continue;

      // Ensure grade is considered passing (at least 'D' or 'TR')
      if (satisfiesMinGrade(enr.grade, 'D')) {
        const existing = completedCoursesMap.get(enr.courseId);
        if (!existing || (enr.grade && satisfiesMinGrade(enr.grade, existing.grade || 'D'))) {
          completedCoursesMap.set(enr.courseId, enr);
        }
      }
    }

    if (enr.grade && enr.status === 'COMPLETED') {
      const course = courseLookup.get(enr.courseId);
      if (course) {
        gradedEnrollments.push({ grade: enr.grade, credits: course.credits });
      }
    }
  }

  // 2. Sort requirements in priority order to prevent double-counting:
  // CORE -> MATH_SCIENCE -> MAJOR_ELECTIVE -> GENERAL_ED
  const categoryPriority: Record<string, number> = {
    CORE: 1,
    MATH_SCIENCE: 2,
    MAJOR_ELECTIVE: 3,
    GENERAL_ED: 4,
  };

  const sortedReqs = [...requirementsWithCourses].sort(
    (a, b) =>
      (categoryPriority[a.requirement.category] ?? 99) -
      (categoryPriority[b.requirement.category] ?? 99)
  );

  const allocatedCourseIds = new Set<string>();
  const reqStatuses: RequirementAuditStatus[] = [];

  for (const { requirement, courseIds } of sortedReqs) {
    const completedForReq: RequirementAuditStatus['completedCourses'] = [];
    let fulfilledCredits = 0;

    for (const cId of courseIds) {
      if (allocatedCourseIds.has(cId)) continue; // Already counted towards higher priority requirement

      const completedEnr = completedCoursesMap.get(cId);
      if (completedEnr) {
        const course = courseLookup.get(cId);
        if (course) {
          completedForReq.push({
            courseId: cId,
            courseCode: course.code,
            courseName: course.name,
            credits: course.credits,
            grade: completedEnr.grade || 'P',
          });
          fulfilledCredits += course.credits;
          allocatedCourseIds.add(cId);
        }
      }
    }

    const fulfilledCoursesCount = completedForReq.length;
    const creditsMet = fulfilledCredits >= requirement.requiredCredits;
    const coursesMet =
      requirement.minCourses == null ||
      fulfilledCoursesCount >= requirement.minCourses;

    const isMet = creditsMet && coursesMet;
    const remainingCredits = Math.max(
      0,
      requirement.requiredCredits - fulfilledCredits
    );
    const remainingCoursesNeeded = requirement.minCourses
      ? Math.max(0, requirement.minCourses - fulfilledCoursesCount)
      : Math.ceil(remainingCredits / 3);

    // Suggested remaining courses in this requirement bucket
    const suggestedCourseIds = courseIds.filter(
      (id) => !completedCoursesMap.has(id) && !allocatedCourseIds.has(id)
    );

    reqStatuses.push({
      requirementId: requirement.id,
      category: requirement.category,
      name: requirement.name,
      requiredCredits: requirement.requiredCredits,
      fulfilledCredits,
      minCourses: requirement.minCourses ?? null,
      fulfilledCoursesCount,
      isMet,
      completedCourses: completedForReq,
      remainingCredits,
      remainingCoursesNeeded,
      suggestedCourseIds,
    });
  }

  // 3. Compute total credits earned
  let totalCreditsEarned = 0;
  for (const [cId] of completedCoursesMap) {
    const course = courseLookup.get(cId);
    if (course) {
      totalCreditsEarned += course.credits;
    }
  }

  const remainingCreditsTotal = Math.max(
    0,
    program.totalCreditsRequired - totalCreditsEarned
  );
  const allReqsMet = reqStatuses.every((r) => r.isMet);
  const isGraduationReady = allReqsMet && remainingCreditsTotal === 0;
  const gpa = calculateGPA(gradedEnrollments);

  return {
    studentId: student.id,
    programId: program.id,
    programName: program.name,
    catalogYear: program.catalogYear,
    totalCreditsRequired: program.totalCreditsRequired,
    totalCreditsEarned,
    remainingCreditsTotal,
    gpa,
    isGraduationReady,
    requirements: reqStatuses,
  };
}
