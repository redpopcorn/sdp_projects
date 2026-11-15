import { CourseRepository } from './CourseRepository.js';
import { db } from '../db/index.js';
import * as schema from '../db/schema.js';
import { eq } from 'drizzle-orm';
import {
  DomainCourse,
  DomainStudent,
  DomainProgram,
  DomainPrerequisite,
  DomainRequirementWithCourses,
  DomainCourseOffering,
  DomainEnrollment,
  RequirementCategory,
  EnrollmentStatus,
} from '../domain/types.js';

export class PostgresCourseRepository implements CourseRepository {
  async getCourseById(id: string): Promise<DomainCourse | null> {
    const rows = await db.select().from(schema.courses).where(eq(schema.courses.id, id)).limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      credits: row.credits,
      department: row.department,
      description: row.description,
    };
  }

  async getCourseByCode(code: string): Promise<DomainCourse | null> {
    const rows = await db
      .select()
      .from(schema.courses)
      .where(eq(schema.courses.code, code.toUpperCase()))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      credits: row.credits,
      department: row.department,
      description: row.description,
    };
  }

  async getAllCourses(): Promise<DomainCourse[]> {
    const rows = await db.select().from(schema.courses);
    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      credits: row.credits,
      department: row.department,
      description: row.description,
    }));
  }

  async getPrerequisites(): Promise<DomainPrerequisite[]> {
    const rows = await db.select().from(schema.prerequisites);
    return rows.map((row) => ({
      courseId: row.courseId,
      prerequisiteCourseId: row.prerequisiteCourseId,
      groupId: row.groupId,
      minGrade: row.minGrade,
      isCorequisite: row.isCorequisite,
    }));
  }

  async getPrerequisitesForCourse(courseId: string): Promise<DomainPrerequisite[]> {
    const rows = await db
      .select()
      .from(schema.prerequisites)
      .where(eq(schema.prerequisites.courseId, courseId));
    return rows.map((row) => ({
      courseId: row.courseId,
      prerequisiteCourseId: row.prerequisiteCourseId,
      groupId: row.groupId,
      minGrade: row.minGrade,
      isCorequisite: row.isCorequisite,
    }));
  }

  async getProgram(programId: string): Promise<DomainProgram | null> {
    const rows = await db
      .select()
      .from(schema.programs)
      .where(eq(schema.programs.id, programId))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      catalogYear: row.catalogYear,
      totalCreditsRequired: row.totalCreditsRequired,
      durationSemesters: row.durationSemesters,
    };
  }

  async getProgramRequirements(programId: string): Promise<DomainRequirementWithCourses[]> {
    const reqRows = await db
      .select()
      .from(schema.programRequirements)
      .where(eq(schema.programRequirements.programId, programId));

    const mappingRows = await db.select().from(schema.programRequirementCourses);

    const mappingByReqId = new Map<string, string[]>();
    for (const m of mappingRows) {
      const list = mappingByReqId.get(m.requirementId) || [];
      list.push(m.courseId);
      mappingByReqId.set(m.requirementId, list);
    }

    return reqRows.map((r) => ({
      requirement: {
        id: r.id,
        programId: r.programId,
        category: r.category as RequirementCategory,
        name: r.name,
        description: r.description,
        requiredCredits: r.requiredCredits,
        minCourses: r.minCourses,
      },
      courseIds: mappingByReqId.get(r.id) || [],
    }));
  }

  async getCourseOfferings(semester: string): Promise<DomainCourseOffering[]> {
    const rows = await db
      .select()
      .from(schema.courseOfferings)
      .where(eq(schema.courseOfferings.semester, semester));

    return rows.map((r) => ({
      id: r.id,
      courseId: r.courseId,
      semester: r.semester,
      capacity: r.capacity,
      status: r.status,
    }));
  }

  async getStudent(studentId: string): Promise<DomainStudent | null> {
    const rows = await db
      .select()
      .from(schema.students)
      .where(eq(schema.students.id, studentId))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      programId: row.programId,
      enrollmentYear: row.enrollmentYear,
      currentSemester: row.currentSemester,
      academicStanding: row.academicStanding,
    };
  }

  async getStudentEnrollments(studentId: string): Promise<DomainEnrollment[]> {
    const rows = await db
      .select()
      .from(schema.enrollments)
      .where(eq(schema.enrollments.studentId, studentId));

    return rows.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      courseId: r.courseId,
      semester: r.semester,
      status: r.status as EnrollmentStatus,
      grade: r.grade,
      creditsEarned: r.creditsEarned,
    }));
  }

  async addEnrollment(enrollment: DomainEnrollment): Promise<DomainEnrollment> {
    await db.insert(schema.enrollments).values({
      id: enrollment.id,
      studentId: enrollment.studentId,
      courseId: enrollment.courseId,
      semester: enrollment.semester,
      status: enrollment.status,
      grade: enrollment.grade,
      creditsEarned: enrollment.creditsEarned,
    });
    return enrollment;
  }
}
