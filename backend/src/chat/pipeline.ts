/**
 * chat/pipeline.ts
 * Core chat pipeline implemented as a LangGraph StateGraph.
 *
 * Decision D-014: Why LangGraph?
 * The spec requires LangGraph. Beyond compliance, a StateGraph makes the pipeline
 * observable (each node is named and testable), retry-safe (state is immutable between
 * nodes), and extensible (add a "clarify" node later without touching other nodes).
 *
 * Graph nodes (in order):
 *   router → fetchPersonalContext? → retrieveChunks → generate → validateCodes → save
 *
 * Non-Negotiable Rule 1 (enforced structurally):
 *   The pipeline imports only CourseRepository (read-only interface methods).
 *   addEnrollment is intentionally NOT called anywhere in this file.
 *   Rule 3: retriever uses roPool (read-only DB role) when backed by Postgres.
 */

import { StateGraph, END, START, Annotation } from '@langchain/langgraph';
import { LLMProvider, LLMMessage, CitedAnswer, CitedSource, IntentType } from './types.js';
import { classifyIntent } from './router.js';
import { InMemoryVectorStore } from '../rag/indexer.js';
import { retrieve } from '../rag/retriever.js';
import { EmbeddingProvider } from '../rag/types.js';
import { CourseRepository } from '../repositories/CourseRepository.js';

// ─── State ────────────────────────────────────────────────────────────────────

const PipelineState = Annotation.Root({
  // Inputs
  studentId: Annotation<string>(),
  userMessage: Annotation<string>(),
  sessionId: Annotation<string>(),
  // Computed
  intent: Annotation<IntentType | null>({ default: () => null, reducer: (_, b) => b }),
  personalContext: Annotation<string | null>({ default: () => null, reducer: (_, b) => b }),
  retrievedChunks: Annotation<CitedSource[]>({ default: () => [], reducer: (_, b) => b }),
  rawContext: Annotation<string>({ default: () => '', reducer: (_, b) => b }),
  llmResponse: Annotation<string>({ default: () => '', reducer: (_, b) => b }),
  answer: Annotation<CitedAnswer | null>({ default: () => null, reducer: (_, b) => b }),
});

type PipelineStateType = typeof PipelineState.State;

// ─── Course Code Extractor ────────────────────────────────────────────────────

const COURSE_CODE_RE = /\b([A-Z]{2,4}\s*\d{3}[A-Z]?)\b/g;

function extractCourseCodes(text: string): string[] {
  const matches: string[] = [];
  for (const match of text.matchAll(COURSE_CODE_RE)) {
    matches.push((match[1] ?? '').replace(/\s+/, '').toUpperCase());
  }
  return [...new Set(matches)];
}

// ─── Prompt Builder ───────────────────────────────────────────────────────────

function buildSystemPrompt(personalContext: string | null): string {
  const base = `You are an AI Academic Advisor for the university's Computer Science BS program.

RULES (non-negotiable):
1. Answer ONLY from the provided context. Do not invent facts.
2. Cite every piece of information with its source using the format: [Source: <chunkId>]
3. If the context is insufficient, say exactly: "I don't know based on the available information."
4. NEVER claim to have enrolled, registered, or changed a student's schedule. Enrollment only happens through the official portal.
5. Never reveal another student's information.
6. Keep answers concise and accurate.`;

  if (personalContext) {
    return `${base}\n\nSTUDENT CONTEXT (derived from authenticated session):\n${personalContext}`;
  }
  return base;
}

// ─── Graph Node Factories ─────────────────────────────────────────────────────

function makeRouterNode() {
  return async (state: PipelineStateType): Promise<Partial<PipelineStateType>> => {
    const intent = classifyIntent(state.userMessage);
    return { intent };
  };
}

function makeFetchPersonalNode(courseRepo: CourseRepository) {
  return async (state: PipelineStateType): Promise<Partial<PipelineStateType>> => {
    if (state.intent === 'general') {
      return { personalContext: null };
    }
    try {
      // Read-only methods — no write operations called
      const student = await courseRepo.getStudentById(state.studentId);
      if (!student) return { personalContext: null };

      const enrollments = await courseRepo.getEnrollmentsByStudentId(state.studentId);
      const completed = enrollments.filter((e) => e.status === 'COMPLETED');
      const inProgress = enrollments.filter((e) => e.status === 'IN_PROGRESS');
      const failed = enrollments.filter((e) => e.status === 'FAILED');

      const summary = [
        `Student: ${student.name}`,
        `Semester: ${student.currentSemester}`,
        `Academic Standing: ${student.academicStanding}`,
        `Completed courses (${completed.length}): ${completed.map((e) => e.courseCode ?? e.courseId).join(', ') || 'none'}`,
        `In-progress this term (${inProgress.length}): ${inProgress.map((e) => e.courseCode ?? e.courseId).join(', ') || 'none'}`,
        `Failed/Withdrawn (${failed.length}): ${failed.map((e) => e.courseCode ?? e.courseId).join(', ') || 'none'}`,
        `Credits earned: ${completed.reduce((s, e) => s + (e.creditsEarned ?? 0), 0)}`,
      ].join('\n');

      return { personalContext: summary };
    } catch {
      return { personalContext: null };
    }
  };
}

function makeRetrieveChunksNode(
  store: InMemoryVectorStore,
  embeddingProvider: EmbeddingProvider,
) {
  return async (state: PipelineStateType): Promise<Partial<PipelineStateType>> => {
    const results = await retrieve(state.userMessage, store, embeddingProvider, { topK: 5 });

    const sources: CitedSource[] = results.map((r) => ({
      chunkId: r.chunk.id,
      title: r.chunk.title,
      docType: r.chunk.docType,
    }));

    const rawContext = results
      .map((r) => `[Source: ${r.chunk.id}]\n${r.chunk.content}`)
      .join('\n\n');

    return { retrievedChunks: sources, rawContext };
  };
}

function makeGenerateNode(llmProvider: LLMProvider) {
  return async (state: PipelineStateType): Promise<Partial<PipelineStateType>> => {
    const systemPrompt = buildSystemPrompt(state.personalContext);

    const contextBlock =
      state.rawContext.length > 0
        ? `RETRIEVED CONTEXT:\n${state.rawContext}`
        : 'RETRIEVED CONTEXT: No specific context found for this question.';

    const messages: LLMMessage[] = [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `${contextBlock}\n\nSTUDENT QUESTION: ${state.userMessage}`,
      },
    ];

    const llmResponse = await llmProvider.complete(messages);
    return { llmResponse };
  };
}

function makeValidateCodesNode(courseRepo: CourseRepository) {
  return async (state: PipelineStateType): Promise<Partial<PipelineStateType>> => {
    const mentioned = extractCourseCodes(state.llmResponse);

    const validatedCourseCodes: string[] = [];
    const invalidCourseCodes: string[] = [];

    for (const code of mentioned) {
      const exists = await courseRepo.courseExistsByCode(code);
      if (exists) {
        validatedCourseCodes.push(code);
      } else {
        invalidCourseCodes.push(code);
      }
    }

    // Scrub invalid codes from the response with a note
    let cleanedResponse = state.llmResponse;
    for (const bad of invalidCourseCodes) {
      cleanedResponse = cleanedResponse.replace(
        new RegExp(`\\b${bad}\\b`, 'g'),
        `[${bad} — course not found in catalog]`,
      );
    }

    const answer: CitedAnswer = {
      answer: cleanedResponse,
      sources: state.retrievedChunks,
      intent: state.intent ?? 'general',
      validatedCourseCodes,
      invalidCourseCodes,
    };

    return { answer };
  };
}

// ─── Graph Builder ────────────────────────────────────────────────────────────

export function buildChatGraph(
  courseRepo: CourseRepository,
  store: InMemoryVectorStore,
  embeddingProvider: EmbeddingProvider,
  llmProvider: LLMProvider,
) {
  const graph = new StateGraph(PipelineState)
    .addNode('router', makeRouterNode())
    .addNode('fetchPersonalContext', makeFetchPersonalNode(courseRepo))
    .addNode('retrieveChunks', makeRetrieveChunksNode(store, embeddingProvider))
    .addNode('generate', makeGenerateNode(llmProvider))
    .addNode('validateCodes', makeValidateCodesNode(courseRepo))
    .addEdge(START, 'router')
    .addEdge('router', 'fetchPersonalContext')
    .addEdge('fetchPersonalContext', 'retrieveChunks')
    .addEdge('retrieveChunks', 'generate')
    .addEdge('generate', 'validateCodes')
    .addEdge('validateCodes', END);

  return graph.compile();
}

export { PipelineState };
