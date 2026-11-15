import { describe, it, expect } from 'vitest';
import { calculateUnlockValues, rankCourses } from './ranking.js';
import {
  DomainCourse,
  DomainPrerequisite,
  DomainRequirementWithCourses,
  EligibleCourse,
} from './types.js';

describe('Ranking Engine (rankCourses & calculateUnlockValues)', () => {
  const courseCS101: DomainCourse = { id: 'c1', code: 'CS101', name: 'Intro', credits: 4, department: 'CS', description: '' };
  const courseCS102: DomainCourse = { id: 'c2', code: 'CS102', name: 'OOP', credits: 4, department: 'CS', description: '' };
  const courseCS201: DomainCourse = { id: 'c3', code: 'CS201', name: 'DSA', credits: 4, department: 'CS', description: '' };
  const courseCS301: DomainCourse = { id: 'c4', code: 'CS301', name: 'OS', credits: 4, department: 'CS', description: '' };
  const courseTerminal: DomainCourse = { id: 'c5', code: 'CS431', name: 'Mobile', credits: 3, department: 'CS', description: '' };

  const allCourses = [courseCS101, courseCS102, courseCS201, courseCS301, courseTerminal];

  const prereqs: DomainPrerequisite[] = [
    { courseId: 'c2', prerequisiteCourseId: 'c1', groupId: 1, minGrade: 'C', isCorequisite: false },
    { courseId: 'c3', prerequisiteCourseId: 'c2', groupId: 1, minGrade: 'C', isCorequisite: false },
    { courseId: 'c4', prerequisiteCourseId: 'c3', groupId: 1, minGrade: 'C', isCorequisite: false },
    { courseId: 'c5', prerequisiteCourseId: 'c3', groupId: 1, minGrade: 'C', isCorequisite: false },
  ];

  it('calculates transitive unlock values across the prerequisite DAG', () => {
    const unlockMap = calculateUnlockValues(allCourses, prereqs);

    // CS101 unlocks CS102, CS201, CS301, CS431 -> 4 courses
    expect(unlockMap.get('c1')).toBe(4);
    // CS102 unlocks CS201, CS301, CS431 -> 3 courses
    expect(unlockMap.get('c2')).toBe(3);
    // CS201 unlocks CS301, CS431 -> 2 courses
    expect(unlockMap.get('c3')).toBe(2);
    // CS301 unlocks 0 courses
    expect(unlockMap.get('c4')).toBe(0);
    // CS431 unlocks 0 courses
    expect(unlockMap.get('c5')).toBe(0);
  });

  it('ranks high-unlock bottleneck courses above terminal electives', () => {
    const unlockMap = calculateUnlockValues(allCourses, prereqs);

    const requirements: DomainRequirementWithCourses[] = [
      {
        requirement: {
          id: 'req1',
          programId: 'p1',
          category: 'CORE',
          name: 'Core',
          requiredCredits: 12,
        },
        courseIds: ['c1', 'c2', 'c3', 'c4'],
      },
      {
        requirement: {
          id: 'req2',
          programId: 'p1',
          category: 'MAJOR_ELECTIVE',
          name: 'Electives',
          requiredCredits: 3,
        },
        courseIds: ['c5'],
      },
    ];

    const eligibleCourses: EligibleCourse[] = [
      { course: courseTerminal, offeringId: 'off5', semester: 'Fall 2025', isRetake: false, reason: '' },
      { course: courseCS101, offeringId: 'off1', semester: 'Fall 2025', isRetake: false, reason: '' },
    ];

    const ranked = rankCourses(eligibleCourses, requirements, unlockMap);
    expect(ranked).toHaveLength(2);
    // CS101 (CORE + 4 unlocks = 400 + 100 = 500) ranks above CS431 (ELECTIVE + 0 unlocks = 200)
    expect(ranked[0]!.course.code).toBe('CS101');
    expect(ranked[0]!.score).toBeGreaterThan(ranked[1]!.score);
  });

  it('gives retakes priority boost to unblock stalled students', () => {
    const unlockMap = new Map([
      ['c1', 0],
      ['c5', 0],
    ]);

    const requirements: DomainRequirementWithCourses[] = [
      {
        requirement: { id: 'req1', programId: 'p1', category: 'MAJOR_ELECTIVE', name: 'Electives', requiredCredits: 6 },
        courseIds: ['c1', 'c5'],
      },
    ];

    const eligibleCourses: EligibleCourse[] = [
      { course: courseTerminal, offeringId: 'off5', semester: 'Fall 2025', isRetake: false, reason: '' },
      { course: courseCS101, offeringId: 'off1', semester: 'Fall 2025', isRetake: true, reason: '' }, // Retake!
    ];

    const ranked = rankCourses(eligibleCourses, requirements, unlockMap);
    expect(ranked[0]!.course.code).toBe('CS101');
    expect(ranked[0]!.isRetake).toBe(true);
  });
});
