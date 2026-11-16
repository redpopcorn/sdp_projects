/**
 * chat/router.ts
 * Intent classifier: determines if a question needs personal student data,
 * general curriculum knowledge, or both.
 *
 * Deterministic keyword approach — no LLM call, no DB access.
 * This is intentional: routing must be reliable, cheap, and testable.
 */

import { IntentType } from './types.js';

// Keywords that signal the student is asking about their own data
const PERSONAL_KEYWORDS = [
  /\bmy\b/i,
  /\bi (have|need|completed|took|failed|passed|am|enrolled)\b/i,
  /\bam i\b/i,
  /\bcan i (take|enroll|register)\b/i,
  /\bhave i\b/i,
  /\bmy (gpa|progress|transcript|credits|status|schedule|courses|degree|enrollment)\b/i,
  /\bwhat do i (still|need|have)\b/i,
  /\bhow (many|much) (credits|courses) (do i|have i|will i)\b/i,
  /\bwill i graduate\b/i,
  /\bam i on (track|probation)\b/i,
  /\brecommend.*for me\b/i,
  /\bnext (course|class|semester) for me\b/i,
];

// Keywords that are clearly general curriculum / policy questions
const GENERAL_KEYWORDS = [
  /\bwhat is\b/i,
  /\btell me about\b/i,
  /\bdescribe\b/i,
  /\bpolicy\b/i,
  /\bdeadline\b/i,
  /\bhow (does|is|are)\b/i,
  /\bprerequisites? (for|of)\b/i,
  /\bwhat (are|were) the prerequisite/i,
  /\bhow many credits (is|does)\b/i,
  /\bwhat courses? (count|are in|is)\b/i,
  /\bgpa (calculation|formula|scale)\b/i,
  /\bacademic probation\b/i,
  /\bgraduation requirements?\b/i,
  /\badd.?drop\b/i,
];

export function classifyIntent(message: string): IntentType {
  const isPersonal = PERSONAL_KEYWORDS.some((re) => re.test(message));
  const isGeneral = GENERAL_KEYWORDS.some((re) => re.test(message));

  if (isPersonal && isGeneral) return 'both';
  if (isPersonal) return 'personal';
  return 'general'; // Default: general (cheaper, safer)
}
