/**
 * retriever.ts
 * Hybrid retrieval: exact course-code boost + BM25-style lexical + cosine vector.
 *
 * Scoring formula (D-013):
 *   score = exactBoost(0.5) + 0.3 * lexicalScore + 0.2 * cosineScore
 *
 * Returns top-K results, deduped by chunk ID.
 */

import { EmbeddingProvider, RetrievalResult } from './types.js';
import { InMemoryVectorStore, cosineSimilarity } from './indexer.js';

// ─── Exact Code Boost ─────────────────────────────────────────────────────────

const COURSE_CODE_RE = /\b([A-Z]{2,4}\s*\d{3}[A-Z]?)\b/g;

function extractCourseCodes(text: string): Set<string> {
  const codes = new Set<string>();
  for (const match of text.matchAll(COURSE_CODE_RE)) {
    codes.add((match[1] ?? '').replace(/\s+/, '').toUpperCase());
  }
  return codes;
}

// ─── BM25-Style Lexical Score ─────────────────────────────────────────────────

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

/** Simplified BM25 — term frequency with saturation k1=1.2, no IDF for in-memory */
function lexicalScore(queryTokens: string[], docContent: string): number {
  if (queryTokens.length === 0) return 0;
  const docTokens = tokenize(docContent);
  if (docTokens.length === 0) return 0;

  const docFreq = new Map<string, number>();
  for (const t of docTokens) {
    docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
  }

  const k1 = 1.2;
  const b = 0.75;
  const avgDocLen = 150; // approximate average chunk token count
  const docLen = docTokens.length;

  let score = 0;
  for (const qt of queryTokens) {
    const tf = docFreq.get(qt) ?? 0;
    if (tf === 0) continue;
    // BM25 term score (omit IDF since we have no corpus-wide stats)
    const tfNorm = (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (docLen / avgDocLen)));
    score += tfNorm;
  }

  // Normalize by number of query terms
  return Math.min(score / queryTokens.length, 1.0);
}

// ─── Retrieve ─────────────────────────────────────────────────────────────────

export interface RetrieverOptions {
  topK?: number;
  /** Optionally restrict to doc types */
  docTypes?: Array<'course' | 'requirement' | 'policy'>;
}

export async function retrieve(
  query: string,
  store: InMemoryVectorStore,
  embeddingProvider: EmbeddingProvider,
  options: RetrieverOptions = {},
): Promise<RetrievalResult[]> {
  const { topK = 5, docTypes } = options;

  const chunks = store.getAll();
  if (chunks.length === 0) return [];

  // 1. Embed query
  const queryEmbedding = await embeddingProvider.embedQuery(query);

  // 2. Extract course codes from query for exact boost
  const queryCodes = extractCourseCodes(query);

  // 3. Tokenize query for lexical scoring
  const queryTokens = tokenize(query);

  // 4. Score each chunk
  const scored: RetrievalResult[] = chunks
    .filter((c) => !docTypes || docTypes.includes(c.docType))
    .map((chunk) => {
      const reasons: string[] = [];

      // Exact course code boost
      let exactBoost = 0;
      if (queryCodes.size > 0 && chunk.metadata.course_code) {
        const normalizedChunkCode = chunk.metadata.course_code.replace(/\s+/, '').toUpperCase();
        if (queryCodes.has(normalizedChunkCode)) {
          exactBoost = 0.5;
          reasons.push(`exact-code:${normalizedChunkCode}`);
        }
      }

      // Lexical BM25 score
      const lex = lexicalScore(queryTokens, chunk.content);
      if (lex > 0.05) reasons.push(`lexical:${lex.toFixed(3)}`);

      // Cosine vector score
      const cos = chunk.embedding ? cosineSimilarity(queryEmbedding, chunk.embedding) : 0;
      if (cos > 0.05) reasons.push(`cosine:${cos.toFixed(3)}`);

      const score = exactBoost + 0.3 * lex + 0.2 * cos;

      return { chunk, score, matchReasons: reasons };
    });

  // 5. Sort descending, take topK, dedupe by id
  const seen = new Set<string>();
  const results: RetrievalResult[] = [];

  for (const r of scored.sort((a, b) => b.score - a.score)) {
    if (seen.has(r.chunk.id)) continue;
    seen.add(r.chunk.id);
    results.push(r);
    if (results.length >= topK) break;
  }

  return results;
}
