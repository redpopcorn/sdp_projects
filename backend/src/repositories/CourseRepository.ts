import {
  DomainCourse,
  DomainStudent,
  DomainProgram,
  DomainPrerequisite,
  DomainRequirementWithCourses,
  DomainCourseOffering,
  DomainEnrollment,
} from '../domain/types.js';

export interface CourseRepository {
  getCourseById(id: string): Promise<DomainCourse | null>;
  getCourseByCode(code: string): Promise<DomainCourse | null>;
  getAllCourses(): Promise<DomainCourse[]>;
  getPrerequisites(): Promise<DomainPrerequisite[]>;
  getPrerequisitesForCourse(courseId: string): Promise<DomainPrerequisite[]>;
  getProgram(programId: string): Promise<DomainProgram | null>;
  getProgramRequirements(programId: string): Promise<DomainRequirementWithCourses[]>;
  getCourseOfferings(semester: string): Promise<DomainCourseOffering[]>;
  getStudent(studentId: string): Promise<DomainStudent | null>;
  getStudentEnrollments(studentId: string): Promise<DomainEnrollment[]>;
  addEnrollment(enrollment: DomainEnrollment): Promise<DomainEnrollment>;
}

/**
 * In-Memory Course Repository
 * Used for unit testing, golden tests, and standalone domain execution without live DB.
 */
export class InMemoryCourseRepository implements CourseRepository {
  private courses: Map<string, DomainCourse> = new Map();
  private coursesByCode: Map<string, DomainCourse> = new Map();
  private prerequisites: DomainPrerequisite[] = [];
  private programs: Map<string, DomainProgram> = new Map();
  private programRequirements: Map<string, DomainRequirementWithCourses[]> = new Map();
  private offerings: DomainCourseOffering[] = [];
  private students: Map<string, DomainStudent> = new Map();
  private enrollments: DomainEnrollment[] = [];

  constructor(initialData?: {
    courses?: DomainCourse[];
    prerequisites?: DomainPrerequisite[];
    programs?: DomainProgram[];
    requirements?: DomainRequirementWithCourses[];
    offerings?: DomainCourseOffering[];
    students?: DomainStudent[];
    enrollments?: DomainEnrollment[];
  }) {
    if (initialData) {
      initialData.courses?.forEach((c) => {
        this.courses.set(c.id, c);
        this.coursesByCode.set(c.code.toUpperCase(), c);
      });
      this.prerequisites = initialData.prerequisites ? [...initialData.prerequisites] : [];
      initialData.programs?.forEach((p) => this.programs.set(p.id, p));
      if (initialData.requirements) {
        for (const req of initialData.requirements) {
          const list = this.programRequirements.get(req.requirement.programId) || [];
          list.push(req);
          this.programRequirements.set(req.requirement.programId, list);
        }
      }
      this.offerings = initialData.offerings ? [...initialData.offerings] : [];
      initialData.students?.forEach((s) => this.students.set(s.id, s));
      this.enrollments = initialData.enrollments ? [...initialData.enrollments] : [];
    }
  }

  async getCourseById(id: string): Promise<DomainCourse | null> {
    return this.courses.get(id) || null;
  }

  async getCourseByCode(code: string): Promise<DomainCourse | null> {
    return this.coursesByCode.get(code.toUpperCase()) || null;
  }

  async getAllCourses(): Promise<DomainCourse[]> {
    return Array.from(this.courses.values());
  }

  async getPrerequisites(): Promise<DomainPrerequisite[]> {
    return [...this.prerequisites];
  }

  async getPrerequisitesForCourse(courseId: string): Promise<DomainPrerequisite[]> {
    return this.prerequisites.filter((p) => p.courseId === courseId);
  }

  async getProgram(programId: string): Promise<DomainProgram | null> {
    return this.programs.get(programId) || null;
  }

  async getProgramRequirements(programId: string): Promise<DomainRequirementWithCourses[]> {
    return this.programRequirements.get(programId) || [];
  }

  async getCourseOfferings(semester: string): Promise<DomainCourseOffering[]> {
    return this.offerings.filter((o) => o.semester === semester);
  }

  async getStudent(studentId: string): Promise<DomainStudent | null> {
    return this.students.get(studentId) || null;
  }

  async getStudentEnrollments(studentId: string): Promise<DomainEnrollment[]> {
    return this.enrollments.filter((e) => e.studentId === studentId);
  }

  async addEnrollment(enrollment: DomainEnrollment): Promise<DomainEnrollment> {
    this.enrollments.push(enrollment);
    return enrollment;
  }
}
