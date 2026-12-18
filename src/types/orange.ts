export type ColumnType = 'numeric' | 'categorical' | 'text' | 'datetime';
export type ColumnRole = 'feature' | 'target' | 'meta' | 'skip';

export interface ColumnDef {
  name: string;
  type: ColumnType;
  role: ColumnRole;
  values?: string[]; // distinct categorical values
}

export type CellValue = string | number | null;
export type DataRow = Record<string, CellValue>;

export interface DataTable {
  name: string;
  columns: ColumnDef[];
  rows: DataRow[];
  /** Optional metadata for images or corpora */
  isCorpus?: boolean;
  textColumns?: string[];
  titleColumn?: string;
  language?: string;
  isImageTable?: boolean;
  /** Optional preprocessed token arrays per row (for Text Mining) */
  tokens?: string[][];
}

export type SignalType =
  | 'Data'
  | 'Learner'
  | 'Model'
  | 'EvaluationResults'
  | 'DistanceMatrix'
  | 'Corpus';

export interface PortDef {
  id: string;
  name: string;
  type: SignalType;
  multiple?: boolean;
  default?: boolean;
}

export type CategoryId =
  | 'data'
  | 'transform'
  | 'visualize'
  | 'model'
  | 'evaluate'
  | 'unsupervised'
  | 'geo'
  | 'image'
  | 'text'
  | 'timeseries';

export type AddonId = 'geo' | 'image' | 'text' | 'timeseries';

export interface WidgetMeta {
  type: string;
  name: string;
  nameKo: string;
  category: CategoryId;
  description: string;
  descriptionKo: string;
  inputs: PortDef[];
  outputs: PortDef[];
  defaultSettings: Record<string, any>;
  defaultSize?: { width: number; height: number };
  addon?: AddonId;
}

export interface ChannelLink {
  sourceChannel: string;
  targetChannel: string;
}

export interface OrangeEdgeData {
  links: ChannelLink[];
  [key: string]: unknown;
}

export interface OrangeNodeData {
  widgetType: string;
  label: string;
  settings: Record<string, any>;
  [key: string]: unknown;
}

export interface TreeNode {
  id: number;
  depth: number;
  isLeaf: boolean;
  feature?: string;
  threshold?: number;
  isCategoricalSplit?: boolean;
  splitValue?: string;
  samples: number;
  rowIndices: number[];
  prediction: string | number;
  classCounts?: Record<string, number>;
  impurity: number;
  left?: TreeNode;
  right?: TreeNode;
}

export interface TrainedModel {
  id: string;
  name: string;
  learnerType: string;
  taskType: 'classification' | 'regression';
  featureNames: string[];
  targetName: string;
  classes?: string[];
  predictRow: (row: DataRow) => {
    prediction: string | number;
    probabilities?: Record<string, number>;
  };
  /** Optional internal model info (e.g. Decision Tree root, Linear coefficients) */
  treeRoot?: TreeNode;
  coefficients?: { feature: string; weight: number }[];
  intercept?: number;
  trainingData?: DataTable;
}

export interface LearnerObject {
  id: string;
  name: string;
  learnerType: string;
  params: Record<string, any>;
  train: (data: DataTable) => TrainedModel;
}

export interface ModelPredictionResult {
  modelName: string;
  learnerType: string;
  taskType: 'classification' | 'regression';
  predictions: (string | number | null)[];
  probabilities?: (Record<string, number> | null)[];
  errors?: (number | null)[];
  scores: {
    // Classification
    auc?: number;
    ca?: number;
    f1?: number;
    precision?: number;
    recall?: number;
    mcc?: number;
    // Regression
    mse?: number;
    rmse?: number;
    mae?: number;
    r2?: number;
  };
  confusionMatrix?: {
    classes: string[];
    matrix: number[][]; // [actualIdx][predIdx]
    cellRowIndices: number[][][]; // row indices in data for each [actual][pred]
  };
}

export interface EvaluationResults {
  data: DataTable;
  targetName: string;
  taskType: 'classification' | 'regression';
  classes?: string[];
  results: ModelPredictionResult[];
}

export interface DistanceMatrixData {
  labels: string[];
  matrix: number[][];
  metric: string;
  data: DataTable;
}

export interface NodeRuntimeOutput {
  outputs: Record<string, any>; // channelId -> DataTable | LearnerObject | TrainedModel | EvaluationResults | DistanceMatrixData
  warning?: string;
  error?: string;
  inputSummary?: string;
  outputSummary?: string;
  isRunning?: boolean;
}

export interface FloatingWindowState {
  nodeId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  minimized: boolean;
}

export type LanguageMode = 'en' | 'ko' | 'both';
