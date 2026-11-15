import { describe, it, expect } from 'vitest';
import { checkPrerequisites } from './prerequisites.js';
import { DomainCourse, DomainPrerequisite, DomainEnrollment } from './types.js';

describe('Prerequisites Engine (checkPrerequisites)', () => {
  const courseCS101: DomainCourse = {
    id: 'c-cs101',
    code: 'CS101',
    name: 'Intro to CS',
    credits: 4,
    department: 'CS',
    description: '',
  };
  const courseCS102: DomainCourse = {
    id: 'c-cs102',
    code: 'CS102',
    name: 'OOP',
    credits: 4,
    department: 'CS',
    description: '',
  };
  const courseCS201: DomainCourse = {
    id: 'c-cs201',
    code: 'CS201',
    name: 'Data Structures',
    credits: 4,
    department: 'CS',
    description: '',
  };
  const courseCS202: DomainCourse = {
    id: 'c-cs202',
    code: 'CS202',
    name: 'Computer Org',
    credits: 3,
    department: 'CS',
    description: '',
  };
  const courseCS203: DomainCourse = {
    id: 'c-cs203',
    code: 'CS203',
    name: 'Discrete Math',
    credits: 3,
    department: 'CS',
    description: '',
  };
  const courseCS301: DomainCourse = {
    id: 'c-cs301',
    code: 'CS301',
    name: 'Operating Systems',
    credits: 4,
    department: 'CS',
    description: '',
  };
  const courseMATH101: DomainCourse = {
    id: 'c-math101',
    code: 'MATH101',
    name: 'Algebra',
    credits: 3,
    department: 'MATH',
    description: '',
  };
  const courseMATH111: DomainCourse = {
    id: 'c-math111',
    code: 'MATH111',
    name: 'Calculus I',
    credits: 4,
    department: 'MATH',
    description: '',
  };
  const coursePHYS101: DomainCourse = {
    id: 'c-phys101',
    code: 'PHYS101',
    name: 'Physics I',
    credits: 4,
    department: 'PHYS',
    description: '',
  };

  const lookup = new Map<string, DomainCourse>([
    [courseCS101.id, courseCS101],
    [courseCS102.id, courseCS102],
    [courseCS201.id, courseCS201],
    [courseCS202.id, courseCS202],
    [courseCS203.id, courseCS203],
    [courseCS301.id, courseCS301],
    [courseMATH101.id, courseMATH101],
    [courseMATH111.id, courseMATH111],
    [coursePHYS101.id, coursePHYS101],
  ]);

  it('allows courses with zero prerequisites', () => {
    const result = checkPrerequisites(courseCS101, [], [], lookup);
    expect(result.satisfied).toBe(true);
    expect(result.missingPrerequisites).toHaveLength(0);
  });

  it('passes when single prerequisite is completed with required grade', () => {
    const prereqs: DomainPrerequisite[] = [
      {
        courseId: courseCS102.id,
        prerequisiteCourseId: courseCS101.id,
        groupId: 1,
        minGrade: 'C',
        isCorequisite: false,
      },
    ];

    const enrollments: DomainEnrollment[] = [
      {
        id: 'e1',
        studentId: 's1',
        courseId: courseCS101.id,
        semester: 'Fall 2024',
        status: 'COMPLETED',
        grade: 'B',
        creditsEarned: 4,
      },
    ];

    const result = checkPrerequisites(courseCS102, prereqs, enrollments, lookup);
    expect(result.satisfied).toBe(true);
    expect(result.reasons[0]).toContain('CS101 completed with grade B');
  });

  it('fails when prerequisite is completed below minimum required grade (D when C required)', () => {
    const prereqs: DomainPrerequisite[] = [
      {
        courseId: courseCS102.id,
        prerequisiteCourseId: courseCS101.id,
        groupId: 1,
        minGrade: 'C',
        isCorequisite: false,
      },
    ];

    const enrollments: DomainEnrollment[] = [
      {
        id: 'e1',
        studentId: 's1',
        courseId: courseCS101.id,
        semester: 'Fall 2024',
        status: 'COMPLETED',
        grade: 'D', // Below C
        creditsEarned: 4,
      },
    ];

    const result = checkPrerequisites(courseCS102, prereqs, enrollments, lookup);
    expect(result.satisfied).toBe(false);
    expect(result.missingPrerequisites).toHaveLength(1);
    expect(result.reasons[0]).toContain('requires CS101 (min C)');
  });

  it('fails when prerequisite course was withdrawn (grade W)', () => {
    const prereqs: DomainPrerequisite[] = [
      {
        courseId: courseCS102.id,
        prerequisiteCourseId: courseCS101.id,
        groupId: 1,
        minGrade: 'C',
        isCorequisite: false,
      },
    ];

    const enrollments: DomainEnrollment[] = [
      {
        id: 'e1',
        studentId: 's1',
        courseId: courseCS101.id,
        semester: 'Fall 2024',
        status: 'WITHDRAWN',
        grade: 'W',
        creditsEarned: 0,
      },
    ];

    const result = checkPrerequisites(courseCS102, prereqs, enrollments, lookup);
    expect(result.satisfied).toBe(false);
  });

  it('handles repeated courses: honors subsequent passing grade after earlier failure', () => {
    const prereqs: DomainPrerequisite[] = [
      {
        courseId: courseCS102.id,
        prerequisiteCourseId: courseCS101.id,
        groupId: 1,
        minGrade: 'C',
        isCorequisite: false,
      },
    ];

    const enrollments: DomainEnrollment[] = [
      {
        id: 'e1',
        studentId: 's1',
        courseId: courseCS101.id,
        semester: 'Fall 2023',
        status: 'FAILED',
        grade: 'F',
        creditsEarned: 0,
      },
      {
        id: 'e2',
        studentId: 's1',
        courseId: courseCS101.id,
        semester: 'Spring 2024',
        status: 'COMPLETED',
        grade: 'B+',
        creditsEarned: 4,
      },
    ];

    const result = checkPrerequisites(courseCS102, prereqs, enrollments, lookup);
    expect(result.satisfied).toBe(true);
    expect(result.reasons[0]).toContain('grade B+');
  });

  it('handles OR prerequisites in the same groupId (satisfying either satisfies the requirement)', () => {
    // CS203 requires CS101 OR MATH101 (both have groupId 1)
    const prereqs: DomainPrerequisite[] = [
      { courseId: courseCS203.id, prerequisiteCourseId: courseCS101.id, groupId: 1, minGrade: 'C', isCorequisite: false },
      { courseId: courseCS203.id, prerequisiteCourseId: courseMATH101.id, groupId: 1, minGrade: 'C', isCorequisite: false },
    ];

    // Student took ONLY MATH101, not CS101
    const enrollments: DomainEnrollment[] = [
      {
        id: 'e1',
        studentId: 's1',
        courseId: courseMATH101.id,
        semester: 'Fall 2024',
        status: 'COMPLETED',
        grade: 'A',
        creditsEarned: 3,
      },
    ];

    const result = checkPrerequisites(courseCS203, prereqs, enrollments, lookup);
    expect(result.satisfied).toBe(true);
    expect(result.reasons[0]).toContain('MATH101 completed with grade A');
  });

  it('handles AND prerequisites across different groupIds (both must be satisfied)', () => {
    // CS301 requires CS201 (group 1) AND CS202 (group 2)
    const prereqs: DomainPrerequisite[] = [
      { courseId: courseCS301.id, prerequisiteCourseId: courseCS201.id, groupId: 1, minGrade: 'C', isCorequisite: false },
      { courseId: courseCS301.id, prerequisiteCourseId: courseCS202.id, groupId: 2, minGrade: 'C', isCorequisite: false },
    ];

    // Student took CS201, but NOT CS202
    const enrollments: DomainEnrollment[] = [
      {
        id: 'e1',
        studentId: 's1',
        courseId: courseCS201.id,
        semester: 'Fall 2024',
        status: 'COMPLETED',
        grade: 'A',
        creditsEarned: 4,
      },
    ];

    const result = checkPrerequisites(courseCS301, prereqs, enrollments, lookup);
    expect(result.satisfied).toBe(false);
    expect(result.missingPrerequisites).toHaveLength(1);
    expect(result.missingPrerequisites[0]!.groupId).toBe(2);
    expect(result.missingPrerequisites[0]!.options[0]!.courseCode).toBe('CS202');
  });

  it('allows corequisites taken concurrently in the current term', () => {
    // PHYS101 has MATH111 as corequisite (isCorequisite: true)
    const prereqs: DomainPrerequisite[] = [
      {
        courseId: coursePHYS101.id,
        prerequisiteCourseId: courseMATH111.id,
        groupId: 1,
        minGrade: 'C',
        isCorequisite: true,
      },
    ];

    // Student is currently taking MATH111 in same semester
    const enrollments: DomainEnrollment[] = [
      {
        id: 'e1',
        studentId: 's1',
        courseId: courseMATH111.id,
        semester: 'Spring 2025',
        status: 'ENROLLED',
        grade: null,
        creditsEarned: 0,
      },
    ];

    const result = checkPrerequisites(coursePHYS101, prereqs, enrollments, lookup);
    expect(result.satisfied).toBe(true);
    expect(result.reasons[0]).toContain('MATH111 is taken concurrently as an allowed corequisite');
  });

  it('satisfies prerequisites when course was completed via Transfer Credit (TR)', () => {
    const prereqs: DomainPrerequisite[] = [
      {
        courseId: courseCS102.id,
        prerequisiteCourseId: courseCS101.id,
        groupId: 1,
        minGrade: 'C',
        isCorequisite: false,
      },
    ];

    const enrollments: DomainEnrollment[] = [
      {
        id: 'e1',
        studentId: 's1',
        courseId: courseCS101.id,
        semester: 'Transfer',
        status: 'TRANSFER',
        grade: 'TR',
        creditsEarned: 4,
      },
    ];

    const result = checkPrerequisites(courseCS102, prereqs, enrollments, lookup);
    expect(result.satisfied).toBe(true);
  });
});
