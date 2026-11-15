import {
  DomainCourse,
  DomainPrerequisite,
  DomainEnrollment,
  PrerequisiteCheckResult,
} from './types.js';
import { satisfiesMinGrade } from './grades.js';

/**
 * Checks whether a student meets all prerequisite requirements for a given course.
 * Pure TypeScript function (no DB or LLM dependencies).
 *
 * Rules:
 * - Prerequisites with the same groupId are evaluated with OR logic.
 * - Different groupIds are evaluated with AND logic (Conjunctive Normal Form).
 * - Minimum grades are enforced (e.g. 'C' or higher).
 * - Corequisites (isCorequisite: true) can be fulfilled concurrently.
 * - Handles repeated courses by considering the best passing attempt.
 */
export function checkPrerequisites(
  course: DomainCourse,
  prereqsForCourse: DomainPrerequisite[],
  studentEnrollments: DomainEnrollment[],
  courseLookup: Map<string, DomainCourse>,
  concurrentCourseIds: Set<string> = new Set()
): PrerequisiteCheckResult {
  if (prereqsForCourse.length === 0) {
    return {
      satisfied: true,
      reasons: [`No prerequisites required for ${course.code}.`],
      missingPrerequisites: [],
    };
  }

  // Map student enrollments by courseId, taking the best grade for completed attempts
  const passedCoursesMap = new Map<string, DomainEnrollment>();
  const currentlyEnrolledCourseIds = new Set<string>();

  for (const enr of studentEnrollments) {
    if (enr.status === 'COMPLETED' || enr.status === 'TRANSFER') {
      const existing = passedCoursesMap.get(enr.courseId);
      if (!existing) {
        passedCoursesMap.set(enr.courseId, enr);
      } else {
        // Repeated course: keep the passing or better attempt
        if (satisfiesMinGrade(enr.grade, existing.grade || 'D')) {
          passedCoursesMap.set(enr.courseId, enr);
        }
      }
    } else if (enr.status === 'ENROLLED') {
      currentlyEnrolledCourseIds.add(enr.courseId);
    }
  }

  // Group prerequisites by groupId (AND over OR groups)
  const groupMap = new Map<number, DomainPrerequisite[]>();
  for (const prereq of prereqsForCourse) {
    const list = groupMap.get(prereq.groupId) || [];
    list.push(prereq);
    groupMap.set(prereq.groupId, list);
  }

  const reasons: string[] = [];
  const missingPrerequisites: PrerequisiteCheckResult['missingPrerequisites'] = [];
  let allGroupsSatisfied = true;

  for (const [groupId, groupRules] of groupMap.entries()) {
    let groupSatisfied = false;
    let satisfiedByDetail = '';

    for (const rule of groupRules) {
      const prereqCourse = courseLookup.get(rule.prerequisiteCourseId);
      const prereqCode = prereqCourse ? prereqCourse.code : rule.prerequisiteCourseId;

      // 1. Check if course was already passed with minGrade
      const passedEnrollment = passedCoursesMap.get(rule.prerequisiteCourseId);
      if (passedEnrollment && satisfiesMinGrade(passedEnrollment.grade, rule.minGrade)) {
        groupSatisfied = true;
        satisfiedByDetail = `${prereqCode} completed with grade ${passedEnrollment.grade} (required: ${rule.minGrade})`;
        break; // Group OR is satisfied!
      }

      // 2. Check corequisite allowance
      if (rule.isCorequisite) {
        const isConcurrent =
          currentlyEnrolledCourseIds.has(rule.prerequisiteCourseId) ||
          concurrentCourseIds.has(rule.prerequisiteCourseId);

        if (isConcurrent) {
          groupSatisfied = true;
          satisfiedByDetail = `${prereqCode} is taken concurrently as an allowed corequisite`;
          break;
        }
      }
    }

    if (groupSatisfied) {
      reasons.push(`Clause ${groupId} met: ${satisfiedByDetail}`);
    } else {
      allGroupsSatisfied = false;
      const options = groupRules.map((r) => {
        const pc = courseLookup.get(r.prerequisiteCourseId);
        return {
          courseCode: pc ? pc.code : r.prerequisiteCourseId,
          minGrade: r.minGrade,
          isCorequisite: r.isCorequisite,
        };
      });

      const optionsDesc = options
        .map((o) => `${o.courseCode} (min ${o.minGrade}${o.isCorequisite ? ', or corequisite' : ''})`)
        .join(' OR ');

      reasons.push(`Missing prerequisite for Clause ${groupId}: requires ${optionsDesc}`);
      missingPrerequisites.push({
        groupId,
        options,
      });
    }
  }

  return {
    satisfied: allGroupsSatisfied,
    reasons,
    missingPrerequisites,
  };
}
