/**
 * chunker.ts
 * Assembles all document chunks: courses + requirements + policies.
 * Assigns deterministic chunk IDs; deduplicates by ID.
 */

import { DocumentChunkItem } from './types.js';
import { buildCourseChunks, buildPolicyChunks, buildRequirementChunks } from './documentBuilder.js';

export interface ChunkerOptions {
  /** Override path to policies directory (useful in tests) */
  policiesDir?: string;
}

export function chunkDocuments(options: ChunkerOptions = {}): DocumentChunkItem[] {
  const courseChunks = buildCourseChunks();
  const reqChunks = buildRequirementChunks();
  const policyChunks = buildPolicyChunks(options.policiesDir);

  const all = [...courseChunks, ...reqChunks, ...policyChunks];

  // Deduplicate by id (last one wins — should never collide in practice)
  const seen = new Map<string, DocumentChunkItem>();
  for (const chunk of all) {
    seen.set(chunk.id, chunk);
  }

  return Array.from(seen.values());
}
