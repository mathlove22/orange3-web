import {
  ColumnDef,
  DataRow,
  DataTable,
  DistanceMatrixData,
  EvaluationResults,
  LearnerObject,
  ModelPredictionResult,
  TrainedModel,
  TreeNode,
} from '../types/orange';
import { cloneDataTable } from '../datasets';
import { seededRandom } from './dataOps';

interface FeatureEncoder {
  featureNames: string[];
  encodedNames: string[];
  means: number[];
  stds: number[];
  encodeRow: (row: DataRow, standardize?: boolean) => number[];
}

function buildFeatureEncoder(table: DataTable): FeatureEncoder {
  const featureCols = table.columns.filter(
    (c) => c.role === 'feature' && (c.type === 'numeric' || c.type === 'categorical')
  );

  // Build mapping specs
  const specs: { col: ColumnDef; catVal?: string; fallbackMean?: number }[] = [];
  for (const col of featureCols) {
    if (col.type === 'numeric') {
      const vals = table.rows
        .map((r) => r[col.name])
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      const mean = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
      specs.push({ col, fallbackMean: mean });
    } else {
      const vals =
        col.values && col.values.length > 0
          ? col.values
          : Array.from(new Set(table.rows.map((r) => r[col.name]).filter((v) => v !== null && v !== '').map(String))).sort();
      // For binary categorical, 1 indicator; for multi-class, one-hot per value (limit to 30 to avoid explosion)
      const limited = vals.slice(0, 30);
      if (limited.length === 2) {
        specs.push({ col, catVal: limited[1] });
      } else {
        for (const v of limited) specs.push({ col, catVal: v });
      }
    }
  }

  const rawMatrix = table.rows.map((row) =>
    specs.map((s) => {
      const v = row[s.col.name];
      if (s.col.type === 'numeric') {
        const n = typeof v === 'number' && Number.isFinite(v) ? v : Number(v);
        return Number.isFinite(n) ? n : s.fallbackMean ?? 0;
      }
      return String(v ?? '') === s.catVal ? 1 : 0;
    })
  );

  const d = specs.length;
  const n = Math.max(1, rawMatrix.length);
  const means = new Array(d).fill(0);
  const stds = new Array(d).fill(1);
  for (let j = 0; j < d; j++) {
    let s = 0;
    for (let i = 0; i < rawMatrix.length; i++) s += rawMatrix[i][j];
    means[j] = s / n;
    let sq = 0;
    for (let i = 0; i < rawMatrix.length; i++) sq += (rawMatrix[i][j] - means[j]) ** 2;
    const sd = Math.sqrt(sq / n);
    stds[j] = sd > 1e-8 ? sd : 1;
  }

  const encodeRow = (row: DataRow, standardize = false): number[] => {
    return specs.map((s, j) => {
      const v = row[s.col.name];
      let val: number;
      if (s.col.type === 'numeric') {
        const num = typeof v === 'number' && Number.isFinite(v) ? v : Number(v);
        val = Number.isFinite(num) ? num : s.fallbackMean ?? 0;
      } else {
        val = String(v ?? '') === s.catVal ? 1 : 0;
      }
      return standardize ? (val - means[j]) / stds[j] : val;
    });
  };

  return {
    featureNames: featureCols.map((c) => c.name),
    encodedNames: specs.map((s) => (s.catVal !== undefined ? `${s.col.name}=${s.catVal}` : s.col.name)),
    means,
    stds,
    encodeRow,
  };
}

/** Solve linear system A * x = b via Gaussian elimination with partial pivoting */
function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = A.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > maxVal) {
        maxVal = Math.abs(M[r][col]);
        pivotRow = r;
      }
    }
    if (maxVal < 1e-12) continue;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const pivot = M[col][col];
    for (let j = col; j <= n; j++) M[col][j] /= pivot;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let j = col; j <= n; j++) M[r][j] -= factor * M[col][j];
    }
  }

  return M.map((row) => (Number.isFinite(row[n]) ? row[n] : 0));
}

/** 1. LINEAR REGRESSION (OLS / Ridge / Lasso / Elastic Net) */
export function createLinearRegressionLearner(params: {
  name?: string;
  fitIntercept?: boolean;
  regularization?: 'none' | 'ridge' | 'lasso' | 'elastic';
  alpha?: number;
  l1Ratio?: number;
}): LearnerObject {
  const name = params.name || 'Linear Regression';
  return {
    id: `linreg_${name}`,
    name,
    learnerType: 'linear-regression',
    params,
    train(data: DataTable): TrainedModel {
      const targetCol = data.columns.find((c) => c.role === 'target');
      if (!targetCol || targetCol.type !== 'numeric') {
        throw new Error('Linear Regression requires a numeric target variable.');
      }
      const validRows = data.rows.filter((r) => typeof r[targetCol.name] === 'number' && Number.isFinite(r[targetCol.name] as number));
      const cleanTable: DataTable = { ...data, rows: validRows };
      const enc = buildFeatureEncoder(cleanTable);
      const fitIntercept = params.fitIntercept !== false;
      const reg = params.regularization || 'none';
      const alpha = params.alpha ?? 0.0001;
      const l1Ratio = params.l1Ratio ?? 0.5;

      const X = validRows.map((r) => enc.encodeRow(r, true));
      const y = validRows.map((r) => Number(r[targetCol.name]));
      const n = X.length;
      const d = enc.encodedNames.length;
      const yMean = y.reduce((a, b) => a + b, 0) / Math.max(1, n);

      let weights = new Array(d).fill(0);
      let intercept = fitIntercept ? yMean : 0;

      if (d > 0 && n > 0) {
        if (reg === 'none' || reg === 'ridge') {
          const lambda = reg === 'ridge' ? alpha : 1e-7;
          const p = fitIntercept ? d + 1 : d;
          const XtX = Array.from({ length: p }, () => new Array(p).fill(0));
          const Xty = new Array(p).fill(0);

          for (let i = 0; i < n; i++) {
            const row = fitIntercept ? [1, ...X[i]] : X[i];
            for (let a = 0; a < p; a++) {
              Xty[a] += row[a] * y[i];
              for (let b = a; b < p; b++) {
                XtX[a][b] += row[a] * row[b];
              }
            }
          }
          for (let a = 0; a < p; a++) {
            for (let b = 0; b < a; b++) XtX[a][b] = XtX[b][a];
            if (!(fitIntercept && a === 0)) XtX[a][a] += lambda * n + 1e-6;
          }
          const sol = solveLinearSystem(XtX, Xty);
          if (fitIntercept) {
            intercept = sol[0];
            weights = sol.slice(1);
          } else {
            intercept = 0;
            weights = sol;
          }
        } else {
          // Coordinate descent for Lasso / Elastic Net
          const l1 = reg === 'lasso' ? alpha : alpha * l1Ratio;
          const l2 = reg === 'elastic' ? alpha * (1 - l1Ratio) : 0;
          const yCentered = fitIntercept ? y.map((v) => v - yMean) : y;
          const colNorms = new Array(d).fill(0);
          for (let j = 0; j < d; j++) {
            let s = 0;
            for (let i = 0; i < n; i++) s += X[i][j] ** 2;
            colNorms[j] = s / n + l2 + 1e-8;
          }
          for (let iter = 0; iter < 150; iter++) {
            for (let j = 0; j < d; j++) {
              let rho = 0;
              for (let i = 0; i < n; i++) {
                let pred = 0;
                for (let k = 0; k < d; k++) if (k !== j) pred += X[i][k] * weights[k];
                rho += X[i][j] * (yCentered[i] - pred);
              }
              rho /= n;
              if (rho > l1) weights[j] = (rho - l1) / colNorms[j];
              else if (rho < -l1) weights[j] = (rho + l1) / colNorms[j];
              else weights[j] = 0;
            }
          }
          intercept = fitIntercept ? yMean : 0;
        }
      }

      return {
        id: `${name}_${Date.now()}`,
        name,
        learnerType: 'linear-regression',
        taskType: 'regression',
        featureNames: enc.featureNames,
        targetName: targetCol.name,
        intercept,
        coefficients: enc.encodedNames.map((fn, i) => ({ feature: fn, weight: weights[i] })),
        trainingData: cleanTable,
        predictRow(row: DataRow) {
          const x = enc.encodeRow(row, true);
          let sum = intercept;
          for (let j = 0; j < weights.length; j++) sum += weights[j] * x[j];
          return { prediction: Number(sum.toFixed(4)) };
        },
      };
    },
  };
}

/** 2. LOGISTIC REGRESSION (Multi-class Softmax with L2/L1 regularization) */
export function createLogisticRegressionLearner(params: {
  name?: string;
  regularization?: 'l2' | 'l1' | 'none';
  C?: number;
}): LearnerObject {
  const name = params.name || 'Logistic Regression';
  return {
    id: `logreg_${name}`,
    name,
    learnerType: 'logistic-regression',
    params,
    train(data: DataTable): TrainedModel {
      const targetCol = data.columns.find((c) => c.role === 'target');
      if (!targetCol || targetCol.type !== 'categorical') {
        throw new Error('Logistic Regression requires a categorical target variable.');
      }
      const validRows = data.rows.filter((r) => r[targetCol.name] !== null && r[targetCol.name] !== '');
      const cleanTable: DataTable = { ...data, rows: validRows };
      const enc = buildFeatureEncoder(cleanTable);
      const classes = Array.from(new Set(validRows.map((r) => String(r[targetCol.name])))).sort();
      const classToIdx = new Map(classes.map((c, i) => [c, i]));
      const K = classes.length;
      const X = validRows.map((r) => enc.encodeRow(r, true));
      const y = validRows.map((r) => classToIdx.get(String(r[targetCol.name]))!);
      const n = X.length;
      const d = enc.encodedNames.length;

      const W = Array.from({ length: K }, () => new Array(d).fill(0));
      const b = new Array(K).fill(0);
      const C = Math.max(0.001, params.C ?? 1.0);
      const regType = params.regularization || 'l2';
      const lambda = regType === 'none' ? 0 : 1 / (C * Math.max(1, n));

      // Gradient descent with momentum
      const vW = Array.from({ length: K }, () => new Array(d).fill(0));
      const vb = new Array(K).fill(0);
      const lr = 0.25;
      const momentum = 0.85;

      const softmax = (logits: number[]) => {
        const m = Math.max(...logits);
        const exps = logits.map((v) => Math.exp(Math.max(-30, Math.min(30, v - m))));
        const s = exps.reduce((a, c) => a + c, 0) || 1;
        return exps.map((e) => e / s);
      };

      const epochs = Math.min(320, Math.max(120, Math.round(16000 / Math.max(1, n))));
      for (let ep = 0; ep < epochs; ep++) {
        const gW = Array.from({ length: K }, () => new Array(d).fill(0));
        const gb = new Array(K).fill(0);
        for (let i = 0; i < n; i++) {
          const xi = X[i];
          const logits = new Array(K);
          for (let k = 0; k < K; k++) {
            let z = b[k];
            for (let j = 0; j < d; j++) z += W[k][j] * xi[j];
            logits[k] = z;
          }
          const probs = softmax(logits);
          for (let k = 0; k < K; k++) {
            const diff = probs[k] - (k === y[i] ? 1 : 0);
            gb[k] += diff;
            for (let j = 0; j < d; j++) gW[k][j] += diff * xi[j];
          }
        }
        for (let k = 0; k < K; k++) {
          vb[k] = momentum * vb[k] - lr * (gb[k] / Math.max(1, n));
          b[k] += vb[k];
          for (let j = 0; j < d; j++) {
            let grad = gW[k][j] / Math.max(1, n);
            if (regType === 'l2') grad += lambda * W[k][j];
            else if (regType === 'l1') grad += lambda * Math.sign(W[k][j]);
            vW[k][j] = momentum * vW[k][j] - lr * grad;
            W[k][j] += vW[k][j];
          }
        }
      }

      return {
        id: `${name}_${Date.now()}`,
        name,
        learnerType: 'logistic-regression',
        taskType: 'classification',
        featureNames: enc.featureNames,
        targetName: targetCol.name,
        classes,
        trainingData: cleanTable,
        predictRow(row: DataRow) {
          const xi = enc.encodeRow(row, true);
          const logits = new Array(K);
          for (let k = 0; k < K; k++) {
            let z = b[k];
            for (let j = 0; j < d; j++) z += W[k][j] * xi[j];
            logits[k] = z;
          }
          const probs = softmax(logits);
          let bestIdx = 0;
          for (let k = 1; k < K; k++) if (probs[k] > probs[bestIdx]) bestIdx = k;
          const probMap: Record<string, number> = {};
          classes.forEach((cls, idx) => (probMap[cls] = probs[idx]));
          return { prediction: classes[bestIdx], probabilities: probMap };
        },
      };
    },
  };
}

/** 3. k-NEAREST NEIGHBORS (kNN — Classification & Regression) */
export function createKNNLearner(params: {
  name?: string;
  k?: number;
  metric?: 'euclidean' | 'manhattan' | 'cosine';
  weight?: 'uniform' | 'distance';
}): LearnerObject {
  const name = params.name || 'kNN';
  return {
    id: `knn_${name}`,
    name,
    learnerType: 'knn',
    params,
    train(data: DataTable): TrainedModel {
      const targetCol = data.columns.find((c) => c.role === 'target');
      if (!targetCol) throw new Error('kNN requires a target variable.');
      const taskType = targetCol.type === 'numeric' ? 'regression' : 'classification';
      const validRows = data.rows.filter((r) => r[targetCol.name] !== null && r[targetCol.name] !== '');
      const cleanTable: DataTable = { ...data, rows: validRows };
      const enc = buildFeatureEncoder(cleanTable);
      const X = validRows.map((r) => enc.encodeRow(r, true));
      const y = validRows.map((r) => r[targetCol.name]);
      const classes =
        taskType === 'classification'
          ? Array.from(new Set(y.map(String))).sort()
          : undefined;
      const k = Math.max(1, Math.min(validRows.length, params.k ?? 5));
      const metric = params.metric || 'euclidean';
      const weight = params.weight || 'uniform';

      const dist = (a: number[], b: number[]) => {
        if (metric === 'manhattan') {
          let s = 0;
          for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
          return s;
        }
        if (metric === 'cosine') {
          let dot = 0, na = 0, nb = 0;
          for (let i = 0; i < a.length; i++) {
            dot += a[i] * b[i];
            na += a[i] * a[i];
            nb += b[i] * b[i];
          }
          return 1 - dot / (Math.sqrt(na * nb) || 1);
        }
        let s = 0;
        for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
        return Math.sqrt(s);
      };

      return {
        id: `${name}_${Date.now()}`,
        name,
        learnerType: 'knn',
        taskType,
        featureNames: enc.featureNames,
        targetName: targetCol.name,
        classes,
        trainingData: cleanTable,
        predictRow(row: DataRow) {
          const q = enc.encodeRow(row, true);
          const pairs = X.map((xi, idx) => ({ d: dist(q, xi), idx }));
          pairs.sort((a, b) => a.d - b.d);
          const neighbors = pairs.slice(0, k);

          if (taskType === 'regression') {
            let num = 0, den = 0;
            for (const nb of neighbors) {
              const w = weight === 'distance' ? 1 / (nb.d + 1e-6) : 1;
              num += w * Number(y[nb.idx]);
              den += w;
            }
            return { prediction: Number((num / Math.max(1e-9, den)).toFixed(4)) };
          }

          const scores: Record<string, number> = {};
          for (const c of classes!) scores[c] = 0;
          let totalW = 0;
          for (const nb of neighbors) {
            const w = weight === 'distance' ? 1 / (nb.d + 1e-6) : 1;
            const cls = String(y[nb.idx]);
            scores[cls] = (scores[cls] || 0) + w;
            totalW += w;
          }
          let bestCls = classes![0];
          let bestVal = -1;
          const probs: Record<string, number> = {};
          for (const c of classes!) {
            probs[c] = scores[c] / Math.max(1e-9, totalW);
            if (scores[c] > bestVal) {
              bestVal = scores[c];
              bestCls = c;
            }
          }
          return { prediction: bestCls, probabilities: probs };
        },
      };
    },
  };
}

/** 4. DECISION TREE (CART — builds full TreeNode for Tree Viewer!) */
function buildCartTree(
  rows: DataRow[],
  rowIndices: number[],
  featureCols: ColumnDef[],
  targetCol: ColumnDef,
  taskType: 'classification' | 'regression',
  classes: string[] | undefined,
  opts: { maxDepth: number; minSamplesLeaf: number; minSamplesSplit: number; maxFeatures?: number; rng?: () => number },
  depth: number,
  nextId: { v: number }
): TreeNode {
  const id = nextId.v++;
  const n = rowIndices.length;

  let impurity = 0;
  let prediction: string | number = 0;
  let classCounts: Record<string, number> | undefined;

  if (taskType === 'classification') {
    classCounts = {};
    for (const c of classes!) classCounts[c] = 0;
    for (const ri of rowIndices) {
      const c = String(rows[ri][targetCol.name]);
      classCounts[c] = (classCounts[c] || 0) + 1;
    }
    let bestC = classes![0];
    let bestCnt = -1;
    let giniSum = 0;
    for (const [c, cnt] of Object.entries(classCounts)) {
      if (cnt > bestCnt) {
        bestCnt = cnt;
        bestC = c;
      }
      const p = cnt / Math.max(1, n);
      giniSum += p * p;
    }
    impurity = 1 - giniSum;
    prediction = bestC;
  } else {
    let s = 0;
    for (const ri of rowIndices) s += Number(rows[ri][targetCol.name]);
    const mean = s / Math.max(1, n);
    let mse = 0;
    for (const ri of rowIndices) mse += (Number(rows[ri][targetCol.name]) - mean) ** 2;
    impurity = mse / Math.max(1, n);
    prediction = Number(mean.toFixed(4));
  }

  const isPure = impurity < 1e-7;
  if (depth >= opts.maxDepth || n < opts.minSamplesSplit || n <= opts.minSamplesLeaf * 2 || isPure) {
    return { id, depth, isLeaf: true, samples: n, rowIndices, prediction, classCounts, impurity };
  }

  // Optional feature subsampling for Random Forest
  let candidateCols = featureCols;
  if (opts.maxFeatures && opts.maxFeatures < featureCols.length && opts.rng) {
    const shuffled = [...featureCols];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(opts.rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    candidateCols = shuffled.slice(0, opts.maxFeatures);
  }

  const calcImpurity = (indices: number[]) => {
    const len = indices.length;
    if (len === 0) return 0;
    if (taskType === 'classification') {
      const cnts = new Map<string, number>();
      for (const ri of indices) {
        const c = String(rows[ri][targetCol.name]);
        cnts.set(c, (cnts.get(c) || 0) + 1);
      }
      let g = 1;
      for (const cnt of cnts.values()) g -= (cnt / len) ** 2;
      return g;
    } else {
      let s = 0;
      for (const ri of indices) s += Number(rows[ri][targetCol.name]);
      const m = s / len;
      let mse = 0;
      for (const ri of indices) mse += (Number(rows[ri][targetCol.name]) - m) ** 2;
      return mse / len;
    }
  };

  let bestGain = 1e-7;
  let bestSplit: {
    feature: string;
    isCategorical: boolean;
    threshold?: number;
    splitValue?: string;
    leftIdx: number[];
    rightIdx: number[];
  } | null = null;

  for (const col of candidateCols) {
    if (col.type === 'numeric') {
      const vals = Array.from(
        new Set(rowIndices.map((ri) => rows[ri][col.name]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v)))
      ).sort((a, b) => a - b);
      if (vals.length < 2) continue;
      // Sample up to 25 split thresholds for speed
      const step = Math.max(1, Math.floor(vals.length / 25));
      for (let i = 0; i < vals.length - 1; i += step) {
        const thr = (vals[i] + vals[i + 1]) / 2;
        const leftIdx: number[] = [];
        const rightIdx: number[] = [];
        for (const ri of rowIndices) {
          const v = Number(rows[ri][col.name]);
          if (Number.isFinite(v) && v <= thr) leftIdx.push(ri);
          else rightIdx.push(ri);
        }
        if (leftIdx.length < opts.minSamplesLeaf || rightIdx.length < opts.minSamplesLeaf) continue;
        const gain =
          impurity - (leftIdx.length / n) * calcImpurity(leftIdx) - (rightIdx.length / n) * calcImpurity(rightIdx);
        if (gain > bestGain) {
          bestGain = gain;
          bestSplit = { feature: col.name, isCategorical: false, threshold: Number(thr.toFixed(4)), leftIdx, rightIdx };
        }
      }
    } else if (col.type === 'categorical') {
      const vals = Array.from(new Set(rowIndices.map((ri) => String(rows[ri][col.name] ?? '')))).slice(0, 15);
      for (const sv of vals) {
        const leftIdx: number[] = [];
        const rightIdx: number[] = [];
        for (const ri of rowIndices) {
          if (String(rows[ri][col.name] ?? '') === sv) leftIdx.push(ri);
          else rightIdx.push(ri);
        }
        if (leftIdx.length < opts.minSamplesLeaf || rightIdx.length < opts.minSamplesLeaf) continue;
        const gain =
          impurity - (leftIdx.length / n) * calcImpurity(leftIdx) - (rightIdx.length / n) * calcImpurity(rightIdx);
        if (gain > bestGain) {
          bestGain = gain;
          bestSplit = { feature: col.name, isCategorical: true, splitValue: sv, leftIdx, rightIdx };
        }
      }
    }
  }

  if (!bestSplit) {
    return { id, depth, isLeaf: true, samples: n, rowIndices, prediction, classCounts, impurity };
  }

  return {
    id,
    depth,
    isLeaf: false,
    feature: bestSplit.feature,
    isCategoricalSplit: bestSplit.isCategorical,
    threshold: bestSplit.threshold,
    splitValue: bestSplit.splitValue,
    samples: n,
    rowIndices,
    prediction,
    classCounts,
    impurity,
    left: buildCartTree(rows, bestSplit.leftIdx, featureCols, targetCol, taskType, classes, opts, depth + 1, nextId),
    right: buildCartTree(rows, bestSplit.rightIdx, featureCols, targetCol, taskType, classes, opts, depth + 1, nextId),
  };
}

function predictWithTree(root: TreeNode, row: DataRow, classes?: string[]) {
  let node = root;
  while (!node.isLeaf && node.left && node.right && node.feature) {
    const v = row[node.feature];
    if (node.isCategoricalSplit) {
      node = String(v ?? '') === node.splitValue ? node.left : node.right;
    } else {
      const num = Number(v);
      node = Number.isFinite(num) && num <= (node.threshold ?? 0) ? node.left : node.right;
    }
  }
  if (classes && node.classCounts) {
    const probs: Record<string, number> = {};
    const tot = Math.max(1, node.samples);
    for (const c of classes) probs[c] = (node.classCounts[c] || 0) / tot;
    return { prediction: node.prediction, probabilities: probs };
  }
  return { prediction: node.prediction };
}

export function createTreeLearner(params: {
  name?: string;
  maxDepth?: number;
  minSamplesLeaf?: number;
  minSamplesSplit?: number;
}): LearnerObject {
  const name = params.name || 'Tree';
  return {
    id: `tree_${name}`,
    name,
    learnerType: 'tree',
    params,
    train(data: DataTable): TrainedModel {
      const targetCol = data.columns.find((c) => c.role === 'target');
      if (!targetCol) throw new Error('Tree requires a target variable.');
      const taskType = targetCol.type === 'numeric' ? 'regression' : 'classification';
      const validRows = data.rows.filter((r) => r[targetCol.name] !== null && r[targetCol.name] !== '');
      const cleanTable: DataTable = { ...data, rows: validRows };
      const featureCols = data.columns.filter(
        (c) => c.role === 'feature' && (c.type === 'numeric' || c.type === 'categorical')
      );
      const classes =
        taskType === 'classification'
          ? Array.from(new Set(validRows.map((r) => String(r[targetCol.name])))).sort()
          : undefined;
      const root = buildCartTree(
        validRows,
        validRows.map((_, i) => i),
        featureCols,
        targetCol,
        taskType,
        classes,
        {
          maxDepth: params.maxDepth ?? 6,
          minSamplesLeaf: params.minSamplesLeaf ?? 2,
          minSamplesSplit: params.minSamplesSplit ?? 5,
        },
        0,
        { v: 1 }
      );
      return {
        id: `${name}_${Date.now()}`,
        name,
        learnerType: 'tree',
        taskType,
        featureNames: featureCols.map((c) => c.name),
        targetName: targetCol.name,
        classes,
        treeRoot: root,
        trainingData: cleanTable,
        predictRow: (row) => predictWithTree(root, row, classes),
      };
    },
  };
}

/** 5. RANDOM FOREST */
export function createRandomForestLearner(params: {
  name?: string;
  nTrees?: number;
  maxDepth?: number;
}): LearnerObject {
  const name = params.name || 'Random Forest';
  return {
    id: `rf_${name}`,
    name,
    learnerType: 'random-forest',
    params,
    train(data: DataTable): TrainedModel {
      const targetCol = data.columns.find((c) => c.role === 'target');
      if (!targetCol) throw new Error('Random Forest requires a target variable.');
      const taskType = targetCol.type === 'numeric' ? 'regression' : 'classification';
      const validRows = data.rows.filter((r) => r[targetCol.name] !== null && r[targetCol.name] !== '');
      const cleanTable: DataTable = { ...data, rows: validRows };
      const featureCols = data.columns.filter(
        (c) => c.role === 'feature' && (c.type === 'numeric' || c.type === 'categorical')
      );
      const classes =
        taskType === 'classification'
          ? Array.from(new Set(validRows.map((r) => String(r[targetCol.name])))).sort()
          : undefined;

      const nTrees = Math.max(1, Math.min(50, params.nTrees ?? 10));
      const rng = seededRandom(12345);
      const maxFeatures = Math.max(1, Math.round(Math.sqrt(featureCols.length)));
      const trees: TreeNode[] = [];

      for (let t = 0; t < nTrees; t++) {
        const bootIdx = Array.from({ length: validRows.length }, () => Math.floor(rng() * validRows.length));
        trees.push(
          buildCartTree(
            validRows,
            bootIdx,
            featureCols,
            targetCol,
            taskType,
            classes,
            { maxDepth: params.maxDepth ?? 6, minSamplesLeaf: 2, minSamplesSplit: 5, maxFeatures, rng },
            0,
            { v: 1 }
          )
        );
      }

      return {
        id: `${name}_${Date.now()}`,
        name,
        learnerType: 'random-forest',
        taskType,
        featureNames: featureCols.map((c) => c.name),
        targetName: targetCol.name,
        classes,
        trainingData: cleanTable,
        predictRow(row: DataRow) {
          if (taskType === 'regression') {
            const sum = trees.reduce((acc, tr) => acc + Number(predictWithTree(tr, row).prediction), 0);
            return { prediction: Number((sum / trees.length).toFixed(4)) };
          }
          const avgProbs: Record<string, number> = {};
          for (const c of classes!) avgProbs[c] = 0;
          for (const tr of trees) {
            const res = predictWithTree(tr, row, classes);
            for (const c of classes!) avgProbs[c] += (res.probabilities?.[c] ?? 0) / trees.length;
          }
          let bestC = classes![0];
          let bestP = -1;
          for (const c of classes!) {
            if (avgProbs[c] > bestP) {
              bestP = avgProbs[c];
              bestC = c;
            }
          }
          return { prediction: bestC, probabilities: avgProbs };
        },
      };
    },
  };
}

/** 6. NAIVE BAYES */
export function createNaiveBayesLearner(params: { name?: string }): LearnerObject {
  const name = params.name || 'Naive Bayes';
  return {
    id: `nb_${name}`,
    name,
    learnerType: 'naive-bayes',
    params,
    train(data: DataTable): TrainedModel {
      const targetCol = data.columns.find((c) => c.role === 'target');
      if (!targetCol || targetCol.type !== 'categorical') {
        throw new Error('Naive Bayes requires a categorical target variable.');
      }
      const validRows = data.rows.filter((r) => r[targetCol.name] !== null && r[targetCol.name] !== '');
      const cleanTable: DataTable = { ...data, rows: validRows };
      const featureCols = data.columns.filter(
        (c) => c.role === 'feature' && (c.type === 'numeric' || c.type === 'categorical')
      );
      const classes = Array.from(new Set(validRows.map((r) => String(r[targetCol.name])))).sort();
      const priors: Record<string, number> = {};
      const numStats: Record<string, Record<string, { mean: number; var: number }>> = {};
      const catStats: Record<string, Record<string, { counts: Map<string, number>; total: number; k: number }>> = {};

      for (const cls of classes) {
        const sub = validRows.filter((r) => String(r[targetCol.name]) === cls);
        priors[cls] = (sub.length + 1) / (validRows.length + classes.length);
        numStats[cls] = {};
        catStats[cls] = {};
        for (const f of featureCols) {
          if (f.type === 'numeric') {
            const vals = sub.map((r) => r[f.name]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
            const mean = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
            const variance =
              vals.length > 1 ? vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length + 1e-4 : 1;
            numStats[cls][f.name] = { mean, var: variance };
          } else {
            const cnts = new Map<string, number>();
            for (const r of sub) {
              const s = String(r[f.name] ?? '');
              cnts.set(s, (cnts.get(s) || 0) + 1);
            }
            catStats[cls][f.name] = { counts: cnts, total: sub.length, k: Math.max(2, f.values?.length || cnts.size) };
          }
        }
      }

      return {
        id: `${name}_${Date.now()}`,
        name,
        learnerType: 'naive-bayes',
        taskType: 'classification',
        featureNames: featureCols.map((c) => c.name),
        targetName: targetCol.name,
        classes,
        trainingData: cleanTable,
        predictRow(row: DataRow) {
          const logProbs: number[] = classes.map((cls) => {
            let lp = Math.log(priors[cls]);
            for (const f of featureCols) {
              const v = row[f.name];
              if (v === null || v === undefined || v === '') continue;
              if (f.type === 'numeric') {
                const x = Number(v);
                if (!Number.isFinite(x)) continue;
                const st = numStats[cls][f.name];
                lp += -0.5 * Math.log(2 * Math.PI * st.var) - ((x - st.mean) ** 2) / (2 * st.var);
              } else {
                const cs = catStats[cls][f.name];
                const cnt = cs.counts.get(String(v)) || 0;
                lp += Math.log((cnt + 1) / (cs.total + cs.k));
              }
            }
            return lp;
          });
          const maxLP = Math.max(...logProbs);
          const exps = logProbs.map((lp) => Math.exp(Math.max(-40, lp - maxLP)));
          const sum = exps.reduce((a, b) => a + b, 0) || 1;
          const probs: Record<string, number> = {};
          let bestIdx = 0;
          classes.forEach((c, idx) => {
            probs[c] = exps[idx] / sum;
            if (probs[c] > probs[classes[bestIdx]]) bestIdx = idx;
          });
          return { prediction: classes[bestIdx], probabilities: probs };
        },
      };
    },
  };
}

/** EVALUATION METRICS & PREDICTIONS (Powers Predictions, Test and Score, Confusion Matrix, ROC) */
export function evaluateModelsOnData(data: DataTable, models: TrainedModel[]): EvaluationResults & { missingTargetWarning?: string } {
  if (models.length === 0) {
    return {
      data,
      targetName: '',
      taskType: 'classification',
      results: [],
    };
  }
  const primary = models[0];
  const targetName = primary.targetName;
  const taskType = primary.taskType;
  const classes = primary.classes;
  const hasTargetColumn = data.columns.some((c) => c.name === targetName);

  let missingTargets = 0;
  for (const r of data.rows) {
    const v = hasTargetColumn ? r[targetName] : null;
    if (v === null || v === undefined || v === '') missingTargets++;
  }

  const results: ModelPredictionResult[] = models.map((model) => {
    const predictions: (string | number | null)[] = [];
    const probabilities: (Record<string, number> | null)[] = [];
    const errors: (number | null)[] = [];

    for (const row of data.rows) {
      const res = model.predictRow(row);
      predictions.push(res.prediction);
      probabilities.push(res.probabilities ?? null);

      const actual = hasTargetColumn ? row[targetName] : null;
      if (actual === null || actual === undefined || actual === '') {
        errors.push(null);
      } else if (taskType === 'regression') {
        const err = Number(res.prediction) - Number(actual);
        errors.push(Number(err.toFixed(4)));
      } else {
        const pActual = res.probabilities?.[String(actual)] ?? (String(res.prediction) === String(actual) ? 1 : 0);
        errors.push(Number((1 - pActual).toFixed(4)));
      }
    }

    const scoredIdx = data.rows
      .map((_, i) => i)
      .filter((i) => {
        const v = hasTargetColumn ? data.rows[i][targetName] : null;
        return v !== null && v !== undefined && v !== '';
      });

    if (taskType === 'regression') {
      if (scoredIdx.length === 0) {
        return { modelName: model.name, learnerType: model.learnerType, taskType, predictions, errors, scores: {} };
      }
      let sqErr = 0, absErr = 0, sumY = 0;
      for (const i of scoredIdx) {
        const y = Number(data.rows[i][targetName]);
        const p = Number(predictions[i]);
        sqErr += (p - y) ** 2;
        absErr += Math.abs(p - y);
        sumY += y;
      }
      const meanY = sumY / scoredIdx.length;
      let ssTot = 0;
      for (const i of scoredIdx) ssTot += (Number(data.rows[i][targetName]) - meanY) ** 2;
      const mse = sqErr / scoredIdx.length;
      const rmse = Math.sqrt(mse);
      const mae = absErr / scoredIdx.length;
      const r2 = ssTot > 1e-12 ? 1 - sqErr / ssTot : 0;
      return {
        modelName: model.name,
        learnerType: model.learnerType,
        taskType,
        predictions,
        errors,
        scores: { mse, rmse, mae, r2 },
      };
    }

    // Classification metrics
    const clsList = classes || Array.from(new Set(scoredIdx.map((i) => String(data.rows[i][targetName])))).sort();
    const clsIdx = new Map(clsList.map((c, i) => [c, i]));
    const K = clsList.length;
    const matrix = Array.from({ length: K }, () => new Array(K).fill(0));
    const cellRowIndices: number[][][] = Array.from({ length: K }, () => Array.from({ length: K }, () => []));

    let correct = 0;
    for (const i of scoredIdx) {
      const a = clsIdx.get(String(data.rows[i][targetName]));
      const p = clsIdx.get(String(predictions[i]));
      if (a !== undefined && p !== undefined) {
        matrix[a][p]++;
        cellRowIndices[a][p].push(i);
        if (a === p) correct++;
      }
    }

    const total = scoredIdx.length;
    if (total === 0) {
      return {
        modelName: model.name,
        learnerType: model.learnerType,
        taskType,
        predictions,
        probabilities,
        errors,
        scores: {},
        confusionMatrix: { classes: clsList, matrix, cellRowIndices },
      };
    }

    const ca = correct / total;
    let wPrec = 0, wRec = 0, wF1 = 0, wAuc = 0;

    for (let c = 0; c < K; c++) {
      const tp = matrix[c][c];
      let rowSum = 0, colSum = 0;
      for (let j = 0; j < K; j++) {
        rowSum += matrix[c][j];
        colSum += matrix[j][c];
      }
      const prec = colSum > 0 ? tp / colSum : 0;
      const rec = rowSum > 0 ? tp / rowSum : 0;
      const f1 = prec + rec > 0 ? (2 * prec * rec) / (prec + rec) : 0;
      const weight = rowSum / total;
      wPrec += prec * weight;
      wRec += rec * weight;
      wF1 += f1 * weight;

      // One-vs-rest ROC AUC
      const clsName = clsList[c];
      const scored = scoredIdx.map((i) => ({
        score: probabilities[i]?.[clsName] ?? (String(predictions[i]) === clsName ? 1 : 0),
        pos: String(data.rows[i][targetName]) === clsName ? 1 : 0,
      }));
      scored.sort((a, b) => b.score - a.score);
      const nPos = scored.filter((s) => s.pos === 1).length;
      const nNeg = scored.length - nPos;
      let auc = 0.5;
      if (nPos > 0 && nNeg > 0) {
        let tpRun = 0, fpRun = 0, prevTp = 0, prevFp = 0, area = 0;
        for (const s of scored) {
          if (s.pos) tpRun++;
          else fpRun++;
          area += ((fpRun - prevFp) * (tpRun + prevTp)) / 2;
          prevTp = tpRun;
          prevFp = fpRun;
        }
        auc = area / (nPos * nNeg);
      }
      wAuc += auc * weight;
    }

    // Multiclass Gorodkin MCC
    let cSum = 0, tSum = 0, pSum = 0;
    for (let k = 0; k < K; k++) {
      cSum += matrix[k][k];
      let tk = 0, pk = 0;
      for (let j = 0; j < K; j++) {
        tk += matrix[k][j];
        pk += matrix[j][k];
      }
      tSum += tk * pk;
      pSum += pk * pk;
    }
    let t2Sum = 0;
    for (let k = 0; k < K; k++) {
      let tk = 0;
      for (let j = 0; j < K; j++) tk += matrix[k][j];
      t2Sum += tk * tk;
    }
    const mccDen = Math.sqrt((total * total - pSum) * (total * total - t2Sum));
    const mcc = mccDen > 1e-9 ? (cSum * total - tSum) / mccDen : 0;

    return {
      modelName: model.name,
      learnerType: model.learnerType,
      taskType,
      predictions,
      probabilities,
      errors,
      scores: { auc: wAuc, ca, f1: wF1, precision: wPrec, recall: wRec, mcc },
      confusionMatrix: { classes: clsList, matrix, cellRowIndices },
    };
  });

  return {
    data,
    targetName,
    taskType,
    classes,
    results,
    missingTargetWarning:
      missingTargets > 0 ? 'Instances with missing targets are ignored while scoring.' : undefined,
  };
}

/** CROSS VALIDATION / TEST & SCORE */
export function evaluateLearnersCV(
  trainData: DataTable,
  learners: LearnerObject[],
  method: 'cv' | 'train' | 'test',
  folds = 5,
  testData?: DataTable
): EvaluationResults {
  const targetCol = trainData.columns.find((c) => c.role === 'target');
  if (!targetCol) {
    return { data: trainData, targetName: '', taskType: 'classification', results: [] };
  }
  if (method === 'test' && testData) {
    const models = learners.map((l) => l.train(trainData));
    return evaluateModelsOnData(testData, models);
  }
  if (method === 'train') {
    const models = learners.map((l) => l.train(trainData));
    return evaluateModelsOnData(trainData, models);
  }

  // k-fold Cross Validation
  const validRows = trainData.rows.filter((r) => r[targetCol.name] !== null && r[targetCol.name] !== '');
  const cleanTable: DataTable = { ...trainData, rows: validRows };
  const n = validRows.length;
  const kFolds = Math.max(2, Math.min(folds, n));
  const rng = seededRandom(42);
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  const taskType = targetCol.type === 'numeric' ? 'regression' : 'classification';
  const classes =
    taskType === 'classification'
      ? Array.from(new Set(validRows.map((r) => String(r[targetCol.name])))).sort()
      : undefined;

  const syntheticModels: TrainedModel[] = learners.map((learner) => {
    const oofPred = new Array(n);
    const oofProb = new Array(n);

    for (let f = 0; f < kFolds; f++) {
      const testIdx: number[] = [];
      const trainIdx: number[] = [];
      order.forEach((ri, pos) => {
        if (pos % kFolds === f) testIdx.push(ri);
        else trainIdx.push(ri);
      });
      const foldTrain: DataTable = { ...cleanTable, rows: trainIdx.map((i) => validRows[i]) };
      const model = learner.train(foldTrain);
      for (const ti of testIdx) {
        const res = model.predictRow(validRows[ti]);
        oofPred[ti] = res.prediction;
        oofProb[ti] = res.probabilities;
      }
    }

    let cursor = 0;
    return {
      id: learner.id,
      name: learner.name,
      learnerType: learner.learnerType,
      taskType,
      featureNames: [],
      targetName: targetCol.name,
      classes,
      predictRow() {
        const idx = cursor++;
        return { prediction: oofPred[idx], probabilities: oofProb[idx] };
      },
    };
  });

  return evaluateModelsOnData(cleanTable, syntheticModels);
}

/** 7. K-MEANS CLUSTERING (KMeans++ / Random, Re-runs, Silhouette auto-selection — Textbook p.197!) */
export interface KMeansOutput {
  annotated: DataTable;
  centroids: DataTable;
  silhouettes: { k: number; score: number }[];
  chosenK: number;
}

export function runKMeans(
  table: DataTable,
  opts: {
    mode: 'fixed' | 'range';
    k: number;
    kFrom: number;
    kTo: number;
    normalize: boolean;
    init: 'kmeans++' | 'random';
    reRuns: number;
    maxIter: number;
  }
): KMeansOutput {
  const enc = buildFeatureEncoder(table);
  const X = table.rows.map((r) => enc.encodeRow(r, opts.normalize));
  const n = X.length;
  const d = enc.encodedNames.length;
  const rng = seededRandom(777);

  const sqDist = (a: number[], b: number[]) => {
    let s = 0;
    for (let j = 0; j < a.length; j++) s += (a[j] - b[j]) ** 2;
    return s;
  };

  const fitOnce = (k: number) => {
    let bestLabels = new Array(n).fill(0);
    let bestCenters: number[][] = [];
    let bestInertia = Infinity;
    const runs = Math.max(1, Math.min(20, opts.reRuns || 5));

    for (let run = 0; run < runs; run++) {
      // Init centers
      const centers: number[][] = [];
      if (opts.init === 'kmeans++' && n > 0) {
        centers.push([...X[Math.floor(rng() * n)]]);
        while (centers.length < k) {
          const dists = X.map((xi) => Math.min(...centers.map((c) => sqDist(xi, c))));
          const total = dists.reduce((a, b) => a + b, 0);
          let r = rng() * total;
          let picked = 0;
          for (let i = 0; i < n; i++) {
            r -= dists[i];
            if (r <= 0) {
              picked = i;
              break;
            }
          }
          centers.push([...X[picked]]);
        }
      } else {
        for (let c = 0; c < k; c++) centers.push([...X[Math.floor(rng() * n)]]);
      }

      const labels = new Array(n).fill(0);
      for (let iter = 0; iter < Math.min(200, opts.maxIter || 100); iter++) {
        let changed = false;
        for (let i = 0; i < n; i++) {
          let bestC = 0;
          let bestD = Infinity;
          for (let c = 0; c < k; c++) {
            const dist = sqDist(X[i], centers[c]);
            if (dist < bestD) {
              bestD = dist;
              bestC = c;
            }
          }
          if (labels[i] !== bestC) {
            labels[i] = bestC;
            changed = true;
          }
        }
        if (!changed && iter > 0) break;

        const sums = Array.from({ length: k }, () => new Array(d).fill(0));
        const counts = new Array(k).fill(0);
        for (let i = 0; i < n; i++) {
          const c = labels[i];
          counts[c]++;
          for (let j = 0; j < d; j++) sums[c][j] += X[i][j];
        }
        for (let c = 0; c < k; c++) {
          if (counts[c] > 0) {
            for (let j = 0; j < d; j++) centers[c][j] = sums[c][j] / counts[c];
          }
        }
      }

      let inertia = 0;
      for (let i = 0; i < n; i++) inertia += sqDist(X[i], centers[labels[i]]);
      if (inertia < bestInertia) {
        bestInertia = inertia;
        bestLabels = labels;
        bestCenters = centers;
      }
    }

    // Approximate Silhouette (subsample to 250 points for instant responsiveness)
    const sampleStep = Math.max(1, Math.floor(n / 250));
    const sampleIdx: number[] = [];
    for (let i = 0; i < n; i += sampleStep) sampleIdx.push(i);
    let silSum = 0;
    for (const i of sampleIdx) {
      const ci = bestLabels[i];
      let aSum = 0, aCnt = 0;
      const bSums = new Array(k).fill(0);
      const bCnts = new Array(k).fill(0);
      for (const j of sampleIdx) {
        if (i === j) continue;
        const dist = Math.sqrt(sqDist(X[i], X[j]));
        const cj = bestLabels[j];
        if (cj === ci) {
          aSum += dist;
          aCnt++;
        } else {
          bSums[cj] += dist;
          bCnts[cj]++;
        }
      }
      const a = aCnt > 0 ? aSum / aCnt : 0;
      let b = Infinity;
      for (let c = 0; c < k; c++) {
        if (c !== ci && bCnts[c] > 0) b = Math.min(b, bSums[c] / bCnts[c]);
      }
      if (Number.isFinite(b) && Math.max(a, b) > 0) silSum += (b - a) / Math.max(a, b);
    }
    const silhouette = sampleIdx.length > 0 ? silSum / sampleIdx.length : 0;
    return { labels: bestLabels, centers: bestCenters, silhouette };
  };

  const silhouettes: { k: number; score: number }[] = [];
  let chosenK = Math.max(2, Math.min(n, opts.k || 3));
  let bestResult: { labels: number[]; centers: number[][]; silhouette: number };

  if (opts.mode === 'range') {
    const kFrom = Math.max(2, opts.kFrom || 2);
    const kTo = Math.min(Math.max(kFrom, opts.kTo || 8), Math.max(2, n - 1));
    let bestSil = -2;
    bestResult = fitOnce(kFrom);
    for (let k = kFrom; k <= kTo; k++) {
      const res = fitOnce(k);
      silhouettes.push({ k, score: res.silhouette });
      if (res.silhouette > bestSil) {
        bestSil = res.silhouette;
        chosenK = k;
        bestResult = res;
      }
    }
  } else {
    bestResult = fitOnce(chosenK);
    silhouettes.push({ k: chosenK, score: bestResult.silhouette });
  }

  const clusterNames = Array.from({ length: chosenK }, (_, i) => `C${i + 1}`);
  const annotated = cloneDataTable(table);
  annotated.columns = annotated.columns.filter((c) => c.name !== 'Cluster');
  annotated.columns.push({ name: 'Cluster', type: 'categorical', role: 'meta', values: clusterNames });
  annotated.rows.forEach((row, i) => {
    row['Cluster'] = clusterNames[bestResult.labels[i]] || 'C1';
  });

  const centroids: DataTable = {
    name: 'Centroids',
    columns: [
      { name: 'Cluster', type: 'categorical', role: 'meta', values: clusterNames },
      ...enc.encodedNames.map((nm) => ({ name: nm, type: 'numeric' as const, role: 'feature' as const })),
    ],
    rows: bestResult.centers.map((center, ci) => {
      const r: DataRow = { Cluster: clusterNames[ci] };
      enc.encodedNames.forEach((nm, j) => {
        const unscaled = opts.normalize ? center[j] * enc.stds[j] + enc.means[j] : center[j];
        r[nm] = Number(unscaled.toFixed(4));
      });
      return r;
    }),
  };

  return { annotated, centroids, silhouettes, chosenK };
}

/** 8. PCA (Jacobi Eigenvalue Decomposition of Covariance Matrix) */
export function runPCA(table: DataTable, nComponents: number, normalize = true) {
  const enc = buildFeatureEncoder(table);
  const X = table.rows.map((r) => enc.encodeRow(r, normalize));
  const n = X.length;
  const d = enc.encodedNames.length;
  if (d === 0 || n === 0) {
    return { transformed: cloneDataTable(table), varianceRatios: [] as number[], cumulative: [] as number[] };
  }

  // Center columns
  const colMeans = new Array(d).fill(0);
  for (let j = 0; j < d; j++) {
    for (let i = 0; i < n; i++) colMeans[j] += X[i][j];
    colMeans[j] /= n;
  }
  const Xc = X.map((r) => r.map((v, j) => v - colMeans[j]));

  // Covariance matrix d x d
  const cov = Array.from({ length: d }, () => new Array(d).fill(0));
  for (let a = 0; a < d; a++) {
    for (let b = a; b < d; b++) {
      let s = 0;
      for (let i = 0; i < n; i++) s += Xc[i][a] * Xc[i][b];
      cov[a][b] = s / Math.max(1, n - 1);
      cov[b][a] = cov[a][b];
    }
  }

  // Jacobi iterations
  const A: number[][] = cov.map((r) => [...r]);
  const V: number[][] = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => (i === j ? 1 : 0)));
  for (let iter = 0; iter < 60 * d; iter++) {
    let p = 0, q = 1, maxOff = 0;
    for (let i = 0; i < d; i++) {
      for (let j = i + 1; j < d; j++) {
        if (Math.abs(A[i][j]) > maxOff) {
          maxOff = Math.abs(A[i][j]);
          p = i;
          q = j;
        }
      }
    }
    if (maxOff < 1e-9) break;
    const phi = 0.5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]);
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    const app = A[p][p], aqq = A[q][q], apq = A[p][q];
    A[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
    A[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
    A[p][q] = A[q][p] = 0;
    for (let i = 0; i < d; i++) {
      if (i !== p && i !== q) {
        const aip = A[i][p], aiq = A[i][q];
        A[i][p] = A[p][i] = c * aip - s * aiq;
        A[i][q] = A[q][i] = s * aip + c * aiq;
      }
      const vip = V[i][p], viq = V[i][q];
      V[i][p] = c * vip - s * viq;
      V[i][q] = s * vip + c * viq;
    }
  }

  const pairs = Array.from({ length: d }, (_, j) => ({
    eigVal: Math.max(0, A[j][j]),
    eigVec: V.map((row) => row[j]),
  })).sort((a, b) => b.eigVal - a.eigVal);

  const totalVar = pairs.reduce((s, p) => s + p.eigVal, 0) || 1;
  const varianceRatios = pairs.map((p) => p.eigVal / totalVar);
  const cumulative: number[] = [];
  varianceRatios.reduce((acc, v, i) => {
    cumulative[i] = acc + v;
    return cumulative[i];
  }, 0);

  const k = Math.max(1, Math.min(d, nComponents));
  const out = cloneDataTable(table);
  const nonFeatures = out.columns.filter((c) => c.role !== 'feature');
  const pcCols: ColumnDef[] = Array.from({ length: k }, (_, idx) => ({
    name: `PC${idx + 1}`,
    type: 'numeric',
    role: 'feature',
  }));
  out.columns = [...pcCols, ...nonFeatures];
  out.rows = out.rows.map((orig, i) => {
    const nr: DataRow = {};
    for (const c of nonFeatures) nr[c.name] = orig[c.name];
    for (let comp = 0; comp < k; comp++) {
      let val = 0;
      const vec = pairs[comp].eigVec;
      for (let j = 0; j < d; j++) val += Xc[i][j] * vec[j];
      nr[`PC${comp + 1}`] = Number(val.toFixed(4));
    }
    return nr;
  });

  return { transformed: out, varianceRatios, cumulative };
}

/** 9. DISTANCES & HIERARCHICAL CLUSTERING */
export function computeDistanceMatrix(table: DataTable, metric: 'euclidean' | 'manhattan' | 'cosine', normalize = true): DistanceMatrixData {
  // Limit to first 120 rows for crisp interactive dendrogram/matrix performance
  const subTable: DataTable = table.rows.length > 120 ? { ...table, rows: table.rows.slice(0, 120) } : table;
  const enc = buildFeatureEncoder(subTable);
  const X = subTable.rows.map((r) => enc.encodeRow(r, normalize));
  const n = X.length;
  const metaCol = subTable.columns.find((c) => c.role === 'meta' && c.type === 'text') || subTable.columns.find((c) => c.role === 'target');
  const labels = subTable.rows.map((r, i) => (metaCol ? `${r[metaCol.name]} #${i + 1}` : `Row ${i + 1}`));
  const matrix = Array.from({ length: n }, () => new Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let d = 0;
      if (metric === 'manhattan') {
        for (let k = 0; k < X[i].length; k++) d += Math.abs(X[i][k] - X[j][k]);
      } else if (metric === 'cosine') {
        let dot = 0, na = 0, nb = 0;
        for (let k = 0; k < X[i].length; k++) {
          dot += X[i][k] * X[j][k];
          na += X[i][k] * X[i][k];
          nb += X[j][k] * X[j][k];
        }
        d = 1 - dot / (Math.sqrt(na * nb) || 1);
      } else {
        for (let k = 0; k < X[i].length; k++) d += (X[i][k] - X[j][k]) ** 2;
        d = Math.sqrt(d);
      }
      matrix[i][j] = matrix[j][i] = Number(d.toFixed(4));
    }
  }
  return { labels, matrix, metric, data: subTable };
}

export interface DendrogramNode {
  id: number;
  height: number;
  leafIndices: number[];
  left?: DendrogramNode;
  right?: DendrogramNode;
  label?: string;
}

export function runHierarchicalClustering(dm: DistanceMatrixData, linkage: 'single' | 'average' | 'complete' | 'ward'): DendrogramNode | null {
  const n = dm.labels.length;
  if (n === 0) return null;
  const clusters: DendrogramNode[] = dm.labels.map((label, i) => ({
    id: i,
    height: 0,
    leafIndices: [i],
    label,
  }));
  let nextId = n;

  const clusterDist = (a: DendrogramNode, b: DendrogramNode) => {
    let min = Infinity, max = -Infinity, sum = 0, cnt = 0;
    for (const i of a.leafIndices) {
      for (const j of b.leafIndices) {
        const d = dm.matrix[i][j];
        if (d < min) min = d;
        if (d > max) max = d;
        sum += d;
        cnt++;
      }
    }
    if (linkage === 'single') return min;
    if (linkage === 'complete') return max;
    if (linkage === 'ward') {
      const avg = sum / Math.max(1, cnt);
      return avg * Math.sqrt((2 * a.leafIndices.length * b.leafIndices.length) / (a.leafIndices.length + b.leafIndices.length));
    }
    return sum / Math.max(1, cnt);
  };

  while (clusters.length > 1) {
    let bestI = 0, bestJ = 1, bestD = Infinity;
    for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        const d = clusterDist(clusters[i], clusters[j]);
        if (d < bestD) {
          bestD = d;
          bestI = i;
          bestJ = j;
        }
      }
    }
    const left = clusters[bestI];
    const right = clusters[bestJ];
    const merged: DendrogramNode = {
      id: nextId++,
      height: Math.max(bestD, left.height, right.height) + 1e-4,
      leafIndices: [...left.leafIndices, ...right.leafIndices],
      left,
      right,
    };
    clusters.splice(bestJ, 1);
    clusters.splice(bestI, 1, merged);
  }
  return clusters[0];
}
