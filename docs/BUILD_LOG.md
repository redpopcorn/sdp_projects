# AI-Powered Student Academic Advisor — Build Log

## Decision Index
| Decision ID | Title | Entry Number | Status |
|---|---|---|---|
| D-001 | Monorepo layout with native npm workspaces | Entry 1 | Accepted |
| D-002 | Test runner: Vitest | Entry 1 | Accepted |
| D-003 | ORM and Migration Tool: Drizzle ORM + drizzle-kit | Entry 1 | Accepted |
| D-004 | Dual Postgres roles (read-write vs read-only) from day zero | Entry 1 | Accepted |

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
