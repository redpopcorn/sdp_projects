export type DocType = 'course' | 'requirement' | 'policy';

export interface ChunkMetadata {
  doc_type: DocType;
  course_code?: string;
  program_id?: string;
  catalog_year?: string;
  title: string;
  category?: string;
  credits?: number;
  tags?: string[];
}

export interface DocumentChunkItem {
  id: string;
  docType: DocType;
  title: string;
  content: string;
  metadata: ChunkMetadata;
  embedding?: number[];
  indexedAt: string;
}

export interface RetrievalResult {
  chunk: DocumentChunkItem;
  score: number;
  matchReasons: string[];
}

export interface EmbeddingProvider {
  dimensions: number;
  embedQuery(text: string): Promise<number[]>;
  embedDocuments(texts: string[]): Promise<number[][]>;
}
