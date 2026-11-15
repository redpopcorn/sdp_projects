import { EmbeddingProvider } from './types.js';

export class DeterministicEmbeddingProvider implements EmbeddingProvider {
  readonly dimensions = 1536;

  async embedQuery(text: string): Promise<number[]> {
    return this.generateVector(text);
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    return texts.map((t) => this.generateVector(t));
  }

  private generateVector(text: string): number[] {
    const vec = new Array<number>(this.dimensions).fill(0);
    const normalized = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
    const tokens = normalized.split(/\s+/).filter((t) => t.length > 1);

    if (tokens.length === 0) {
      // Return normalized uniform vector
      const val = 1 / Math.sqrt(this.dimensions);
      return new Array<number>(this.dimensions).fill(val);
    }

    // Word tokens and character n-grams for semantic fuzzy overlap
    for (const token of tokens) {
      const idx = this.fnv1a(token) % this.dimensions;
      vec[idx] = (vec[idx] ?? 0) + 2.0;

      // Add character 3-grams
      if (token.length >= 3) {
        for (let i = 0; i <= token.length - 3; i++) {
          const gram = token.substring(i, i + 3);
          const gIdx = this.fnv1a(gram) % this.dimensions;
          vec[gIdx] = (vec[gIdx] ?? 0) + 0.5;
        }
      }
    }

    // L2 normalize
    let sumSq = 0;
    for (let i = 0; i < this.dimensions; i++) {
      sumSq += (vec[i] ?? 0) * (vec[i] ?? 0);
    }

    const norm = Math.sqrt(sumSq) || 1.0;
    for (let i = 0; i < this.dimensions; i++) {
      vec[i] = (vec[i] ?? 0) / norm;
    }

    return vec;
  }

  private fnv1a(str: string): number {
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return Math.abs(hash);
  }
}

export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  readonly dimensions = 1536;
  private fallback: DeterministicEmbeddingProvider;

  constructor(private readonly apiKey: string = process.env.OPENAI_API_KEY || '') {
    this.fallback = new DeterministicEmbeddingProvider();
  }

  async embedQuery(text: string): Promise<number[]> {
    if (!this.apiKey || this.apiKey === 'sk-placeholder' || this.apiKey.startsWith('sk-placeholder')) {
      return this.fallback.embedQuery(text);
    }

    try {
      const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          input: text,
          model: 'text-embedding-3-small',
        }),
      });

      if (!response.ok) {
        console.warn(`[OpenAI Embedding Error] Status: ${response.status}. Using deterministic fallback.`);
        return this.fallback.embedQuery(text);
      }

      const data = await response.json();
      return data.data[0].embedding;
    } catch (err) {
      console.warn('[OpenAI Embedding Exception] Falling back to deterministic embedding:', err);
      return this.fallback.embedQuery(text);
    }
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    if (!this.apiKey || this.apiKey === 'sk-placeholder' || this.apiKey.startsWith('sk-placeholder')) {
      return this.fallback.embedDocuments(texts);
    }

    try {
      const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          input: texts,
          model: 'text-embedding-3-small',
        }),
      });

      if (!response.ok) {
        console.warn(`[OpenAI Embeddings Error] Status: ${response.status}. Using fallback.`);
        return this.fallback.embedDocuments(texts);
      }

      const data = await response.json();
      return data.data.map((item: { embedding: number[] }) => item.embedding);
    } catch {
      return this.fallback.embedDocuments(texts);
    }
  }
}
