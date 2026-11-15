/**
 * eval.ts
 * RAG evaluation script: computes Recall@5 over the 40-question eval set.
 * Run with: npm run rag:eval (from backend/)
 *
 * Target: Recall@5 >= 90% (36/40 questions).
 */

import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { DeterministicEmbeddingProvider } from './embeddings.js';
import { chunkDocuments } from './chunker.js';
import { InMemoryVectorStore, indexDocuments } from './indexer.js';
import { retrieve } from './retriever.js';
import { evalSet } from './evalSet.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function main() {
  const policiesDir = join(__dirname, 'policies');

  console.log('=== RAG Recall@5 Evaluation ===\n');
  console.log('Building chunks...');
  const chunks = chunkDocuments({ policiesDir });
  console.log(`  Total chunks: ${chunks.length}`);

  console.log('Indexing with DeterministicEmbeddingProvider...');
  const provider = new DeterministicEmbeddingProvider();
  const store = new InMemoryVectorStore();
  await indexDocuments(chunks, provider, store);
  console.log(`  Indexed: ${store.size()} chunks\n`);

  let hits = 0;
  const misses: Array<{ question: string; expected: string[]; got: string[] }> = [];

  for (const evalQ of evalSet) {
    const results = await retrieve(evalQ.question, store, provider, { topK: 5 });
    const retrievedIds = results.map((r) => r.chunk.id);

    const hit = evalQ.expectedChunkIds.some((id) => retrievedIds.includes(id));
    if (hit) {
      hits++;
    } else {
      misses.push({
        question: evalQ.question,
        expected: evalQ.expectedChunkIds,
        got: retrievedIds,
      });
    }
  }

  const total = evalSet.length;
  const recall = hits / total;

  console.log(`Recall@5: ${hits}/${total} = ${(recall * 100).toFixed(1)}%`);
  console.log(`Target  : ≥90.0%`);
  console.log(`Status  : ${recall >= 0.9 ? '✅ PASS' : '❌ FAIL'}\n`);

  if (misses.length > 0) {
    console.log('=== Misses ===');
    for (const miss of misses) {
      console.log(`\nQ: ${miss.question}`);
      console.log(`  Expected: ${miss.expected.join(' | ')}`);
      console.log(`  Got     : ${miss.got.join(', ')}`);
    }
  }

  if (recall < 0.9) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
