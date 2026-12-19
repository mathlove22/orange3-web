import { Edge, Node } from '@xyflow/react';
import {
  DataTable,
  DistanceMatrixData,
  EvaluationResults,
  LearnerObject,
  NodeRuntimeOutput,
  OrangeEdgeData,
  OrangeNodeData,
  TrainedModel,
} from '../types/orange';
import { cloneDataTable, loadBuiltinDataset, loadBuiltinDatasetAsync } from '../datasets';
import {
  applyDataSampler,
  applyDiscretize,
  applyFormulas,
  applyImpute,
  applyMergeData,
  applyPreprocess,
  applySelectRows,
  computeFeatureRanks,
  formatCountShort,
} from './dataOps';
import {
  computeDistanceMatrix,
  createKNNLearner,
  createLinearRegressionLearner,
  createLogisticRegressionLearner,
  createNaiveBayesLearner,
  createRandomForestLearner,
  createTreeLearner,
  evaluateLearnersCV,
  evaluateModelsOnData,
  runHierarchicalClustering,
  runKMeans,
  runPCA,
} from './ml';
import { computeBagOfWords, computeWordFrequencies, preprocessCorpus } from './textOps';
import { embedImageTable } from './imageOps';

function applyColumnOverrides(table: DataTable, overrides: Record<string, { type?: any; role?: any }>): DataTable {
  if (!overrides || Object.keys(overrides).length === 0) return table;
  const out = cloneDataTable(table);
  out.columns = out.columns.map((col) => {
    const ov = overrides[col.name];
    if (!ov) return col;
    const newType = ov.type || col.type;
    const newRole = ov.role || col.role;
    let values = col.values;
    if (newType === 'categorical' && !values) {
      values = Array.from(new Set(out.rows.map((r) => r[col.name]).filter((v) => v !== null && v !== '').map(String))).sort();
    }
    return { ...col, type: newType, role: newRole, values };
  });
  return out;
}

function getSelectedRowsTable(table: DataTable, indices: number[]): DataTable | null {
  if (!indices || indices.length === 0) return null;
  const valid = indices.filter((i) => i >= 0 && i < table.rows.length);
  if (valid.length === 0) return null;
  return {
    ...table,
    columns: table.columns.map((c) => ({ ...c, values: c.values ? [...c.values] : undefined })),
    rows: valid.map((i) => ({ ...table.rows[i] })),
  };
}

/** Topological sort of DAG nodes */
function topoSort(nodes: Node<OrangeNodeData>[], edges: Edge<OrangeEdgeData>[]): string[] {
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  for (const n of nodes) {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  }
  for (const e of edges) {
    if (!inDegree.has(e.source) || !inDegree.has(e.target)) continue;
    adj.get(e.source)!.push(e.target);
    inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
  }
  const queue: string[] = [];
  for (const [id, deg] of inDegree) if (deg === 0) queue.push(id);
  const order: string[] = [];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    order.push(cur);
    for (const nxt of adj.get(cur) || []) {
      const nd = (inDegree.get(nxt) || 1) - 1;
      inDegree.set(nxt, nd);
      if (nd === 0) queue.push(nxt);
    }
  }
  // Include any remaining nodes (in case of cycle)
  for (const n of nodes) if (!order.includes(n.id)) order.push(n.id);
  return order;
}

/** Collect inputs delivered to a target node by targetChannel */
function collectInputs(
  nodeId: string,
  edges: Edge<OrangeEdgeData>[],
  results: Record<string, NodeRuntimeOutput>
): Record<string, any[]> {
  const map: Record<string, any[]> = {};
  for (const edge of edges) {
    if (edge.target !== nodeId) continue;
    const srcOut = results[edge.source]?.outputs;
    if (!srcOut) continue;
    const links = edge.data?.links || [];
    for (const lnk of links) {
      const val = srcOut[lnk.sourceChannel];
      if (val !== undefined && val !== null) {
        if (!map[lnk.targetChannel]) map[lnk.targetChannel] = [];
        map[lnk.targetChannel].push(val);
      }
    }
  }
  return map;
}

export async function executeWorkflowGraph(
  nodes: Node<OrangeNodeData>[],
  edges: Edge<OrangeEdgeData>[]
): Promise<Record<string, NodeRuntimeOutput>> {
  const order = topoSort(nodes, edges);
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const results: Record<string, NodeRuntimeOutput> = {};

  for (const nodeId of order) {
    const node = nodeMap.get(nodeId);
    if (!node) continue;
    const type = node.data.widgetType;
    const s = node.data.settings || {};
    const inputs = collectInputs(nodeId, edges, results);
    const firstData: DataTable | undefined = inputs['Data']?.[0] || inputs['Corpus']?.[0] || inputs['Images']?.[0] || inputs['Primary Data']?.[0];

    try {
      const out: NodeRuntimeOutput = { outputs: {} };

      switch (type) {
        case 'file':
        case 'csv-import': {
          let tbl: DataTable | null = s.customTable
            ? cloneDataTable(s.customTable)
            : s.datasetId
            ? await loadBuiltinDatasetAsync(s.datasetId)
            : null;
          if (tbl) {
            tbl = applyColumnOverrides(tbl, s.columnOverrides);
            out.outputs['Data'] = tbl;
            out.outputSummary = formatCountShort(tbl.rows.length);
            // Textbook p.196: show warning if any categorical column has > 100 values
            const highCard = tbl.columns.find((c) => c.type === 'categorical' && (c.values?.length || 0) > 100);
            if (highCard) {
              out.warning = `Categorical variable '${highCard.name}' has >100 values, which may affect performance.`;
            }
          }
          break;
        }

        case 'datasets': {
          const tbl = await loadBuiltinDatasetAsync(s.datasetId || 'iris');
          out.outputs['Data'] = tbl;
          out.outputSummary = formatCountShort(tbl.rows.length);
          break;
        }

        case 'paint-data': {
          const pts: { x: number; y: number; c: string }[] = s.points || [];
          const classes = Array.from(new Set(pts.map((p) => p.c))).sort();
          const tbl: DataTable = {
            name: 'Painted Data',
            columns: [
              { name: 'x', type: 'numeric', role: 'feature' },
              { name: 'y', type: 'numeric', role: 'feature' },
              { name: 'Class', type: 'categorical', role: 'target', values: classes.length ? classes : ['C1', 'C2'] },
            ],
            rows: pts.map((p) => ({ x: Number(p.x.toFixed(2)), y: Number(p.y.toFixed(2)), Class: p.c })),
          };
          out.outputs['Data'] = tbl;
          out.outputSummary = formatCountShort(tbl.rows.length);
          break;
        }

        case 'data-table': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            out.outputs['Data'] = firstData;
            const sel = getSelectedRowsTable(firstData, s.selectedRowIndices || []);
            if (sel) out.outputs['Selected Data'] = sel;
            out.outputSummary = sel ? formatCountShort(sel.rows.length) : formatCountShort(firstData.rows.length);
          }
          break;
        }

        case 'feature-statistics': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const selectedCols: string[] = s.selectedColumns || [];
            if (selectedCols.length > 0) {
              const reduced = cloneDataTable(firstData);
              reduced.columns = reduced.columns.filter((c) => selectedCols.includes(c.name) || c.role === 'target');
              out.outputs['Reduced Data'] = reduced;
            } else {
              out.outputs['Reduced Data'] = firstData;
            }
            out.outputSummary = formatCountShort(firstData.rows.length);
          }
          break;
        }

        case 'data-info':
        case 'save-data': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
          }
          break;
        }

        case 'rank': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const ranks = computeFeatureRanks(firstData);
            const topN = Math.max(1, s.selectTopN ?? 5);
            const keep = new Set(ranks.slice(0, topN).map((r) => r.feature));
            const reduced = cloneDataTable(firstData);
            reduced.columns = reduced.columns.filter((c) => c.role !== 'feature' || keep.has(c.name));
            out.outputs['Reduced Data'] = reduced;
            out.outputs['_ranks'] = ranks;
            out.outputSummary = formatCountShort(reduced.rows.length);
          }
          break;
        }

        case 'data-sampler': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const { sample, remaining } = applyDataSampler(firstData, {
              mode: s.mode || 'proportion',
              proportion: s.proportion ?? 80,
              sampleSize: s.sampleSize ?? 100,
              withReplacement: !!s.withReplacement,
              cvFolds: s.cvFolds ?? 10,
              cvUnusedFold: s.cvUnusedFold ?? 1,
              deterministic: s.deterministic !== false,
              stratify: !!s.stratify,
              seed: s.seed ?? 42,
            });
            out.outputs['Data Sample'] = sample;
            out.outputs['Remaining Data'] = remaining;
            out.outputSummary = `${formatCountShort(sample.rows.length)} | ${formatCountShort(remaining.rows.length)}`;
          }
          break;
        }

        case 'select-columns': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const roleMap: Record<string, any> = s.roleMap || {};
            const next = cloneDataTable(firstData);
            next.columns = next.columns.map((c) => ({
              ...c,
              role: roleMap[c.name] || c.role,
            }));
            out.outputs['Data'] = next;
            const activeF = next.columns.filter((c) => c.role === 'feature').length;
            out.outputSummary = `${formatCountShort(next.rows.length)} | ${activeF}`;
          }
          break;
        }

        case 'select-rows': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const { matching, unmatched } = applySelectRows(firstData, s.conditions || [], !!s.removeUnusedValues);
            out.outputs['Matching Data'] = matching;
            out.outputs['Unmatched Data'] = unmatched;
            out.outputs['Data'] = matching;
            out.outputSummary = `${formatCountShort(matching.rows.length)} | ${formatCountShort(unmatched.rows.length)}`;
          }
          break;
        }

        case 'merge-data': {
          const left = inputs['Data']?.[0] as DataTable | undefined;
          const right = inputs['Extra Data']?.[0] as DataTable | undefined;
          if (left) {
            out.inputSummary = right
              ? `${formatCountShort(left.rows.length)} + ${formatCountShort(right.rows.length)}`
              : formatCountShort(left.rows.length);
            const merged = applyMergeData(left, right || null, s.leftKey || undefined, s.rightKey || undefined, s.mergeType || 'left');
            out.outputs['Data'] = merged;
            out.outputSummary = formatCountShort(merged.rows.length);
          }
          break;
        }

        case 'impute': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const res = applyImpute(firstData, s.defaultMethod || 'average', Number(s.fixedValue ?? 0), s.perColumn || {});
            out.outputs['Data'] = res;
            out.outputSummary = formatCountShort(res.rows.length);
          }
          break;
        }

        case 'formula': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const res = applyFormulas(firstData, s.formulas || []);
            out.outputs['Data'] = res;
            out.outputSummary = formatCountShort(res.rows.length);
          }
          break;
        }

        case 'discretize': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const res = applyDiscretize(
              firstData,
              s.defaultRule || { method: 'keep', bins: 3 },
              s.perColumn || {}
            );
            out.outputs['Data'] = res;
            out.outputSummary = formatCountShort(res.rows.length);
          }
          break;
        }

        case 'preprocess': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const res = applyPreprocess(firstData, {
              normalize: s.normalize || 'minmax',
              impute: s.impute !== false,
            });
            out.outputs['Data'] = res;
            out.outputSummary = formatCountShort(res.rows.length);
          }
          break;
        }

        case 'concatenate': {
          const primary = inputs['Primary Data']?.[0] as DataTable | undefined;
          const extras = (inputs['Additional Data'] || []) as DataTable[];
          if (primary) {
            const combined = cloneDataTable(primary);
            for (const ex of extras) {
              for (const r of ex.rows) combined.rows.push({ ...r });
            }
            out.inputSummary = formatCountShort(primary.rows.length);
            out.outputs['Data'] = combined;
            out.outputSummary = formatCountShort(combined.rows.length);
          }
          break;
        }

        case 'scatter-plot':
        case 'box-plot':
        case 'distributions':
        case 'bar-plot':
        case 'geo-map': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            out.outputs['Data'] = firstData;
            const sel = getSelectedRowsTable(firstData, s.selectedRowIndices || []);
            if (sel) {
              out.outputs['Selected Data'] = sel;
              out.outputSummary = formatCountShort(sel.rows.length);
            } else {
              out.outputSummary = '0';
            }
          }
          break;
        }

        case 'tree-viewer': {
          const model = inputs['Tree']?.[0] as TrainedModel | undefined;
          if (model && model.treeRoot && model.trainingData) {
            out.inputSummary = '1 tree';
            const selId = s.selectedNodeId;
            if (selId !== null && selId !== undefined) {
              const findNode = (n: any): any => {
                if (!n) return null;
                if (n.id === selId) return n;
                return findNode(n.left) || findNode(n.right);
              };
              const found = findNode(model.treeRoot);
              if (found) {
                const sel = getSelectedRowsTable(model.trainingData, found.rowIndices);
                if (sel) {
                  out.outputs['Selected Data'] = sel;
                  out.outputSummary = formatCountShort(sel.rows.length);
                }
              }
            }
          }
          break;
        }

        // MODELS
        case 'linear-regression':
        case 'logistic-regression':
        case 'knn':
        case 'tree':
        case 'random-forest':
        case 'naive-bayes': {
          let learner: LearnerObject;
          if (type === 'linear-regression') learner = createLinearRegressionLearner(s);
          else if (type === 'logistic-regression') learner = createLogisticRegressionLearner(s);
          else if (type === 'knn') learner = createKNNLearner(s);
          else if (type === 'tree') learner = createTreeLearner(s);
          else if (type === 'random-forest') learner = createRandomForestLearner(s);
          else learner = createNaiveBayesLearner(s);

          out.outputs['Learner'] = learner;
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const model = learner.train(firstData);
            out.outputs['Model'] = model;
            out.outputSummary = '1 model';
            if (model.coefficients) {
              out.outputs['Coefficients'] = {
                name: 'Coefficients',
                columns: [
                  { name: 'name', type: 'text', role: 'meta' },
                  { name: 'coef', type: 'numeric', role: 'feature' },
                ],
                rows: [
                  { name: 'intercept', coef: Number((model.intercept ?? 0).toFixed(5)) },
                  ...model.coefficients.map((c) => ({ name: c.feature, coef: Number(c.weight.toFixed(5)) })),
                ],
              };
            }
          }
          break;
        }

        // EVALUATE
        case 'predictions': {
          const testData = inputs['Data']?.[0] as DataTable | undefined;
          const models = (inputs['Predictors'] || []) as TrainedModel[];
          if (testData) {
            out.inputSummary = `${formatCountShort(testData.rows.length)} | ${models.length}`;
          }
          if (testData && models.length > 0) {
            const evalRes = evaluateModelsOnData(testData, models);
            if (evalRes.missingTargetWarning) out.warning = evalRes.missingTargetWarning;
            out.outputs['Evaluation Results'] = evalRes;

            // Build Predictions augmented DataTable
            const predTable = cloneDataTable(testData);
            for (const mr of evalRes.results) {
              const colName = mr.modelName;
              predTable.columns = predTable.columns.filter((c) => c.name !== colName);
              predTable.columns.unshift({
                name: colName,
                type: mr.taskType === 'regression' ? 'numeric' : 'categorical',
                role: 'meta',
                values: mr.confusionMatrix?.classes,
              });
              predTable.rows.forEach((row, i) => {
                row[colName] = mr.predictions[i];
              });
            }
            out.outputs['Predictions'] = predTable;
            out.outputSummary = formatCountShort(predTable.rows.length);
          }
          break;
        }

        case 'confusion-matrix': {
          const evalRes = inputs['Evaluation Results']?.[0] as EvaluationResults | undefined;
          if (evalRes && evalRes.results.length > 0) {
            const learnerIdx = Math.min(s.selectedLearnerIdx ?? 0, evalRes.results.length - 1);
            const mr = evalRes.results[learnerIdx];
            out.inputSummary = formatCountShort(evalRes.data.rows.length);
            const selectedCells: string[] = s.selectedCells || [];
            if (mr.confusionMatrix && selectedCells.length > 0) {
              const rowIdxSet = new Set<number>();
              for (const key of selectedCells) {
                const [aStr, pStr] = key.split(':');
                const a = Number(aStr);
                const p = Number(pStr);
                const list = mr.confusionMatrix.cellRowIndices[a]?.[p] || [];
                list.forEach((ri) => rowIdxSet.add(ri));
              }
              const sel = getSelectedRowsTable(evalRes.data, Array.from(rowIdxSet).sort((a, b) => a - b));
              if (sel) {
                out.outputs['Selected Data'] = sel;
                out.outputSummary = formatCountShort(sel.rows.length);
              }
            }
          }
          break;
        }

        case 'test-and-score': {
          const trainData = inputs['Data']?.[0] as DataTable | undefined;
          const testData = inputs['Test Data']?.[0] as DataTable | undefined;
          const learners = (inputs['Learner'] || []) as LearnerObject[];
          if (trainData) out.inputSummary = `${formatCountShort(trainData.rows.length)} | ${learners.length}`;
          if (trainData && learners.length > 0) {
            const evalRes = evaluateLearnersCV(trainData, learners, s.method || 'cv', s.folds ?? 5, testData);
            out.outputs['Evaluation Results'] = evalRes;
            out.outputSummary = `${learners.length} learners`;
          }
          break;
        }

        case 'roc-analysis': {
          const evalRes = inputs['Evaluation Results']?.[0] as EvaluationResults | undefined;
          if (evalRes) out.inputSummary = `${evalRes.results.length} models`;
          break;
        }

        // UNSUPERVISED
        case 'k-means': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const km = runKMeans(firstData, {
              mode: s.mode || 'fixed',
              k: s.k ?? 3,
              kFrom: s.kFrom ?? 2,
              kTo: s.kTo ?? 8,
              normalize: s.normalize !== false,
              init: s.init || 'kmeans++',
              reRuns: s.reRuns ?? 10,
              maxIter: s.maxIter ?? 300,
            });
            out.outputs['Data'] = km.annotated;
            out.outputs['Centroids'] = km.centroids;
            out.outputs['_kmeans'] = km;
            out.outputSummary = `${formatCountShort(km.annotated.rows.length)} | ${km.chosenK}`;
          }
          break;
        }

        case 'pca': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const res = runPCA(firstData, s.nComponents ?? 2, s.normalize !== false);
            out.outputs['Transformed Data'] = res.transformed;
            out.outputs['_pca'] = res;
            out.outputSummary = `${formatCountShort(res.transformed.rows.length)} | ${s.nComponents ?? 2}`;
          }
          break;
        }

        case 'distances': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const dm = computeDistanceMatrix(firstData, s.metric || 'euclidean', s.normalize !== false);
            out.outputs['Distances'] = dm;
            out.outputSummary = `${dm.labels.length}×${dm.labels.length}`;
          }
          break;
        }

        case 'hierarchical-clustering': {
          const dm = inputs['Distances']?.[0] as DistanceMatrixData | undefined;
          if (dm) {
            out.inputSummary = `${dm.labels.length}×${dm.labels.length}`;
            const root = runHierarchicalClustering(dm, s.linkage || 'ward');
            out.outputs['_dendrogram'] = root;
            if (root) {
              const cutHeight = root.height * (s.cutRatio ?? 0.5);
              // Collect subtrees below cutHeight
              const clusters: number[][] = [];
              const walk = (nd: typeof root) => {
                if (nd.height <= cutHeight || (!nd.left && !nd.right)) {
                  clusters.push(nd.leafIndices);
                } else {
                  if (nd.left) walk(nd.left);
                  if (nd.right) walk(nd.right);
                }
              };
              walk(root);
              const annotated = cloneDataTable(dm.data);
              const cNames = clusters.map((_, i) => `C${i + 1}`);
              annotated.columns = annotated.columns.filter((c) => c.name !== 'Cluster');
              annotated.columns.push({ name: 'Cluster', type: 'categorical', role: 'meta', values: cNames });
              clusters.forEach((idxs, ci) => {
                idxs.forEach((ri) => {
                  if (annotated.rows[ri]) annotated.rows[ri]['Cluster'] = cNames[ci];
                });
              });
              out.outputs['Selected Data'] = annotated;
              out.outputSummary = `${clusters.length} clusters`;
            }
          }
          break;
        }

        // IMAGE ANALYTICS
        case 'import-images': {
          const tbl: DataTable | null = s.customTable
            ? cloneDataTable(s.customTable)
            : s.useSampleGalaxies !== false
            ? loadBuiltinDataset('galaxy-images')
            : null;
          if (tbl) {
            out.outputs['Data'] = tbl;
            out.outputSummary = formatCountShort(tbl.rows.length);
          }
          break;
        }

        case 'image-viewer': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const sel = getSelectedRowsTable(firstData, s.selectedRowIndices || []);
            if (sel) {
              out.outputs['Selected Data'] = sel;
              out.outputSummary = formatCountShort(sel.rows.length);
            } else {
              out.outputs['Selected Data'] = firstData;
              out.outputSummary = formatCountShort(firstData.rows.length);
            }
          }
          break;
        }

        case 'image-embedding': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const embedded = await embedImageTable(firstData, s.imageCol || undefined);
            out.outputs['Embeddings'] = embedded;
            out.outputSummary = formatCountShort(embedded.rows.length);
          }
          break;
        }

        // TEXT MINING
        case 'corpus': {
          let tbl: DataTable | null = s.customTable
            ? cloneDataTable(s.customTable)
            : await loadBuiltinDatasetAsync(s.datasetId || 'grimm-tales-selected');
          if (tbl) {
            tbl.isCorpus = true;
            tbl.language = s.language || tbl.language || 'Korean';
            if (s.titleCol !== undefined && tbl.columns.some((c) => c.name === s.titleCol)) {
              tbl.titleColumn = s.titleCol;
            }
            if (s.usedTextCols && s.usedTextCols.length > 0 && s.usedTextCols.some((tc: string) => tbl!.columns.some((c) => c.name === tc))) {
              tbl.textColumns = s.usedTextCols;
            }
            out.outputs['Corpus'] = tbl;
            out.outputSummary = formatCountShort(tbl.rows.length);
          }
          break;
        }

        case 'corpus-viewer': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const pattern = (s.regexpFilter || '').trim();
            if (pattern) {
              try {
                const rx = new RegExp(pattern, 'i');
                const textCols = firstData.textColumns || firstData.columns.filter((c) => c.type === 'text').map((c) => c.name);
                const filtered = cloneDataTable(firstData);
                filtered.rows = firstData.rows.filter((r) => textCols.some((c) => rx.test(String(r[c] ?? ''))));
                out.outputs['Corpus'] = filtered;
                out.outputSummary = formatCountShort(filtered.rows.length);
              } catch {
                out.outputs['Corpus'] = firstData;
                out.outputSummary = formatCountShort(firstData.rows.length);
              }
            } else {
              out.outputs['Corpus'] = firstData;
              out.outputSummary = formatCountShort(firstData.rows.length);
            }
          }
          break;
        }

        case 'preprocess-text': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const processed = preprocessCorpus(firstData, {
              lowercase: s.lowercase !== false,
              removeAccents: !!s.removeAccents,
              parseHtml: !!s.parseHtml,
              removeUrls: s.removeUrls !== false,
              removeNumbers: s.removeNumbers !== false,
              stripKoParticles: !!s.stripKoParticles,
              normalization: s.normalization || (s.stripKoParticles ? 'korean' : 'none'),
              tokenizer: s.tokenizer || 'word',
              regexpPattern: s.regexpPattern || '[가-힣a-zA-Z]+',
              removeStopwords: s.removeStopwords !== false,
              language: s.language || 'Korean',
              customStopwords: s.customStopwords || '',
              uploadedStopwords: s.uploadedStopwords || [],
              filterRegexp: s.filterRegexp || '',
              minWordLength: s.minWordLength ?? 1,
              minDocFreq: s.minDocFreq ?? 1,
              maxDocFreqPct: s.maxDocFreqPct ?? 100,
              ngramMin: s.ngramMin ?? 1,
              ngramMax: s.ngramMax ?? 1,
              maxTokens: s.maxTokens ?? 200,
            });
            out.outputs['Corpus'] = processed;
            out.outputs['_textStats'] = (processed as any)._textStats;
            out.outputSummary = formatCountShort(processed.rows.length);
          }
          break;
        }

        case 'bag-of-words': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const bow = computeBagOfWords(firstData, {
              tfType: s.tfType || 'count',
              dfType: s.dfType || 'smooth',
              regType: s.regType || 'l2',
              maxFeatures: s.maxFeatures ?? 120,
            });
            out.outputs['Corpus'] = bow.table;
            out.outputs['_bowTerms'] = bow.terms;
            out.outputSummary = `${formatCountShort(bow.table.rows.length)} | ${bow.terms.length} terms`;
          }
          break;
        }

        case 'word-cloud': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const freqs = computeWordFrequencies(firstData);
            out.outputs['_wordFreqs'] = freqs;
            if (s.selectedWord) {
              const found = freqs.find((f) => f.word === s.selectedWord);
              if (found) {
                const sel = getSelectedRowsTable(firstData, found.docIndices);
                if (sel) {
                  out.outputs['Selected Data'] = sel;
                  out.outputSummary = formatCountShort(sel.rows.length);
                }
              }
            }
          }
          break;
        }

        // TIME SERIES
        case 'time-slice': {
          if (firstData) {
            out.inputSummary = formatCountShort(firstData.rows.length);
            const dateCol =
              s.dateCol ||
              firstData.columns.find((c) => c.type === 'datetime')?.name ||
              firstData.columns.find((c) => /날짜|일자|연도|date|year|time/i.test(c.name))?.name ||
              '';
            const startY = s.currentStartYear ?? 1946;
            const winY = Math.max(1, s.windowYears ?? 1);
            if (dateCol) {
              const filteredRows = firstData.rows.filter((r) => {
                const raw = r[dateCol];
                if (raw === null || raw === undefined) return false;
                const m = String(raw).match(/(\d{4})/);
                const yr = m ? Number(m[1]) : Number(raw);
                return Number.isFinite(yr) && yr >= startY && yr < startY + winY;
              });
              const subset: DataTable = {
                ...firstData,
                columns: firstData.columns.map((c) => ({ ...c, values: c.values ? [...c.values] : undefined })),
                rows: filteredRows,
              };
              out.outputs['Subset'] = subset;
              out.outputSummary = formatCountShort(subset.rows.length);
            } else {
              out.outputs['Subset'] = firstData;
              out.outputSummary = formatCountShort(firstData.rows.length);
            }
          }
          break;
        }
      }

      results[nodeId] = out;
    } catch (err: any) {
      results[nodeId] = {
        outputs: {},
        error: err?.message || String(err),
      };
    }
  }

  return results;
}
