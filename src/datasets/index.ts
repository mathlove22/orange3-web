import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { ColumnDef, ColumnRole, ColumnType, DataRow, DataTable } from '../types/orange';
import { createIrisDataset } from './iris';
import {
  createHeartDiseaseDataset,
  createHousingDataset,
  createTitanicDataset,
  createWineDataset,
  createZooDataset,
} from './standardDatasets';
import {
  createBookExcerptsCorpus,
  createEnglishNewsCorpus,
  createFablesCorpus,
  createKoreanNewsCorpus,
  createKoreanPoetryCorpus,
} from './textCorpora';
import {
  createAisVesselsDataset,
  createCaloriesPair,
  createGalaxyImagesDataset,
  createKoreaSchoolsDataset,
  createPm25Dataset,
  createSolarPowerDataset,
} from './textbookDatasets';

export interface BuiltinDatasetEntry {
  id: string;
  name: string;
  titleKo: string;
  group: 'documentation' | 'text' | 'textbook';
  instances: number;
  variables: number;
  target: string;
  description: string;
  descriptionKo: string;
  /** Optional lazy-loaded file inside public/corpora/ (exact official Orange3 .tab full-text corpora) */
  publicCorpusFile?: string;
  defaultLanguage?: string;
  defaultTitleCol?: string;
  defaultTextCols?: string[];
  load: () => DataTable;
}

const caloriesCache = () => createCaloriesPair();

export const BUILTIN_DATASETS: BuiltinDatasetEntry[] = [
  // Orange3 Standard Built-in Documentation Datasets
  {
    id: 'iris',
    name: 'iris.tab',
    titleKo: '붓꽃 (Iris)',
    group: 'documentation',
    instances: 150,
    variables: 5,
    target: 'iris (Categorical)',
    description: 'Classic Fisher Iris flower measurements (3 species, 4 numeric features).',
    descriptionKo: '오렌지3 대표 기본 데이터: 붓꽃 3개 품종(Setosa, Versicolor, Virginica) 150건.',
    load: createIrisDataset,
  },
  {
    id: 'titanic',
    name: 'titanic.tab',
    titleKo: '타이타닉 (Titanic)',
    group: 'documentation',
    instances: 440,
    variables: 4,
    target: 'survived (Categorical)',
    description: 'Passenger status, age, sex, and survival outcome.',
    descriptionKo: '타이타닉호 탑승객의 등급, 연령, 성별에 따른 생존 여부 분류 데이터.',
    load: createTitanicDataset,
  },
  {
    id: 'housing',
    name: 'housing.tab',
    titleKo: '주택 가격 (Housing)',
    group: 'documentation',
    instances: 200,
    variables: 8,
    target: 'MEDV (Numeric)',
    description: 'Regression dataset predicting median home values from neighborhood features.',
    descriptionKo: '방 개수, 환경 지표 등으로 주택 가격(MEDV)을 예측하는 회귀 데이터.',
    load: createHousingDataset,
  },
  {
    id: 'zoo',
    name: 'zoo.tab',
    titleKo: '동물 분류 (Zoo)',
    group: 'documentation',
    instances: 45,
    variables: 9,
    target: 'type (Categorical)',
    description: 'Animals described by hair, feathers, eggs, milk, legs, and class (mammal, bird, etc.).',
    descriptionKo: '털, 깃털, 날개, 다리 수로 포유류/조류 등을 분류하는 데이터 (교과서 p.177, 183).',
    load: createZooDataset,
  },
  {
    id: 'heart_disease',
    name: 'heart_disease.tab',
    titleKo: '심장병 (Heart Disease)',
    group: 'documentation',
    instances: 240,
    variables: 8,
    target: 'diameter narrowing (Categorical)',
    description: 'Clinical measurements for predicting heart disease risk.',
    descriptionKo: '연령, 혈압, 콜레스테롤 등으로 심장병 여부를 예측하는 분류 데이터.',
    load: createHeartDiseaseDataset,
  },
  {
    id: 'wine',
    name: 'wine.tab',
    titleKo: '와인 (Wine)',
    group: 'documentation',
    instances: 178,
    variables: 6,
    target: 'Wine (Categorical)',
    description: 'Chemical analysis of wines grown in three cultivars.',
    descriptionKo: '와인의 화학 성분으로 3개 품종을 분류하는 데이터.',
    load: createWineDataset,
  },

  // Official Orange3 Text FULL-TEXT public-domain corpora (loaded on demand from public/corpora/*.tab)
  {
    id: 'grimm-tales-selected',
    name: 'grimm-tales-selected.tab',
    titleKo: '★ 그림 형제 동화 전문 44편 (Orange3 원본)',
    group: 'text',
    instances: 44,
    variables: 6,
    target: 'ATU Topic (Full Text)',
    description: 'Official Orange3 Text corpus: 44 full-length Grimm fairy tales (avg 7,450 chars/tale, 320 KB).',
    descriptionKo: '오렌지3 공식 내장 동화 전문! 그림 형제 동화 44편 전체 본문 (평균 7,451자/편, 320 KB).',
    publicCorpusFile: 'grimm-tales-selected.tab',
    defaultLanguage: 'English',
    defaultTitleCol: 'Title',
    defaultTextCols: ['Content'],
    load: createFablesCorpus,
  },
  {
    id: 'book-excerpts-full',
    name: 'book-excerpts.tab',
    titleKo: '★ 영문 도서 발췌 전문 140편 (Orange3 원본)',
    group: 'text',
    instances: 140,
    variables: 2,
    target: 'Category (Full Text)',
    description: 'Official Orange3 Text corpus: 140 full book excerpts (Children vs Adult, avg 4,700 chars/doc, 645 KB).',
    descriptionKo: '오렌지3 공식 내장 코퍼스! 어린이/성인 도서 발췌 전문 140편 (평균 4,716자/편, 645 KB).',
    publicCorpusFile: 'book-excerpts.tab',
    defaultLanguage: 'English',
    defaultTitleCol: '',
    defaultTextCols: ['Text'],
    load: createBookExcerptsCorpus,
  },
  {
    id: 'andersen-tales',
    name: 'andersen.tab',
    titleKo: '★ 안데르센 동화 전문 3편 (Orange3 원본)',
    group: 'text',
    instances: 3,
    variables: 2,
    target: 'None (Full Text)',
    description: 'Official Orange3 Text corpus: 3 full-length Hans Christian Andersen stories (avg 18,550 chars/story).',
    descriptionKo: '오렌지3 공식 내장 안데르센 동화 전문 3편 (평균 18,557자/편, 54 KB).',
    publicCorpusFile: 'andersen.tab',
    defaultLanguage: 'English',
    defaultTitleCol: 'Title',
    defaultTextCols: ['Content'],
    load: createFablesCorpus,
  },

  // Built-in Korean & English multi-sentence corpora (available instantly even offline)
  {
    id: 'korean-poems',
    name: 'korean-poems-sample.csv',
    titleKo: '한국 서정시 60편 (텍스트 마이닝)',
    group: 'text',
    instances: 60,
    variables: 4,
    target: 'theme (Text Corpus)',
    description: '60 multi-sentence Korean reflective poetry passages across 4 themes for Preprocess Text, TF-IDF, and Word Cloud.',
    descriptionKo: '교과서 p.81 텍스트 시각화 실습용 한국어 시·수필 코퍼스 60편 (자아성찰·자연과 삶·가족과 기억·희망).',
    load: createKoreanPoetryCorpus,
  },
  {
    id: 'korean-news-essays',
    name: 'korean-news-essays.csv',
    titleKo: '한국 뉴스·과학·사회 기사 48편 (TF-IDF 추천)',
    group: 'text',
    instances: 48,
    variables: 4,
    target: 'category (Text Corpus)',
    description: '48 multi-sentence Korean articles across Science/Tech, Environment, Education, and Culture — ideal for TF-IDF & classification.',
    descriptionKo: '과학기술·환경기후·교육사회·문화예술 4개 분야 48편 한국어 기사 코퍼스 (불용어·TF-IDF·텍스트 분류 실습 최적).',
    load: createKoreanNewsCorpus,
  },
  {
    id: 'book-excerpts',
    name: 'book-excerpts.tab',
    titleKo: '영문 도서 발췌 60편 (book-excerpts.tab)',
    group: 'text',
    instances: 60,
    variables: 3,
    target: 'category (Text Corpus)',
    description: '60 rich multi-sentence excerpts across Children, Young Adult, and Adult books (Orange3 Text style).',
    descriptionKo: 'Children / Young Adult / Adult 3개 장르의 영문 도서 발췌 60편 (불용어·TF-IDF·분류 실습용).',
    load: createBookExcerptsCorpus,
  },
  {
    id: 'english-news-topics',
    name: 'english-news-topics.tab',
    titleKo: '영문 과학·환경·뉴스 48편 (english-news-topics.tab)',
    group: 'text',
    instances: 48,
    variables: 3,
    target: 'category (Text Corpus)',
    description: '48 multi-sentence English articles across Technology, Environment, Education, and Health for TF-IDF & stopwords.',
    descriptionKo: 'Technology / Environment / Education / Health 4개 분야 영문 기사 48편 (영어 불용어·TF-IDF 실습용).',
    load: createEnglishNewsCorpus,
  },
  {
    id: 'fables-selected',
    name: 'fables-selected.tab',
    titleKo: '영문 우화 모음 32편 (fables-selected.tab)',
    group: 'text',
    instances: 32,
    variables: 3,
    target: 'motif (Text Corpus)',
    description: '32 rich multi-sentence classic-style fables across Nature, Animals, Seasons, and Wisdom.',
    descriptionKo: 'Nature / Animals / Seasons / Wisdom 4개 주제 영문 우화 32편 텍스트 코퍼스.',
    load: createFablesCorpus,
  },

  // Textbook Lab Datasets (Ⅱ. 데이터 & Ⅳ. 인공지능)
  {
    id: 'solar-power',
    name: '태양광 발전.xlsx',
    titleKo: '[교과서 p.71~73] 태양광 발전 데이터',
    group: 'textbook',
    instances: 600,
    variables: 9,
    target: 'None (전처리 실습)',
    description: 'Solar generation dataset with 2 missing values & 5 outliers (humidity + power > 150).',
    descriptionKo: '결측치(산란일사량·풍속) 및 이상치(습도+발전량>150) 제거 실습용 데이터.',
    load: createSolarPowerDataset,
  },
  {
    id: 'calories',
    name: 'calories.csv',
    titleKo: '[교과서 p.74, 192] 칼로리 데이터 (calories.csv)',
    group: 'textbook',
    instances: 400,
    variables: 2,
    target: 'Calories (Merge 대상)',
    description: 'User_ID and Calories burned; merge with exercise.csv on User_ID.',
    descriptionKo: 'exercise.csv와 User_ID로 병합(Merge Data)하여 시각화·선형 회귀에 사용.',
    load: () => caloriesCache().calories,
  },
  {
    id: 'exercise',
    name: 'exercise.csv',
    titleKo: '[교과서 p.74, 192] 운동 데이터 (exercise.csv)',
    group: 'textbook',
    instances: 400,
    variables: 8,
    target: 'None (Merge 대상)',
    description: 'User_ID, Gender, Age, Height, Weight, Duration, Heart_Rate, Body_Temp.',
    descriptionKo: 'calories.csv와 병합하는 신체·운동 정보 데이터.',
    load: () => caloriesCache().exercise,
  },
  {
    id: 'korea-schools',
    name: '전국 초중등학교 위치 표준 데이터.csv',
    titleKo: '[교과서 p.79] 전국 초중등학교 위치 데이터',
    group: 'textbook',
    instances: 361,
    variables: 5,
    target: 'None (Geo + Time Slice)',
    description: 'Korean schools with latitude, longitude, school level, and founding date (1946 peak).',
    descriptionKo: 'Geo Map 및 Time Slice(1년 단위) 실습용 전국 학교 위경도·설립일자 데이터.',
    load: createKoreaSchoolsDataset,
  },
  {
    id: 'ais-vessels',
    name: 'ais_disabling_events.csv',
    titleKo: '[교과서 p.196~197] 불법 조업 의심 선박 (AIS)',
    group: 'textbook',
    instances: 388,
    variables: 7,
    target: 'None (Geo + k-Means)',
    description: 'AIS disabling vessel locations with flag, vessel_class, gap_end_lat, gap_end_lon.',
    descriptionKo: 'Select Rows, Select Columns, k-Means, Geo Map 군집화 실습용 선박 데이터.',
    load: createAisVesselsDataset,
  },
  {
    id: 'pm25-weather',
    name: '초미세먼지_기상데이터.csv',
    titleKo: '[교과서 p.202] 초미세먼지(PM2.5) 기상 데이터',
    group: 'textbook',
    instances: 360,
    variables: 12,
    target: 'PM25 (Numeric)',
    description: 'Air quality + weather data with PM10 skipped and PM25 as regression target.',
    descriptionKo: 'Impute, Data Sampler(85:15), Linear Regression, Predictions 실습 데이터.',
    load: createPm25Dataset,
  },
  {
    id: 'galaxy-images',
    name: '은하 이미지 (샘플)',
    titleKo: '[교과서 p.80, 194] 은하 이미지 3종 (나선·불규칙·타원)',
    group: 'textbook',
    instances: 60,
    variables: 6,
    target: 'category (Image)',
    description: '60 procedural galaxy images across Spiral, Irregular, and Elliptical categories.',
    descriptionKo: 'Image Viewer, Image Embedding, Logistic Regression, Confusion Matrix 실습용.',
    load: createGalaxyImagesDataset,
  },
];

const externalCorpusCache = new Map<string, DataTable>();

export function loadBuiltinDataset(id: string): DataTable {
  const found = BUILTIN_DATASETS.find((d) => d.id === id);
  if (!found) return createIrisDataset();
  if (found.publicCorpusFile && externalCorpusCache.has(found.publicCorpusFile)) {
    return cloneDataTable(externalCorpusCache.get(found.publicCorpusFile)!);
  }
  return cloneDataTable(found.load());
}

/** Load built-in dataset, transparently fetching full-text public/corpora/*.tab files on demand */
export async function loadBuiltinDatasetAsync(id: string): Promise<DataTable> {
  const found = BUILTIN_DATASETS.find((d) => d.id === id);
  if (!found) return createIrisDataset();
  if (!found.publicCorpusFile) return cloneDataTable(found.load());

  const cached = externalCorpusCache.get(found.publicCorpusFile);
  if (cached) return cloneDataTable(cached);

  const base = (import.meta.env.BASE_URL as string) || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const url = `${normalizedBase}corpora/${found.publicCorpusFile}`;
  const resp = await fetch(url);
  if (!resp.ok) {
    // Graceful fallback if offline
    return cloneDataTable(found.load());
  }
  const text = await resp.text();
  const parsed = parseTextTable(text, found.name);
  parsed.isCorpus = true;
  if (found.defaultLanguage) parsed.language = found.defaultLanguage;
  if (found.defaultTitleCol) parsed.titleColumn = found.defaultTitleCol;
  if (found.defaultTextCols && found.defaultTextCols.length > 0) parsed.textColumns = found.defaultTextCols;
  externalCorpusCache.set(found.publicCorpusFile, parsed);
  return cloneDataTable(parsed);
}

export function cloneDataTable(table: DataTable): DataTable {
  return {
    ...table,
    columns: table.columns.map((c) => ({ ...c, values: c.values ? [...c.values] : undefined })),
    rows: table.rows.map((r) => ({ ...r })),
    textColumns: table.textColumns ? [...table.textColumns] : undefined,
    tokens: table.tokens ? table.tokens.map((tk) => [...tk]) : undefined,
  };
}

/** Infer column definitions cleanly from raw parsed objects */
export function inferColumnsFromRows(headers: string[], rawRows: Record<string, any>[]): { columns: ColumnDef[]; rows: DataRow[] } {
  const cleanHeaders = headers.filter((h) => h && h.trim() !== '');
  const columns: ColumnDef[] = [];
  const typedRows: DataRow[] = rawRows.map(() => ({}));

  for (const colName of cleanHeaders) {
    let nonNull = 0;
    let numericCount = 0;
    let dateCount = 0;
    const distinctSet = new Set<string>();
    let totalLen = 0;

    for (let i = 0; i < rawRows.length; i++) {
      const v = rawRows[i][colName];
      if (v === null || v === undefined || v === '' || v === '?' || (typeof v === 'number' && Number.isNaN(v))) {
        continue;
      }
      nonNull++;
      const str = String(v).trim();
      totalLen += str.length;
      distinctSet.add(str);
      if (typeof v === 'number' || (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(str) && str !== '')) {
        numericCount++;
      } else if (/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/.test(str)) {
        dateCount++;
      }
    }

    let colType: ColumnType = 'categorical';
    if (nonNull > 0 && numericCount / nonNull >= 0.92) {
      colType = 'numeric';
    } else if (nonNull > 0 && dateCount / nonNull >= 0.85) {
      colType = 'datetime';
    } else if (
      nonNull > 0 &&
      (totalLen / nonNull > 28 || (distinctSet.size > 30 && distinctSet.size / nonNull > 0.6))
    ) {
      colType = 'text';
    } else {
      colType = 'categorical';
    }

    const role: ColumnRole = colType === 'text' ? 'meta' : 'feature';
    const values = colType === 'categorical' ? Array.from(distinctSet).sort() : undefined;

    columns.push({ name: colName, type: colType, role, values });

    for (let i = 0; i < rawRows.length; i++) {
      const v = rawRows[i][colName];
      if (v === null || v === undefined || v === '' || v === '?' || (typeof v === 'number' && Number.isNaN(v))) {
        typedRows[i][colName] = null;
      } else if (colType === 'numeric') {
        const num = Number(String(v).replace(/,/g, ''));
        typedRows[i][colName] = Number.isFinite(num) ? num : null;
      } else {
        typedRows[i][colName] = String(v).trim();
      }
    }
  }

  return { columns, rows: typedRows };
}

/** Parse Orange3 .tab 3-header format or CSV/TSV text */
export function parseTextTable(text: string, filename: string): DataTable {
  const trimmed = text.replace(/^\uFEFF/, '').trim();
  if (filename.toLowerCase().endsWith('.tab')) {
    const lines = trimmed.split(/\r?\n/);
    if (lines.length >= 4) {
      const names = lines[0].split('\t').map((s) => s.trim());
      const typesLine = lines[1].split('\t').map((s) => s.trim().toLowerCase());
      const rolesLine = lines[2].split('\t').map((s) => s.trim().toLowerCase());
      const looksLikeOrangeTab = typesLine.every((t) =>
        ['c', 'continuous', 'd', 'discrete', 's', 'string', 't', 'time', ''].includes(t) || t.includes(' ')
      );
      if (looksLikeOrangeTab) {
        const dataLines = lines.slice(3).filter((l) => l.trim() !== '');
        const rows: DataRow[] = [];
        const distinctSets = names.map(() => new Set<string>());
        const textCols: string[] = [];
        const columns: ColumnDef[] = names.map((name, idx) => {
          const tCode = typesLine[idx] || '';
          const rCode = rolesLine[idx] || '';
          let type: ColumnType = 'categorical';
          if (tCode === 'c' || tCode === 'continuous') type = 'numeric';
          else if (tCode === 's' || tCode === 'string') type = 'text';
          else if (tCode === 't' || tCode === 'time') type = 'datetime';

          let role: ColumnRole = type === 'text' ? 'meta' : 'feature';
          if (rCode.includes('class') || rCode === 'y') role = 'target';
          else if (rCode.includes('meta') || rCode === 'm') role = 'meta';
          else if (rCode.includes('ignore') || rCode === 'i') role = 'skip';
          if (rCode.includes('include=true')) {
            textCols.push(name);
            role = 'meta';
          }
          return { name, type, role };
        });

        for (const line of dataLines) {
          const parts = line.split('\t');
          const row: DataRow = {};
          columns.forEach((col, idx) => {
            const raw = (parts[idx] ?? '').trim();
            if (raw === '' || raw === '?' || raw === 'NA') {
              row[col.name] = null;
            } else if (col.type === 'numeric') {
              const n = Number(raw);
              row[col.name] = Number.isFinite(n) ? n : null;
            } else {
              row[col.name] = raw;
              if (col.type === 'categorical') distinctSets[idx].add(raw);
            }
          });
          rows.push(row);
        }
        columns.forEach((col, idx) => {
          if (col.type === 'categorical') col.values = Array.from(distinctSets[idx]).sort();
        });
        const titleCol = columns.find((c) => /^title$/i.test(c.name))?.name;
        return {
          name: filename,
          columns,
          rows,
          isCorpus: textCols.length > 0 ? true : undefined,
          textColumns: textCols.length > 0 ? textCols : undefined,
          titleColumn: titleCol,
        };
      }
    }
  }

  const parsed = Papa.parse<Record<string, any>>(trimmed, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
  });
  const headers = parsed.meta.fields || [];
  const { columns, rows } = inferColumnsFromRows(headers, parsed.data);
  return { name: filename, columns, rows };
}

/** Parse uploaded File object (CSV, TSV, TAB, XLSX, XLS) */
export async function parseUploadedFile(file: File): Promise<DataTable> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const firstSheet = wb.Sheets[wb.SheetNames[0]];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(firstSheet, { defval: null });
    const headers = rawRows.length > 0 ? Object.keys(rawRows[0]) : [];
    const { columns, rows } = inferColumnsFromRows(headers, rawRows);
    return { name: file.name, columns, rows };
  }
  const text = await file.text();
  return parseTextTable(text, file.name);
}

/** Export DataTable to CSV or XLSX Blob */
export function exportDataTable(table: DataTable, format: 'csv' | 'xlsx' | 'tab'): Blob {
  const activeCols = table.columns.filter((c) => c.role !== 'skip');
  if (format === 'xlsx') {
    const data = table.rows.map((r) => {
      const obj: Record<string, any> = {};
      for (const c of activeCols) obj[c.name] = r[c.name] ?? '';
      return obj;
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data');
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  if (format === 'tab') {
    const h1 = activeCols.map((c) => c.name).join('\t');
    const h2 = activeCols
      .map((c) => (c.type === 'numeric' ? 'c' : c.type === 'text' ? 's' : c.type === 'datetime' ? 't' : 'd'))
      .join('\t');
    const h3 = activeCols
      .map((c) => (c.role === 'target' ? 'class' : c.role === 'meta' ? 'meta' : ''))
      .join('\t');
    const body = table.rows.map((r) => activeCols.map((c) => (r[c.name] === null || r[c.name] === undefined ? '?' : String(r[c.name]))).join('\t'));
    return new Blob([[h1, h2, h3, ...body].join('\n')], { type: 'text/tab-separated-values;charset=utf-8' });
  }
  const csv = Papa.unparse({
    fields: activeCols.map((c) => c.name),
    data: table.rows.map((r) => activeCols.map((c) => (r[c.name] === null || r[c.name] === undefined ? '' : r[c.name]))),
  });
  return new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
}
