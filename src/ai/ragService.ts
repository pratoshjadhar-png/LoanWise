/**
 * LOANLY Hybrid RAG Service (Keyword BM25-style + Metadata Filtering + Session Doc Store)
 * Grounded strictly on RBI circulars (2023–2026), Dec 2026 Market Reference,
 * financial glossary, and user-uploaded document chunks (isolated in-memory per session).
 */

import { ALL_KNOWLEDGE_SNIPPETS, type KnowledgeSnippet } from '../data/rbiKnowledgeBase';

export interface SessionDocChunk {
  id: string;
  docId: string;
  pageNumber: number;
  content: string;
  confidence: 'H' | 'M' | 'L';
}

export interface RetrievalResult {
  id: string;
  category: KnowledgeSnippet['category'] | 'user_document';
  title: string;
  content: string;
  contentHi?: string;
  sourceName: string;
  sourceUrl: string;
  asOfDate: string;
  confidence: 'H' | 'M' | 'L';
  pageNumber?: number;
  score: number;
}

export interface SearchOptions {
  limit?: number;
  category?: KnowledgeSnippet['category'] | 'all';
  minScore?: number;
}

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'for', 'to', 'of', 'in',
  'what', 'how', 'can', 'i', 'my', 'me', 'tell', 'about', 'with', 'do', 'does', 'are', 'should',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f.%+\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

export class HybridRAGService {
  private sessionChunks: SessionDocChunk[] = [];

  ingestSessionDocument(docId: string, pages: Array<{ pageNumber: number; text: string }>): void {
    this.sessionChunks = this.sessionChunks.filter((c) => c.docId !== docId);
    for (const p of pages) {
      const paragraphs = p.text
        .split(/\n{2,}/)
        .map((s) => s.trim())
        .filter((s) => s.length > 20);

      if (paragraphs.length === 0 && p.text.trim().length > 0) {
        this.sessionChunks.push({
          id: `DOC-${docId}-P${p.pageNumber}-0`,
          docId,
          pageNumber: p.pageNumber,
          content: p.text.trim().slice(0, 1400),
          confidence: 'M',
        });
      } else {
        paragraphs.forEach((para, idx) => {
          this.sessionChunks.push({
            id: `DOC-${docId}-P${p.pageNumber}-${idx}`,
            docId,
            pageNumber: p.pageNumber,
            content: para.slice(0, 1200),
            confidence: 'M',
          });
        });
      }
    }
  }

  clearSessionDocuments(): void {
    this.sessionChunks = [];
  }

  search(query: string, options: SearchOptions = {}): RetrievalResult[] {
    const limit = options.limit ?? 5;
    const minScore = options.minScore ?? 1.2;
    const queryTokens = tokenize(query);
    if (queryTokens.length === 0) return [];

    const scored: RetrievalResult[] = [];

    // 1. Score curated knowledge snippets
    for (const snippet of ALL_KNOWLEDGE_SNIPPETS) {
      if (options.category && options.category !== 'all' && snippet.category !== options.category) {
        continue;
      }
      const haystackTitle = snippet.title.toLowerCase();
      const haystackBody = `${snippet.content} ${snippet.contentHi ?? ''}`.toLowerCase();
      const keywords = snippet.keywords.map((k) => k.toLowerCase());

      let score = 0;
      for (const tok of queryTokens) {
        if (haystackTitle.includes(tok)) score += 3.0;
        if (keywords.some((kw) => kw.includes(tok) || tok.includes(kw))) score += 2.2;
        if (haystackBody.includes(tok)) score += 1.1;
      }

      // Exact phrase / bank boost
      const lowerQ = query.toLowerCase();
      if (keywords.some((kw) => kw.length > 2 && lowerQ.includes(kw))) {
        score += 1.5;
      }

      if (score >= minScore) {
        scored.push({
          id: snippet.id,
          category: snippet.category,
          title: snippet.title,
          content: snippet.content,
          contentHi: snippet.contentHi,
          sourceName: snippet.sourceName,
          sourceUrl: snippet.sourceUrl,
          asOfDate: snippet.asOfDate,
          confidence: snippet.confidence,
          score,
        });
      }
    }

    // 2. Score user-uploaded session document chunks
    for (const chunk of this.sessionChunks) {
      const lowerChunk = chunk.content.toLowerCase();
      let score = 0;
      for (const tok of queryTokens) {
        if (lowerChunk.includes(tok)) score += 2.5;
      }
      if (score >= minScore) {
        scored.push({
          id: chunk.id,
          category: 'user_document',
          title: `Uploaded Document (${chunk.docId}, Page ${chunk.pageNumber})`,
          content: chunk.content,
          sourceName: 'User Uploaded Document',
          sourceUrl: '#xray',
          asOfDate: new Date().toISOString().slice(0, 10),
          confidence: chunk.confidence,
          pageNumber: chunk.pageNumber,
          score,
        });
      }
    }

    return scored.sort((a, b) => b.score - a.score).slice(0, limit);
  }
}

export const ragService = new HybridRAGService();
