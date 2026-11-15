import {
  NewProgram,
  NewCourse,
  NewProgramRequirement,
  NewCourseOffering,
  NewStudent,
  NewEnrollment,
} from './schema.js';

// 1. Program
export const seedProgram: NewProgram = {
  id: 'prog-cs-bs-2024',
  code: 'CS_BS',
  name: 'Bachelor of Science in Computer Science',
  catalogYear: '2024-2025',
  totalCreditsRequired: 120,
  durationSemesters: 8,
};

// 2. 41 Realistic Courses across CS, Math, Physics, and Gen Ed
export const seedCourses: NewCourse[] = [
  // --- CS Core Courses ---
  {
    id: 'course-cs101',
    code: 'CS101',
    name: 'Introduction to Programming',
    credits: 4,
    department: 'Computer Science',
    description: 'Foundations of computer programming, control structures, basic data types, and problem-solving in Python.',
  },
  {
    id: 'course-cs102',
    code: 'CS102',
    name: 'Object-Oriented Programming & Data Structures I',
    credits: 4,
    department: 'Computer Science',
    description: 'Object-oriented programming concepts, classes, inheritance, polymorphism, recursion, and elementary data structures.',
  },
  {
    id: 'course-cs201',
    code: 'CS201',
    name: 'Data Structures and Algorithms',
    credits: 4,
    department: 'Computer Science',
    description: 'Abstract data types, trees, balanced trees, heaps, hash tables, graph algorithms, asymptotic runtime complexity analysis.',
  },
  {
    id: 'course-cs202',
    code: 'CS202',
    name: 'Computer Organization & Assembly',
    credits: 3,
    department: 'Computer Science',
    description: 'Von Neumann architecture, machine language, assembly programming, registers, cache hierarchies, and ALU design.',
  },
  {
    id: 'course-cs203',
    code: 'CS203',
    name: 'Discrete Structures',
    credits: 3,
    department: 'Computer Science',
    description: 'Propositional logic, predicate calculus, set theory, functions, relations, mathematical induction, combinatorics, graph theory.',
  },
  {
    id: 'course-cs301',
    code: 'CS301',
    name: 'Systems Programming & Operating Systems',
    credits: 4,
    department: 'Computer Science',
    description: 'Processes, threads, concurrency, deadlocks, CPU scheduling, virtual memory management, file systems, POSIX system calls.',
  },
  {
    id: 'course-cs302',
    code: 'CS302',
    name: 'Database Management Systems',
    credits: 3,
    department: 'Computer Science',
    description: 'Relational algebra, SQL, database normalization (1NF-BCNF), indexing (B-trees), transaction processing, ACID properties.',
  },
  {
    id: 'course-cs303',
    code: 'CS303',
    name: 'Software Engineering Fundamentals',
    credits: 3,
    department: 'Computer Science',
    description: 'Software development life cycles, agile methodologies, requirements engineering, design patterns, testing, CI/CD.',
  },
  {
    id: 'course-cs304',
    code: 'CS304',
    name: 'Design & Analysis of Algorithms',
    credits: 3,
    department: 'Computer Science',
    description: 'Divide-and-conquer, dynamic programming, greedy algorithms, network flow, NP-completeness, approximation algorithms.',
  },
  {
    id: 'course-cs305',
    code: 'CS305',
    name: 'Computer Networks',
    credits: 3,
    department: 'Computer Science',
    description: 'OSI and TCP/IP stack models, packet switching, routing algorithms, transport layer protocols (TCP/UDP), DNS, HTTP.',
  },
  {
    id: 'course-cs306',
    code: 'CS306',
    name: 'Theory of Computation',
    credits: 3,
    department: 'Computer Science',
    description: 'Regular expressions, finite automata, context-free grammars, pushdown automata, Turing machines, decidability, the Halting Problem.',
  },
  {
    id: 'course-cs401',
    code: 'CS401',
    name: 'Software Architecture & Design',
    credits: 3,
    department: 'Computer Science',
    description: 'Architectural styles, microservices, event-driven architectures, system scalability, distributed patterns, domain-driven design.',
  },
  {
    id: 'course-cs490',
    code: 'CS490',
    name: 'Senior Capstone Project I',
    credits: 3,
    department: 'Computer Science',
    description: 'First semester of two-semester senior capstone design project. Proposal, requirements analysis, system architecture, prototype.',
  },
  {
    id: 'course-cs491',
    code: 'CS491',
    name: 'Senior Capstone Project II',
    credits: 3,
    department: 'Computer Science',
    description: 'Second semester of senior capstone design project. Full implementation, testing, verification, deployment, final presentation.',
  },

  // --- Mathematics & Physical Sciences ---
  {
    id: 'course-math101',
    code: 'MATH101',
    name: 'College Algebra & Precalculus',
    credits: 3,
    department: 'Mathematics',
    description: 'Polynomial, rational, exponential, and logarithmic functions, trigonometry, analytic geometry, preparation for calculus.',
  },
  {
    id: 'course-math111',
    code: 'MATH111',
    name: 'Calculus I',
    credits: 4,
    department: 'Mathematics',
    description: 'Limits, continuity, derivatives of algebraic and transcendental functions, applications of differentiation, Riemann integrals.',
  },
  {
    id: 'course-math112',
    code: 'MATH112',
    name: 'Calculus II',
    credits: 4,
    department: 'Mathematics',
    description: 'Techniques of integration, applications of definite integrals, infinite sequences, power series, Taylor series, parametric equations.',
  },
  {
    id: 'course-math201',
    code: 'MATH201',
    name: 'Linear Algebra',
    credits: 3,
    department: 'Mathematics',
    description: 'Systems of linear equations, matrices, determinants, vector spaces, linear transformations, eigenvalues, eigenvectors.',
  },
  {
    id: 'course-math220',
    code: 'MATH220',
    name: 'Probability & Statistics for Engineers',
    credits: 3,
    department: 'Mathematics',
    description: 'Probability axioms, random variables, discrete and continuous distributions, joint distributions, hypothesis testing, regression.',
  },
  {
    id: 'course-phys101',
    code: 'PHYS101',
    name: 'General Physics I: Mechanics',
    credits: 4,
    department: 'Physics',
    description: 'Newtonian mechanics, kinematics, work and energy, momentum, rotational dynamics, gravitation, harmonic motion.',
  },
  {
    id: 'course-phys102',
    code: 'PHYS102',
    name: 'General Physics II: Electromagnetism',
    credits: 4,
    department: 'Physics',
    description: 'Coulomb’s law, electric fields, Gauss’s law, electric potential, capacitance, circuits, magnetic fields, induction, Maxwell’s equations.',
  },
  {
    id: 'course-stat210',
    code: 'STAT210',
    name: 'Applied Statistical Inference',
    credits: 3,
    department: 'Mathematics',
    description: 'Data collection, exploratory data analysis, parametric tests, ANOVA, non-parametric methods, statistical software modeling.',
  },

  // --- Upper-Division CS Electives (12 courses) ---
  {
    id: 'course-cs410',
    code: 'CS410',
    name: 'Artificial Intelligence',
    credits: 3,
    department: 'Computer Science',
    description: 'State space search, heuristic search, game playing, constraint satisfaction, knowledge representation, Bayesian reasoning.',
  },
  {
    id: 'course-cs411',
    code: 'CS411',
    name: 'Machine Learning',
    credits: 3,
    department: 'Computer Science',
    description: 'Supervised learning, linear regression, logistic regression, SVMs, decision trees, neural networks, unsupervised clustering.',
  },
  {
    id: 'course-cs412',
    code: 'CS412',
    name: 'Natural Language Processing',
    credits: 3,
    department: 'Computer Science',
    description: 'Statistical language modeling, tokenization, embeddings, RNNs, Transformers, attention mechanisms, LLMs, prompt engineering.',
  },
  {
    id: 'course-cs415',
    code: 'CS415',
    name: 'Computer Vision',
    credits: 3,
    department: 'Computer Science',
    description: 'Image processing fundamentals, edge detection, feature extraction, CNNs for object detection, image segmentation.',
  },
  {
    id: 'course-cs420',
    code: 'CS420',
    name: 'Distributed Systems',
    credits: 3,
    department: 'Computer Science',
    description: 'RPCs, consensus protocols (Paxos, Raft), distributed file systems, fault tolerance, replication, clock synchronization.',
  },
  {
    id: 'course-cs421',
    code: 'CS421',
    name: 'Cloud Computing Architecture',
    credits: 3,
    department: 'Computer Science',
    description: 'IaaS, PaaS, serverless compute, containerization (Docker, Kubernetes), virtual networks, cloud storage patterns.',
  },
  {
    id: 'course-cs425',
    code: 'CS425',
    name: 'Information Security & Cryptography',
    credits: 3,
    department: 'Computer Science',
    description: 'Symmetric and asymmetric encryption (AES, RSA), hashing, digital signatures, authentication protocols, vulnerabilities, OWASP.',
  },
  {
    id: 'course-cs430',
    code: 'CS430',
    name: 'Web Application Development',
    credits: 3,
    department: 'Computer Science',
    description: 'Full-stack web architectures, REST APIs, modern client frameworks, server-side rendering, state management, web security.',
  },
  {
    id: 'course-cs431',
    code: 'CS431',
    name: 'Mobile Application Development',
    credits: 3,
    department: 'Computer Science',
    description: 'Mobile user interfaces, lifecycle management, sensors, local data persistence, background workers, app store publishing.',
  },
  {
    id: 'course-cs435',
    code: 'CS435',
    name: 'Compiler Design',
    credits: 3,
    department: 'Computer Science',
    description: 'Lexical analysis, syntax analysis (LL/LR parsers), semantic analysis, intermediate representation, code optimization, code generation.',
  },
  {
    id: 'course-cs440',
    code: 'CS440',
    name: 'Computer Graphics',
    credits: 3,
    department: 'Computer Science',
    description: 'Rasterization, 3D transformations, illumination models, shading, ray tracing, OpenGL/WebGL rendering pipelines.',
  },
  {
    id: 'course-cs450',
    code: 'CS450',
    name: 'Big Data Analytics',
    credits: 3,
    department: 'Computer Science',
    description: 'Distributed data pipelines, MapReduce, Apache Spark, stream processing, data warehousing, columnar databases.',
  },

  // --- General Education & Humanities (7 courses) ---
  {
    id: 'course-eng101',
    code: 'ENG101',
    name: 'College Writing & Composition',
    credits: 3,
    department: 'English',
    description: 'Expository writing, analytical argumentation, research methods, academic prose, style and citation standards.',
  },
  {
    id: 'course-eng102',
    code: 'ENG102',
    name: 'Technical & Professional Writing',
    credits: 3,
    department: 'English',
    description: 'Technical reports, software documentation, grant proposals, executive summaries, ethics of technical communication.',
  },
  {
    id: 'course-phil201',
    code: 'PHIL201',
    name: 'Ethics in Technology & Society',
    credits: 3,
    department: 'Philosophy',
    description: 'Moral philosophy applied to technology: AI ethics, algorithmic bias, privacy rights, surveillance, intellectual property.',
  },
  {
    id: 'course-comm101',
    code: 'COMM101',
    name: 'Public Speaking & Presentation',
    credits: 3,
    department: 'Communication',
    description: 'Principles of effective oral presentation, audience analysis, persuasive speaking, pitch delivery, visual aids.',
  },
  {
    id: 'course-econ101',
    code: 'ECON101',
    name: 'Principles of Microeconomics',
    credits: 3,
    department: 'Economics',
    description: 'Supply and demand, market equilibrium, consumer behavior, production costs, market structures, public goods.',
  },
  {
    id: 'course-psy101',
    code: 'PSY101',
    name: 'Introduction to Psychology',
    credits: 3,
    department: 'Psychology',
    description: 'Scientific study of behavior and mental processes: cognition, neuroscience, perception, learning, development.',
  },
  {
    id: 'course-hist101',
    code: 'HIST101',
    name: 'Modern World History',
    credits: 3,
    department: 'History',
    description: 'Major historical movements from the industrial revolution to modern globalization, political revolutions, technological eras.',
  },
];

// Helper map from course code to course id
export const courseMap = new Map(seedCourses.map((c) => [c.code, c.id]));

// 3. Prerequisites
// - Group ID: OR within group, AND across groups
// - minGrade: minimum acceptable grade (default 'C')
// - isCorequisite: boolean (can be taken concurrently)
export const seedPrerequisites: Array<{
  courseCode: string;
  prereqCourseCode: string;
  groupId: number;
  minGrade: string;
  isCorequisite: boolean;
}> = [
  // CS102 requires CS101 (min grade C)
  { courseCode: 'CS102', prereqCourseCode: 'CS101', groupId: 1, minGrade: 'C', isCorequisite: false },

  // CS201 requires CS102 (min grade C)
  { courseCode: 'CS201', prereqCourseCode: 'CS102', groupId: 1, minGrade: 'C', isCorequisite: false },

  // CS202 requires CS102
  { courseCode: 'CS202', prereqCourseCode: 'CS102', groupId: 1, minGrade: 'C', isCorequisite: false },

  // CS203 requires CS101 OR MATH101 (Demonstrates OR-prerequisite in same group_id)
  { courseCode: 'CS203', prereqCourseCode: 'CS101', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS203', prereqCourseCode: 'MATH101', groupId: 1, minGrade: 'C', isCorequisite: false },

  // CS301 requires CS201 (group 1) AND CS202 (group 2)
  { courseCode: 'CS301', prereqCourseCode: 'CS201', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS301', prereqCourseCode: 'CS202', groupId: 2, minGrade: 'C', isCorequisite: false },

  // CS302 requires CS201
  { courseCode: 'CS302', prereqCourseCode: 'CS201', groupId: 1, minGrade: 'C', isCorequisite: false },

  // CS303 requires CS201
  { courseCode: 'CS303', prereqCourseCode: 'CS201', groupId: 1, minGrade: 'C', isCorequisite: false },

  // CS304 requires CS201 (group 1) AND CS203 (group 2)
  { courseCode: 'CS304', prereqCourseCode: 'CS201', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS304', prereqCourseCode: 'CS203', groupId: 2, minGrade: 'C', isCorequisite: false },

  // CS305 requires CS301
  { courseCode: 'CS305', prereqCourseCode: 'CS301', groupId: 1, minGrade: 'C', isCorequisite: false },

  // CS306 requires CS203 (group 1) AND CS304 (group 2)
  { courseCode: 'CS306', prereqCourseCode: 'CS203', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS306', prereqCourseCode: 'CS304', groupId: 2, minGrade: 'C', isCorequisite: false },

  // CS401 requires CS303
  { courseCode: 'CS401', prereqCourseCode: 'CS303', groupId: 1, minGrade: 'C', isCorequisite: false },

  // CS490 (Capstone I) requires CS303 (group 1) AND CS304 (group 2)
  { courseCode: 'CS490', prereqCourseCode: 'CS303', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS490', prereqCourseCode: 'CS304', groupId: 2, minGrade: 'C', isCorequisite: false },

  // CS491 (Capstone II) requires CS490 (min grade C)
  { courseCode: 'CS491', prereqCourseCode: 'CS490', groupId: 1, minGrade: 'C', isCorequisite: false },

  // MATH111 requires MATH101 (min grade C)
  { courseCode: 'MATH111', prereqCourseCode: 'MATH101', groupId: 1, minGrade: 'C', isCorequisite: false },

  // MATH112 requires MATH111 (min grade C)
  { courseCode: 'MATH112', prereqCourseCode: 'MATH111', groupId: 1, minGrade: 'C', isCorequisite: false },

  // MATH201 requires MATH111
  { courseCode: 'MATH201', prereqCourseCode: 'MATH111', groupId: 1, minGrade: 'C', isCorequisite: false },

  // MATH220 requires MATH112
  { courseCode: 'MATH220', prereqCourseCode: 'MATH112', groupId: 1, minGrade: 'C', isCorequisite: false },

  // PHYS101 has corequisite MATH111 (can be taken concurrently)
  { courseCode: 'PHYS101', prereqCourseCode: 'MATH111', groupId: 1, minGrade: 'C', isCorequisite: true },

  // PHYS102 requires PHYS101 (group 1) and corequisite MATH112 (group 2)
  { courseCode: 'PHYS102', prereqCourseCode: 'PHYS101', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'PHYS102', prereqCourseCode: 'MATH112', groupId: 2, minGrade: 'C', isCorequisite: true },

  // Upper Elective Prerequisites:
  // CS410 requires CS201 (group 1) AND MATH201 (group 2)
  { courseCode: 'CS410', prereqCourseCode: 'CS201', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS410', prereqCourseCode: 'MATH201', groupId: 2, minGrade: 'C', isCorequisite: false },

  // CS411 requires CS410 (group 1) AND MATH220 (group 2)
  { courseCode: 'CS411', prereqCourseCode: 'CS410', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS411', prereqCourseCode: 'MATH220', groupId: 2, minGrade: 'C', isCorequisite: false },

  // CS412 requires CS411
  { courseCode: 'CS412', prereqCourseCode: 'CS411', groupId: 1, minGrade: 'C', isCorequisite: false },

  // CS415 requires CS201 (group 1) AND MATH201 (group 2)
  { courseCode: 'CS415', prereqCourseCode: 'CS201', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS415', prereqCourseCode: 'MATH201', groupId: 2, minGrade: 'C', isCorequisite: false },

  // CS420 requires CS301 (group 1) AND CS305 (group 2)
  { courseCode: 'CS420', prereqCourseCode: 'CS301', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS420', prereqCourseCode: 'CS305', groupId: 2, minGrade: 'C', isCorequisite: false },

  // CS421 requires CS305
  { courseCode: 'CS421', prereqCourseCode: 'CS305', groupId: 1, minGrade: 'C', isCorequisite: false },

  // CS425 requires CS301 (group 1) AND CS203 (group 2)
  { courseCode: 'CS425', prereqCourseCode: 'CS301', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS425', prereqCourseCode: 'CS203', groupId: 2, minGrade: 'C', isCorequisite: false },

  // CS430 requires CS201 (group 1) AND CS302 (group 2)
  { courseCode: 'CS430', prereqCourseCode: 'CS201', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS430', prereqCourseCode: 'CS302', groupId: 2, minGrade: 'C', isCorequisite: false },

  // CS431 requires CS201
  { courseCode: 'CS431', prereqCourseCode: 'CS201', groupId: 1, minGrade: 'C', isCorequisite: false },

  // CS435 requires CS202 (group 1) AND CS306 (group 2)
  { courseCode: 'CS435', prereqCourseCode: 'CS202', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS435', prereqCourseCode: 'CS306', groupId: 2, minGrade: 'C', isCorequisite: false },

  // CS440 requires CS201 (group 1) AND MATH201 (group 2)
  { courseCode: 'CS440', prereqCourseCode: 'CS201', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS440', prereqCourseCode: 'MATH201', groupId: 2, minGrade: 'C', isCorequisite: false },

  // CS450 requires CS302 (group 1) AND MATH220 (group 2)
  { courseCode: 'CS450', prereqCourseCode: 'CS302', groupId: 1, minGrade: 'C', isCorequisite: false },
  { courseCode: 'CS450', prereqCourseCode: 'MATH220', groupId: 2, minGrade: 'C', isCorequisite: false },

  // ENG102 requires ENG101
  { courseCode: 'ENG102', prereqCourseCode: 'ENG101', groupId: 1, minGrade: 'C', isCorequisite: false },
];

// 4. Program Requirements
export const seedRequirements: Array<{
  requirement: NewProgramRequirement;
  courseCodes: string[];
}> = [
  {
    requirement: {
      id: 'req-cs-core',
      programId: 'prog-cs-bs-2024',
      category: 'CORE',
      name: 'Computer Science Core',
      description: 'Required core coursework covering foundational programming, algorithms, systems, and senior capstone.',
      requiredCredits: 46,
      minCourses: 14,
    },
    courseCodes: [
      'CS101', 'CS102', 'CS201', 'CS202', 'CS203',
      'CS301', 'CS302', 'CS303', 'CS304', 'CS305',
      'CS306', 'CS401', 'CS490', 'CS491',
    ],
  },
  {
    requirement: {
      id: 'req-math-sci',
      programId: 'prog-cs-bs-2024',
      category: 'MATH_SCIENCE',
      name: 'Mathematics & Physical Sciences Foundation',
      description: 'Foundational mathematics including calculus, linear algebra, discrete structures, and physics.',
      requiredCredits: 28,
      minCourses: 8,
    },
    courseCodes: [
      'MATH101', 'MATH111', 'MATH112', 'MATH201', 'MATH220',
      'PHYS101', 'PHYS102', 'STAT210',
    ],
  },
  {
    requirement: {
      id: 'req-cs-electives',
      programId: 'prog-cs-bs-2024',
      category: 'MAJOR_ELECTIVE',
      name: 'Upper-Division Computer Science Electives',
      description: 'Advanced electives across AI, systems, web, security, compilers, and cloud. Pick at least 4 courses (12 credits).',
      requiredCredits: 12,
      minCourses: 4, // Pick 4 of 12 rule!
    },
    courseCodes: [
      'CS410', 'CS411', 'CS412', 'CS415', 'CS420', 'CS421',
      'CS425', 'CS430', 'CS431', 'CS435', 'CS440', 'CS450',
    ],
  },
  {
    requirement: {
      id: 'req-gen-ed',
      programId: 'prog-cs-bs-2024',
      category: 'GENERAL_ED',
      name: 'General Education & Humanities',
      description: 'Broad general education across composition, technical writing, technology ethics, economics, and humanities.',
      requiredCredits: 15,
      minCourses: 5, // Pick 5 of 7
    },
    courseCodes: [
      'ENG101', 'ENG102', 'PHIL201', 'COMM101', 'ECON101', 'PSY101', 'HIST101',
    ],
  },
];

// 5. Course Offerings across terms
export const seedSemesters = ['Fall 2024', 'Spring 2025', 'Fall 2025', 'Spring 2026'];

export function generateOfferings(): NewCourseOffering[] {
  const offerings: NewCourseOffering[] = [];
  let offeringIndex = 1;

  for (const semester of seedSemesters) {
    const isFall = semester.startsWith('Fall');
    for (const course of seedCourses) {
      // Realistic scheduling pattern:
      // - Core intro courses (CS101, CS102, MATH101, MATH111, ENG101) offered every term
      // - Capstones: CS490 in Fall, CS491 in Spring
      // - Electives rotate between Fall and Spring
      let shouldOffer = true;
      if (course.code === 'CS490' && !isFall) shouldOffer = false;
      if (course.code === 'CS491' && isFall) shouldOffer = false;
      if (course.code === 'CS411' && isFall) shouldOffer = false;
      if (course.code === 'CS412' && !isFall) shouldOffer = false;
      if (course.code === 'CS420' && !isFall) shouldOffer = false;
      if (course.code === 'CS421' && isFall) shouldOffer = false;
      if (course.code === 'CS435' && isFall) shouldOffer = false;

      if (shouldOffer) {
        offerings.push({
          id: `offering-${offeringIndex++}`,
          courseId: course.id,
          semester,
          capacity: 35,
          status: 'OPEN',
        });
      }
    }
  }
  return offerings;
}

// 6. 6 Student Personas
export const seedStudents: NewStudent[] = [
  {
    id: 'stu-freshman-01',
    email: 'alex.chen@university.edu',
    name: 'Alex Chen',
    programId: 'prog-cs-bs-2024',
    enrollmentYear: 2024,
    currentSemester: 'Fall 2024',
    academicStanding: 'GOOD_STANDING',
  },
  {
    id: 'stu-mid-02',
    email: 'brenda.vance@university.edu',
    name: 'Brenda Vance',
    programId: 'prog-cs-bs-2024',
    enrollmentYear: 2023,
    currentSemester: 'Spring 2025',
    academicStanding: 'GOOD_STANDING',
  },
  {
    id: 'stu-senior-03',
    email: 'carlos.rodriguez@university.edu',
    name: 'Carlos Rodriguez',
    programId: 'prog-cs-bs-2024',
    enrollmentYear: 2021,
    currentSemester: 'Spring 2026',
    academicStanding: 'GOOD_STANDING',
  },
  {
    id: 'stu-offtrack-04',
    email: 'dana.patel@university.edu',
    name: 'Dana Patel',
    programId: 'prog-cs-bs-2024',
    enrollmentYear: 2023,
    currentSemester: 'Spring 2025',
    academicStanding: 'PROBATION',
  },
  {
    id: 'stu-failed-05',
    email: 'evan.murphy@university.edu',
    name: 'Evan Murphy',
    programId: 'prog-cs-bs-2024',
    enrollmentYear: 2024,
    currentSemester: 'Spring 2025',
    academicStanding: 'GOOD_STANDING',
  },
  {
    id: 'stu-transfer-06',
    email: 'fiona.gallagher@university.edu',
    name: 'Fiona Gallagher',
    programId: 'prog-cs-bs-2024',
    enrollmentYear: 2024,
    currentSemester: 'Spring 2025',
    academicStanding: 'GOOD_STANDING',
  },
];

// 7. Realistic Enrollment Records for Personas
export const seedEnrollments: NewEnrollment[] = [
  // --- Student 1: Alex Chen (Freshman, Fall 2024 - In Progress) ---
  {
    id: 'enr-alex-01',
    studentId: 'stu-freshman-01',
    courseId: 'course-cs101',
    semester: 'Fall 2024',
    status: 'ENROLLED',
    grade: null,
    creditsEarned: 0,
  },
  {
    id: 'enr-alex-02',
    studentId: 'stu-freshman-01',
    courseId: 'course-math101',
    semester: 'Fall 2024',
    status: 'ENROLLED',
    grade: null,
    creditsEarned: 0,
  },
  {
    id: 'enr-alex-03',
    studentId: 'stu-freshman-01',
    courseId: 'course-eng101',
    semester: 'Fall 2024',
    status: 'ENROLLED',
    grade: null,
    creditsEarned: 0,
  },
  {
    id: 'enr-alex-04',
    studentId: 'stu-freshman-01',
    courseId: 'course-comm101',
    semester: 'Fall 2024',
    status: 'ENROLLED',
    grade: null,
    creditsEarned: 0,
  },

  // --- Student 2: Brenda Vance (Mid-Degree Sophomore, completed ~35 credits) ---
  // Completed in Fall 2023:
  { id: 'enr-brenda-01', studentId: 'stu-mid-02', courseId: 'course-cs101', semester: 'Fall 2023', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
  { id: 'enr-brenda-02', studentId: 'stu-mid-02', courseId: 'course-math101', semester: 'Fall 2023', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-brenda-03', studentId: 'stu-mid-02', courseId: 'course-eng101', semester: 'Fall 2023', status: 'COMPLETED', grade: 'B+', creditsEarned: 3 },
  { id: 'enr-brenda-04', studentId: 'stu-mid-02', courseId: 'course-comm101', semester: 'Fall 2023', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  // Completed in Spring 2024:
  { id: 'enr-brenda-05', studentId: 'stu-mid-02', courseId: 'course-cs102', semester: 'Spring 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
  { id: 'enr-brenda-06', studentId: 'stu-mid-02', courseId: 'course-math111', semester: 'Spring 2024', status: 'COMPLETED', grade: 'B+', creditsEarned: 4 },
  { id: 'enr-brenda-07', studentId: 'stu-mid-02', courseId: 'course-phys101', semester: 'Spring 2024', status: 'COMPLETED', grade: 'B', creditsEarned: 4 },
  { id: 'enr-brenda-08', studentId: 'stu-mid-02', courseId: 'course-phil201', semester: 'Spring 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  // Completed in Fall 2024:
  { id: 'enr-brenda-09', studentId: 'stu-mid-02', courseId: 'course-cs203', semester: 'Fall 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-brenda-10', studentId: 'stu-mid-02', courseId: 'course-math112', semester: 'Fall 2024', status: 'COMPLETED', grade: 'A-', creditsEarned: 4 },
  { id: 'enr-brenda-11', studentId: 'stu-mid-02', courseId: 'course-phys102', semester: 'Fall 2024', status: 'COMPLETED', grade: 'B+', creditsEarned: 4 },
  // Currently enrolled in Spring 2025:
  { id: 'enr-brenda-12', studentId: 'stu-mid-02', courseId: 'course-cs201', semester: 'Spring 2025', status: 'ENROLLED', grade: null, creditsEarned: 0 },
  { id: 'enr-brenda-13', studentId: 'stu-mid-02', courseId: 'course-cs202', semester: 'Spring 2025', status: 'ENROLLED', grade: null, creditsEarned: 0 },
  { id: 'enr-brenda-14', studentId: 'stu-mid-02', courseId: 'course-math201', semester: 'Spring 2025', status: 'ENROLLED', grade: null, creditsEarned: 0 },

  // --- Student 3: Carlos Rodriguez (Nearly Done Senior, 114 credits completed) ---
  // All Core except CS491, all Math, 3 electives, all GenEd:
  { id: 'enr-carlos-01', studentId: 'stu-senior-03', courseId: 'course-cs101', semester: 'Fall 2021', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
  { id: 'enr-carlos-02', studentId: 'stu-senior-03', courseId: 'course-math101', semester: 'Fall 2021', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-03', studentId: 'stu-senior-03', courseId: 'course-eng101', semester: 'Fall 2021', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-04', studentId: 'stu-senior-03', courseId: 'course-comm101', semester: 'Fall 2021', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-05', studentId: 'stu-senior-03', courseId: 'course-cs102', semester: 'Spring 2022', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
  { id: 'enr-carlos-06', studentId: 'stu-senior-03', courseId: 'course-math111', semester: 'Spring 2022', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
  { id: 'enr-carlos-07', studentId: 'stu-senior-03', courseId: 'course-phys101', semester: 'Spring 2022', status: 'COMPLETED', grade: 'B', creditsEarned: 4 },
  { id: 'enr-carlos-08', studentId: 'stu-senior-03', courseId: 'course-phil201', semester: 'Spring 2022', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-09', studentId: 'stu-senior-03', courseId: 'course-cs201', semester: 'Fall 2022', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
  { id: 'enr-carlos-10', studentId: 'stu-senior-03', courseId: 'course-cs202', semester: 'Fall 2022', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-11', studentId: 'stu-senior-03', courseId: 'course-cs203', semester: 'Fall 2022', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-12', studentId: 'stu-senior-03', courseId: 'course-math112', semester: 'Fall 2022', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
  { id: 'enr-carlos-13', studentId: 'stu-senior-03', courseId: 'course-cs301', semester: 'Spring 2023', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
  { id: 'enr-carlos-14', studentId: 'stu-senior-03', courseId: 'course-cs302', semester: 'Spring 2023', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-15', studentId: 'stu-senior-03', courseId: 'course-math201', semester: 'Spring 2023', status: 'COMPLETED', grade: 'B+', creditsEarned: 3 },
  { id: 'enr-carlos-16', studentId: 'stu-senior-03', courseId: 'course-phys102', semester: 'Spring 2023', status: 'COMPLETED', grade: 'B+', creditsEarned: 4 },
  { id: 'enr-carlos-17', studentId: 'stu-senior-03', courseId: 'course-cs303', semester: 'Fall 2023', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-18', studentId: 'stu-senior-03', courseId: 'course-cs304', semester: 'Fall 2023', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-19', studentId: 'stu-senior-03', courseId: 'course-math220', semester: 'Fall 2023', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-20', studentId: 'stu-senior-03', courseId: 'course-eng102', semester: 'Fall 2023', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-21', studentId: 'stu-senior-03', courseId: 'course-cs305', semester: 'Spring 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-22', studentId: 'stu-senior-03', courseId: 'course-cs306', semester: 'Spring 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-23', studentId: 'stu-senior-03', courseId: 'course-stat210', semester: 'Spring 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-24', studentId: 'stu-senior-03', courseId: 'course-econ101', semester: 'Spring 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-25', studentId: 'stu-senior-03', courseId: 'course-cs401', semester: 'Fall 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-26', studentId: 'stu-senior-03', courseId: 'course-cs490', semester: 'Fall 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 3 },
  { id: 'enr-carlos-27', studentId: 'stu-senior-03', courseId: 'course-cs410', semester: 'Fall 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 3 }, // Elective 1
  { id: 'enr-carlos-28', studentId: 'stu-senior-03', courseId: 'course-cs425', semester: 'Fall 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 3 }, // Elective 2
  { id: 'enr-carlos-29', studentId: 'stu-senior-03', courseId: 'course-cs430', semester: 'Fall 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 3 }, // Elective 3
  // Spring 2026 current enrollment: Needs CS491 (Capstone II) and 1 more elective (e.g. CS421)
  { id: 'enr-carlos-30', studentId: 'stu-senior-03', courseId: 'course-cs491', semester: 'Spring 2026', status: 'ENROLLED', grade: null, creditsEarned: 0 },

  // --- Student 4: Dana Patel (Off-Track, struggling with math prereqs) ---
  { id: 'enr-dana-01', studentId: 'stu-offtrack-04', courseId: 'course-cs101', semester: 'Fall 2023', status: 'COMPLETED', grade: 'C', creditsEarned: 4 },
  { id: 'enr-dana-02', studentId: 'stu-offtrack-04', courseId: 'course-eng101', semester: 'Fall 2023', status: 'COMPLETED', grade: 'B', creditsEarned: 3 },
  { id: 'enr-dana-03', studentId: 'stu-offtrack-04', courseId: 'course-comm101', semester: 'Fall 2023', status: 'COMPLETED', grade: 'B', creditsEarned: 3 },
  { id: 'enr-dana-04', studentId: 'stu-offtrack-04', courseId: 'course-math101', semester: 'Spring 2024', status: 'FAILED', grade: 'D', creditsEarned: 0 }, // Fails min C prerequisite!
  { id: 'enr-dana-05', studentId: 'stu-offtrack-04', courseId: 'course-cs102', semester: 'Spring 2024', status: 'COMPLETED', grade: 'C', creditsEarned: 4 },
  { id: 'enr-dana-06', studentId: 'stu-offtrack-04', courseId: 'course-hist101', semester: 'Fall 2024', status: 'COMPLETED', grade: 'C+', creditsEarned: 3 },

  // --- Student 5: Evan Murphy (Failed course and Withdrawn course) ---
  { id: 'enr-evan-01', studentId: 'stu-failed-05', courseId: 'course-cs101', semester: 'Fall 2024', status: 'COMPLETED', grade: 'C', creditsEarned: 4 },
  { id: 'enr-evan-02', studentId: 'stu-failed-05', courseId: 'course-math101', semester: 'Fall 2024', status: 'COMPLETED', grade: 'B', creditsEarned: 3 },
  { id: 'enr-evan-03', studentId: 'stu-failed-05', courseId: 'course-cs102', semester: 'Fall 2024', status: 'FAILED', grade: 'F', creditsEarned: 0 }, // Failed CS102
  { id: 'enr-evan-04', studentId: 'stu-failed-05', courseId: 'course-eng101', semester: 'Fall 2024', status: 'WITHDRAWN', grade: 'W', creditsEarned: 0 }, // Withdrew ENG101

  // --- Student 6: Fiona Gallagher (Transfer Student with 29 Transfer Credits) ---
  { id: 'enr-fiona-01', studentId: 'stu-transfer-06', courseId: 'course-math101', semester: 'Transfer', status: 'TRANSFER', grade: 'TR', creditsEarned: 3 },
  { id: 'enr-fiona-02', studentId: 'stu-transfer-06', courseId: 'course-math111', semester: 'Transfer', status: 'TRANSFER', grade: 'TR', creditsEarned: 4 },
  { id: 'enr-fiona-03', studentId: 'stu-transfer-06', courseId: 'course-math112', semester: 'Transfer', status: 'TRANSFER', grade: 'TR', creditsEarned: 4 },
  { id: 'enr-fiona-04', studentId: 'stu-transfer-06', courseId: 'course-phys101', semester: 'Transfer', status: 'TRANSFER', grade: 'TR', creditsEarned: 4 },
  { id: 'enr-fiona-05', studentId: 'stu-transfer-06', courseId: 'course-eng101', semester: 'Transfer', status: 'TRANSFER', grade: 'TR', creditsEarned: 3 },
  { id: 'enr-fiona-06', studentId: 'stu-transfer-06', courseId: 'course-hist101', semester: 'Transfer', status: 'TRANSFER', grade: 'TR', creditsEarned: 3 },
  { id: 'enr-fiona-07', studentId: 'stu-transfer-06', courseId: 'course-psy101', semester: 'Transfer', status: 'TRANSFER', grade: 'TR', creditsEarned: 3 },
  { id: 'enr-fiona-08', studentId: 'stu-transfer-06', courseId: 'course-econ101', semester: 'Transfer', status: 'TRANSFER', grade: 'TR', creditsEarned: 3 },
  // At current school:
  { id: 'enr-fiona-09', studentId: 'stu-transfer-06', courseId: 'course-cs101', semester: 'Fall 2024', status: 'COMPLETED', grade: 'A', creditsEarned: 4 },
];
