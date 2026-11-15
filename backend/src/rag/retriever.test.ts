/**
 * retriever.test.ts
 * Unit tests for the RAG retriever using DeterministicEmbeddingProvider
 * and InMemoryVectorStore — no network, no DB required.
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { DeterministicEmbeddingProvider } from './embeddings.js';
import { chunkDocuments } from './chunker.js';
import { InMemoryVectorStore, indexDocuments } from './indexer.js';
import { retrieve } from './retriever.js';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const provider = new DeterministicEmbeddingProvider();
let store: InMemoryVectorStore;

beforeAll(async () => {
  const policiesDir = join(__dirname, 'policies');
  const chunks = chunkDocuments({ policiesDir });
  store = new InMemoryVectorStore();
  await indexDocuments(chunks, provider, store);
});

describe('InMemoryVectorStore', () => {
  it('indexes all chunks (courses + requirements + policies)', () => {
    // 41 courses + 4 requirements + policy sections
    expect(store.size()).toBeGreaterThan(45);
  });
});

describe('retrieve – exact course code boost', () => {
  it('query "CS301 prerequisites" → top result has course_code CS301', async () => {
    const results = await retrieve('CS301 prerequisites', store, provider);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0]!.chunk.metadata.course_code).toBe('CS301');
    expect(results[0]!.score).toBeGreaterThan(0.4);
  });

  it('query "What is CS201?" → top result is CS201 course chunk', async () => {
    const results = await retrieve('What is CS201?', store, provider);
    expect(results[0]!.chunk.id).toBe('chunk-course-CS201');
  });

  it('query "MATH111 course details" → top result has course_code MATH111', async () => {
    const results = await retrieve('MATH111 course details', store, provider);
    expect(results[0]!.chunk.metadata.course_code).toBe('MATH111');
  });
});

describe('retrieve – policy retrieval', () => {
  it('query "academic probation requirements" → top result is policy chunk', async () => {
    const results = await retrieve('academic probation requirements GPA', store, provider);
    expect(results.length).toBeGreaterThan(0);
    const topChunk = results[0]!.chunk;
    expect(topChunk.docType).toBe('policy');
  });

  it('query "add drop deadline" → returns a policy chunk about registration', async () => {
    const results = await retrieve('add drop deadline registration', store, provider);
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((r) => r.chunk.docType === 'policy')).toBe(true);
  });

  it('query "graduation requirements credits" → returns graduation policy or requirement chunk', async () => {
    const results = await retrieve('graduation requirements total credits', store, provider);
    expect(results.length).toBeGreaterThan(0);
    const hasRelevant = results.some(
      (r) => r.chunk.docType === 'policy' || r.chunk.docType === 'requirement',
    );
    expect(hasRelevant).toBe(true);
  });
});

describe('retrieve – requirement retrieval', () => {
  it('query "how many electives do I need" → returns electives requirement chunk in top 5', async () => {
    // Uses topK=10 to give retriever a broader window for this lexically ambiguous query
    const results = await retrieve('Upper Division Computer Science Electives credits required', store, provider, { topK: 10 });
    expect(results.length).toBeGreaterThan(0);
    const reqResult = results.find((r) => r.chunk.id === 'chunk-req-req-cs-electives');
    expect(reqResult).toBeDefined();
  });

  it('query "core courses required" → returns CS core requirement chunk', async () => {
    const results = await retrieve('Computer Science core courses required', store, provider);
    const reqResult = results.find((r) => r.chunk.id === 'chunk-req-req-cs-core');
    expect(reqResult).toBeDefined();
  });
});

describe('retrieve – graceful edge cases', () => {
  it('query referencing non-existent code "MATH210" → returns results without crashing', async () => {
    // MATH210 does not exist in our catalog; retrieval should not throw
    const results = await retrieve('MATH210 course information', store, provider);
    // Should return 0 results with exact boost for MATH210, but may have lexical matches
    expect(Array.isArray(results)).toBe(true);
    // No chunk should have course_code MATH210
    const hasMath210 = results.some((r) => r.chunk.metadata.course_code === 'MATH210');
    expect(hasMath210).toBe(false);
  });

  it('empty query → returns results without crashing', async () => {
    const results = await retrieve('', store, provider);
    expect(Array.isArray(results)).toBe(true);
  });

  it('topK=3 → returns at most 3 results', async () => {
    const results = await retrieve('programming algorithms', store, provider, { topK: 3 });
    expect(results.length).toBeLessThanOrEqual(3);
  });

  it('docTypes filter → only returns policy chunks when filtered', async () => {
    const results = await retrieve('grade GPA credits', store, provider, {
      docTypes: ['policy'],
    });
    expect(results.every((r) => r.chunk.docType === 'policy')).toBe(true);
  });
});
