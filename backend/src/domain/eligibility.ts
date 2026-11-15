import {
  DomainStudent,
  DomainCourse,
  DomainCourseOffering,
  DomainPrerequisite,
  DomainEnrollment,
  EligibleCourse,
} from './types.js';
import { checkPrerequisites } from './prerequisites.js';
import { satisfiesMinGrade } from './grades.js';

/**
 * Determines which courses a student is eligible to take in a specified term.
 * Pure TypeScript implementation (no DB or LLM dependencies).
 *
 * Filtering pipeline:
 * 1. Filter courses offered in the requested semester with status 'OPEN'.
 * 2. Exclude courses already passed with grade >= 'C' (or satisfactory grade).
 * 3. Mark failed ('F') or withdrawn ('W') courses as eligible retakes.
 * 4. Exclude courses currently active in the same term.
 * 5. Verify prerequisite satisfaction via checkPrerequisites.
 */
export function getEligibleCourses(
  student: DomainStudent,
  term: string,
  allCourses: DomainCourse[],
  offeringsForTerm: DomainCourseOffering[],
  allPrereqs: DomainPrerequisite[],
  studentEnrollments: DomainEnrollment[]
): EligibleCourse[] {
  const courseLookup = new Map<string, DomainCourse>(
    allCourses.map((c) => [c.id, c])
  );

  // Group prerequisites by courseId
  const prereqsByCourseId = new Map<string, DomainPrerequisite[]>();
  for (const p of allPrereqs) {
    const list = prereqsByCourseId.get(p.courseId) || [];
    list.push(p);
    prereqsByCourseId.set(p.courseId, list);
  }

  // Analyze student's enrollment history for this student
  const studentRecords = studentEnrollments.filter(
    (e) => e.studentId === student.id
  );

  const passedCourseIds = new Set<string>();
  const currentlyEnrolledInTerm = new Set<string>();
  const failedCourseIds = new Set<string>();

  for (const enr of studentRecords) {
    if (enr.status === 'COMPLETED' || enr.status === 'TRANSFER') {
      // Courses passed with C or higher are permanently completed
      if (satisfiesMinGrade(enr.grade, 'C')) {
        passedCourseIds.add(enr.courseId);
      } else if (enr.grade === 'D' || enr.grade === 'D+') {
        // Passed with D: may need retake if a C is required for major prerequisites
        failedCourseIds.add(enr.courseId);
      }
    } else if (enr.status === 'FAILED' || enr.status === 'WITHDRAWN') {
      failedCourseIds.add(enr.courseId);
    }

    if (enr.semester === term && enr.status === 'ENROLLED') {
      currentlyEnrolledInTerm.add(enr.courseId);
    }
  }

  const eligibleCourses: EligibleCourse[] = [];

  for (const offering of offeringsForTerm) {
    if (offering.status !== 'OPEN') continue;

    const course = courseLookup.get(offering.courseId);
    if (!course) continue;

    // 1. Exclude if already successfully passed with satisfactory grade
    if (passedCourseIds.has(course.id)) {
      continue;
    }

    // 2. Exclude if currently enrolled in the requested term
    if (currentlyEnrolledInTerm.has(course.id)) {
      continue;
    }

    // 3. Determine if this is a retake
    const isRetake = failedCourseIds.has(course.id);

    // 4. Check prerequisites
    const coursePrereqs = prereqsByCourseId.get(course.id) || [];
    const prereqResult = checkPrerequisites(
      course,
      coursePrereqs,
      studentRecords,
      courseLookup
    );

    if (prereqResult.satisfied) {
      eligibleCourses.push({
        course,
        offeringId: offering.id,
        semester: term,
        isRetake,
        reason: isRetake
          ? `Eligible retake: prerequisites satisfied; previous attempt can be improved.`
          : `Eligible: offered in ${term} and all prerequisite clauses satisfied.`,
      });
    }
  }

  return eligibleCourses;
}
