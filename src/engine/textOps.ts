import { ColumnDef, DataRow, DataTable } from '../types/orange';
import { cloneDataTable } from '../datasets';
import STOPWORDS_RAW from './stopwords.json';

export type StopwordLang = 'Korean' | 'English' | 'Korean + English' | 'Japanese' | 'German' | 'French' | 'Spanish' | 'None';

const STOPWORD_SETS: Record<string, Set<string>> = {
  Korean: new Set((STOPWORDS_RAW as Record<string, string[]>).ko || []),
  English: new Set((STOPWORDS_RAW as Record<string, string[]>).en || []),
  Japanese: new Set((STOPWORDS_RAW as Record<string, string[]>).ja || []),
  German: new Set((STOPWORDS_RAW as Record<string, string[]>).de || []),
  French: new Set((STOPWORDS_RAW as Record<string, string[]>).fr || []),
  Spanish: new Set((STOPWORDS_RAW as Record<string, string[]>).es || []),
};

export const STOPWORD_COUNTS: Record<StopwordLang, number> = {
  Korean: STOPWORD_SETS.Korean.size,
  English: STOPWORD_SETS.English.size,
  'Korean + English': STOPWORD_SETS.Korean.size + STOPWORD_SETS.English.size,
  Japanese: STOPWORD_SETS.Japanese.size,
  German: STOPWORD_SETS.German.size,
  French: STOPWORD_SETS.French.size,
  Spanish: STOPWORD_SETS.Spanish.size,
  None: 0,
};

export function getStopwordSet(lang: StopwordLang): Set<string> {
  if (lang === 'None') return new Set();
  if (lang === 'Korean + English') {
    return new Set([...STOPWORD_SETS.Korean, ...STOPWORD_SETS.English]);
  }
  return STOPWORD_SETS[lang] || new Set();
}

// Common Korean particles (조사) for optional lightweight Korean normalization
const KO_PARTICLES = [
  '에서는', '으로는', '이라는', '에서도', '으로도', '에게는', '한테는',
  '에서', '으로', '부터', '까지', '처럼', '같이', '보다', '마다', '에게', '한테', '이라', '에는', '에도', '의해',
  '은', '는', '이', '가', '을', '를', '의', '에', '와', '과', '도', '만', '로', '서',
];

function stripKoreanParticle(token: string): string {
  if (!/^[가-힣]+$/.test(token) || token.length <= 1) return token;
  for (const p of KO_PARTICLES) {
    if (token.length > p.length + 1 && token.endsWith(p)) {
      return token.slice(0, token.length - p.length);
    }
  }
  return token;
}

export interface PreprocessTextOptions {
  lowercase: boolean;
  removeUrls: boolean;
  removeNumbers: boolean;
  stripKoParticles?: boolean;
  tokenizer: 'word' | 'whitespace' | 'regexp';
  regexpPattern: string;
  removeStopwords: boolean;
  language: StopwordLang;
  customStopwords: string;
  uploadedStopwords?: string[];
  minWordLength: number;
  maxTokens: number;
  minDocFreq?: number;
}

export function extractDocText(table: DataTable, rowIndex: number): string {
  const row = table.rows[rowIndex];
  if (!row) return '';
  const textCols =
    table.textColumns && table.textColumns.length > 0
      ? table.textColumns
      : table.columns.filter((c) => c.type === 'text').map((c) => c.name);
  const colsToUse = textCols.length > 0 ? textCols : table.columns.map((c) => c.name);
  return colsToUse
    .map((c) => (row[c] === null || row[c] === undefined ? '' : String(row[c])))
    .join(' ')
    .trim();
}

export function preprocessCorpus(table: DataTable, opts: PreprocessTextOptions): DataTable {
  const out = cloneDataTable(table);
  out.isCorpus = true;

  const builtInSet = opts.removeStopwords ? getStopwordSet(opts.language || 'Korean') : new Set<string>();
  const customStop = new Set<string>([
    ...(opts.customStopwords || '')
      .split(/[,\n\r\t\s]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
    ...(opts.uploadedStopwords || []).map((s) => s.trim().toLowerCase()).filter(Boolean),
  ]);

  const isStopword = (tok: string) => {
    const low = tok.toLowerCase();
    return customStop.has(low) || builtInSet.has(low);
  };

  let rx: RegExp;
  try {
    rx = new RegExp(opts.regexpPattern || '[가-힣a-zA-Z0-9]+', 'gu');
  } catch {
    rx = /[가-힣a-zA-Z0-9]+/gu;
  }

  let allDocTokens: string[][] = [];
  const globalCounts = new Map<string, number>();
  const docFreqs = new Map<string, number>();

  for (let i = 0; i < out.rows.length; i++) {
    let text = extractDocText(out, i);
    if (opts.removeUrls) text = text.replace(/https?:\/\/\S+/gi, ' ');
    if (opts.lowercase) text = text.toLowerCase();
    if (opts.removeNumbers) text = text.replace(/\d+/g, ' ');

    let tokens: string[] = [];
    if (opts.tokenizer === 'whitespace') {
      tokens = text.split(/\s+/).filter(Boolean);
    } else if (opts.tokenizer === 'regexp') {
      tokens = text.match(rx) || [];
    } else {
      tokens = text.match(/[가-힣a-zA-Z]+/gu) || [];
    }

    if (opts.stripKoParticles) {
      tokens = tokens.map(stripKoreanParticle);
    }

    tokens = tokens.filter((tk) => tk.length >= (opts.minWordLength || 1) && !isStopword(tk));
    allDocTokens.push(tokens);

    const seenInDoc = new Set<string>();
    for (const tk of tokens) {
      globalCounts.set(tk, (globalCounts.get(tk) || 0) + 1);
      if (!seenInDoc.has(tk)) {
        seenInDoc.add(tk);
        docFreqs.set(tk, (docFreqs.get(tk) || 0) + 1);
      }
    }
  }

  // Min document frequency filter
  const minDf = Math.max(1, opts.minDocFreq || 1);
  if (minDf > 1) {
    allDocTokens = allDocTokens.map((tks) => tks.filter((tk) => (docFreqs.get(tk) || 0) >= minDf));
  }

  // Keep top N most frequent tokens if configured
  if (opts.maxTokens && opts.maxTokens > 0 && globalCounts.size > opts.maxTokens) {
    const topSet = new Set(
      Array.from(globalCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, opts.maxTokens)
        .map(([w]) => w)
    );
    allDocTokens = allDocTokens.map((tks) => tks.filter((tk) => topSet.has(tk)));
  }

  out.tokens = allDocTokens;
  return out;
}

export interface WordFreqItem {
  word: string;
  weight: number;
  count: number;
  df: number;
  idf: number;
  tfidf: number;
  docIndices: number[];
}

export interface BagOfWordsOptions {
  tfType: 'count' | 'binary' | 'sublinear';
  dfType: 'none' | 'smooth' | 'idf';
  regType: 'none' | 'l1' | 'l2';
  maxFeatures?: number;
}

export interface BagOfWordsResult {
  table: DataTable;
  terms: WordFreqItem[];
}

function getTokenLists(table: DataTable): string[][] {
  if (table.tokens && table.tokens.length === table.rows.length) {
    return table.tokens;
  }
  return table.rows.map((_, i) => extractDocText(table, i).match(/[가-힣a-zA-Z]+/gu) || []);
}

/**
 * Full Orange3 Bag of Words (TF / TF-IDF + L1/L2 Normalization)
 */
export function computeBagOfWords(table: DataTable, opts: BagOfWordsOptions): BagOfWordsResult {
  const tokenLists = getTokenLists(table);
  const N = Math.max(1, tokenLists.length);

  // Per-document term counts & global DF
  const docTermCounts: Map<string, number>[] = [];
  const dfMap = new Map<string, number>();
  const totalCountMap = new Map<string, number>();
  const docIdxMap = new Map<string, number[]>();

  tokenLists.forEach((tks, docIdx) => {
    const cMap = new Map<string, number>();
    for (const tk of tks) {
      cMap.set(tk, (cMap.get(tk) || 0) + 1);
      totalCountMap.set(tk, (totalCountMap.get(tk) || 0) + 1);
    }
    docTermCounts.push(cMap);
    for (const term of cMap.keys()) {
      dfMap.set(term, (dfMap.get(term) || 0) + 1);
      if (!docIdxMap.has(term)) docIdxMap.set(term, []);
      docIdxMap.get(term)!.push(docIdx);
    }
  });

  // Sort vocabulary by total count (cap columns for snappy DataTable rendering)
  const maxFeat = Math.max(10, Math.min(300, opts.maxFeatures ?? 150));
  const vocab = Array.from(totalCountMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxFeat)
    .map(([w]) => w);

  // Compute IDF per vocab term
  const idfMap = new Map<string, number>();
  for (const w of vocab) {
    const df = dfMap.get(w) || 1;
    if (opts.dfType === 'none') {
      idfMap.set(w, 1);
    } else if (opts.dfType === 'idf') {
      idfMap.set(w, Math.log(N / df));
    } else {
      // Smooth IDF (scikit-learn / Orange3 default): log((1 + N) / (1 + df)) + 1
      idfMap.set(w, Math.log((1 + N) / (1 + df)) + 1);
    }
  }

  // Build document-term matrix
  const matrix: number[][] = docTermCounts.map((cMap) => {
    const vec = vocab.map((w) => {
      const raw = cMap.get(w) || 0;
      if (raw === 0) return 0;
      let tf = raw;
      if (opts.tfType === 'binary') tf = 1;
      else if (opts.tfType === 'sublinear') tf = 1 + Math.log(raw);
      return tf * (idfMap.get(w) ?? 1);
    });

    if (opts.regType === 'l1') {
      const sum = vec.reduce((a, b) => a + Math.abs(b), 0);
      if (sum > 1e-12) return vec.map((v) => v / sum);
    } else if (opts.regType === 'l2') {
      const norm = Math.sqrt(vec.reduce((a, b) => a + b * b, 0));
      if (norm > 1e-12) return vec.map((v) => v / norm);
    }
    return vec;
  });

  // Aggregate term weights across all documents
  const terms: WordFreqItem[] = vocab.map((w, vi) => {
    let sumWeight = 0;
    for (let i = 0; i < matrix.length; i++) sumWeight += matrix[i][vi];
    const df = dfMap.get(w) || 0;
    const idf = idfMap.get(w) ?? 1;
    const count = totalCountMap.get(w) || 0;
    return {
      word: w,
      weight: Number(sumWeight.toFixed(4)),
      count,
      df,
      idf: Number(idf.toFixed(4)),
      tfidf: Number(sumWeight.toFixed(4)),
      docIndices: docIdxMap.get(w) || [],
    };
  });
  terms.sort((a, b) => b.weight - a.weight);

  // Build augmented DataTable with numeric feature columns for each term
  const out = cloneDataTable(table);
  out.isCorpus = true;
  // Keep original target & meta columns, append BoW numeric features
  const existingNames = new Set(out.columns.map((c) => c.name));
  const bowCols: ColumnDef[] = vocab.map((w) => ({
    name: existingNames.has(w) ? `bow_${w}` : w,
    type: 'numeric',
    role: 'feature',
  }));
  // Demote old text/meta columns to meta so ML models train on BoW features cleanly!
  out.columns = [
    ...out.columns.map((c) => (c.role === 'target' ? c : { ...c, role: 'meta' as const })),
    ...bowCols,
  ];
  out.rows = out.rows.map((orig: DataRow, docIdx: number) => {
    const nr: DataRow = { ...orig };
    bowCols.forEach((col, vi) => {
      nr[col.name] = Number(matrix[docIdx][vi].toFixed(4));
    });
    return nr;
  });
  // Attach precomputed BoW weights on table for downstream Word Cloud!
  (out as any)._bowTerms = terms;
  (out as any)._bowMode = opts.dfType === 'none' ? 'tf' : 'tfidf';

  return { table: out, terms };
}

export function computeWordFrequencies(table: DataTable, weightMode: 'auto' | 'count' | 'tfidf' = 'auto'): WordFreqItem[] {
  // If coming from Bag of Words and weightMode is 'auto', use exact BoW weights!
  const precomputed = (table as any)._bowTerms as WordFreqItem[] | undefined;
  if (weightMode === 'auto' && precomputed && precomputed.length > 0) {
    return precomputed;
  }

  const tokenLists = getTokenLists(table);
  const N = Math.max(1, tokenLists.length);
  const counts = new Map<string, { count: number; docs: Set<number>; docTf: Map<number, number> }>();

  tokenLists.forEach((tks, docIdx) => {
    for (const tk of tks) {
      if (!counts.has(tk)) counts.set(tk, { count: 0, docs: new Set(), docTf: new Map() });
      const entry = counts.get(tk)!;
      entry.count++;
      entry.docs.add(docIdx);
      entry.docTf.set(docIdx, (entry.docTf.get(docIdx) || 0) + 1);
    }
  });

  const items: WordFreqItem[] = Array.from(counts.entries()).map(([word, v]) => {
    const df = v.docs.size;
    const idf = Math.log((1 + N) / (1 + df)) + 1;
    let tfidfSum = 0;
    for (const tf of v.docTf.values()) {
      tfidfSum += tf * idf;
    }
    const useTfidf = weightMode === 'tfidf';
    return {
      word,
      weight: useTfidf ? Number(tfidfSum.toFixed(2)) : v.count,
      count: v.count,
      df,
      idf: Number(idf.toFixed(3)),
      tfidf: Number(tfidfSum.toFixed(2)),
      docIndices: Array.from(v.docs),
    };
  });

  return items.sort((a, b) => b.weight - a.weight);
}
