// Pure domain types - No DB, ORM, or LLM dependencies (Non-Negotiable Rule 4)

export type EnrollmentStatus =
  | 'ENROLLED'
  | 'COMPLETED'
  | 'FAILED'
  | 'WITHDRAWN'
  | 'TRANSFER';

export type RequirementCategory =
  | 'CORE'
  | 'MATH_SCIENCE'
  | 'MAJOR_ELECTIVE'
  | 'GENERAL_ED'
  | 'CAPSTONE';

export interface DomainCourse {
  id: string;
  code: string;
  name: string;
  credits: number;
  department: string;
  description: string;
}

export interface DomainStudent {
  id: string;
  email: string;
  name: string;
  programId: string;
  enrollmentYear: number;
  currentSemester: string;
  academicStanding: string;
}

export interface DomainProgram {
  id: string;
  code: string;
  name: string;
  catalogYear: string;
  totalCreditsRequired: number;
  durationSemesters: number;
}

export interface DomainPrerequisite {
  courseId: string;
  prerequisiteCourseId: string;
  groupId: number; // OR within groupId, AND across different groupIds
  minGrade: string; // e.g. 'C'
  isCorequisite: boolean;
}

export interface DomainProgramRequirement {
  id: string;
  programId: string;
  category: RequirementCategory;
  name: string;
  description?: string | null;
  requiredCredits: number;
  minCourses?: number | null; // For "Pick N of M" rules
}

export interface DomainRequirementWithCourses {
  requirement: DomainProgramRequirement;
  courseIds: string[];
}

export interface DomainCourseOffering {
  id: string;
  courseId: string;
  semester: string;
  capacity: number;
  status: string; // 'OPEN', 'CLOSED', 'CANCELLED'
}

export interface DomainEnrollment {
  id: string;
  studentId: string;
  courseId: string;
  semester: string;
  status: EnrollmentStatus;
  grade: string | null;
  creditsEarned: number;
}

export interface PrerequisiteCheckResult {
  satisfied: boolean;
  reasons: string[];
  missingPrerequisites: Array<{
    groupId: number;
    options: Array<{
      courseCode: string;
      minGrade: string;
      isCorequisite: boolean;
    }>;
  }>;
}

export interface RequirementAuditStatus {
  requirementId: string;
  category: RequirementCategory;
  name: string;
  requiredCredits: number;
  fulfilledCredits: number;
  minCourses: number | null;
  fulfilledCoursesCount: number;
  isMet: boolean;
  completedCourses: Array<{
    courseId: string;
    courseCode: string;
    courseName: string;
    credits: number;
    grade: string;
  }>;
  remainingCredits: number;
  remainingCoursesNeeded: number;
  suggestedCourseIds: string[];
}

export interface DegreeAuditResult {
  studentId: string;
  programId: string;
  programName: string;
  catalogYear: string;
  totalCreditsRequired: number;
  totalCreditsEarned: number;
  remainingCreditsTotal: number;
  gpa: number;
  isGraduationReady: boolean;
  requirements: RequirementAuditStatus[];
}

export interface EligibleCourse {
  course: DomainCourse;
  offeringId: string;
  semester: string;
  isRetake: boolean;
  reason: string;
}

export interface RankedCourse {
  course: DomainCourse;
  offeringId: string;
  semester: string;
  score: number;
  isRetake: boolean;
  unlockValue: number;
  category: RequirementCategory;
  rationale: string;
}
