import { Edge, Node } from '@xyflow/react';
import { OrangeEdgeData, OrangeNodeData } from '../types/orange';
import { WIDGET_REGISTRY } from './registry';

export interface ExampleWorkflow {
  id: string;
  title: string;
  titleKo: string;
  badge: string;
  description: string;
  descriptionKo: string;
  nodes: Node<OrangeNodeData>[];
  edges: Edge<OrangeEdgeData>[];
}

function mkNode(
  id: string,
  widgetType: string,
  x: number,
  y: number,
  labelOverride?: string,
  settingsOverride?: Record<string, any>
): Node<OrangeNodeData> {
  const meta = WIDGET_REGISTRY[widgetType];
  return {
    id,
    type: 'orangeNode',
    position: { x, y },
    data: {
      widgetType,
      label: labelOverride || meta.name,
      settings: { ...meta.defaultSettings, ...(settingsOverride || {}) },
    },
  };
}

function mkEdge(id: string, source: string, target: string, sourceChannel: string, targetChannel: string): Edge<OrangeEdgeData> {
  return {
    id,
    type: 'orangeEdge',
    source,
    target,
    data: { links: [{ sourceChannel, targetChannel }] },
  };
}

export const EXAMPLE_WORKFLOWS: ExampleWorkflow[] = [
  {
    id: 'iris-classic',
    title: 'Iris Classification & Tree Viewer',
    titleKo: '붓꽃(Iris) 기본 탐색 및 분류 (Orange3 기본 예제)',
    badge: '기본 예제',
    description: 'Explore classic iris.tab with Data Table, Scatter Plot, Decision Tree, Tree Viewer, Test & Score, and Confusion Matrix.',
    descriptionKo: '오렌지3 기본 붓꽃 데이터로 산점도, 의사결정트리 시각화, 교차검증, 혼동 행렬을 한 번에 체험합니다.',
    nodes: [
      mkNode('n1', 'file', 60, 170, 'File (iris.tab)', { datasetId: 'iris', fileName: 'iris.tab' }),
      mkNode('n2', 'data-table', 250, 40, 'Data Table'),
      mkNode('n3', 'scatter-plot', 250, 170, 'Scatter Plot', { xCol: 'petal length', yCol: 'petal width', colorCol: 'iris' }),
      mkNode('n4', 'tree', 250, 310, 'Tree', { maxDepth: 4 }),
      mkNode('n5', 'tree-viewer', 460, 310, 'Tree Viewer'),
      mkNode('n6', 'test-and-score', 460, 170, 'Test and Score', { method: 'cv', folds: 5 }),
      mkNode('n7', 'confusion-matrix', 660, 170, 'Confusion Matrix'),
    ],
    edges: [
      mkEdge('e1', 'n1', 'n2', 'Data', 'Data'),
      mkEdge('e2', 'n1', 'n3', 'Data', 'Data'),
      mkEdge('e3', 'n1', 'n4', 'Data', 'Data'),
      mkEdge('e4', 'n4', 'n5', 'Model', 'Tree'),
      mkEdge('e5', 'n1', 'n6', 'Data', 'Data'),
      mkEdge('e6', 'n4', 'n6', 'Learner', 'Learner'),
      mkEdge('e7', 'n6', 'n7', 'Evaluation Results', 'Evaluation Results'),
    ],
  },
  {
    id: 'textbook-solar',
    title: 'Solar Power Data Cleaning (p.71–73)',
    titleKo: '[교과서 p.71~73] 태양광 발전 결측치·이상치 전처리',
    badge: 'Ⅱ. 데이터',
    description: 'File -> Feature Statistics -> Impute (Remove missing) -> Formula (outlier > 150) -> Select Rows -> Scatter Plot.',
    descriptionKo: '산란일사량·풍속 결측치를 제거하고 Formula 조건식으로 이상치를 표시한 뒤 Select Rows로 정제합니다.',
    nodes: [
      mkNode('s1', 'file', 40, 180, 'File', { datasetId: 'solar-power', fileName: '태양광 발전.xlsx' }),
      mkNode('s2', 'data-table', 210, 40, 'Data Table'),
      mkNode('s3', 'feature-statistics', 210, 165, 'Feature Statistics', { colorBy: '태양광 발전량(kW)' }),
      mkNode('s4', 'impute', 210, 300, 'Impute', { defaultMethod: 'remove' }),
      mkNode('s5', 'feature-statistics', 385, 165, 'Feature Statistics (1)', { colorBy: '태양광 발전량(kW)' }),
      mkNode('s6', 'scatter-plot', 385, 300, 'Scatter Plot', { xCol: '습도', yCol: '태양광 발전량(kW)', colorCol: '태양광 발전량(kW)' }),
      mkNode('s7', 'formula', 385, 430, 'Formula', {
        formulas: [
          {
            id: 'f1',
            name: '이상치',
            type: 'categorical',
            expression: '0 if 습도 + 태양광_발전량_kW_ > 150 else 1',
            values: 'Y, N',
          },
        ],
      }),
      mkNode('s8', 'select-rows', 565, 430, 'Select Rows', {
        conditions: [{ id: 'c1', column: '이상치', operator: 'is', value1: 'N' }],
      }),
      mkNode('s9', 'scatter-plot', 740, 430, 'Scatter Plot (1)', { xCol: '습도', yCol: '태양광 발전량(kW)', colorCol: '태양광 발전량(kW)' }),
    ],
    edges: [
      mkEdge('se1', 's1', 's2', 'Data', 'Data'),
      mkEdge('se2', 's1', 's3', 'Data', 'Data'),
      mkEdge('se3', 's1', 's4', 'Data', 'Data'),
      mkEdge('se4', 's4', 's5', 'Data', 'Data'),
      mkEdge('se5', 's4', 's6', 'Data', 'Data'),
      mkEdge('se6', 's4', 's7', 'Data', 'Data'),
      mkEdge('se7', 's7', 's8', 'Data', 'Data'),
      mkEdge('se8', 's8', 's9', 'Matching Data', 'Data'),
    ],
  },
  {
    id: 'textbook-calories-regression',
    title: 'Calories Merge, Visualization & Linear Regression (p.74–78, 192–193)',
    titleKo: '[교과서 p.74~78, 192~193] 칼로리 병합·시각화·선형 회귀 예측',
    badge: 'Ⅱ·Ⅳ 연계',
    description: 'Merge calories.csv + exercise.csv, visualize Box Plot / Distributions / Discretize Scatter Plot, and predict Calories with Linear Regression.',
    descriptionKo: '두 파일을 Merge Data로 병합하고 Box Plot·분포도·회귀선 산점도 및 80:20 선형 회귀 예측을 수행합니다.',
    nodes: [
      mkNode('c1', 'file', 40, 120, 'calories', { datasetId: 'calories', fileName: 'calories.csv' }),
      mkNode('c2', 'file', 40, 290, 'exercise', {
        datasetId: 'exercise',
        fileName: 'exercise.csv',
        columnOverrides: { Gender: { role: 'meta' } },
      }),
      mkNode('c3', 'merge-data', 220, 200, 'Merge Data', { leftKey: 'User_ID', rightKey: 'User_ID' }),
      mkNode('c4', 'box-plot', 400, 50, 'Box Plot', { variable: 'Height', subgroup: 'Gender' }),
      mkNode('c5', 'distributions', 400, 165, 'Distributions', { variable: 'Weight', splitBy: 'Gender', fittedDistribution: 'Normal', binWidth: 2 }),
      mkNode('c6', 'select-columns', 400, 290, 'Select Columns', {
        roleMap: { User_ID: 'skip', Calories: 'target', Gender: 'feature' },
      }),
      mkNode('c7', 'data-sampler', 575, 290, 'Data Sampler', { mode: 'proportion', proportion: 80 }),
      mkNode('c8', 'linear-regression', 750, 210, 'Linear Regression'),
      mkNode('c9', 'predictions', 930, 290, 'Predictions'),
    ],
    edges: [
      mkEdge('ce1', 'c1', 'c3', 'Data', 'Data'),
      mkEdge('ce2', 'c2', 'c3', 'Data', 'Extra Data'),
      mkEdge('ce3', 'c3', 'c4', 'Data', 'Data'),
      mkEdge('ce4', 'c3', 'c5', 'Data', 'Data'),
      mkEdge('ce5', 'c3', 'c6', 'Data', 'Data'),
      mkEdge('ce6', 'c6', 'c7', 'Data', 'Data'),
      mkEdge('ce7', 'c7', 'c8', 'Data Sample', 'Data'),
      mkEdge('ce8', 'c8', 'c9', 'Model', 'Predictors'),
      mkEdge('ce9', 'c7', 'c9', 'Remaining Data', 'Data'),
    ],
  },
  {
    id: 'textbook-geo-time',
    title: 'Korea Schools Geo Map & Time Slice (p.79)',
    titleKo: '[교과서 p.79] 전국 초중등학교 지도(Geo) & 시계열(Time Slice)',
    badge: 'Geo + Time',
    description: 'Visualize Korean school locations on Geo Map and animate yearly school openings using Time Slice.',
    descriptionKo: '전국 학교 위치 데이터를 Geo Map으로 확인하고 Time Slice(1년 단위)로 연도별 설립 학교를 재생합니다.',
    nodes: [
      mkNode('g1', 'file', 60, 180, '전국 초중등학교 위치 표준 데이터', { datasetId: 'korea-schools', fileName: '전국 초중등학교 위치 표준 데이터.csv' }),
      mkNode('g2', 'geo-map', 300, 90, 'Geo Map', { latCol: '위도', lonCol: '경도', colorCol: '학교급 구분' }),
      mkNode('g3', 'time-slice', 300, 270, 'Time Slice', { dateCol: '설립일자', currentStartYear: 1946, windowYears: 1 }),
      mkNode('g4', 'geo-map', 530, 270, 'Geo Map (1)', { latCol: '위도', lonCol: '경도', colorCol: '학교급 구분' }),
    ],
    edges: [
      mkEdge('ge1', 'g1', 'g2', 'Data', 'Data'),
      mkEdge('ge2', 'g1', 'g3', 'Data', 'Data'),
      mkEdge('ge3', 'g3', 'g4', 'Subset', 'Data'),
    ],
  },
  {
    id: 'textbook-text-wordcloud',
    title: 'Korean Poetry Text Mining, TF-IDF & Word Cloud (p.81)',
    titleKo: '[교과서 p.81] 텍스트 마이닝 (코퍼스·전처리·TF-IDF·워드 클라우드)',
    badge: 'Text + TF-IDF',
    description: 'Corpus -> Corpus Viewer -> Preprocess Text (Korean 679 stopwords) -> Bag of Words (TF-IDF) -> Word Cloud & Data Table.',
    descriptionKo: '한국어 시 코퍼스를 불용어 전처리하고 Bag of Words(TF-IDF)로 가중치를 계산해 워드 클라우드와 표로 확인합니다.',
    nodes: [
      mkNode('t1', 'corpus', 50, 180, 'Corpus', { datasetId: 'korean-poems', language: 'Korean' }),
      mkNode('t2', 'corpus-viewer', 250, 65, 'Corpus Viewer'),
      mkNode('t3', 'preprocess-text', 250, 220, 'Preprocess Text', { language: 'Korean', removeStopwords: true, stripKoParticles: true }),
      mkNode('t4', 'bag-of-words', 450, 220, 'Bag of Words', { tfType: 'count', dfType: 'smooth', regType: 'l2' }),
      mkNode('t5', 'word-cloud', 650, 145, 'Word Cloud', { colorWords: true, weightMode: 'auto' }),
      mkNode('t6', 'data-table', 650, 295, 'Data Table'),
    ],
    edges: [
      mkEdge('te1', 't1', 't2', 'Corpus', 'Corpus'),
      mkEdge('te2', 't1', 't3', 'Corpus', 'Corpus'),
      mkEdge('te3', 't3', 't4', 'Corpus', 'Corpus'),
      mkEdge('te4', 't4', 't5', 'Corpus', 'Corpus'),
      mkEdge('te5', 't4', 't6', 'Corpus', 'Data'),
    ],
  },
  {
    id: 'orange-grimm-tales',
    title: 'Grimm Fairy Tales Full-Text Mining (Official Orange3)',
    titleKo: '[Orange3 원본] 그림 형제 동화 전문 44편 (TF-IDF · 워드 클라우드)',
    badge: 'Full Text',
    description: 'Official Orange3 Text grimm-tales-selected.tab (44 full tales, 320 KB): Corpus Viewer -> Preprocess Text (1,298 English stopwords) -> Bag of Words (TF-IDF) -> Word Cloud.',
    descriptionKo: '오렌지3 공식 동화 전문 44편(평균 7,451자/편, 320 KB)으로 영어 불용어 제거·TF-IDF·워드 클라우드를 실습합니다.',
    nodes: [
      mkNode('gt1', 'corpus', 50, 180, 'Corpus (Grimm 44)', {
        datasetId: 'grimm-tales-selected',
        fileName: 'grimm-tales-selected.tab',
        language: 'English',
        titleCol: 'Title',
        usedTextCols: ['Content'],
      }),
      mkNode('gt2', 'corpus-viewer', 255, 65, 'Corpus Viewer'),
      mkNode('gt3', 'preprocess-text', 255, 225, 'Preprocess Text', { language: 'English', removeStopwords: true, stripKoParticles: false }),
      mkNode('gt4', 'bag-of-words', 460, 225, 'Bag of Words', { tfType: 'count', dfType: 'smooth', regType: 'l2' }),
      mkNode('gt5', 'word-cloud', 665, 145, 'Word Cloud', { colorWords: true, weightMode: 'auto' }),
      mkNode('gt6', 'data-table', 665, 295, 'Data Table'),
    ],
    edges: [
      mkEdge('gte1', 'gt1', 'gt2', 'Corpus', 'Corpus'),
      mkEdge('gte2', 'gt1', 'gt3', 'Corpus', 'Corpus'),
      mkEdge('gte3', 'gt3', 'gt4', 'Corpus', 'Corpus'),
      mkEdge('gte4', 'gt4', 'gt5', 'Corpus', 'Corpus'),
      mkEdge('gte5', 'gt4', 'gt6', 'Corpus', 'Data'),
    ],
  },
  {
    id: 'textbook-galaxy-classification',
    title: 'Galaxy Image Classification (p.80, 194–195)',
    titleKo: '[교과서 p.80, 194~195] 은하 이미지 임베딩 & 로지스틱 회귀 분류',
    badge: 'Image + ML',
    description: 'Import Images -> Image Embedding -> Data Sampler (80:20) -> Logistic Regression -> Predictions -> Confusion Matrix -> Image Viewer.',
    descriptionKo: '나선·불규칙·타원 은하 이미지를 임베딩하고 로지스틱 회귀로 분류한 뒤 혼동 행렬에서 오분류 이미지를 확인합니다.',
    nodes: [
      mkNode('i1', 'import-images', 40, 180, 'Import Images', { useSampleGalaxies: true }),
      mkNode('i2', 'image-embedding', 210, 180, 'Image Embedding'),
      mkNode('i3', 'data-sampler', 385, 180, 'Data Sampler', { mode: 'proportion', proportion: 80, stratify: true }),
      mkNode('i4', 'logistic-regression', 560, 90, 'Logistic Regression'),
      mkNode('i5', 'predictions', 735, 180, 'Predictions'),
      mkNode('i6', 'confusion-matrix', 910, 180, 'Confusion Matrix'),
      mkNode('i7', 'image-viewer', 1085, 180, 'Image Viewer'),
    ],
    edges: [
      mkEdge('ie1', 'i1', 'i2', 'Data', 'Images'),
      mkEdge('ie2', 'i2', 'i3', 'Embeddings', 'Data'),
      mkEdge('ie3', 'i3', 'i4', 'Data Sample', 'Data'),
      mkEdge('ie4', 'i4', 'i5', 'Model', 'Predictors'),
      mkEdge('ie5', 'i3', 'i5', 'Remaining Data', 'Data'),
      mkEdge('ie6', 'i5', 'i6', 'Evaluation Results', 'Evaluation Results'),
      mkEdge('ie7', 'i6', 'i7', 'Selected Data', 'Data'),
    ],
  },
  {
    id: 'textbook-ais-kmeans',
    title: 'AIS Fishing Vessels k-Means Clustering (p.196–197)',
    titleKo: '[교과서 p.196~197] 불법 조업 의심 선박 k-평균 군집화',
    badge: 'Unsupervised',
    description: 'Filter KOR vessels -> Select Columns (lat/lon only) -> k-Means -> Geo Map.',
    descriptionKo: '대한민국 국적 선박을 추출하고 위도·경도만 선택해 k-Means 군집화 후 Geo Map에 표시합니다.',
    nodes: [
      mkNode('a1', 'file', 40, 180, 'File', { datasetId: 'ais-vessels', fileName: 'ais_disabling_events.csv' }),
      mkNode('a2', 'select-rows', 220, 180, 'Select Rows', {
        conditions: [{ id: 'ac1', column: 'flag', operator: 'is', value1: 'KOR' }],
      }),
      mkNode('a3', 'select-columns', 400, 180, 'Select Columns', {
        roleMap: {
          gap_id: 'skip',
          flag: 'skip',
          vessel_class: 'skip',
          gap_hours: 'skip',
          vessel_tonnage_gt: 'skip',
          gap_end_lat: 'feature',
          gap_end_lon: 'feature',
        },
      }),
      mkNode('a4', 'k-means', 580, 180, 'k-Means', { mode: 'fixed', k: 6, reRuns: 10 }),
      mkNode('a5', 'geo-map', 760, 180, 'Geo Map', { latCol: 'gap_end_lat', lonCol: 'gap_end_lon', colorCol: 'Cluster' }),
    ],
    edges: [
      mkEdge('ae1', 'a1', 'a2', 'Data', 'Data'),
      mkEdge('ae2', 'a2', 'a3', 'Matching Data', 'Data'),
      mkEdge('ae3', 'a3', 'a4', 'Data', 'Data'),
      mkEdge('ae4', 'a4', 'a5', 'Data', 'Data'),
    ],
  },
  {
    id: 'textbook-pm25',
    title: 'PM2.5 Fine Dust Prediction Project (p.202–203)',
    titleKo: '[교과서 p.202~203] 초미세먼지(PM2.5) 농도 예측 프로젝트',
    badge: '프로젝트',
    description: 'Impute missing values -> Data Sampler (85:15) -> Linear Regression -> Predictions.',
    descriptionKo: '결측치 제거, 85:15 분할, 선형 회귀 학습 후 15% 테스트 데이터로 초미세먼지 예측 성능을 평가합니다.',
    nodes: [
      mkNode('p1', 'file', 50, 180, 'File', { datasetId: 'pm25-weather', fileName: '초미세먼지_기상데이터.csv' }),
      mkNode('p2', 'impute', 230, 180, 'Impute', { defaultMethod: 'remove' }),
      mkNode('p3', 'data-sampler', 410, 180, 'Data Sampler', { mode: 'proportion', proportion: 85 }),
      mkNode('p4', 'linear-regression', 590, 95, 'Linear Regression'),
      mkNode('p5', 'predictions', 770, 180, 'Predictions'),
    ],
    edges: [
      mkEdge('pe1', 'p1', 'p2', 'Data', 'Data'),
      mkEdge('pe2', 'p2', 'p3', 'Data', 'Data'),
      mkEdge('pe3', 'p3', 'p4', 'Data Sample', 'Data'),
      mkEdge('pe4', 'p4', 'p5', 'Model', 'Predictors'),
      mkEdge('pe5', 'p3', 'p5', 'Remaining Data', 'Data'),
    ],
  },
];

/** Basic importer for desktop Orange3 .ows XML files */
export function parseOwsXml(xmlText: string): { nodes: Node<OrangeNodeData>[]; edges: Edge<OrangeEdgeData>[] } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const nodeEls = Array.from(doc.querySelectorAll('nodes > node'));
  const linkEls = Array.from(doc.querySelectorAll('links > link'));

  const nameToType: Record<string, string> = {};
  for (const meta of Object.values(WIDGET_REGISTRY)) {
    nameToType[meta.name.toLowerCase()] = meta.type;
  }

  const nodes: Node<OrangeNodeData>[] = [];
  const validIds = new Set<string>();

  for (const el of nodeEls) {
    const id = `ows_${el.getAttribute('id')}`;
    const name = el.getAttribute('name') || 'File';
    const title = el.getAttribute('title') || name;
    const posStr = el.getAttribute('position') || '(100, 100)';
    const m = posStr.match(/\(([-\d.]+),\s*([-\d.]+)\)/);
    const x = m ? Number(m[1]) : 100;
    const y = m ? Number(m[2]) : 100;

    const widgetType = nameToType[name.toLowerCase()] || 'data-table';
    const meta = WIDGET_REGISTRY[widgetType];
    nodes.push({
      id,
      type: 'orangeNode',
      position: { x, y },
      data: {
        widgetType,
        label: title,
        settings: { ...meta.defaultSettings },
      },
    });
    validIds.add(id);
  }

  const edgeMap = new Map<string, Edge<OrangeEdgeData>>();
  for (const el of linkEls) {
    const src = `ows_${el.getAttribute('source_node_id')}`;
    const tgt = `ows_${el.getAttribute('sink_node_id')}`;
    if (!validIds.has(src) || !validIds.has(tgt)) continue;
    const srcCh = el.getAttribute('source_channel') || 'Data';
    const tgtCh = el.getAttribute('sink_channel') || 'Data';
    const key = `${src}__${tgt}`;
    if (!edgeMap.has(key)) {
      edgeMap.set(key, {
        id: `e_${key}`,
        type: 'orangeEdge',
        source: src,
        target: tgt,
        data: { links: [{ sourceChannel: srcCh, targetChannel: tgtCh }] },
      });
    } else {
      edgeMap.get(key)!.data!.links.push({ sourceChannel: srcCh, targetChannel: tgtCh });
    }
  }

  return { nodes, edges: Array.from(edgeMap.values()) };
}
