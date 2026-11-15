import {
  DomainCourse,
  DomainPrerequisite,
  DomainRequirementWithCourses,
  EligibleCourse,
  RankedCourse,
  RequirementCategory,
} from './types.js';

/**
 * Computes the transitive unlock value for all courses in the catalog.
 * The unlock value is the total number of downstream courses that transitively depend on this course.
 * Higher unlock values indicate critical foundational bottleneck courses (e.g. CS101, CS201).
 */
export function calculateUnlockValues(
  courses: DomainCourse[],
  prereqs: DomainPrerequisite[]
): Map<string, number> {
  // Build forward graph: prerequisite -> list of downstream courses that depend on it
  const forwardAdj = new Map<string, string[]>();
  for (const p of prereqs) {
    const list = forwardAdj.get(p.prerequisiteCourseId) || [];
    list.push(p.courseId);
    forwardAdj.set(p.prerequisiteCourseId, list);
  }

  const unlockMap = new Map<string, number>();

  for (const course of courses) {
    const visited = new Set<string>();
    const queue: string[] = [course.id];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const downstream = forwardAdj.get(current) || [];
      for (const next of downstream) {
        if (!visited.has(next) && next !== course.id) {
          visited.add(next);
          queue.push(next);
        }
      }
    }

    unlockMap.set(course.id, visited.size);
  }

  return unlockMap;
}

const CATEGORY_WEIGHTS: Record<RequirementCategory, number> = {
  CORE: 400,
  MATH_SCIENCE: 300,
  MAJOR_ELECTIVE: 200,
  GENERAL_ED: 100,
  CAPSTONE: 500,
};

/**
 * Ranks eligible courses deterministically.
 *
 * Scoring Formula:
 *   Score = (Category Priority Weight)
 *         + (Transitive Unlock Count * 25)
 *         + (Retake Priority Boost: +150)
 *
 * Tie-breaker: Alphabetical by course code.
 */
export function rankCourses(
  eligibleCourses: EligibleCourse[],
  requirementsWithCourses: DomainRequirementWithCourses[],
  unlockValues: Map<string, number>
): RankedCourse[] {
  // Map courseId to highest priority category it fulfills
  const courseCategoryMap = new Map<string, RequirementCategory>();
  for (const { requirement, courseIds } of requirementsWithCourses) {
    for (const cId of courseIds) {
      const existing = courseCategoryMap.get(cId);
      if (!existing) {
        courseCategoryMap.set(cId, requirement.category);
      } else {
        // Keep highest category weight
        if (CATEGORY_WEIGHTS[requirement.category] > CATEGORY_WEIGHTS[existing]) {
          courseCategoryMap.set(cId, requirement.category);
        }
      }
    }
  }

  const ranked: RankedCourse[] = eligibleCourses.map((ec) => {
    const category = courseCategoryMap.get(ec.course.id) || 'MAJOR_ELECTIVE';
    const categoryScore = CATEGORY_WEIGHTS[category] ?? 100;
    const unlockCount = unlockValues.get(ec.course.id) || 0;
    const unlockScore = unlockCount * 25;
    const retakeBonus = ec.isRetake ? 150 : 0;

    const totalScore = categoryScore + unlockScore + retakeBonus;

    const rationale = [
      `Category: ${category} (+${categoryScore} pts)`,
      `Downstream unlocks: ${unlockCount} future course(s) (+${unlockScore} pts)`,
      ec.isRetake ? `Retake priority (+150 pts)` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    return {
      course: ec.course,
      offeringId: ec.offeringId,
      semester: ec.semester,
      score: totalScore,
      isRetake: ec.isRetake,
      unlockValue: unlockCount,
      category,
      rationale,
    };
  });

  // Sort descending by score; tie-break deterministically by course code ascending
  return ranked.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.course.code.localeCompare(b.course.code);
  });
}
