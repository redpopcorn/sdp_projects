/**
 * evalSet.ts
 * 40-question evaluation set for RAG Recall@5.
 * Each entry has: question text + expectedChunkIds (at least one must appear in top-5).
 *
 * Chunk IDs verified by running listChunks.ts:
 *   chunk-policy-academic_probation-{0=file header, 1=Good Standing, 2=Probation, 3=Suspension}
 *   chunk-policy-add_drop_deadlines-{0=file header, 1=Schedule, 2=Add/Drop, 3=Withdrawal, 4=Overload}
 *   chunk-policy-course_repeat_policy-{0=file header, 1=Repetition Guidelines, 2=Grade Replacement}
 *   chunk-policy-grading_and_gpa-{0=file header, 1=Grade Scale, 2=Min Grade Major, 3=GPA Calc}
 *   chunk-policy-graduation_clearance-{0=file header, 1=BS CS Criteria}
 */

export interface EvalQuestion {
  question: string;
  expectedChunkIds: string[];
  notes?: string;
}

export const evalSet: EvalQuestion[] = [
  // ── Course lookup (direct code mention) ───────────────────────────────────
  { question: 'What are the prerequisites for CS301?', expectedChunkIds: ['chunk-course-CS301'] },
  { question: 'Tell me about CS201 Data Structures', expectedChunkIds: ['chunk-course-CS201'] },
  { question: 'What is CS490?', expectedChunkIds: ['chunk-course-CS490'] },
  { question: 'How many credits is CS302?', expectedChunkIds: ['chunk-course-CS302'] },
  { question: 'What does CS412 cover?', expectedChunkIds: ['chunk-course-CS412'] },
  { question: 'CS101 description and details', expectedChunkIds: ['chunk-course-CS101'] },
  { question: 'CS411 prerequisites and credits', expectedChunkIds: ['chunk-course-CS411'] },
  { question: 'Tell me about MATH111 Calculus I', expectedChunkIds: ['chunk-course-MATH111'] },
  { question: 'What is MATH220 about?', expectedChunkIds: ['chunk-course-MATH220'] },
  { question: 'CS425 Information Security prerequisites', expectedChunkIds: ['chunk-course-CS425'] },
  { question: 'What are the prerequisites for PHYS102?', expectedChunkIds: ['chunk-course-PHYS102'] },
  { question: 'CS435 Compiler Design overview', expectedChunkIds: ['chunk-course-CS435'] },
  { question: 'ENG101 College Writing details', expectedChunkIds: ['chunk-course-ENG101'] },
  { question: 'What does CS410 Artificial Intelligence cover?', expectedChunkIds: ['chunk-course-CS410'] },
  { question: 'CS420 Distributed Systems requirements', expectedChunkIds: ['chunk-course-CS420'] },

  // ── Degree requirement questions ──────────────────────────────────────────
  {
    question: 'How many electives do I need for the CS degree?',
    expectedChunkIds: ['chunk-req-req-cs-electives'],
  },
  {
    question: 'What courses are in the Computer Science core?',
    expectedChunkIds: ['chunk-req-req-cs-core'],
  },
  {
    question: 'What math and science courses are required?',
    expectedChunkIds: ['chunk-req-req-math-sci'],
  },
  {
    question: 'What general education courses do I need?',
    expectedChunkIds: ['chunk-req-req-gen-ed'],
  },
  {
    question: 'How many credits for the CORE requirement?',
    expectedChunkIds: ['chunk-req-req-cs-core'],
  },
  {
    question: 'What is the minimum number of CS elective courses?',
    expectedChunkIds: ['chunk-req-req-cs-electives'],
  },
  {
    question: 'Which courses count for the mathematics foundation requirement?',
    expectedChunkIds: ['chunk-req-req-math-sci'],
  },

  // ── Policy: GPA and grading ───────────────────────────────────────────────
  {
    question: 'What is the minimum grade for CS major prerequisites?',
    expectedChunkIds: ['chunk-policy-grading_and_gpa-2'],
    notes: 'Section 2 is "Minimum Grade for Major Prerequisites"',
  },
  {
    question: 'What grade points does an A give?',
    expectedChunkIds: ['chunk-policy-grading_and_gpa-1'],
    notes: 'Section 1 is "Letter Grade Scale and Grade Points"',
  },
  {
    question: 'How is GPA calculated?',
    expectedChunkIds: ['chunk-policy-grading_and_gpa-3'],
    notes: 'Section 3 is "GPA Calculation"',
  },
  {
    question: 'Does a grade of D satisfy CS prerequisites?',
    expectedChunkIds: ['chunk-policy-grading_and_gpa-2', 'chunk-policy-grading_and_gpa-1'],
  },

  // ── Policy: Academic probation ────────────────────────────────────────────
  {
    question: 'What is academic probation?',
    expectedChunkIds: [
      'chunk-policy-academic_probation-2',
      'chunk-policy-academic_probation-1',
    ],
    notes: 'Section 2 is Probation, Section 1 is Good Standing (context)',
  },
  {
    question: 'What happens if my GPA falls below 2.0?',
    expectedChunkIds: [
      'chunk-policy-academic_probation-2',
      'chunk-policy-academic_probation-1',
    ],
  },
  {
    question: 'What is the credit limit when on academic probation?',
    expectedChunkIds: ['chunk-policy-academic_probation-2'],
  },
  {
    question: 'What happens if I fail while on academic probation?',
    expectedChunkIds: ['chunk-policy-academic_probation-3'],
    notes: 'Section 3 is Academic Suspension',
  },

  // ── Policy: Add/Drop deadlines ────────────────────────────────────────────
  {
    question: 'When is the last day to add or drop a course without penalty?',
    expectedChunkIds: ['chunk-policy-add_drop_deadlines-2'],
    notes: 'Section 2 is "Regular Add/Drop Period"',
  },
  {
    question: 'What happens if I withdraw from a course after the add/drop period?',
    expectedChunkIds: ['chunk-policy-add_drop_deadlines-3'],
    notes: 'Section 3 is "Course Withdrawal Period"',
  },
  {
    question: 'How many credits can a full-time student take per semester maximum?',
    expectedChunkIds: ['chunk-policy-add_drop_deadlines-4'],
    notes: 'Section 4 is "Credit Overload Policy"',
  },

  // ── Policy: Course repeat ─────────────────────────────────────────────────
  {
    question: 'Can I repeat a course I got a D in?',
    expectedChunkIds: ['chunk-policy-course_repeat_policy-1'],
    notes: 'Section 1 is "Course Repetition Guidelines"',
  },
  {
    question: 'Does repeating a course replace my old grade?',
    expectedChunkIds: ['chunk-policy-course_repeat_policy-2'],
    notes: 'Section 2 is "Grade Replacement Rule"',
  },
  {
    question: 'How many times can I repeat a course for grade forgiveness?',
    expectedChunkIds: ['chunk-policy-course_repeat_policy-2'],
  },

  // ── Policy: Graduation ────────────────────────────────────────────────────
  {
    question: 'How many total credits do I need to graduate?',
    expectedChunkIds: ['chunk-policy-graduation_clearance-1'],
    notes: 'Section 1 has the 120-credit requirement',
  },
  {
    question: 'What is the minimum GPA required to graduate?',
    expectedChunkIds: ['chunk-policy-graduation_clearance-1'],
  },
  {
    question: 'Do I need to complete both Capstone I and Capstone II?',
    expectedChunkIds: [
      'chunk-policy-graduation_clearance-1',
      'chunk-course-CS490',
      'chunk-course-CS491',
    ],
  },
  {
    question: 'What are the graduation requirements for BS in Computer Science?',
    expectedChunkIds: ['chunk-policy-graduation_clearance-1'],
  },
];
