import React from 'react';
import { useOrangeStore } from '../store/useOrangeStore';
import { DendrogramNode, KMeansOutput } from '../engine/ml';
import { t } from '../i18n/translations';
import { WidgetProps } from './DataWidgets';

/* ==================== 1. k-MEANS (Textbook p.197!) ==================== */
export const KMeansWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime, language } = useOrangeStore();
  const km = runtime[nodeId]?.outputs?.['_kmeans'] as KMeansOutput | undefined;

  return (
    <div className="p-3 flex flex-col gap-2.5 h-full text-[11.5px] overflow-y-auto">
      <div className="orange-groupbox space-y-2">
        <div className="orange-groupbox-title">Number of Clusters</div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 cursor-pointer w-20">
            <input
              type="radio"
              checked={(settings.mode || 'fixed') === 'fixed'}
              onChange={() => onUpdateSettings({ mode: 'fixed' })}
            />
            <span>Fixed:</span>
          </label>
          <input
            type="number"
            min={2}
            max={25}
            disabled={(settings.mode || 'fixed') !== 'fixed'}
            className="orange-input w-20"
            value={settings.k ?? 3}
            onChange={(e) => onUpdateSettings({ k: Math.max(2, Math.min(25, Number(e.target.value))) })}
          />
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 cursor-pointer w-20">
            <input
              type="radio"
              checked={settings.mode === 'range'}
              onChange={() => onUpdateSettings({ mode: 'range' })}
            />
            <span>From:</span>
          </label>
          <input
            type="number"
            min={2}
            max={12}
            disabled={settings.mode !== 'range'}
            className="orange-input w-14"
            value={settings.kFrom ?? 2}
            onChange={(e) => onUpdateSettings({ kFrom: Math.max(2, Number(e.target.value)) })}
          />
          <span>to</span>
          <input
            type="number"
            min={2}
            max={15}
            disabled={settings.mode !== 'range'}
            className="orange-input w-14"
            value={settings.kTo ?? 8}
            onChange={(e) => onUpdateSettings({ kTo: Math.max(2, Number(e.target.value)) })}
          />
        </div>
      </div>

      <div className="orange-groupbox space-y-1.5">
        <div className="orange-groupbox-title">Preprocessing & Initialization</div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.normalize !== false}
            onChange={(e) => onUpdateSettings({ normalize: e.target.checked })}
          />
          <span>Normalize columns</span>
        </label>
        <div className="flex items-center justify-between gap-2">
          <span>Initialization:</span>
          <select
            className="orange-input w-40"
            value={settings.init || 'kmeans++'}
            onChange={(e) => onUpdateSettings({ init: e.target.value })}
          >
            <option value="kmeans++">Initialize with KMeans++</option>
            <option value="random">Random initialization</option>
          </select>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>Re-runs:</span>
          <input
            type="number"
            min={1}
            max={20}
            className="orange-input w-20"
            value={settings.reRuns ?? 10}
            onChange={(e) => onUpdateSettings({ reRuns: Math.max(1, Number(e.target.value)) })}
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>Maximum iterations:</span>
          <input
            type="number"
            min={10}
            max={500}
            className="orange-input w-20"
            value={settings.maxIter ?? 300}
            onChange={(e) => onUpdateSettings({ maxIter: Math.max(10, Number(e.target.value)) })}
          />
        </div>
      </div>

      {km && (
        <div className="orange-groupbox flex-1 min-h-[100px] flex flex-col">
          <div className="orange-groupbox-title">Silhouette Scores (Chosen k = {km.chosenK})</div>
          <div className="flex-1 overflow-y-auto bg-white border border-[#CCC] rounded-xs p-1.5 space-y-1">
            {km.silhouettes.map((s) => (
              <div
                key={s.k}
                className={`flex items-center justify-between px-2 py-0.5 rounded-xs font-mono text-[11px] ${
                  s.k === km.chosenK ? 'bg-[#DCEBFB] font-bold' : ''
                }`}
              >
                <span>k = {s.k}</span>
                <span>{s.score.toFixed(3)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {!km && <div className="text-center text-[#777] text-[11px]">{t(language, 'noData')}</div>}
    </div>
  );
};

/* ==================== 2. PCA WIDGET ==================== */
export const PCAWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime, language } = useOrangeStore();
  const pca = runtime[nodeId]?.outputs?.['_pca'] as { varianceRatios: number[]; cumulative: number[] } | undefined;

  if (!pca || pca.varianceRatios.length === 0) {
    return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;
  }

  const maxK = pca.varianceRatios.length;
  const nComp = Math.min(settings.nComponents ?? 2, maxK);
  const W = 400, H = 240, pad = 36;
  const plotW = W - pad * 2, plotH = H - pad * 2;

  return (
    <div className="p-3 flex flex-col gap-2.5 h-full text-[11.5px]">
      <div className="orange-groupbox flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span>Components:</span>
          <input
            type="range"
            min={1}
            max={maxK}
            value={nComp}
            onChange={(e) => onUpdateSettings({ nComponents: Number(e.target.value) })}
            className="w-32 accent-[#F08824]"
          />
          <strong className="font-mono">{nComp}</strong>
        </div>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.normalize !== false}
            onChange={(e) => onUpdateSettings({ normalize: e.target.checked })}
          />
          <span>Normalize variables</span>
        </label>
      </div>

      <div className="flex-1 bg-white border border-[#CCC] rounded p-2 flex flex-col items-center justify-center">
        <div className="text-[11px] font-semibold text-[#444] mb-1">
          Explained Variance: {(pca.cumulative[nComp - 1] * 100).toFixed(1)}%
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full flex-1">
          <g transform={`translate(${pad},16)`}>
            <line x1={0} y1={plotH} x2={plotW} y2={plotH} stroke="#666" />
            <line x1={0} y1={0} x2={0} y2={plotH} stroke="#666" />
            {pca.varianceRatios.map((v, i) => {
              const x = (i / Math.max(1, maxK - 1)) * plotW;
              const bw = Math.min(28, plotW / (maxK + 1));
              return (
                <g key={i}>
                  <rect
                    x={x - bw / 2}
                    y={plotH * (1 - v)}
                    width={bw}
                    height={plotH * v}
                    fill={i < nComp ? '#4A90E2' : '#CCCCCC'}
                  />
                  <text x={x} y={plotH + 14} textAnchor="middle" fontSize="9.5" fill="#444">PC{i + 1}</text>
                </g>
              );
            })}
            <path
              d={pca.cumulative
                .map((c, i) => `${i === 0 ? 'M' : 'L'} ${(i / Math.max(1, maxK - 1)) * plotW} ${plotH * (1 - c)}`)
                .join(' ')}
              fill="none"
              stroke="#E67E22"
              strokeWidth={2.2}
            />
          </g>
        </svg>
      </div>
    </div>
  );
};

/* ==================== 3. DISTANCES ==================== */
export const DistancesWidget: React.FC<WidgetProps> = ({ settings, onUpdateSettings }) => (
  <div className="p-3 space-y-2.5 text-[11.5px]">
    <div className="orange-groupbox space-y-1.5">
      <div className="orange-groupbox-title">Distance Metric</div>
      {[
        ['euclidean', 'Euclidean'],
        ['manhattan', 'Manhattan'],
        ['cosine', 'Cosine'],
      ].map(([id, label]) => (
        <label key={id} className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            checked={(settings.metric || 'euclidean') === id}
            onChange={() => onUpdateSettings({ metric: id })}
          />
          <span>{label}</span>
        </label>
      ))}
    </div>
    <div className="orange-groupbox">
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={settings.normalize !== false}
          onChange={(e) => onUpdateSettings({ normalize: e.target.checked })}
        />
        <span>Normalize features</span>
      </label>
    </div>
  </div>
);

/* ==================== 4. HIERARCHICAL CLUSTERING ==================== */
export const HierarchicalClusteringWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime, language } = useOrangeStore();
  const root = runtime[nodeId]?.outputs?.['_dendrogram'] as DendrogramNode | undefined;

  if (!root) {
    return (
      <div className="p-6 text-center text-[#777]">
        {language === 'ko'
          ? 'Distances 위젯을 먼저 연결해 주세요 (예: File → Distances → Hierarchical Clustering).'
          : 'Connect a Distances widget first (e.g., File → Distances → Hierarchical Clustering).'}
      </div>
    );
  }

  // Layout leaves vertically
  const leaves: number[] = [];
  const leafLabels = new Map<number, string>();
  const collectLeaves = (nd: DendrogramNode) => {
    if (!nd.left && !nd.right) {
      leaves.push(nd.id);
      leafLabels.set(nd.id, nd.label || `#${nd.id}`);
    } else {
      if (nd.left) collectLeaves(nd.left);
      if (nd.right) collectLeaves(nd.right);
    }
  };
  collectLeaves(root);

  const rowH = Math.max(10, Math.min(18, 420 / Math.max(1, leaves.length)));
  const svgH = Math.max(320, leaves.length * rowH + 30);
  const svgW = 500;
  const maxH = Math.max(1e-5, root.height);
  const xForHeight = (h: number) => 20 + (1 - h / maxH) * (svgW - 150);

  const leafY = new Map<number, number>();
  leaves.forEach((id, i) => leafY.set(id, 16 + i * rowH));

  const segments: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const layout = (nd: DendrogramNode): number => {
    if (!nd.left || !nd.right) return leafY.get(nd.id) ?? 16;
    const yL = layout(nd.left);
    const yR = layout(nd.right);
    const xCur = xForHeight(nd.height);
    const xL = xForHeight(nd.left.height);
    const xR = xForHeight(nd.right.height);
    segments.push({ x1: xCur, y1: yL, x2: xL, y2: yL });
    segments.push({ x1: xCur, y1: yR, x2: xR, y2: yR });
    segments.push({ x1: xCur, y1: yL, x2: xCur, y2: yR });
    return (yL + yR) / 2;
  };
  layout(root);

  const cutRatio = settings.cutRatio ?? 0.5;
  const cutX = xForHeight(maxH * cutRatio);

  return (
    <div className="flex h-full text-[11.5px]">
      <div className="w-[170px] p-2.5 border-r border-[#CCC] bg-[#F2F2F2] space-y-2.5">
        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Linkage</div>
          {['ward', 'average', 'complete', 'single'].map((l) => (
            <label key={l} className="flex items-center gap-1.5 cursor-pointer capitalize">
              <input type="radio" checked={(settings.linkage || 'ward') === l} onChange={() => onUpdateSettings({ linkage: l })} />
              <span>{l}</span>
            </label>
          ))}
        </div>
        <div className="orange-groupbox space-y-1">
          <div className="orange-groupbox-title">Height Ratio Cut</div>
          <input
            type="range"
            min={0.05}
            max={0.98}
            step={0.02}
            value={cutRatio}
            onChange={(e) => onUpdateSettings({ cutRatio: Number(e.target.value) })}
            className="w-full accent-[#F08824]"
          />
          <div className="text-right font-mono text-[10.5px]">{Math.round(cutRatio * 100)}%</div>
        </div>
      </div>

      <div className="flex-1 bg-white overflow-auto p-2">
        <svg width={svgW} height={svgH}>
          {segments.map((sg, i) => (
            <line key={i} x1={sg.x1} y1={sg.y1} x2={sg.x2} y2={sg.y2} stroke="#4A6B8A" strokeWidth={1.3} />
          ))}
          <line x1={cutX} y1={6} x2={cutX} y2={svgH - 6} stroke="#E53935" strokeWidth={1.8} strokeDasharray="4 3" />
          {leaves.map((id) => (
            <text key={id} x={svgW - 124} y={(leafY.get(id) ?? 0) + 3} fontSize="9" fill="#333">
              {(leafLabels.get(id) || '').slice(0, 20)}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
};
