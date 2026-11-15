import { describe, it, expect } from 'vitest';
import { auditDegree } from './degreeAudit.js';
import {
  DomainStudent,
  DomainProgram,
  DomainCourse,
  DomainEnrollment,
  DomainRequirementWithCourses,
} from './types.js';

describe('Degree Audit Engine (auditDegree)', () => {
  const program: DomainProgram = {
    id: 'prog-cs',
    code: 'CS_BS',
    name: 'BS in Computer Science',
    catalogYear: '2024-2025',
    totalCreditsRequired: 20, // Scaled for test simplicity
    durationSemesters: 8,
  };

  const student: DomainStudent = {
    id: 'stu-01',
    email: 'test@uni.edu',
    name: 'Test Student',
    programId: program.id,
    enrollmentYear: 2023,
    currentSemester: 'Spring 2025',
    academicStanding: 'GOOD_STANDING',
  };

  const courseCS101: DomainCourse = { id: 'c1', code: 'CS101', name: 'Intro', credits: 4, department: 'CS', description: '' };
  const courseCS102: DomainCourse = { id: 'c2', code: 'CS102', name: 'OOP', credits: 4, department: 'CS', description: '' };
  const courseCS201: DomainCourse = { id: 'c3', code: 'CS201', name: 'DSA', credits: 4, department: 'CS', description: '' };
  const courseEL1: DomainCourse = { id: 'c4', code: 'CS410', name: 'AI', credits: 4, department: 'CS', description: '' };
  const courseEL2: DomainCourse = { id: 'c5', code: 'CS420', name: 'Cloud', credits: 4, department: 'CS', description: '' };

  const allCourses = [courseCS101, courseCS102, courseCS201, courseEL1, courseEL2];

  const requirements: DomainRequirementWithCourses[] = [
    {
      requirement: {
        id: 'req-core',
        programId: program.id,
        category: 'CORE',
        name: 'Core Requirements',
        requiredCredits: 12,
        minCourses: 3,
      },
      courseIds: ['c1', 'c2', 'c3'],
    },
    {
      requirement: {
        id: 'req-elec',
        programId: program.id,
        category: 'MAJOR_ELECTIVE',
        name: 'Electives (Pick 1 of 2)',
        requiredCredits: 4,
        minCourses: 1,
      },
      courseIds: ['c4', 'c5'],
    },
  ];

  it('audits a freshman with zero completed courses', () => {
    const result = auditDegree(student, program, requirements, allCourses, []);

    expect(result.totalCreditsEarned).toBe(0);
    expect(result.remainingCreditsTotal).toBe(20);
    expect(result.isGraduationReady).toBe(false);
    expect(result.requirements).toHaveLength(2);
    expect(result.requirements[0]!.isMet).toBe(false);
    expect(result.requirements[0]!.fulfilledCredits).toBe(0);
    expect(result.requirements[0]!.remainingCredits).toBe(12);
  });

  it('audits a partially complete student and handles "pick N of M" rules', () => {
    const enrollments: DomainEnrollment[] = [
      { id: 'e1', studentId: student.id, courseId: 'c1', semester: 'Fall 2023', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
      { id: 'e2', studentId: student.id, courseId: 'c2', semester: 'Spring 2024', status: 'COMPLETED', grade: 'B', creditsEarned: 4 },
      { id: 'e3', studentId: student.id, courseId: 'c4', semester: 'Fall 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 4 }, // Pick 1 elective fulfilled
    ];

    const result = auditDegree(student, program, requirements, allCourses, enrollments);

    expect(result.totalCreditsEarned).toBe(12);
    expect(result.remainingCreditsTotal).toBe(8);

    // Core requirement: 8 of 12 credits completed, unmet
    const coreStatus = result.requirements.find((r) => r.requirementId === 'req-core');
    expect(coreStatus?.fulfilledCredits).toBe(8);
    expect(coreStatus?.isMet).toBe(false);
    expect(coreStatus?.remainingCoursesNeeded).toBe(1);
    expect(coreStatus?.suggestedCourseIds).toEqual(['c3']);

    // Elective requirement: 4 of 4 credits completed, MET!
    const elecStatus = result.requirements.find((r) => r.requirementId === 'req-elec');
    expect(elecStatus?.fulfilledCredits).toBe(4);
    expect(elecStatus?.isMet).toBe(true);
    expect(elecStatus?.remainingCoursesNeeded).toBe(0);
  });

  it('verifies graduation readiness when all requirements and credit minimums are satisfied', () => {
    const enrollments: DomainEnrollment[] = [
      { id: 'e1', studentId: student.id, courseId: 'c1', semester: 'F23', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
      { id: 'e2', studentId: student.id, courseId: 'c2', semester: 'S24', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
      { id: 'e3', studentId: student.id, courseId: 'c3', semester: 'F24', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
      { id: 'e4', studentId: student.id, courseId: 'c4', semester: 'S25', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
      { id: 'e5', studentId: student.id, courseId: 'c5', semester: 'S25', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
    ];

    const result = auditDegree(student, program, requirements, allCourses, enrollments);
    expect(result.totalCreditsEarned).toBe(20);
    expect(result.remainingCreditsTotal).toBe(0);
    expect(result.isGraduationReady).toBe(true);
    expect(result.gpa).toBe(4.0);
  });

  it('does not double count credits for repeated courses', () => {
    const enrollments: DomainEnrollment[] = [
      { id: 'e1', studentId: student.id, courseId: 'c1', semester: 'Fall 2023', status: 'COMPLETED', grade: 'C', creditsEarned: 4 },
      { id: 'e2', studentId: student.id, courseId: 'c1', semester: 'Spring 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 4 }, // Retook CS101
    ];

    const result = auditDegree(student, program, requirements, allCourses, enrollments);
    // Should count CS101 only once (4 credits, not 8)
    expect(result.totalCreditsEarned).toBe(4);
    expect(result.requirements[0]!.fulfilledCredits).toBe(4);
    expect(result.requirements[0]!.fulfilledCoursesCount).toBe(1);
  });
});
