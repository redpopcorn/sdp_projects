/**
 * chat/types.ts
 * Domain types for the chat layer.
 * No DB imports, no LLM vendor imports — pure interfaces.
 */

export type IntentType = 'personal' | 'general' | 'both';

export interface ChatMessageItem {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface CitedSource {
  chunkId: string;
  title: string;
  docType: 'course' | 'requirement' | 'policy';
}

export interface CitedAnswer {
  answer: string;
  sources: CitedSource[];
  intent: IntentType;
  /** Course codes mentioned in the answer that were validated against the catalog */
  validatedCourseCodes: string[];
  /** Course codes mentioned in the answer that do NOT exist in the catalog (hallucinations) */
  invalidCourseCodes: string[];
}

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMProvider {
  /**
   * Complete a conversation. Returns the assistant's response text.
   * Implementations must NOT have access to any write operations on Enrollment.
   */
  complete(messages: LLMMessage[]): Promise<string>;
}

export interface PersonalContext {
  studentId: string;
  progressSummary: string;
  recommendationSummary: string;
}
