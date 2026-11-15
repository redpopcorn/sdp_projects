import { CourseRepository } from '../repositories/CourseRepository.js';
import { auditDegree } from '../domain/degreeAudit.js';
import { DegreeAuditResult } from '../domain/types.js';

export class ProgressTracker {
  constructor(private readonly courseRepo: CourseRepository) {}

  /**
   * Generates degree audit for an authenticated student using Enrollment as source of truth.
   */
  async getDegreeProgress(studentId: string): Promise<DegreeAuditResult> {
    const student = await this.courseRepo.getStudent(studentId);
    if (!student) {
      throw new Error(`Student not found with ID: ${studentId}`);
    }

    const program = await this.courseRepo.getProgram(student.programId);
    if (!program) {
      throw new Error(`Program not found with ID: ${student.programId}`);
    }

    const [requirements, allCourses, enrollments] = await Promise.all([
      this.courseRepo.getProgramRequirements(program.id),
      this.courseRepo.getAllCourses(),
      this.courseRepo.getStudentEnrollments(studentId),
    ]);

    return auditDegree(student, program, requirements, allCourses, enrollments);
  }
}
