import dotenv from 'dotenv';
import { createApp } from './app.js';
import { PostgresCourseRepository } from './repositories/PostgresCourseRepository.js';
import { InMemoryCourseRepository } from './repositories/CourseRepository.js';
import {
  seedCourses,
  seedPrerequisites,
  seedProgram,
  seedRequirements,
  generateOfferings,
  seedStudents,
  seedEnrollments,
  courseMap,
} from './db/seedData.js';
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
} from './domain/types.js';

dotenv.config();

export function createDefaultInMemoryRepo(): InMemoryCourseRepository {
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
    durationSemesters: seedProgram.durationSemesters ?? 8,
  };

  const domainRequirements: DomainRequirementWithCourses[] = seedRequirements.map((r) => ({
    requirement: {
      id: r.requirement.id,
      programId: r.requirement.programId,
      category: r.requirement.category as RequirementCategory,
      name: r.requirement.name,
      description: r.requirement.description,
      requiredCredits: r.requirement.requiredCredits ?? 0,
      minCourses: r.requirement.minCourses,
    },
    courseIds: r.courseCodes.map((code) => courseMap.get(code)!),
  }));

  const domainOfferings: DomainCourseOffering[] = generateOfferings().map((o) => ({
    id: o.id,
    courseId: o.courseId,
    semester: o.semester,
    capacity: o.capacity ?? 30,
    status: o.status ?? 'OPEN',
  }));

  const domainStudents: DomainStudent[] = seedStudents.map((s) => ({
    id: s.id,
    email: s.email,
    name: s.name,
    programId: s.programId,
    enrollmentYear: s.enrollmentYear,
    currentSemester: s.currentSemester,
    academicStanding: s.academicStanding || 'GOOD_STANDING',
  }));

  const domainEnrollments: DomainEnrollment[] = seedEnrollments.map((e) => ({
    id: e.id,
    studentId: e.studentId,
    courseId: e.courseId,
    semester: e.semester,
    status: e.status as EnrollmentStatus,
    grade: e.grade ?? null,
    creditsEarned: e.creditsEarned ?? 0,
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

// In local dev without active DB, fallback to populated InMemory repo
const useInMemory = process.env.NODE_ENV === 'test' || process.env.USE_IN_MEMORY_REPO === 'true';
export const repository = useInMemory
  ? createDefaultInMemoryRepo()
  : new PostgresCourseRepository();

export const app = createApp(repository);
const port = process.env.PORT || 4000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    console.log(`[Backend] Advisor API server listening on port ${port}`);
  });
}
