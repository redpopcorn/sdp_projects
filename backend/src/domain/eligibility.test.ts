import { describe, it, expect } from 'vitest';
import { getEligibleCourses } from './eligibility.js';
import {
  DomainStudent,
  DomainCourse,
  DomainCourseOffering,
  DomainPrerequisite,
  DomainEnrollment,
} from './types.js';

describe('Eligibility Engine (getEligibleCourses)', () => {
  const student: DomainStudent = {
    id: 's1',
    email: 's1@uni.edu',
    name: 'Student One',
    programId: 'p1',
    enrollmentYear: 2024,
    currentSemester: 'Spring 2025',
    academicStanding: 'GOOD_STANDING',
  };

  const courseCS101: DomainCourse = { id: 'c1', code: 'CS101', name: 'Intro', credits: 4, department: 'CS', description: '' };
  const courseCS102: DomainCourse = { id: 'c2', code: 'CS102', name: 'OOP', credits: 4, department: 'CS', description: '' };
  const courseCS201: DomainCourse = { id: 'c3', code: 'CS201', name: 'DSA', credits: 4, department: 'CS', description: '' };
  const courseMATH101: DomainCourse = { id: 'm1', code: 'MATH101', name: 'Algebra', credits: 3, department: 'MATH', description: '' };

  const allCourses = [courseCS101, courseCS102, courseCS201, courseMATH101];

  const prereqs: DomainPrerequisite[] = [
    { courseId: 'c2', prerequisiteCourseId: 'c1', groupId: 1, minGrade: 'C', isCorequisite: false },
    { courseId: 'c3', prerequisiteCourseId: 'c2', groupId: 1, minGrade: 'C', isCorequisite: false },
  ];

  it('filters by semester offerings: only returns courses offered in the requested term', () => {
    // Only CS101 and MATH101 offered in Spring 2025
    const offerings: DomainCourseOffering[] = [
      { id: 'off1', courseId: 'c1', semester: 'Spring 2025', capacity: 30, status: 'OPEN' },
      { id: 'off2', courseId: 'm1', semester: 'Spring 2025', capacity: 30, status: 'OPEN' },
      { id: 'off3', courseId: 'c2', semester: 'Fall 2025', capacity: 30, status: 'OPEN' }, // Not offered Spring 2025
    ];

    const eligible = getEligibleCourses(student, 'Spring 2025', allCourses, offerings, prereqs, []);
    const codes = eligible.map((e) => e.course.code);
    expect(codes).toContain('CS101');
    expect(codes).toContain('MATH101');
    expect(codes).not.toContain('CS102');
  });

  it('excludes courses already completed with grade >= C', () => {
    const offerings: DomainCourseOffering[] = [
      { id: 'off1', courseId: 'c1', semester: 'Spring 2025', capacity: 30, status: 'OPEN' },
      { id: 'off2', courseId: 'c2', semester: 'Spring 2025', capacity: 30, status: 'OPEN' },
    ];

    // Student already passed CS101
    const enrollments: DomainEnrollment[] = [
      { id: 'e1', studentId: 's1', courseId: 'c1', semester: 'Fall 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
    ];

    const eligible = getEligibleCourses(student, 'Spring 2025', allCourses, offerings, prereqs, enrollments);
    const codes = eligible.map((e) => e.course.code);
    expect(codes).not.toContain('CS101'); // Already completed
    expect(codes).toContain('CS102'); // Now eligible!
  });

  it('marks previously failed course as eligible retake', () => {
    const offerings: DomainCourseOffering[] = [
      { id: 'off1', courseId: 'c1', semester: 'Spring 2025', capacity: 30, status: 'OPEN' },
    ];

    // Student previously failed CS101
    const enrollments: DomainEnrollment[] = [
      { id: 'e1', studentId: 's1', courseId: 'c1', semester: 'Fall 2024', status: 'FAILED', grade: 'F', creditsEarned: 0 },
    ];

    const eligible = getEligibleCourses(student, 'Spring 2025', allCourses, offerings, prereqs, enrollments);
    expect(eligible).toHaveLength(1);
    expect(eligible[0]!.course.code).toBe('CS101');
    expect(eligible[0]!.isRetake).toBe(true);
  });
});
