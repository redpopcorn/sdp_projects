# AI-Powered Student Academic Advisor — Build Log

## Decision Index
| Decision ID | Title | Entry Number | Status |
|---|---|---|---|
| D-001 | Monorepo layout with native npm workspaces | Entry 1 | Accepted |
| D-002 | Test runner: Vitest | Entry 1 | Accepted |
| D-003 | ORM and Migration Tool: Drizzle ORM + drizzle-kit | Entry 1 | Accepted |
| D-004 | Dual Postgres roles (read-write vs read-only) from day zero | Entry 1 | Accepted |
| D-005 | Prerequisite modeling using Conjunctive Normal Form (AND over OR groups) | Entry 3 | Accepted |
| D-006 | Degree requirements modeled via category buckets and N-of-M course mappings | Entry 3 | Accepted |
| D-007 | Deterministic course ranking formula based on category criticality and transitive DAG unlock depth | Entry 5 | Accepted |
| D-008 | CourseRepository interface separating domain rules from Postgres persistence (Dependency Inversion) | Entry 5 | Accepted |
| D-009 | JWT Authentication and Token-Derived Tenant Isolation (Enforcing Non-Negotiable Rule 2) | Entry 7 | Accepted |
| D-010 | Server-Side Enrollment Re-Validation Pipeline (Prerequisites, Offerings, Duplicates) | Entry 7 | Accepted |

## Open Questions
| Question ID | Assumption Made | Impact if Wrong | Status |
|---|---|---|---|
| Q-001 | Docker Desktop requires manual start by the host user if container daemon isn't running in unprivileged shell; tests and builds should run cleanly both with local Node/npm and with Docker. | None on code correctness; container tests require Docker daemon to be running. | Open for confirmation |
| Q-002 | Single program scope for v1: Computer Science BS (Catalog Year 2024-2025) with ~40 realistic courses. | Course offerings, requirement buckets, and degree rules will be tailored to this curriculum in Step 1. | Open for confirmation |

## Problems and Fixes
| Problem ID | Summary | Root Cause | Resolution |
|---|---|---|---|
| P-001 | Docker daemon unreachable from shell (`open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified`) | Docker Desktop is installed but the background daemon process/service is not currently running and unprivileged agent cannot run `Start-Service`. | Validate `docker-compose.yml` with `docker compose config`, support local test execution with in-memory mocks, and instruct user on launching Docker Desktop for containerized execution. |
| P-002 | `next lint` prompted for interactive ESLint configuration and warned about workspace lockfile | Next.js 15 requires an explicit ESLint configuration file and `outputFileTracingRoot` in monorepo setups | Created `frontend/.eslintrc.json` extending `next/core-web-vitals` and configured `outputFileTracingRoot: path.join(__dirname, '../')` in `frontend/next.config.mjs`. |
| P-003 | Seed test assertion expected 'F' but encountered 'D' for a failed course enrollment | Dana Patel had a prerequisite-failing grade of 'D' (non-passing for CS requirements needing min C) categorized under FAILED status with 0 earned credits | Updated `seed.test.ts` to validate that FAILED enrollments permit `['F', 'D']` while strictly requiring 0 credits earned. |
| P-004 | ESLint flagged `any` type assertions in `golden.test.ts` | Strict TypeScript ESLint rejects `any` per non-negotiables | Replaced `as any` with strongly typed domain unions `RequirementCategory` and `EnrollmentStatus`. |
| P-005 | TypeScript strict null checks flagged potential undefined in Drizzle schema insert types | In Drizzle, table columns with default values are typed as optional (`T | undefined`) in `InferInsertModel` | Added explicit nullish coalescing defaults in repository mapping (`durationSemesters ?? 8`, `capacity ?? 30`, `status ?? 'OPEN'`). |

---

## Entry 1 | Step 0 | Initial Architecture Planning & Tooling Selection
- **What I did:** Formulated the architectural foundation, selected core tooling (monorepo layout, test runner, ORM/migration tool, linting/formatting), and created `docs/BUILD_LOG.md`.
- **Why:** The project demands high testability, strict boundary separation (deterministic rules engine vs chat layer), and non-negotiable safety rules (no LLM writes to `Enrollment`, read-only DB role for chat). Setting the right foundation avoids costly rewrites later.
- **Decision made:**
  1. **Monorepo:** Configured root `package.json` with native npm workspaces (`backend`, `frontend`).
  2. **Test Runner:** Selected `Vitest` for backend and frontend unit/integration testing.
  3. **ORM & Migrations:** Selected `Drizzle ORM` + `drizzle-kit`.
  4. **Postgres & pgvector Setup:** Configured PostgreSQL 16 with pgvector extension (`pgvector/pgvector:pg16`), including a dual-user provisioning script (`advisor_user` with full CRUD for the API, `advisor_readonly` with SELECT-only grants for the chat layer).
- **Alternatives considered:**
  - *Monorepo tooling:*
    - *Turborepo/Nx:* Overkill for a two-package project, adds extra configuration surface and vendor dependencies without tangible benefit at this scale.
    - *Separate git repositories:* Makes atomic changes, end-to-end testing, and shared documentation harder to coordinate.
    - *Selected:* Native npm workspaces — zero overhead, universally supported.
  - *Test runner:*
    - *Jest with ts-jest:* Slower execution due to ts-jest compilation overhead; historically complex configuration for ESM in modern Node.
    - *Node.js native test runner (`node:test`):* Missing mature assertion and mocking helpers compared to Vitest.
    - *Selected:* Vitest — ultra-fast, native TypeScript and ESM support, Jest-compatible API.
  - *ORM & Migrations:*
    - *Prisma:* Heavy Rust query engine binaries; pgvector support historically less flexible for custom vector distance operators; awkward dual-client configuration for separate DB roles.
    - *node-pg-migrate:* Purely a migration utility without type-safe schema definitions or query builders; requires handwriting all queries in raw SQL and manually syncing TypeScript types.
    - *Selected:* Drizzle ORM — lightweight, 100% type-safe, native `vector` column support in `drizzle-orm/pg-core`, transparent support for separate read-write and read-only connection pools.
- **Trade-offs / risks:**
  - Drizzle requires writing schema definitions in TypeScript rather than a single DSL file like Prisma, but this ensures tight type synchronization with domain entities.
- **How I verified it:** Plan outlined and verified against all 10 non-negotiable rules.
- **Next:** Create root workspace files, backend scaffold, frontend scaffold, docker-compose configuration, and CI workflow.

---

## Entry 2 | Step 0 | Project Foundation Setup & Verification
- **What I did:**
  - Initialized monorepo configuration with npm workspaces (`backend/` and `frontend/`).
  - Added `.env.example`, `.gitignore`, and `docker-compose.yml` defining PostgreSQL 16 (with pgvector) and Redis 7, plus `docker/init-db.sql` provisioning the read-only role `advisor_ro_user`.
  - Configured `backend/`: Express + TypeScript, Zod, Drizzle ORM, ESLint 9 (flat config), Vitest, and a dummy sanity test.
  - Configured `frontend/`: Next.js 15 with React 19, TypeScript, ESLint (`.eslintrc.json`), and Vitest dummy test.
  - Created `.github/workflows/ci.yml` defining the CI pipeline (checks out code, installs dependencies, runs linters, executes unit tests, and validates Docker Compose config).
  - Executed `npm install`, verified test execution across both workspaces (`npm test`), verified linting (`npm run lint`), verified production builds (`npm run build`), tested backend API startup (`node backend/dist/index.js`), and queried `GET /health`.
- **Why:** Establishes the clean monorepo architecture, testing harness, database container setup, and CI verification required before writing any domain or migration code.
- **Decision made:** Established standard scripts in root `package.json` (`dev`, `build`, `test`, `lint`, `docker:up`, `docker:down`) allowing unified developer and CI execution.
- **Alternatives considered:**
  - *Single monolithic directory:* Rejected because frontend (Next.js) and backend (Express API) have distinct deployment targets, dependency sets, and execution environments.
  - *Unified single tsconfig:* Rejected because backend targets NodeNext / ES2022 while frontend targets Next.js / bundler module resolution with JSX.
- **Trade-offs / risks:** Monorepo package-lock requires all dependencies to resolve harmoniously; verified that React 19 and Next.js 15 resolve cleanly.
- **How I verified it:**
  - `docker compose config` passed with exit code 0.
  - `npm test` ran Vitest across both packages: 3 passing tests across 2 test files (exit code 0).
  - `npm run lint` passed with 0 errors across backend and frontend (exit code 0).
  - `npm run build` completed production compilation for backend (`tsc`) and frontend (`next build`) (exit code 0).
  - Backend server was started in background and `Invoke-RestMethod http://localhost:4000/health` returned `{"status":"ok","service":"backend",...}`.
- **Next:** Commit and tag `step-0`, request user approval, then proceed to Step 1 (Database schema, migrations, prerequisite cycle check, and realistic seed data).


---

## Entry 3 | Step 1 | Database Schema Design, Prerequisite Modeling & Cycle Detection Plan
- **What I did:** Designed the database relational schema, prerequisite logic representation, and degree audit data structures. Created plan for Step 1 implementation including migrations, seed script, and cycle detection.
- **Why:** The system requires storing complex academic prerequisite rules (AND/OR clauses, minimum grades, corequisites) and degree requirements ("pick N of M", credit buckets) as auditable data rows rather than hardcoded logic (Non-Negotiable Rule 5).
- **Decision made:**
  1. **Prerequisite Modeling (D-005):** Modeled prerequisites in Conjunctive Normal Form (CNF): `prerequisites` table has `(course_id, prerequisite_course_id, group_id, min_grade, is_corequisite)`. Courses sharing the same `group_id` for a given course are combined with OR (satisfying any one satisfies the group); different `group_id`s are combined with AND (all groups must be satisfied). Corequisites are indicated by `is_corequisite: true`.
  2. **Program Requirements (D-006):** Modeled in `program_requirements` with `category`, `required_credits`, `min_courses`, and a junction table `program_requirement_courses`. This supports both credit-based categories (e.g. "take 12 credits of upper electives") and counting rules (e.g. "pick 3 of 5 courses").
  3. **Cycle Detection:** Built a deterministic directed acyclic graph (DAG) cycle validator using 3-color Depth First Search (white/gray/black recursion tracking). Validates seed data and protects against prerequisite cycles.
  4. **Chat & RAG Tables:** Included `chat_sessions`, `chat_messages` (with `retrieved_context_refs` jsonb), and `document_chunks` (with pgvector `vector(1536)`).
- **Alternatives considered:**
  - *Prerequisites as JSON AST column on `courses`:*
    - Rejected: Loses foreign key referential integrity; querying reverse dependencies (which courses does CS101 unlock?) becomes difficult; harder to index.
  - *Normalized `prerequisite_groups` junction tables:*
    - Rejected: Adds an unnecessary join layer without extra semantic benefit over a `group_id` column.
- **Trade-offs / risks:**
  - Group IDs must be consistent integers or labels per course clause.
- **How I verified it:** Verified schema design satisfies all entities in requirement specifications (Student, Program, Course, Prerequisite, ProgramRequirement, CourseOffering, Enrollment, ChatSession, ChatMessage).
- **Next:** Implement `src/db/schema.ts`, database client connections (`src/db/index.ts`), cycle detection logic (`src/domain/cycleCheck.ts`), unit tests for cycle detection, generate Drizzle migrations, and build seed script with 40 realistic courses and 6 student personas.


---

## Entry 4 | Step 1 | Database Migrations, Cycle Detection & Seed Data Verification
- **What I did:**
  - Implemented the full relational database schema in `backend/src/db/schema.ts` defining all required tables: `programs`, `courses`, `prerequisites`, `program_requirements`, `program_requirement_courses`, `course_offerings`, `students`, `enrollments`, `chat_sessions`, `chat_messages`, and `document_chunks` (with pgvector `vector(1536)`).
  - Configured database pools in `backend/src/db/index.ts` providing both read-write (`rwPool`) and read-only (`roPool`) instances.
  - Implemented the prerequisite cycle check algorithm in `backend/src/domain/cycleCheck.ts` as a pure TypeScript DFS module detecting cycles and extracting cycle paths.
  - Created curriculum and seed data in `backend/src/db/seedData.ts`:
    - 1 program: BS in Computer Science (Catalog Year 2024-2025, 120 total credits).
    - 41 realistic courses spanning Core CS, Math/Science, 12 Upper CS Electives, and General Education.
    - Full prerequisite graph supporting AND/OR clauses (CNF group IDs), minimum grade thresholds, and corequisites.
    - Program requirements modeling Core credits, Math/Science foundation, "Pick 4 of 12" CS Elective bucket, and General Education bucket.
    - Course offerings across 4 semesters (Fall 2024, Spring 2025, Fall 2025, Spring 2026).
    - 6 realistic student personas: Freshman (Alex Chen), Mid-degree sophomore (Brenda Vance), Senior nearly done (Carlos Rodriguez), Off-track (Dana Patel), Failed/withdrawn courses (Evan Murphy), and Transfer student with 29 credits (Fiona Gallagher).
  - Created migration runner `backend/src/db/migrate.ts` and automated seed script `backend/src/db/seed.ts` (enforcing pre-seed cycle checks).
  - Generated initial Drizzle migration `backend/drizzle/0000_safe_millenium_guard.sql`.
  - Added test suites `cycleCheck.test.ts` (7 tests) and `seed.test.ts` (8 tests) verifying DAG acyclicity, offering availability, prerequisite semantics, and enrollment integrity.
- **Why:** Delivers the complete data foundation and deterministic integrity checks mandated for Step 1 before implementing the rules engine.
- **Decision made:** Separated seed data definitions into `seedData.ts` so that in-memory test repositories in Step 2 can directly utilize the identical canonical curriculum without duplicate definitions or database dependencies.
- **Alternatives considered:**
  - *Hardcoding mock data inside test files:* Rejected because keeping test data separate from production seed data risks drift between tests and runtime behavior.
- **Trade-offs / risks:**
  - Schema modifications now require running `npm run db:generate` to generate incremental migrations.
- **How I verified it:**
  - Cycle detection tests passed: 7/7 tests passed.
  - Seed integrity and data model tests passed: 8/8 tests passed.
  - Monorepo tests passed: 18 total tests passing across `backend` and `frontend`.
  - Monorepo linters passed with 0 errors and 0 warnings.
  - Production builds (`npm run build`) succeeded.
- **Next:** Commit and tag `step-1`, then begin Step 2: Pure TypeScript Rules Engine (`backend/src/domain/` and repositories).


---

## Entry 5 | Step 2 | Rules Engine Architecture, CourseRepository & Ranking Design
- **What I did:** Designed the domain rules engine (`backend/src/domain/`), repository abstraction layer (`backend/src/repositories/`), and advising services (`backend/src/services/`).
- **Why:** The core advising logic must remain completely independent of database technology, web frameworks, and LLM APIs (Non-Negotiable Rule 4). All rules must operate on domain data structures passed via the `CourseRepository` interface.
- **Decision made:**
  1. **CourseRepository Interface (D-008):** Declared `CourseRepository` in `repositories/CourseRepository.ts`. Implemented `InMemoryCourseRepository` (for unit testing and golden tests) and `PostgresCourseRepository` (for database runtime).
  2. **Grade Value Evaluation:** Letter grades are converted to numerical grade points: `A: 4.0, A-: 3.7, B+: 3.3, B: 3.0, B-: 2.7, C+: 2.3, C: 2.0, C-: 1.7, D: 1.0, F: 0.0`. `TR` (Transfer) is treated as 4.0 (satisfies prerequisites). `W` (Withdrawal) is 0.0 (does not satisfy prerequisites). A grade satisfies `minGrade` if `points(grade) >= points(minGrade)`.
  3. **Ranking Formula (D-007):**
     `score = (categoryWeight * 100) + (unlockValue * 25) - (creditsPenalty)`
     Where:
     - `categoryWeight`: `CORE` = 4, `MATH_SCIENCE` = 3, `MAJOR_ELECTIVE` = 2, `GENERAL_ED` = 1.
     - `unlockValue`: Total count of downstream courses transitively dependent on this course in the prerequisite DAG (computed via BFS/DFS reachability). Courses on critical prerequisite paths (e.g. CS101, CS102, CS201) receive higher unlock scores.
     - `creditsPenalty`: Subtle adjustment to favor standard 3-4 credit balanced loads.
- **Alternatives considered:**
  - *Hardcoding prerequisite logic in service methods:* Rejected by Non-Negotiable Rule 5 (rules must be rows).
  - *LLM-assisted recommendation ranking:* Rejected by Non-Negotiable Rule 1 (Recommendation engine is deterministic, rules-based, unit-tested, no LLM).
- **Trade-offs / risks:**
  - Precomputing unlock value requires traversing the DAG; since catalog size is ~40 courses, this is negligible (<1ms) and deterministic.
- **How I verified it:** Formulated complete mathematical and algorithmic specifications for tests.
- **Next:** Implement domain types, `prerequisites.ts`, `degreeAudit.ts`, `eligibility.ts`, `ranking.ts`, repositories, and comprehensive golden test suite.


---

## Entry 6 | Step 2 | Rules Engine Implementation & Golden Tests Verification
- **What I did:**
  - Implemented pure TypeScript domain logic in `backend/src/domain/`:
    - `types.ts`: Clean domain entities and result interfaces without DB/LLM dependencies.
    - `grades.ts`: Grade points, minimum grade satisfaction logic, and GPA computation.
    - `prerequisites.ts`: `checkPrerequisites` evaluating AND/OR clauses (CNF group IDs), minimum grades, corequisites, and repeated courses.
    - `degreeAudit.ts`: `auditDegree` calculating requirement fulfillment, preventing double-counting, supporting "Pick N of M" rules, and evaluating graduation readiness using enrollments as source of truth.
    - `eligibility.ts`: `getEligibleCourses` filtering active term offerings, excluding passed courses, permitting failed/withdrawn retakes, and checking prerequisites.
    - `ranking.ts`: `calculateUnlockValues` (BFS reachability over DAG) and `rankCourses` (deterministic priority formula combining category weight, unlock depth, and retake boost).
  - Implemented repository layer in `backend/src/repositories/`:
    - `CourseRepository.ts`: Interface declaration and `InMemoryCourseRepository` implementation.
    - `PostgresCourseRepository.ts`: Drizzle ORM implementation querying PostgreSQL.
  - Implemented domain services in `backend/src/services/`:
    - `ProgressTracker.ts`: Computes degree audit for authenticated student.
    - `RecommendationEngine.ts`: Generates deterministic, ranked course recommendations.
  - Implemented comprehensive unit tests and Golden test suite:
    - `prerequisites.test.ts` (9 tests covering OR groups, min grades, repeated courses, withdrawals, corequisites).
    - `degreeAudit.test.ts` (4 tests covering credit summation, category buckets, "pick N of M", repeated course deduplication).
    - `eligibility.test.ts` (3 tests covering term filtering, passed exclusions, retake allowance).
    - `ranking.test.ts` (3 tests covering DAG unlock depth, category prioritization, retake priority).
    - `golden.test.ts` (5 golden tests using `InMemoryCourseRepository` covering all student personas).
- **Why:** The rules engine is the deterministic backbone of the academic advisor. It must be 100% unit-tested and isolated from IO and non-deterministic LLM behavior.
- **Decision made:** Structured `InMemoryCourseRepository` to be initialized directly with canonical curriculum seed data, enabling instant, high-fidelity testing of real student advising scenarios without DB dependencies.
- **Alternatives considered:**
  - *Coupling rules engine to Drizzle queries:* Rejected by Non-Negotiable Rule 4 (Domain must have no DB imports and depend on repository interface).
- **Trade-offs / risks:**
  - Requires maintaining in-memory and Postgres repository implementations in sync, guaranteed by the `CourseRepository` TypeScript interface.
- **How I verified it:**
  - Ran `npm test`: 42 passing tests across 9 test files (exit code 0).
  - Golden tests verified: Freshman audit, Senior Capstone ranking, Failed student CS102 retake priority, Transfer student credit recognition, and Mid-degree upper-level core eligibility.
  - Ran `npm run lint`: 0 errors, 0 warnings.
  - Ran `npm run build`: Production compilation passed cleanly.
- **Next:** Commit and tag `step-2`, then begin Step 3: REST API, authentication, and validated enrollment endpoints.


---

## Entry 7 | Step 3 | REST API, Authentication & Enrollment Re-Validation Architecture
- **What I did:** Designed the REST API endpoints, JWT authentication mechanism, Zod validation schemas, and server-side enrollment re-validation pipeline.
- **Why:** Non-Negotiable Rule 1 dictates that enrollment changes must go exclusively through the validated REST API, triggered by deliberate UI action, and never via model output. Non-Negotiable Rule 2 dictates that `student_id` must always come from the authenticated token, never from model completions or client request bodies.
- **Decision made:**
  1. **Authentication (D-009):** Implemented JWT bearer token authentication using `jsonwebtoken`. Signed tokens include `{ studentId, email, name }`. Auth middleware extracts `studentId` from the verified token and attaches it to `req.studentId`. All `/me/*` routes read exclusively from `req.studentId`.
  2. **Enrollment Re-validation (D-010):** `POST /me/enrollments` re-validates:
     - Request shape via Zod (`courseCode`, `semester`).
     - Course existence and offering status in the specified semester (`status === 'OPEN'`).
     - Absence of duplicate active enrollment in the same semester.
     - Absence of prior passing completion (grade >= C).
     - Prerequisite satisfaction via `checkPrerequisites` against student's immutable enrollment history.
  3. **Dependency Injection in Express App:** Factory function `createApp(courseRepo: CourseRepository)` returns configured Express app. Allows integration testing against `InMemoryCourseRepository` without requiring database connectivity, while `index.ts` instantiates `PostgresCourseRepository` for runtime.
- **Alternatives considered:**
  - *Extracting studentId from request body or query parameter:* Rejected by Non-Negotiable Rule 2 (Cross-tenant security vulnerability).
  - *Trusting frontend client prerequisite checks without server re-validation:* Rejected by Non-Negotiable Rule 1 (Server must re-validate prerequisites before writing to Enrollment).
- **Trade-offs / risks:**
  - Requires maintaining JWT secret in environment variables.
- **How I verified it:** Formulated integration test plan for unauthenticated access, tenant isolation, and enrollment re-validation.
- **Next:** Implement `src/auth/jwt.ts`, `src/routes/me.ts`, `src/routes/courses.ts`, `src/routes/auth.ts`, `src/app.ts`, and comprehensive integration tests in `src/api.test.ts`.


---

## Entry 8 | Step 3 | REST API, Authentication & Enrollment Validation Verification
- **What I did:**
  - Implemented JWT authentication and middleware in `backend/src/auth/jwt.ts` (`signToken`, `verifyToken`, `requireAuth`).
  - Implemented authenticated endpoints in `backend/src/routes/me.ts`:
    - `GET /me/progress`: Retrieves authenticated student's degree audit using `ProgressTracker`.
    - `GET /me/recommendations`: Retrieves deterministic course recommendations using `RecommendationEngine`.
    - `POST /me/enrollments`: Server-side validated registration endpoint enforcing Non-Negotiable Rule 1 (strict UI/REST API path only) and Rule 2 (`student_id` strictly from JWT token). Re-validates active offering, capacity/status, duplicate enrollment, prior passing grade, and prerequisite satisfaction.
  - Implemented course catalog endpoints in `backend/src/routes/courses.ts`:
    - `GET /courses`: Returns full curriculum list.
    - `GET /courses/:code`: Returns course details, prerequisites, and offerings.
  - Implemented authentication helper routes in `backend/src/routes/auth.ts`:
    - `POST /auth/login`: Authenticates student by email and issues JWT.
    - `GET /auth/personas`: Exposes persona list with pre-generated tokens for testing.
  - Wired application factory in `backend/src/app.ts` (`createApp`) enabling dependency injection.
  - Implemented integration test suite in `backend/src/api.test.ts` (14 tests) covering 401 unauthenticated rejection, student-to-student tenant isolation (adversarial body injection attempt), course catalog lookups, enrollment re-validation failures, and successful enrollment.
  - Conducted live HTTP curl flow verification against the live server.
- **Why:** Delivers the secure, validated REST API boundary between students and the academic data layer.
- **Decision made:**
  - Implemented dependency injection in `createApp(courseRepo)` so that the exact same Express application can run against `PostgresCourseRepository` in production and `InMemoryCourseRepository` in local testing.
- **Alternatives considered:**
  - *Extracting studentId from request body or query parameter:* Rejected by Non-Negotiable Rule 2 (Cross-tenant security vulnerability).
  - *Trusting frontend client prerequisite checks without server re-validation:* Rejected by Non-Negotiable Rule 1 (Server must re-validate prerequisites before writing to Enrollment).
- **Trade-offs / risks:**
  - Any future enrollment mutations must continue through this endpoint only.
- **How I verified it:**
  - Integration tests in `api.test.ts` passed: 14/14 tests passed.
  - Full test suite passed: 56 passing tests across workspaces.
  - Monorepo linters passed with 0 errors and 0 warnings.
  - Production builds (`npm run build`) succeeded across backend and frontend.
  - Live curl flow verified: `POST /auth/login` -> `GET /me/progress` -> `GET /me/recommendations` -> `GET /courses/CS301` -> `POST /me/enrollments` (success for PHIL201) -> `POST /me/enrollments` (400 rejection for CS301 missing prerequisites).
- **Next:** Commit and tag `step-3`, then begin Step 4: RAG Pipeline (`backend/src/rag/`).
