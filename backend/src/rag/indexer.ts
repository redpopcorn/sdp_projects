/**
 * indexer.ts
 * Embeds chunks and stores them in an in-memory vector store.
 * When a real DB is available, the same interface can be backed by pgvector.
 *
 * Idempotent: re-indexing a chunk with the same id overwrites the old entry.
 */

import { DocumentChunkItem, EmbeddingProvider, RetrievalResult } from './types.js';

// ─── In-Memory Vector Store ───────────────────────────────────────────────────

export interface IndexedChunk extends DocumentChunkItem {
  embedding: number[];
}

export class InMemoryVectorStore {
  private store = new Map<string, IndexedChunk>();

  add(chunk: IndexedChunk): void {
    this.store.set(chunk.id, chunk);
  }

  getAll(): IndexedChunk[] {
    return Array.from(this.store.values());
  }

  get(id: string): IndexedChunk | undefined {
    return this.store.get(id);
  }

  size(): number {
    return this.store.size;
  }
}

// ─── Indexer ─────────────────────────────────────────────────────────────────

/**
 * Embeds all chunks and stores them in the vector store.
 * Processes in batches of 50 to avoid overwhelming the embedding provider.
 */
export async function indexDocuments(
  chunks: DocumentChunkItem[],
  embeddingProvider: EmbeddingProvider,
  store: InMemoryVectorStore,
  batchSize = 50,
): Promise<void> {
  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const texts = batch.map((c) => c.content);
    const embeddings = await embeddingProvider.embedDocuments(texts);

    for (let j = 0; j < batch.length; j++) {
      const chunk = batch[j]!;
      const embedding = embeddings[j]!;
      store.add({
        ...chunk,
        embedding,
        indexedAt: new Date().toISOString(),
      });
    }
  }
}

// ─── Cosine Similarity ────────────────────────────────────────────────────────

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += (a[i] ?? 0) * (b[i] ?? 0);
    normA += (a[i] ?? 0) ** 2;
    normB += (b[i] ?? 0) ** 2;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

// Re-export for retriever convenience
export type { RetrievalResult };
