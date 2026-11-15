import {
  pgTable,
  varchar,
  integer,
  text,
  boolean,
  timestamp,
  serial,
  jsonb,
  primaryKey,
  vector,
  index,
} from 'drizzle-orm/pg-core';
import { type InferSelectModel, type InferInsertModel } from 'drizzle-orm';

// 1. Programs (Degree Plans)
export const programs = pgTable('programs', {
  id: varchar('id', { length: 64 }).primaryKey(),
  code: varchar('code', { length: 32 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  catalogYear: varchar('catalog_year', { length: 16 }).notNull(),
  totalCreditsRequired: integer('total_credits_required').notNull(),
  durationSemesters: integer('duration_semesters').notNull().default(8),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// 2. Courses
export const courses = pgTable(
  'courses',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    code: varchar('code', { length: 32 }).notNull().unique(),
    name: varchar('name', { length: 255 }).notNull(),
    credits: integer('credits').notNull(),
    department: varchar('department', { length: 64 }).notNull(),
    description: text('description').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('courses_code_idx').on(table.code),
    index('courses_dept_idx').on(table.department),
  ]
);

// 3. Prerequisites
// Group ID semantics: OR within same group_id, AND across different group_ids (Conjunctive Normal Form).
// isCorequisite: can be taken concurrently in the same term.
export const prerequisites = pgTable(
  'prerequisites',
  {
    id: serial('id').primaryKey(),
    courseId: varchar('course_id', { length: 64 })
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    prerequisiteCourseId: varchar('prerequisite_course_id', { length: 64 })
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    groupId: integer('group_id').notNull().default(1),
    minGrade: varchar('min_grade', { length: 4 }).notNull().default('C'),
    isCorequisite: boolean('is_corequisite').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('prereqs_course_idx').on(table.courseId),
    index('prereqs_target_idx').on(table.prerequisiteCourseId),
  ]
);

// 4. Program Requirements (Categories, Credit Buckets & "Pick N of M")
export const programRequirements = pgTable(
  'program_requirements',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    programId: varchar('program_id', { length: 64 })
      .notNull()
      .references(() => programs.id, { onDelete: 'cascade' }),
    category: varchar('category', { length: 64 }).notNull(), // 'CORE', 'MATH_SCIENCE', 'MAJOR_ELECTIVE', 'GENERAL_ED', 'CAPSTONE'
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    requiredCredits: integer('required_credits').notNull().default(0),
    minCourses: integer('min_courses'), // For "Pick N of M" rules
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('prog_reqs_program_idx').on(table.programId)]
);

// 5. Junction table mapping courses into Requirement buckets
export const programRequirementCourses = pgTable(
  'program_requirement_courses',
  {
    requirementId: varchar('requirement_id', { length: 64 })
      .notNull()
      .references(() => programRequirements.id, { onDelete: 'cascade' }),
    courseId: varchar('course_id', { length: 64 })
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.requirementId, table.courseId] }),
  ]
);

// 6. Course Offerings (Schedule of courses offered per term)
export const courseOfferings = pgTable(
  'course_offerings',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    courseId: varchar('course_id', { length: 64 })
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    semester: varchar('semester', { length: 32 }).notNull(), // e.g. 'Fall 2024', 'Spring 2025'
    capacity: integer('capacity').notNull().default(30),
    status: varchar('status', { length: 16 }).notNull().default('OPEN'), // 'OPEN', 'CLOSED', 'CANCELLED'
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('offerings_course_idx').on(table.courseId),
    index('offerings_semester_idx').on(table.semester),
  ]
);

// 7. Students
export const students = pgTable(
  'students',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    name: varchar('name', { length: 255 }).notNull(),
    programId: varchar('program_id', { length: 64 })
      .notNull()
      .references(() => programs.id),
    enrollmentYear: integer('enrollment_year').notNull(),
    currentSemester: varchar('current_semester', { length: 32 }).notNull(),
    academicStanding: varchar('academic_standing', { length: 32 })
      .notNull()
      .default('GOOD_STANDING'), // 'GOOD_STANDING', 'PROBATION'
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('students_email_idx').on(table.email),
    index('students_program_idx').on(table.programId),
  ]
);

// 8. Enrollments (The Immutable Academic Source of Truth)
// Non-Negotiable Rule 1: No model completion may ever write to this table.
export const enrollments = pgTable(
  'enrollments',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    studentId: varchar('student_id', { length: 64 })
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    courseId: varchar('course_id', { length: 64 })
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    semester: varchar('semester', { length: 32 }).notNull(),
    status: varchar('status', { length: 32 }).notNull(), // 'ENROLLED', 'COMPLETED', 'FAILED', 'WITHDRAWN', 'TRANSFER'
    grade: varchar('grade', { length: 4 }), // 'A', 'B', 'C', 'D', 'F', 'W', 'TR', null if in progress
    creditsEarned: integer('credits_earned').notNull().default(0),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    index('enrollments_student_idx').on(table.studentId),
    index('enrollments_course_idx').on(table.courseId),
  ]
);

// 9. Chat Sessions
export const chatSessions = pgTable(
  'chat_sessions',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    studentId: varchar('student_id', { length: 64 })
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull().default('Academic Advising'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [index('chat_sessions_student_idx').on(table.studentId)]
);

// 10. Chat Messages
export const chatMessages = pgTable(
  'chat_messages',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    sessionId: varchar('session_id', { length: 64 })
      .notNull()
      .references(() => chatSessions.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 16 }).notNull(), // 'user', 'assistant', 'system'
    content: text('content').notNull(),
    retrievedContextRefs: jsonb('retrieved_context_refs').notNull().default('[]'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('chat_messages_session_idx').on(table.sessionId)]
);

// 11. Document Chunks for RAG Vector & Full-Text Retrieval
export const documentChunks = pgTable(
  'document_chunks',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    docType: varchar('doc_type', { length: 32 }).notNull(), // 'course', 'requirement', 'policy'
    courseCode: varchar('course_code', { length: 32 }),
    programId: varchar('program_id', { length: 64 }),
    title: varchar('title', { length: 255 }).notNull(),
    content: text('content').notNull(),
    metadata: jsonb('metadata').notNull().default('{}'),
    embedding: vector('embedding', { dimensions: 1536 }),
    indexedAt: timestamp('indexed_at').notNull().defaultNow(),
  },
  (table) => [
    index('doc_chunks_type_idx').on(table.docType),
    index('doc_chunks_code_idx').on(table.courseCode),
  ]
);

// Types
export type Program = InferSelectModel<typeof programs>;
export type NewProgram = InferInsertModel<typeof programs>;

export type Course = InferSelectModel<typeof courses>;
export type NewCourse = InferInsertModel<typeof courses>;

export type Prerequisite = InferSelectModel<typeof prerequisites>;
export type NewPrerequisite = InferInsertModel<typeof prerequisites>;

export type ProgramRequirement = InferSelectModel<typeof programRequirements>;
export type NewProgramRequirement = InferInsertModel<typeof programRequirements>;

export type CourseOffering = InferSelectModel<typeof courseOfferings>;
export type NewCourseOffering = InferInsertModel<typeof courseOfferings>;

export type Student = InferSelectModel<typeof students>;
export type NewStudent = InferInsertModel<typeof students>;

export type Enrollment = InferSelectModel<typeof enrollments>;
export type NewEnrollment = InferInsertModel<typeof enrollments>;

export type ChatSession = InferSelectModel<typeof chatSessions>;
export type NewChatSession = InferInsertModel<typeof chatSessions>;

export type ChatMessage = InferSelectModel<typeof chatMessages>;
export type NewChatMessage = InferInsertModel<typeof chatMessages>;

export type DocumentChunk = InferSelectModel<typeof documentChunks>;
export type NewDocumentChunk = InferInsertModel<typeof documentChunks>;
