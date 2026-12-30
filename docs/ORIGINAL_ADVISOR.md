# AI-Powered Student Academic Advisor

An AI-assisted advising system that helps students plan course selections, track degree progress, and get answers to academic questions — while keeping enrollment records and requirement rules as deterministic, auditable data the AI can read but never silently modify.

## Problem & Scope

Students juggle prerequisites, credit requirements, and semester planning largely through manual lookup or one-off conversations with human advisors. This project provides:

- **Conversational Q&A** over course/curriculum data (RAG-based)
- **Course recommendations** based on a student's program, completed courses, and prerequisites
- **Progress tracking** against degree requirements

### Explicitly Out of Scope
- The system does **not** auto-enroll students — chat can suggest, but enrollment changes go through validated, non-AI endpoints.
- No CQRS, event sourcing, or microservices — the project doesn't operate at a scale that justifies the complexity.
- Not a replacement for a human advisor on exception cases (e.g., waivers, appeals).

## Architecture

Three subsystems, kept deliberately separate because each has a different correctness requirement:

```
┌─────────────────┐     ┌───────────────────────┐     ┌──────────────────┐
│   Chat Layer     │     │  Recommendation Engine │     │ Progress Tracker │
│ (LangGraph +     │────▶│  (deterministic rules,  │────▶│ (Enrollment =    │
│  OpenAI API,     │ read│   testable, no LLM)     │ read│  source of truth)│
│  RAG over course │ only│                         │ only│                  │
│  data)           │     │                         │     │                  │
└─────────────────┘     └───────────────────────┘     └──────────────────┘
        │                          │                            │
        └──────────────┬───────────┴────────────────────────────┘
                        ▼
              PostgreSQL (source of truth) + Redis (session/context cache)
```

The chat layer can **read** from the recommendation engine and progress tracker to ground its answers, but writes to `Enrollment` only happen through the standard API layer — never directly from a model completion. This boundary is the main design decision in this project: it means a hallucinated or incorrect LLM response can mislead a student in conversation, but it can never corrupt their actual academic record.

## Design Principles Applied

| Principle | Where | Why it matters here |
|---|---|---|
| **Single Responsibility** | `ChatOrchestrator`, `RecommendationEngine`, `ProgressTracker` are separate services | Degree-requirement rules change every semester; chat/RAG logic changes independently. Coupling them would mean every curriculum update risks breaking chat. |
| **Dependency Inversion** | `RecommendationEngine` depends on a `CourseRepository` interface, not directly on Postgres | Lets recommendation logic be unit-tested without a live DB or LLM call, and lets the LLM provider be swapped without touching business rules. |
| **Open/Closed** | Prerequisite/degree rules are stored as data (rows), not hardcoded conditionals | Adding a new program or changing a prerequisite shouldn't require modifying and redeploying code. |

**Deliberately not applied:** design patterns like Strategy or Observer, and architectural styles like CQRS — none are justified at this project's scope, and forcing them in would be complexity for its own sake rather than a response to an actual problem.

## Data Model (core entities)

```
Student          — id, name, program_id, enrollment_year, current_semester
Program          — id, name, total_credits_required, duration_semesters
Course           — id, code, name, credits, department
CourseRequirement— course_id, program_id (nullable = applies to all programs),
                    required (bool), prerequisite_course_ids[]
Enrollment       — student_id, course_id, semester, status, grade   (source of truth)
ChatSession      — id, student_id, created_at
ChatMessage      — session_id, role, content, retrieved_context_refs[]
```

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Backend | Node.js, Express, TypeScript | Type safety for business-rule code (recommendations, requirements) |
| Database | PostgreSQL | Relational integrity for enrollment/requirement data |
| Cache | Redis | Chat session state and retrieved-context caching |
| Frontend | React, Next.js | Student-facing dashboard and chat UI |
| AI/RAG | LangChain, LangGraph, OpenAI API | Orchestration and retrieval over course/curriculum data |

## Setup

```bash
git clone <repo-url>
cd student-academic-advisor
npm install
cp .env.example .env   # add DB, Redis, OpenAI credentials
npm run migrate
npm run dev
```

## Status

Early-stage / architecture and design phase — no production code yet. This README documents the intended design before implementation begins, so decisions are made deliberately rather than discovered in hindsight.
