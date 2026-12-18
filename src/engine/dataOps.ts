import { CellValue, ColumnDef, DataRow, DataTable } from '../types/orange';
import { cloneDataTable } from '../datasets';

export interface ColumnStats {
  name: string;
  type: ColumnDef['type'];
  role: ColumnDef['role'];
  count: number;
  missing: number;
  missingPct: number;
  mean?: number;
  std?: number;
  median?: number;
  min?: number;
  max?: number;
  q1?: number;
  q3?: number;
  mode?: string | number | null;
  dispersion?: number; // CV or entropy
  distinct?: number;
  histogram?: { label: string; count: number; min?: number; max?: number }[];
}

export function computeColumnStats(table: DataTable, col: ColumnDef): ColumnStats {
  const n = table.rows.length;
  let missing = 0;
  const nonNullVals: CellValue[] = [];
  for (const r of table.rows) {
    const v = r[col.name];
    if (v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v))) {
      missing++;
    } else {
      nonNullVals.push(v);
    }
  }
  const count = nonNullVals.length;
  const missingPct = n > 0 ? (missing / n) * 100 : 0;

  if (col.type === 'numeric') {
    const nums = nonNullVals.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
    if (nums.length === 0) {
      return { name: col.name, type: col.type, role: col.role, count: 0, missing, missingPct };
    }
    const min = nums[0];
    const max = nums[nums.length - 1];
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / nums.length;
    const variance = nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length;
    const std = Math.sqrt(variance);
    const quantile = (p: number) => {
      const pos = (nums.length - 1) * p;
      const base = Math.floor(pos);
      const rest = pos - base;
      return nums[base + 1] !== undefined ? nums[base] + rest * (nums[base + 1] - nums[base]) : nums[base];
    };
    const median = quantile(0.5);
    const q1 = quantile(0.25);
    const q3 = quantile(0.75);
    const dispersion = Math.abs(mean) > 1e-9 ? std / Math.abs(mean) : std;

    const numBins = 12;
    const span = max - min || 1;
    const step = span / numBins;
    const histogram = Array.from({ length: numBins }, (_, i) => ({
      label: (min + i * step).toFixed(1),
      min: min + i * step,
      max: min + (i + 1) * step,
      count: 0,
    }));
    for (const v of nums) {
      const bi = Math.min(numBins - 1, Math.floor((v - min) / step));
      histogram[bi].count++;
    }
    return {
      name: col.name,
      type: col.type,
      role: col.role,
      count: nums.length,
      missing,
      missingPct,
      mean,
      std,
      median,
      min,
      max,
      q1,
      q3,
      dispersion,
      histogram,
    };
  }

  // Categorical / text / datetime
  const freq = new Map<string, number>();
  for (const v of nonNullVals) {
    const s = String(v);
    freq.set(s, (freq.get(s) || 0) + 1);
  }
  const sorted = Array.from(freq.entries()).sort((a, b) => b[1] - a[1]);
  const mode = sorted.length > 0 ? sorted[0][0] : null;
  let entropy = 0;
  for (const [, c] of sorted) {
    const p = c / Math.max(1, count);
    if (p > 0) entropy -= p * Math.log2(p);
  }
  const histogram = sorted.slice(0, 12).map(([label, c]) => ({ label, count: c }));
  return {
    name: col.name,
    type: col.type,
    role: col.role,
    count,
    missing,
    missingPct,
    mode,
    dispersion: entropy,
    distinct: freq.size,
    histogram,
  };
}

export function getTableSummary(table: DataTable) {
  const active = table.columns.filter((c) => c.role !== 'skip');
  const features = active.filter((c) => c.role === 'feature');
  const targets = active.filter((c) => c.role === 'target');
  const metas = active.filter((c) => c.role === 'meta');
  let totalCells = table.rows.length * active.length;
  let missingCells = 0;
  for (const r of table.rows) {
    for (const c of active) {
      const v = r[c.name];
      if (v === null || v === undefined || v === '') missingCells++;
    }
  }
  return {
    instances: table.rows.length,
    features: features.length,
    targets: targets.length,
    targetName: targets[0]?.name || null,
    targetType: targets[0]?.type || null,
    metas: metas.length,
    missingCells,
    missingPct: totalCells > 0 ? (missingCells / totalCells) * 100 : 0,
  };
}

export function formatCountShort(n: number): string {
  if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

/** Deterministic PRNG */
export function seededRandom(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Impute widget execution (matches textbook p.72 & p.202) */
export type ImputeMethod =
  | 'none'
  | 'average'
  | 'distinct'
  | 'fixed'
  | 'model'
  | 'random'
  | 'remove';

export function applyImpute(
  table: DataTable,
  defaultMethod: ImputeMethod,
  fixedValue: number,
  perColumn: Record<string, ImputeMethod> = {}
): DataTable {
  const out = cloneDataTable(table);
  const activeCols = out.columns.filter((c) => c.role !== 'skip');

  // Precompute stats per column
  const colMeans = new Map<string, number>();
  const colModes = new Map<string, string>();
  const colNonNulls = new Map<string, CellValue[]>();

  for (const col of activeCols) {
    const vals: CellValue[] = [];
    for (const r of out.rows) {
      const v = r[col.name];
      if (v !== null && v !== undefined && v !== '') vals.push(v);
    }
    colNonNulls.set(col.name, vals);
    if (col.type === 'numeric') {
      const nums = vals.map(Number).filter(Number.isFinite);
      colMeans.set(col.name, nums.length > 0 ? nums.reduce((a, b) => a + b, 0) / nums.length : 0);
    } else {
      const counts = new Map<string, number>();
      for (const v of vals) counts.set(String(v), (counts.get(String(v)) || 0) + 1);
      let best = '';
      let bestC = -1;
      for (const [k, c] of counts) {
        if (c > bestC) {
          bestC = c;
          best = k;
        }
      }
      colModes.set(col.name, best);
    }
  }

  const rng = seededRandom(42);
  const keptRows: DataRow[] = [];

  for (const row of out.rows) {
    let dropRow = false;
    for (const col of activeCols) {
      const method = perColumn[col.name] || defaultMethod;
      const v = row[col.name];
      const isMissing = v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v));
      if (!isMissing) continue;

      if (method === 'remove') {
        dropRow = true;
        break;
      } else if (method === 'none') {
        continue;
      } else if (method === 'average' || method === 'model') {
        if (col.type === 'numeric') {
          row[col.name] = Number((colMeans.get(col.name) ?? 0).toFixed(4));
        } else {
          row[col.name] = colModes.get(col.name) ?? 'unknown';
        }
      } else if (method === 'distinct') {
        if (col.type === 'numeric') {
          row[col.name] = 0;
        } else {
          row[col.name] = 'unknown';
          if (col.values && !col.values.includes('unknown')) col.values.push('unknown');
        }
      } else if (method === 'fixed') {
        row[col.name] = col.type === 'numeric' ? fixedValue : String(fixedValue);
      } else if (method === 'random') {
        const pool = colNonNulls.get(col.name) || [];
        row[col.name] = pool.length > 0 ? pool[Math.floor(rng() * pool.length)] : null;
      }
    }
    if (!dropRow) keptRows.push(row);
  }

  out.rows = keptRows;
  return out;
}

/**
 * Sanitize column name into Python-identifier-like token (matches Orange3 Formula behavior, e.g. '태양광 발전량(kW)' -> '태양광_발전량_kW_')
 */
export function sanitizeFormulaName(name: string): string {
  return name.replace(/[^0-9a-zA-Z가-힣_]/g, '_');
}

/**
 * Safe evaluator for Orange3 Formula expressions (supports Python ternary `a if cond else b`, Korean names, comparisons, math funcs!)
 */
export function evaluateFormulaExpression(expr: string, row: DataRow, colNameMap: Map<string, string>): any {
  let jsExpr = expr.trim();
  if (!jsExpr) return null;

  // Convert Python ternary: `exprA if cond else exprB` -> `(cond) ? (exprA) : (exprB)`
  const ternaryMatch = jsExpr.match(/^(.+?)\s+if\s+(.+?)\s+else\s+(.+)$/i);
  if (ternaryMatch) {
    const [, truePart, condPart, falsePart] = ternaryMatch;
    jsExpr = `(${condPart}) ? (${truePart}) : (${falsePart})`;
  }

  // Convert Python boolean keywords
  jsExpr = jsExpr
    .replace(/\band\b/g, '&&')
    .replace(/\bor\b/g, '||')
    .replace(/\bnot\b/g, '!')
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/\bNone\b/g, 'null');

  // Replace longest column identifiers first with __row["realName"]
  const entries = Array.from(colNameMap.entries()).sort((a, b) => b[0].length - a[0].length);
  for (const [alias, realName] of entries) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match boundary carefully for both ASCII & Korean identifiers
    const regex = new RegExp(`(?<![0-9a-zA-Z가-힣_])${escaped}(?![0-9a-zA-Z가-힣_])`, 'g');
    jsExpr = jsExpr.replace(regex, `(__row[${JSON.stringify(realName)}])`);
  }

  try {
    const fn = new Function(
      '__row',
      'abs',
      'round',
      'sqrt',
      'log',
      'exp',
      'min',
      'max',
      'pow',
      'floor',
      'ceil',
      `"use strict"; return (${jsExpr});`
    );
    return fn(
      row,
      Math.abs,
      Math.round,
      Math.sqrt,
      Math.log,
      Math.exp,
      Math.min,
      Math.max,
      Math.pow,
      Math.floor,
      Math.ceil
    );
  } catch {
    return null;
  }
}

export interface FormulaVarDef {
  id: string;
  name: string;
  type: 'numeric' | 'categorical' | 'text';
  expression: string;
  values?: string; // e.g. "Y, N"
  isMeta?: boolean;
}

export function applyFormulas(table: DataTable, formulas: FormulaVarDef[]): DataTable {
  const out = cloneDataTable(table);
  if (formulas.length === 0) return out;

  const colMap = new Map<string, string>();
  for (const col of out.columns) {
    colMap.set(col.name, col.name);
    colMap.set(sanitizeFormulaName(col.name), col.name);
  }

  for (const f of formulas) {
    if (!f.name.trim() || !f.expression.trim()) continue;
    const customValues = f.values
      ? f.values
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const distinct = new Set<string>(customValues);

    for (const row of out.rows) {
      const val = evaluateFormulaExpression(f.expression, row, colMap);
      if (f.type === 'numeric') {
        const num = Number(val);
        row[f.name] = Number.isFinite(num) ? num : null;
      } else if (f.type === 'categorical') {
        if (val === null || val === undefined) {
          row[f.name] = null;
        } else if (customValues.length > 0 && typeof val === 'number' && Number.isInteger(val) && customValues[val] !== undefined) {
          row[f.name] = customValues[val];
          distinct.add(customValues[val]);
        } else if (customValues.length === 2 && typeof val === 'boolean') {
          const mapped = val ? customValues[0] : customValues[1];
          row[f.name] = mapped;
          distinct.add(mapped);
        } else {
          const s = String(val);
          row[f.name] = s;
          distinct.add(s);
        }
      } else {
        row[f.name] = val === null || val === undefined ? null : String(val);
      }
    }

    const existingIdx = out.columns.findIndex((c) => c.name === f.name);
    const colDef: ColumnDef = {
      name: f.name,
      type: f.type,
      role: f.isMeta ? 'meta' : 'feature',
      values: f.type === 'categorical' ? Array.from(distinct) : undefined,
    };
    if (existingIdx >= 0) out.columns[existingIdx] = colDef;
    else out.columns.push(colDef);

    colMap.set(f.name, f.name);
    colMap.set(sanitizeFormulaName(f.name), f.name);
  }

  return out;
}

/** Select Rows filter conditions (matches textbook p.73, p.196-197) */
export interface RowCondition {
  id: string;
  column: string;
  operator:
    | 'equals'
    | 'not_equals'
    | 'is_below'
    | 'is_at_most'
    | 'is_greater'
    | 'is_at_least'
    | 'is_between'
    | 'is_outside'
    | 'is'
    | 'is_not'
    | 'contains'
    | 'is_defined';
  value1: string;
  value2?: string;
}

export function applySelectRows(
  table: DataTable,
  conditions: RowCondition[],
  removeUnusedValues = false
): { matching: DataTable; unmatched: DataTable } {
  const matchingRows: DataRow[] = [];
  const unmatchedRows: DataRow[] = [];

  for (const row of table.rows) {
    let pass = true;
    for (const cond of conditions) {
      if (!cond.column) continue;
      const v = row[cond.column];
      const missing = v === null || v === undefined || v === '';
      if (cond.operator === 'is_defined') {
        if (missing) {
          pass = false;
          break;
        }
        continue;
      }
      if (missing) {
        pass = false;
        break;
      }
      const numV = Number(v);
      const n1 = Number(cond.value1);
      const n2 = Number(cond.value2);
      const strV = String(v);

      switch (cond.operator) {
        case 'is':
        case 'equals':
          if (typeof v === 'number' && Number.isFinite(n1)) {
            if (numV !== n1) pass = false;
          } else if (strV !== cond.value1) pass = false;
          break;
        case 'is_not':
        case 'not_equals':
          if (typeof v === 'number' && Number.isFinite(n1)) {
            if (numV === n1) pass = false;
          } else if (strV === cond.value1) pass = false;
          break;
        case 'is_below':
          if (!(numV < n1)) pass = false;
          break;
        case 'is_at_most':
          if (!(numV <= n1)) pass = false;
          break;
        case 'is_greater':
          if (!(numV > n1)) pass = false;
          break;
        case 'is_at_least':
          if (!(numV >= n1)) pass = false;
          break;
        case 'is_between':
          if (!(numV >= Math.min(n1, n2) && numV <= Math.max(n1, n2))) pass = false;
          break;
        case 'is_outside':
          if (numV >= Math.min(n1, n2) && numV <= Math.max(n1, n2)) pass = false;
          break;
        case 'contains':
          if (!strV.toLowerCase().includes(cond.value1.toLowerCase())) pass = false;
          break;
      }
      if (!pass) break;
    }
    if (pass) matchingRows.push({ ...row });
    else unmatchedRows.push({ ...row });
  }

  const buildTable = (rows: DataRow[], suffix: string): DataTable => {
    const cols = table.columns.map((c) => {
      if (removeUnusedValues && c.type === 'categorical') {
        const used = Array.from(new Set(rows.map((r) => r[c.name]).filter((x) => x !== null && x !== '').map(String))).sort();
        return { ...c, values: used };
      }
      return { ...c, values: c.values ? [...c.values] : undefined };
    });
    return { ...table, name: `${table.name}${suffix}`, columns: cols, rows };
  };

  return {
    matching: buildTable(matchingRows, ''),
    unmatched: buildTable(unmatchedRows, ' (unmatched)'),
  };
}

/** Merge Data (Left Join / Inner Join on common column, e.g. User_ID — textbook p.75, 192) */
export function applyMergeData(
  left: DataTable,
  right: DataTable | null,
  leftKey?: string,
  rightKey?: string,
  mergeType: 'left' | 'inner' = 'left'
): DataTable {
  if (!right) return cloneDataTable(left);

  // Auto-detect common key column if not specified
  let lKey = leftKey;
  let rKey = rightKey;
  if (!lKey || !rKey) {
    const rightNames = new Set(right.columns.map((c) => c.name));
    const common = left.columns.find((c) => rightNames.has(c.name));
    if (common) {
      lKey = common.name;
      rKey = common.name;
    }
  }

  const outCols: ColumnDef[] = left.columns.map((c) => ({ ...c, values: c.values ? [...c.values] : undefined }));
  const existingNames = new Set(outCols.map((c) => c.name));
  const extraCols = right.columns.filter((c) => c.name !== rKey && !existingNames.has(c.name));
  for (const ec of extraCols) {
    outCols.push({ ...ec, values: ec.values ? [...ec.values] : undefined });
  }

  if (lKey && rKey) {
    const index = new Map<string, DataRow>();
    for (const rr of right.rows) {
      const k = rr[rKey];
      if (k !== null && k !== undefined) index.set(String(k), rr);
    }
    const mergedRows: DataRow[] = [];
    for (const lr of left.rows) {
      const k = lr[lKey];
      const match = k !== null && k !== undefined ? index.get(String(k)) : undefined;
      if (!match && mergeType === 'inner') continue;
      const newRow: DataRow = { ...lr };
      for (const ec of extraCols) {
        newRow[ec.name] = match ? match[ec.name] : null;
      }
      mergedRows.push(newRow);
    }
    return {
      name: `${left.name} + ${right.name}`,
      columns: outCols,
      rows: mergedRows,
    };
  }

  // Fallback: merge by row index
  const mergedRows = left.rows.map((lr, idx) => {
    const rr = right.rows[idx];
    const newRow: DataRow = { ...lr };
    for (const ec of extraCols) {
      newRow[ec.name] = rr ? rr[ec.name] : null;
    }
    return newRow;
  });
  return { name: `${left.name} + ${right.name}`, columns: outCols, rows: mergedRows };
}

/** Discretize numeric columns (matches textbook p.75 & p.78: Natural binning, Equal frequency, Equal width, Custom) */
export type DiscretizeMethod = 'keep' | 'remove' | 'natural' | 'equal_freq' | 'equal_width' | 'custom';

export interface DiscretizeRule {
  method: DiscretizeMethod;
  bins: number;
  customCuts?: string; // e.g. "40, 60"
}

export function computeCutPoints(values: number[], rule: DiscretizeRule): number[] {
  if (values.length === 0) return [];
  const sorted = [...values].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const k = Math.max(2, Math.min(20, rule.bins || 3));

  if (rule.method === 'custom' && rule.customCuts) {
    return rule.customCuts
      .split(',')
      .map((s) => Number(s.trim()))
      .filter(Number.isFinite)
      .sort((a, b) => a - b);
  }
  if (rule.method === 'equal_width') {
    const step = (max - min) / k;
    return Array.from({ length: k - 1 }, (_, i) => Number((min + step * (i + 1)).toFixed(2)));
  }
  if (rule.method === 'equal_freq') {
    const cuts: number[] = [];
    for (let i = 1; i < k; i++) {
      const idx = Math.floor((sorted.length * i) / k);
      cuts.push(Number(sorted[idx].toFixed(2)));
    }
    return Array.from(new Set(cuts));
  }
  if (rule.method === 'natural') {
    // Nice human-friendly step rounding (e.g., Age 20..79 with 3 bins -> 40, 60!)
    const rawStep = (max - min) / k;
    const pow10 = Math.pow(10, Math.floor(Math.log10(Math.max(1e-9, rawStep))));
    const norm = rawStep / pow10;
    let niceNorm = 1;
    if (norm <= 1.2) niceNorm = 1;
    else if (norm <= 2.5) niceNorm = 2;
    else if (norm <= 3.5) niceNorm = 2.5;
    else if (norm <= 7) niceNorm = 5;
    else niceNorm = 10;
    const niceStep = niceNorm * pow10;
    const start = Math.ceil(min / niceStep) * niceStep;
    const cuts: number[] = [];
    for (let v = start; v < max; v += niceStep) {
      if (v > min + niceStep * 0.15 && v < max - niceStep * 0.15) {
        cuts.push(Number(v.toFixed(4)));
      }
    }
    if (cuts.length === 0) {
      return Array.from({ length: k - 1 }, (_, i) => Math.round(min + ((max - min) * (i + 1)) / k));
    }
    return cuts;
  }
  return [];
}

export function applyDiscretize(
  table: DataTable,
  defaultRule: DiscretizeRule,
  perColumn: Record<string, DiscretizeRule> = {}
): DataTable {
  const out = cloneDataTable(table);
  const newCols: ColumnDef[] = [];

  for (const col of out.columns) {
    if (col.type !== 'numeric' || col.role === 'skip') {
      newCols.push(col);
      continue;
    }
    const rule = perColumn[col.name] || defaultRule;
    if (rule.method === 'keep') {
      newCols.push(col);
      continue;
    }
    if (rule.method === 'remove') {
      continue;
    }
    const nums = out.rows.map((r) => r[col.name]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const cuts = computeCutPoints(nums, rule);
    if (cuts.length === 0) {
      newCols.push(col);
      continue;
    }
    const labels: string[] = [];
    labels.push(`< ${cuts[0]}`);
    for (let i = 0; i < cuts.length - 1; i++) {
      labels.push(`${cuts[i]} – ${cuts[i + 1]}`);
    }
    labels.push(`≥ ${cuts[cuts.length - 1]}`);

    for (const row of out.rows) {
      const v = row[col.name];
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        row[col.name] = null;
        continue;
      }
      let binIdx = cuts.length;
      for (let i = 0; i < cuts.length; i++) {
        if (v < cuts[i]) {
          binIdx = i;
          break;
        }
      }
      row[col.name] = labels[binIdx];
    }

    newCols.push({
      ...col,
      type: 'categorical',
      values: labels,
    });
  }

  out.columns = newCols;
  return out;
}

/** Data Sampler (Fixed proportion, Fixed size, Cross-validation, Bootstrap — textbook p.192, 194, 202) */
export function applyDataSampler(
  table: DataTable,
  settings: {
    mode: 'proportion' | 'size' | 'cv' | 'bootstrap';
    proportion: number; // 1..99
    sampleSize: number;
    withReplacement: boolean;
    cvFolds: number;
    cvUnusedFold: number;
    deterministic: boolean;
    stratify: boolean;
    seed?: number;
  }
): { sample: DataTable; remaining: DataTable } {
  const n = table.rows.length;
  const rng = seededRandom(settings.deterministic ? (settings.seed ?? 42) : Math.floor(Math.random() * 1e9));
  const indices = Array.from({ length: n }, (_, i) => i);

  // Shuffle helper
  const shuffle = (arr: number[]) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  let sampleIdx: number[] = [];
  let remIdx: number[] = [];

  if (settings.mode === 'bootstrap') {
    const used = new Set<number>();
    for (let i = 0; i < n; i++) {
      const pick = Math.floor(rng() * n);
      sampleIdx.push(pick);
      used.add(pick);
    }
    remIdx = indices.filter((i) => !used.has(i));
  } else if (settings.mode === 'cv') {
    const folds = Math.max(2, settings.cvFolds || 10);
    const unused = Math.max(0, Math.min(folds - 1, (settings.cvUnusedFold || 1) - 1));
    const shuffled = shuffle(indices);
    shuffled.forEach((rowIdx, pos) => {
      if (pos % folds === unused) remIdx.push(rowIdx);
      else sampleIdx.push(rowIdx);
    });
  } else {
    const targetCount =
      settings.mode === 'proportion'
        ? Math.max(1, Math.min(n, Math.round((n * (settings.proportion ?? 80)) / 100)))
        : Math.max(1, Math.min(n, settings.sampleSize ?? 100));

    if (settings.mode === 'size' && settings.withReplacement) {
      const used = new Set<number>();
      for (let i = 0; i < targetCount; i++) {
        const pick = Math.floor(rng() * n);
        sampleIdx.push(pick);
        used.add(pick);
      }
      remIdx = indices.filter((i) => !used.has(i));
    } else {
      const targetCol = table.columns.find((c) => c.role === 'target' && c.type === 'categorical');
      if (settings.stratify && targetCol) {
        const groups = new Map<string, number[]>();
        for (const i of indices) {
          const g = String(table.rows[i][targetCol.name] ?? '');
          if (!groups.has(g)) groups.set(g, []);
          groups.get(g)!.push(i);
        }
        const ratio = targetCount / Math.max(1, n);
        for (const [, grp] of groups) {
          const sh = shuffle(grp);
          const take = Math.max(1, Math.min(sh.length, Math.round(sh.length * ratio)));
          sampleIdx.push(...sh.slice(0, take));
          remIdx.push(...sh.slice(take));
        }
      } else {
        const sh = shuffle(indices);
        sampleIdx = sh.slice(0, targetCount);
        remIdx = sh.slice(targetCount);
      }
    }
  }

  sampleIdx.sort((a, b) => a - b);
  remIdx.sort((a, b) => a - b);

  return {
    sample: {
      ...table,
      columns: table.columns.map((c) => ({ ...c, values: c.values ? [...c.values] : undefined })),
      rows: sampleIdx.map((i) => ({ ...table.rows[i] })),
    },
    remaining: {
      ...table,
      columns: table.columns.map((c) => ({ ...c, values: c.values ? [...c.values] : undefined })),
      rows: remIdx.map((i) => ({ ...table.rows[i] })),
    },
  };
}

/** Preprocess (Standardize, Normalize [0,1], Impute) */
export function applyPreprocess(
  table: DataTable,
  options: { normalize: 'none' | 'standardize' | 'minmax'; impute: boolean }
): DataTable {
  let out = options.impute ? applyImpute(table, 'average', 0) : cloneDataTable(table);
  if (options.normalize === 'none') return out;

  for (const col of out.columns) {
    if (col.type !== 'numeric' || col.role !== 'feature') continue;
    const nums = out.rows.map((r) => r[col.name]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    if (nums.length === 0) continue;
    if (options.normalize === 'standardize') {
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      const std = Math.sqrt(nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length) || 1;
      for (const r of out.rows) {
        const v = r[col.name];
        if (typeof v === 'number' && Number.isFinite(v)) r[col.name] = Number(((v - mean) / std).toFixed(5));
      }
    } else if (options.normalize === 'minmax') {
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      const span = max - min || 1;
      for (const r of out.rows) {
        const v = r[col.name];
        if (typeof v === 'number' && Number.isFinite(v)) r[col.name] = Number(((v - min) / span).toFixed(5));
      }
    }
  }
  return out;
}

/** Rank features by correlation / Information Gain */
export function computeFeatureRanks(table: DataTable): { feature: string; score: number; metric: string }[] {
  const target = table.columns.find((c) => c.role === 'target');
  const features = table.columns.filter((c) => c.role === 'feature');
  if (!target) return features.map((f) => ({ feature: f.name, score: 0, metric: 'N/A' }));

  const results: { feature: string; score: number; metric: string }[] = [];

  if (target.type === 'numeric') {
    const yVals = table.rows.map((r) => Number(r[target.name]));
    for (const f of features) {
      if (f.type !== 'numeric') {
        results.push({ feature: f.name, score: 0, metric: '|Pearson r|' });
        continue;
      }
      const pairs: [number, number][] = [];
      for (let i = 0; i < table.rows.length; i++) {
        const x = Number(table.rows[i][f.name]);
        const y = yVals[i];
        if (Number.isFinite(x) && Number.isFinite(y)) pairs.push([x, y]);
      }
      if (pairs.length < 2) {
        results.push({ feature: f.name, score: 0, metric: '|Pearson r|' });
        continue;
      }
      const mx = pairs.reduce((a, p) => a + p[0], 0) / pairs.length;
      const my = pairs.reduce((a, p) => a + p[1], 0) / pairs.length;
      let num = 0,
        dx = 0,
        dy = 0;
      for (const [x, y] of pairs) {
        num += (x - mx) * (y - my);
        dx += (x - mx) ** 2;
        dy += (y - my) ** 2;
      }
      const r = dx > 0 && dy > 0 ? Math.abs(num / Math.sqrt(dx * dy)) : 0;
      results.push({ feature: f.name, score: r, metric: '|Pearson r|' });
    }
  } else {
    // Information gain for categorical target
    const entropy = (labels: string[]) => {
      const counts = new Map<string, number>();
      for (const l of labels) counts.set(l, (counts.get(l) || 0) + 1);
      let h = 0;
      for (const c of counts.values()) {
        const p = c / labels.length;
        if (p > 0) h -= p * Math.log2(p);
      }
      return h;
    };
    const validRows = table.rows.filter((r) => r[target.name] !== null && r[target.name] !== '');
    const allY = validRows.map((r) => String(r[target.name]));
    const baseH = entropy(allY);

    for (const f of features) {
      const buckets = new Map<string, string[]>();
      if (f.type === 'numeric') {
        const vals = validRows.map((r) => Number(r[f.name])).filter(Number.isFinite);
        const min = Math.min(...vals);
        const max = Math.max(...vals);
        const span = max - min || 1;
        for (const r of validRows) {
          const x = Number(r[f.name]);
          if (!Number.isFinite(x)) continue;
          const b = String(Math.min(4, Math.floor(((x - min) / span) * 5)));
          if (!buckets.has(b)) buckets.set(b, []);
          buckets.get(b)!.push(String(r[target.name]));
        }
      } else {
        for (const r of validRows) {
          const b = String(r[f.name] ?? '?');
          if (!buckets.has(b)) buckets.set(b, []);
          buckets.get(b)!.push(String(r[target.name]));
        }
      }
      let condH = 0;
      for (const grp of buckets.values()) {
        condH += (grp.length / Math.max(1, validRows.length)) * entropy(grp);
      }
      results.push({ feature: f.name, score: Math.max(0, baseH - condH), metric: 'Info. Gain' });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
