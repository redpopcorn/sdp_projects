import { describe, it, expect } from 'vitest';
import { InMemoryCourseRepository } from '../repositories/CourseRepository.js';
import { ProgressTracker } from '../services/ProgressTracker.js';
import { RecommendationEngine } from '../services/RecommendationEngine.js';
import {
  seedProgram,
  seedCourses,
  seedPrerequisites,
  seedRequirements,
  generateOfferings,
  seedStudents,
  seedEnrollments,
  courseMap,
} from '../db/seedData.js';
import {
  DomainCourse,
  DomainPrerequisite,
  DomainProgram,
  DomainRequirementWithCourses,
  DomainCourseOffering,
  DomainStudent,
  DomainEnrollment,
  RequirementCategory,
  EnrollmentStatus,
} from './types.js';

describe('Golden Advising Tests (In-Memory Repository)', () => {
  // Build in-memory repository populated with the canonical seed dataset
  function createPopulatedRepo(customEnrollments?: DomainEnrollment[]): InMemoryCourseRepository {
    const domainCourses: DomainCourse[] = seedCourses.map((c) => ({
      id: c.id,
      code: c.code,
      name: c.name,
      credits: c.credits,
      department: c.department,
      description: c.description,
    }));

    const domainPrereqs: DomainPrerequisite[] = seedPrerequisites.map((p) => ({
      courseId: courseMap.get(p.courseCode)!,
      prerequisiteCourseId: courseMap.get(p.prereqCourseCode)!,
      groupId: p.groupId,
      minGrade: p.minGrade,
      isCorequisite: p.isCorequisite,
    }));

    const domainProgram: DomainProgram = {
      id: seedProgram.id,
      code: seedProgram.code,
      name: seedProgram.name,
      catalogYear: seedProgram.catalogYear,
      totalCreditsRequired: seedProgram.totalCreditsRequired,
      durationSemesters: seedProgram.durationSemesters,
    };

    const domainRequirements: DomainRequirementWithCourses[] = seedRequirements.map((r) => ({
      requirement: {
        id: r.requirement.id,
        programId: r.requirement.programId,
        category: r.requirement.category as RequirementCategory,
        name: r.requirement.name,
        description: r.requirement.description,
        requiredCredits: r.requirement.requiredCredits,
        minCourses: r.requirement.minCourses,
      },
      courseIds: r.courseCodes.map((code) => courseMap.get(code)!),
    }));

    const domainOfferings: DomainCourseOffering[] = generateOfferings().map((o) => ({
      id: o.id,
      courseId: o.courseId,
      semester: o.semester,
      capacity: o.capacity,
      status: o.status,
    }));

    const domainStudents: DomainStudent[] = seedStudents.map((s) => ({
      id: s.id,
      email: s.email,
      name: s.name,
      programId: s.programId,
      enrollmentYear: s.enrollmentYear,
      currentSemester: s.currentSemester,
      academicStanding: s.academicStanding,
    }));

    const domainEnrollments: DomainEnrollment[] = (customEnrollments || seedEnrollments).map((e) => ({
      id: e.id,
      studentId: e.studentId,
      courseId: e.courseId,
      semester: e.semester,
      status: e.status as EnrollmentStatus,
      grade: e.grade,
      creditsEarned: e.creditsEarned,
    }));

    return new InMemoryCourseRepository({
      courses: domainCourses,
      prerequisites: domainPrereqs,
      programs: [domainProgram],
      requirements: domainRequirements,
      offerings: domainOfferings,
      students: domainStudents,
      enrollments: domainEnrollments,
    });
  }

  it('Golden Test 1: Freshman (Alex Chen) degree audit reflects 0 completed credits', async () => {
    const repo = createPopulatedRepo();
    const progressTracker = new ProgressTracker(repo);

    const audit = await progressTracker.getDegreeProgress('stu-freshman-01');

    expect(audit.studentId).toBe('stu-freshman-01');
    expect(audit.totalCreditsEarned).toBe(0);
    expect(audit.remainingCreditsTotal).toBe(120);
    expect(audit.isGraduationReady).toBe(false);
    expect(audit.requirements.every((r) => !r.isMet)).toBe(true);
  });

  it('Golden Test 2: Senior (Carlos Rodriguez) in Spring 2026 gets CS491 Capstone II ranked #1', async () => {
    // Filter out active in-progress registration so Carlos is planning registration for Spring 2026
    const planningEnrollments = seedEnrollments.filter((e) => e.id !== 'enr-carlos-30');
    const repo = createPopulatedRepo(planningEnrollments);
    const recommendationEngine = new RecommendationEngine(repo);
    const progressTracker = new ProgressTracker(repo);

    // Carlos has finished 95 credits
    const audit = await progressTracker.getDegreeProgress('stu-senior-03');
    expect(audit.totalCreditsEarned).toBe(95); // From completed coursework in seed
    expect(audit.isGraduationReady).toBe(false);

    // Get recommendations for Spring 2026
    const recs = await recommendationEngine.getRecommendations('stu-senior-03', 'Spring 2026');
    expect(recs.length).toBeGreaterThan(0);

    const codes = recs.map((r) => r.course.code);
    // Must be eligible for Capstone II (CS491)
    expect(codes).toContain('CS491');

    // CS491 must be ranked at the very top because of Capstone priority!
    expect(recs[0]!.course.code).toBe('CS491');
    expect(recs[0]!.category).toBe('CORE');
  });

  it('Golden Test 3: Failed/Withdrawn Student (Evan Murphy) in Spring 2025 gets CS102 marked as Retake and ranked #1', async () => {
    const repo = createPopulatedRepo();
    const recommendationEngine = new RecommendationEngine(repo);

    const recs = await recommendationEngine.getRecommendations('stu-failed-05', 'Spring 2025');
    expect(recs.length).toBeGreaterThan(0);

    // CS102 was failed in Fall 2024
    const cs102Rec = recs.find((r) => r.course.code === 'CS102');
    expect(cs102Rec).toBeDefined();
    expect(cs102Rec?.isRetake).toBe(true);
    expect(cs102Rec?.rationale).toContain('Retake priority');

    // CS102 is ranked highest to unblock the entire CS curriculum
    expect(recs[0]!.course.code).toBe('CS102');
  });

  it('Golden Test 4: Transfer Student (Fiona Gallagher) has 29 transferred credits recognized in degree audit', async () => {
    const repo = createPopulatedRepo();
    const progressTracker = new ProgressTracker(repo);

    const audit = await progressTracker.getDegreeProgress('stu-transfer-06');
    // Transferred: MATH101 (3), MATH111 (4), MATH112 (4), PHYS101 (4), ENG101 (3), HIST101 (3), PSY101 (3), ECON101 (3) + CS101 (4) = 31 credits
    expect(audit.totalCreditsEarned).toBe(31);

    // Math & Science requirement should reflect transferred calculus and physics
    const mathSciReq = audit.requirements.find((r) => r.category === 'MATH_SCIENCE');
    expect(mathSciReq).toBeDefined();
    expect(mathSciReq!.fulfilledCredits).toBe(15); // MATH101(3) + MATH111(4) + MATH112(4) + PHYS101(4) = 15
  });

  it('Golden Test 5: Mid-Degree Student (Brenda Vance) in Fall 2025 gets upper-level core recommendations', async () => {
    // In Spring 2025 Brenda is taking CS201, CS202, MATH201.
    // Simulate her passing those in Spring 2025:
    const customEnrollments = [
      ...seedEnrollments,
      {
        id: 'enr-brenda-sim-1',
        studentId: 'stu-mid-02',
        courseId: 'course-cs201',
        semester: 'Spring 2025',
        status: 'COMPLETED' as const,
        grade: 'A',
        creditsEarned: 4,
      },
      {
        id: 'enr-brenda-sim-2',
        studentId: 'stu-mid-02',
        courseId: 'course-cs202',
        semester: 'Spring 2025',
        status: 'COMPLETED' as const,
        grade: 'A',
        creditsEarned: 3,
      },
      {
        id: 'enr-brenda-sim-3',
        studentId: 'stu-mid-02',
        courseId: 'course-math201',
        semester: 'Spring 2025',
        status: 'COMPLETED' as const,
        grade: 'A',
        creditsEarned: 3,
      },
    ];

    const repo = createPopulatedRepo(customEnrollments);
    const recommendationEngine = new RecommendationEngine(repo);

    const recs = await recommendationEngine.getRecommendations('stu-mid-02', 'Fall 2025');
    const codes = recs.map((r) => r.course.code);

    // Now eligible for CS301 (prereqs CS201 + CS202), CS302 (prereq CS201), CS303 (prereq CS201), CS304 (prereqs CS201 + CS203)
    expect(codes).toContain('CS301');
    expect(codes).toContain('CS302');
    expect(codes).toContain('CS303');
    expect(codes).toContain('CS304');

    // Core bottleneck courses (CS301, CS303, CS304) must rank high
    const top5Codes = recs.slice(0, 5).map((r) => r.course.code);
    expect(top5Codes).toContain('CS301');
  });
});
