import React from 'react';
import { EvaluationResults } from '../types/orange';
import { useOrangeStore } from '../store/useOrangeStore';
import { t } from '../i18n/translations';
import { WidgetProps } from './DataWidgets';

const PALETTE = ['#1F77B4', '#D62728', '#2CA02C', '#FF7F0E', '#9467BD'];

function fmtScore(v?: number) {
  return v === undefined || !Number.isFinite(v) ? 'NA' : v.toFixed(3);
}

/* ==================== 1. PREDICTIONS (Textbook p.193, 195, 202, 203) ==================== */
export const PredictionsWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime, language } = useOrangeStore();
  const evalRes = runtime[nodeId]?.outputs?.['Evaluation Results'] as EvaluationResults | undefined;

  if (!evalRes || evalRes.results.length === 0) {
    return (
      <div className="p-6 text-center text-[#777]">
        {language === 'ko'
          ? '데이터(Data)와 학습된 모델(Predictors)을 모두 연결해 주세요.'
          : 'Connect both test Data and at least one trained Model to Predictors.'}
      </div>
    );
  }

  const { data, targetName, taskType, results, classes } = evalRes;
  const featureCols = data.columns.filter((c) => c.name !== targetName && c.role !== 'skip').slice(0, 10);

  return (
    <div className="flex flex-col h-full text-[11px] bg-[#F4F4F4]">
      {/* Top Options */}
      <div className="px-2.5 py-1.5 bg-[#EFEFEF] border-b border-[#CCCCCC] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {taskType === 'classification' ? (
            <>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showProbabilities !== false}
                  onChange={(e) => onUpdateSettings({ showProbabilities: e.target.checked })}
                />
                <span>Show probabilities</span>
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showErrors !== false}
                  onChange={(e) => onUpdateSettings({ showErrors: e.target.checked })}
                />
                <span>Show classification errors</span>
              </label>
            </>
          ) : (
            <span>Shown regression error: <strong>Difference</strong></span>
          )}
        </div>
        <span className="text-[#666]">{data.rows.length} rows</span>
      </div>

      {/* Main Predictions Table */}
      <div className="flex-1 overflow-auto bg-white">
        <table className="w-full text-[11px] border-collapse">
          <thead className="sticky top-0 bg-[#EFEFEF] border-b border-[#C6C6C6] z-10">
            <tr>
              <th className="py-1 px-1.5 border-r border-[#DCDCDC] w-8 text-right text-[#777]">#</th>
              {results.map((mr) => (
                <React.Fragment key={mr.modelName}>
                  <th className="py-1 px-2 border-r border-[#DCDCDC] text-left bg-[#FFF8EE] font-semibold">
                    {mr.modelName}
                  </th>
                  {settings.showErrors !== false && (
                    <th className="py-1 px-2 border-r border-[#DCDCDC] text-right bg-[#FFF8EE]">error</th>
                  )}
                </React.Fragment>
              ))}
              {targetName && (
                <th className="py-1 px-2 border-r border-[#DCDCDC] text-left bg-[#CFCFCF] font-bold">
                  {targetName}
                </th>
              )}
              {featureCols.map((c) => (
                <th key={c.name} className="py-1 px-2 border-r border-[#DCDCDC] text-left whitespace-nowrap">
                  {c.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.slice(0, 200).map((row, rIdx) => (
              <tr key={rIdx} className="border-b border-[#EFEFEF] hover:bg-[#F5F9FE]">
                <td className="py-0.5 px-1.5 border-r border-[#EFEFEF] text-right text-[#888] font-mono">{rIdx + 1}</td>
                {results.map((mr) => {
                  const pred = mr.predictions[rIdx];
                  const probs = mr.probabilities?.[rIdx];
                  const err = mr.errors?.[rIdx];
                  const probStr =
                    taskType === 'classification' && settings.showProbabilities !== false && probs && classes
                      ? classes.map((c) => (probs[c] ?? 0).toFixed(2)).join(' : ') + ' → '
                      : '';
                  const isWrong =
                    taskType === 'classification' &&
                    row[targetName] !== null &&
                    row[targetName] !== undefined &&
                    String(pred) !== String(row[targetName]);

                  return (
                    <React.Fragment key={mr.modelName}>
                      <td
                        className={`py-0.5 px-2 border-r border-[#EFEFEF] whitespace-nowrap font-mono ${
                          isWrong ? 'bg-[#FFEAEA] text-[#B71C1C] font-semibold' : ''
                        }`}
                      >
                        {probStr}
                        <span className="font-sans font-medium">{String(pred ?? '')}</span>
                      </td>
                      {settings.showErrors !== false && (
                        <td className="py-0.5 px-2 border-r border-[#EFEFEF] text-right font-mono text-[#555]">
                          {err === null || err === undefined ? '' : err.toFixed(taskType === 'regression' ? 1 : 3)}
                        </td>
                      )}
                    </React.Fragment>
                  );
                })}
                {targetName && (
                  <td className="py-0.5 px-2 border-r border-[#DCDCDC] bg-[#D8D8D8]/75 font-medium whitespace-nowrap">
                    {row[targetName] === null || row[targetName] === undefined ? '?' : String(row[targetName])}
                  </td>
                )}
                {featureCols.map((c) => {
                  const v = row[c.name];
                  const isImg = typeof v === 'string' && v.startsWith('data:image');
                  return (
                    <td key={c.name} className="py-0.5 px-2 border-r border-[#EFEFEF] max-w-[140px] truncate whitespace-nowrap">
                      {isImg ? <img src={v} alt="" className="h-4 w-4 inline rounded-xs object-cover" /> : String(v ?? '?')}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom Performance Scores Panel (exact Textbook p.193, p.195, p.202!) */}
      <div className="border-t border-[#BDBDBD] bg-[#F4F4F4] p-2">
        <label className="flex items-center gap-1.5 font-semibold text-[#333] mb-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showPerformanceScores !== false}
            onChange={(e) => onUpdateSettings({ showPerformanceScores: e.target.checked })}
          />
          <span>Show performance scores</span>
        </label>

        {settings.showPerformanceScores !== false && (
          <div className="bg-white border border-[#CCCCCC] rounded-xs overflow-x-auto">
            <table className="w-full text-[11px] border-collapse">
              <thead className="bg-[#EFEFEF] border-b border-[#CCCCCC]">
                <tr>
                  <th className="py-1 px-2 text-left">Model</th>
                  {taskType === 'regression' ? (
                    <>
                      <th className="py-1 px-2 text-right">MSE</th>
                      <th className="py-1 px-2 text-right">RMSE</th>
                      <th className="py-1 px-2 text-right">MAE</th>
                      <th className="py-1 px-2 text-right font-bold text-[#B85000]">R2</th>
                    </>
                  ) : (
                    <>
                      <th className="py-1 px-2 text-right">AUC</th>
                      <th className="py-1 px-2 text-right font-bold text-[#B85000]">CA</th>
                      <th className="py-1 px-2 text-right">F1</th>
                      <th className="py-1 px-2 text-right">Prec</th>
                      <th className="py-1 px-2 text-right">Recall</th>
                      <th className="py-1 px-2 text-right">MCC</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {results.map((mr) => (
                  <tr key={mr.modelName} className="border-b border-[#EFEFEF]">
                    <td className="py-1 px-2 font-medium">{mr.modelName}</td>
                    {taskType === 'regression' ? (
                      <>
                        <td className="py-1 px-2 text-right font-mono">{fmtScore(mr.scores.mse)}</td>
                        <td className="py-1 px-2 text-right font-mono">{fmtScore(mr.scores.rmse)}</td>
                        <td className="py-1 px-2 text-right font-mono">{fmtScore(mr.scores.mae)}</td>
                        <td className="py-1 px-2 text-right font-mono font-bold text-[#B85000]">{fmtScore(mr.scores.r2)}</td>
                      </>
                    ) : (
                      <>
                        <td className="py-1 px-2 text-right font-mono">{fmtScore(mr.scores.auc)}</td>
                        <td className="py-1 px-2 text-right font-mono font-bold text-[#B85000]">{fmtScore(mr.scores.ca)}</td>
                        <td className="py-1 px-2 text-right font-mono">{fmtScore(mr.scores.f1)}</td>
                        <td className="py-1 px-2 text-right font-mono">{fmtScore(mr.scores.precision)}</td>
                        <td className="py-1 px-2 text-right font-mono">{fmtScore(mr.scores.recall)}</td>
                        <td className="py-1 px-2 text-right font-mono">{fmtScore(mr.scores.mcc)}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== 2. CONFUSION MATRIX (Textbook p.195!) ==================== */
export const ConfusionMatrixWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const evalRes = getInputsForNode(nodeId)['Evaluation Results']?.[0] as EvaluationResults | undefined;

  if (!evalRes || evalRes.results.length === 0 || !evalRes.results[0].confusionMatrix) {
    return (
      <div className="p-6 text-center text-[#777]">
        {language === 'ko'
          ? '분류 모델의 Predictions 또는 Test and Score를 연결해 주세요.'
          : 'Connect classification Evaluation Results from Predictions or Test and Score.'}
      </div>
    );
  }

  const learnerIdx = Math.min(settings.selectedLearnerIdx ?? 0, evalRes.results.length - 1);
  const mr = evalRes.results[learnerIdx];
  const cm = mr.confusionMatrix!;
  const { classes, matrix } = cm;
  const K = classes.length;
  const selectedCells = new Set<string>(settings.selectedCells || []);

  const rowSums = matrix.map((r) => r.reduce((a, b) => a + b, 0));
  const colSums = Array.from({ length: K }, (_, c) => matrix.reduce((s, r) => s + r[c], 0));
  const total = rowSums.reduce((a, b) => a + b, 0);

  const toggleCell = (a: number, p: number, multi: boolean) => {
    const key = `${a}:${p}`;
    const next = new Set(multi ? selectedCells : []);
    if (selectedCells.has(key)) next.delete(key);
    else next.add(key);
    onUpdateSettings({ selectedCells: Array.from(next) });
  };

  const selectCorrect = () => {
    onUpdateSettings({ selectedCells: classes.map((_, i) => `${i}:${i}`) });
  };

  const selectMisclassified = () => {
    const cells: string[] = [];
    for (let a = 0; a < K; a++) {
      for (let p = 0; p < K; p++) {
        if (a !== p && matrix[a][p] > 0) cells.push(`${a}:${p}`);
      }
    }
    onUpdateSettings({ selectedCells: cells });
  };

  const formatCell = (a: number, p: number) => {
    const val = matrix[a][p];
    if (settings.showMode === 'predicted') {
      return colSums[p] > 0 ? `${((val / colSums[p]) * 100).toFixed(1)}%` : '0%';
    }
    if (settings.showMode === 'actual') {
      return rowSums[a] > 0 ? `${((val / rowSums[a]) * 100).toFixed(1)}%` : '0%';
    }
    return String(val);
  };

  return (
    <div className="flex h-full text-[11.5px]">
      {/* Left Learners Sidebar */}
      <div className="w-[175px] shrink-0 p-2 border-r border-[#CCCCCC] bg-[#F2F2F2] flex flex-col gap-2">
        <div className="orange-groupbox flex-1">
          <div className="orange-groupbox-title">Learners</div>
          <div className="space-y-0.5">
            {evalRes.results.map((r, idx) => (
              <div
                key={r.modelName}
                onClick={() => onUpdateSettings({ selectedLearnerIdx: idx, selectedCells: [] })}
                className={`px-2 py-1 rounded-xs cursor-pointer ${
                  idx === learnerIdx ? 'bg-[#DCEBFB] font-semibold' : 'hover:bg-[#E8E8E8]'
                }`}
              >
                {r.modelName}
              </div>
            ))}
          </div>
        </div>

        <div className="orange-groupbox space-y-1">
          <div className="orange-groupbox-title">Show</div>
          <select
            className="orange-input w-full"
            value={settings.showMode || 'number'}
            onChange={(e) => onUpdateSettings({ showMode: e.target.value })}
          >
            <option value="number">Number of instances</option>
            <option value="predicted">Proportion of predicted</option>
            <option value="actual">Proportion of actual</option>
          </select>
        </div>
      </div>

      {/* Right Matrix Table */}
      <div className="flex-1 p-3 bg-white flex flex-col overflow-auto">
        <div className="text-center text-[11px] font-semibold text-[#555] mb-1">Predicted</div>
        <div className="flex-1 flex items-start justify-center overflow-auto">
          <table className="border-collapse text-[12px]">
            <thead>
              <tr>
                <th className="p-2 text-[11px] text-[#666] font-normal">Actual \ Pred</th>
                {classes.map((c) => (
                  <th key={c} className="p-2 border border-[#DCDCDC] bg-[#F5F5F5] font-semibold min-w-[72px]">
                    {c}
                  </th>
                ))}
                <th className="p-2 border border-[#DCDCDC] bg-[#EFEFEF] font-bold">Σ</th>
              </tr>
            </thead>
            <tbody>
              {classes.map((actualCls, a) => (
                <tr key={actualCls}>
                  <td className="p-2 border border-[#DCDCDC] bg-[#F5F5F5] font-semibold text-right">{actualCls}</td>
                  {classes.map((_, p) => {
                    const val = matrix[a][p];
                    const isDiag = a === p;
                    const isSel = selectedCells.has(`${a}:${p}`);
                    const intensity = rowSums[a] > 0 ? val / rowSums[a] : 0;
                    const bg = isSel
                      ? '#FFE082'
                      : val === 0
                      ? '#FFFFFF'
                      : isDiag
                      ? `rgba(115, 175, 235, ${0.22 + intensity * 0.55})`
                      : `rgba(239, 130, 130, ${0.22 + intensity * 0.55})`;
                    return (
                      <td
                        key={p}
                        onClick={(e) => toggleCell(a, p, e.ctrlKey || e.metaKey || e.shiftKey)}
                        style={{ backgroundColor: bg }}
                        className={`p-2.5 border text-center font-mono cursor-pointer transition-all select-none ${
                          isSel ? 'border-2 border-[#D96B00] font-bold' : 'border-[#D8D8D8] hover:border-[#4A90E2]'
                        }`}
                        title={`Actual: ${actualCls}, Predicted: ${classes[p]} (${val})`}
                      >
                        {formatCell(a, p)}
                      </td>
                    );
                  })}
                  <td className="p-2 border border-[#DCDCDC] bg-[#F7F7F7] text-center font-mono font-bold">
                    {rowSums[a]}
                  </td>
                </tr>
              ))}
              <tr>
                <td className="p-2 border border-[#DCDCDC] bg-[#EFEFEF] font-bold text-right">Σ</td>
                {colSums.map((s, i) => (
                  <td key={i} className="p-2 border border-[#DCDCDC] bg-[#F7F7F7] text-center font-mono font-bold">
                    {s}
                  </td>
                ))}
                <td className="p-2 border border-[#DCDCDC] bg-[#EAEAEA] text-center font-mono font-bold">{total}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Bottom Action Buttons (exact Textbook p.195!) */}
        <div className="pt-3 border-t border-[#E5E5E5] flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <button className="orange-btn" onClick={selectCorrect}>Select Correct</button>
            <button className="orange-btn" onClick={selectMisclassified}>Select Misclassified</button>
            <button className="orange-btn" onClick={() => onUpdateSettings({ selectedCells: [] })}>Clear Selection</button>
          </div>
          <span className="text-[10.5px] text-[#666]">
            {language === 'ko' ? '셀 클릭 → Image Viewer / Data Table로 전송' : 'Click cells → outputs Selected Data'}
          </span>
        </div>
      </div>
    </div>
  );
};

/* ==================== 3. TEST AND SCORE ==================== */
export const TestAndScoreWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime, language } = useOrangeStore();
  const evalRes = runtime[nodeId]?.outputs?.['Evaluation Results'] as EvaluationResults | undefined;

  return (
    <div className="flex h-full text-[11.5px]">
      <div className="w-[190px] shrink-0 p-2.5 border-r border-[#CCCCCC] bg-[#F2F2F2] space-y-2.5">
        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Sampling</div>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="radio" checked={(settings.method || 'cv') === 'cv'} onChange={() => onUpdateSettings({ method: 'cv' })} />
            <span>Cross validation</span>
          </label>
          {(settings.method || 'cv') === 'cv' && (
            <div className="pl-5 flex items-center gap-2">
              <span>Folds:</span>
              <select
                className="orange-input"
                value={settings.folds ?? 5}
                onChange={(e) => onUpdateSettings({ folds: Number(e.target.value) })}
              >
                {[2, 3, 5, 10].map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
          )}
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="radio" checked={settings.method === 'train'} onChange={() => onUpdateSettings({ method: 'train' })} />
            <span>Test on train data</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="radio" checked={settings.method === 'test'} onChange={() => onUpdateSettings({ method: 'test' })} />
            <span>Test on test data</span>
          </label>
        </div>
      </div>

      <div className="flex-1 p-3 bg-white overflow-auto">
        {!evalRes || evalRes.results.length === 0 ? (
          <div className="p-6 text-center text-[#777]">
            {language === 'ko'
              ? 'Data와 하나 이상의 Model(Learner) 위젯을 연결해 주세요.'
              : 'Connect Data and one or more Model (Learner) widgets.'}
          </div>
        ) : (
          <table className="w-full text-[11.5px] border-collapse border border-[#CCCCCC]">
            <thead className="bg-[#EFEFEF] border-b border-[#CCCCCC]">
              <tr>
                <th className="py-1.5 px-2 text-left">Model</th>
                {evalRes.taskType === 'regression' ? (
                  <>
                    <th className="py-1.5 px-2 text-right">MSE</th>
                    <th className="py-1.5 px-2 text-right">RMSE</th>
                    <th className="py-1.5 px-2 text-right">MAE</th>
                    <th className="py-1.5 px-2 text-right">R2</th>
                  </>
                ) : (
                  <>
                    <th className="py-1.5 px-2 text-right">AUC</th>
                    <th className="py-1.5 px-2 text-right">CA</th>
                    <th className="py-1.5 px-2 text-right">F1</th>
                    <th className="py-1.5 px-2 text-right">Prec</th>
                    <th className="py-1.5 px-2 text-right">Recall</th>
                    <th className="py-1.5 px-2 text-right">MCC</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {evalRes.results.map((mr) => (
                <tr key={mr.modelName} className="border-b border-[#EFEFEF] hover:bg-[#F5F9FE]">
                  <td className="py-1.5 px-2 font-semibold">{mr.modelName}</td>
                  {evalRes.taskType === 'regression' ? (
                    <>
                      <td className="py-1.5 px-2 text-right font-mono">{fmtScore(mr.scores.mse)}</td>
                      <td className="py-1.5 px-2 text-right font-mono">{fmtScore(mr.scores.rmse)}</td>
                      <td className="py-1.5 px-2 text-right font-mono">{fmtScore(mr.scores.mae)}</td>
                      <td className="py-1.5 px-2 text-right font-mono font-bold text-[#B85000]">{fmtScore(mr.scores.r2)}</td>
                    </>
                  ) : (
                    <>
                      <td className="py-1.5 px-2 text-right font-mono">{fmtScore(mr.scores.auc)}</td>
                      <td className="py-1.5 px-2 text-right font-mono font-bold text-[#B85000]">{fmtScore(mr.scores.ca)}</td>
                      <td className="py-1.5 px-2 text-right font-mono">{fmtScore(mr.scores.f1)}</td>
                      <td className="py-1.5 px-2 text-right font-mono">{fmtScore(mr.scores.precision)}</td>
                      <td className="py-1.5 px-2 text-right font-mono">{fmtScore(mr.scores.recall)}</td>
                      <td className="py-1.5 px-2 text-right font-mono">{fmtScore(mr.scores.mcc)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

/* ==================== 4. ROC ANALYSIS ==================== */
export const ROCAnalysisWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const evalRes = getInputsForNode(nodeId)['Evaluation Results']?.[0] as EvaluationResults | undefined;

  if (!evalRes || evalRes.taskType !== 'classification' || !evalRes.classes?.length) {
    return <div className="p-6 text-center text-[#777]">{t(language, 'noModel')}</div>;
  }

  const targetClass = settings.targetClass && evalRes.classes.includes(settings.targetClass) ? settings.targetClass : evalRes.classes[0];
  const W = 400, H = 360, pad = 42;
  const plot = W - pad * 2;

  const curves = evalRes.results.map((mr, mIdx) => {
    const pairs = evalRes.data.rows.map((row, i) => ({
      pos: String(row[evalRes.targetName]) === targetClass ? 1 : 0,
      score: mr.probabilities?.[i]?.[targetClass] ?? (String(mr.predictions[i]) === targetClass ? 1 : 0),
    }));
    pairs.sort((a, b) => b.score - a.score);
    const nPos = Math.max(1, pairs.filter((p) => p.pos === 1).length);
    const nNeg = Math.max(1, pairs.length - nPos);
    const pts: [number, number][] = [[0, 0]];
    let tp = 0, fp = 0;
    for (const p of pairs) {
      if (p.pos) tp++;
      else fp++;
      pts.push([fp / nNeg, tp / nPos]);
    }
    return { name: mr.modelName, color: PALETTE[mIdx % PALETTE.length], pts };
  });

  return (
    <div className="flex h-full text-[11.5px]">
      <div className="w-[175px] p-2.5 border-r border-[#CCC] bg-[#F2F2F2] space-y-2">
        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Target Class</div>
          <select
            className="orange-input w-full"
            value={targetClass}
            onChange={(e) => onUpdateSettings({ targetClass: e.target.value })}
          >
            {evalRes.classes.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="orange-groupbox space-y-1">
          <div className="orange-groupbox-title">Models</div>
          {curves.map((c) => (
            <div key={c.name} className="flex items-center gap-1.5">
              <span className="w-3 h-1 rounded" style={{ backgroundColor: c.color }} />
              <span className="truncate">{c.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 bg-white p-3 flex items-center justify-center">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full max-w-[420px]">
          <g transform={`translate(${pad},20)`}>
            <rect x={0} y={0} width={plot} height={plot} fill="#FAFAFA" stroke="#CCC" />
            <line x1={0} y1={plot} x2={plot} y2={0} stroke="#BBB" strokeDasharray="4 3" />
            {curves.map((c) => {
              const d = c.pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0] * plot} ${(1 - p[1]) * plot}`).join(' ');
              return <path key={c.name} d={d} fill="none" stroke={c.color} strokeWidth={2.2} />;
            })}
            <text x={plot / 2} y={plot + 28} textAnchor="middle" fontSize="10.5" fill="#444">FP Rate (1 - Specificity)</text>
            <text transform={`translate(-28,${plot / 2}) rotate(-90)`} textAnchor="middle" fontSize="10.5" fill="#444">TP Rate (Sensitivity)</text>
          </g>
        </svg>
      </div>
    </div>
  );
};
