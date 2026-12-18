import React from 'react';
import { TrainedModel } from '../types/orange';
import { useOrangeStore } from '../store/useOrangeStore';
import { WidgetProps } from './DataWidgets';

/* ==================== 1. LINEAR REGRESSION (Textbook p.192) ==================== */
export const LinearRegressionWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime } = useOrangeStore();
  const model = runtime[nodeId]?.outputs?.['Model'] as TrainedModel | undefined;

  return (
    <div className="p-3 flex flex-col gap-2.5 h-full text-[11.5px] overflow-y-auto">
      <div className="orange-groupbox space-y-1.5">
        <div className="orange-groupbox-title">Name</div>
        <input
          className="orange-input w-full"
          value={settings.name || 'Linear Regression'}
          onChange={(e) => onUpdateSettings({ name: e.target.value })}
        />
      </div>

      <div className="orange-groupbox space-y-2">
        <div className="orange-groupbox-title">Parameters</div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.fitIntercept !== false}
            onChange={(e) => onUpdateSettings({ fitIntercept: e.target.checked })}
          />
          <span>Fit intercept (unchecking it fixes it to zero)</span>
        </label>

        <div className="pt-1 font-medium text-[#444]">Regularization</div>
        <div className="space-y-1">
          {[
            ['none', 'No regularization'],
            ['ridge', 'Ridge regression (L2)'],
            ['lasso', 'Lasso regression (L1)'],
            ['elastic', 'Elastic net regression'],
          ].map(([id, label]) => (
            <label key={id} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={(settings.regularization || 'none') === id}
                onChange={() => onUpdateSettings({ regularization: id })}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        {(settings.regularization || 'none') !== 'none' && (
          <div className="pt-1 flex items-center gap-2">
            <span>Alpha:</span>
            <input
              type="number"
              step={0.01}
              min={0.0001}
              className="orange-input w-24"
              value={settings.alpha ?? 0.01}
              onChange={(e) => onUpdateSettings({ alpha: Math.max(0.0001, Number(e.target.value)) })}
            />
          </div>
        )}
      </div>

      {model?.coefficients && (
        <div className="orange-groupbox text-[11px]">
          <div className="orange-groupbox-title">Fitted Model (Intercept: {model.intercept?.toFixed(3)})</div>
          <div className="max-h-24 overflow-y-auto space-y-0.5 font-mono text-[10.5px]">
            {model.coefficients.slice(0, 8).map((c) => (
              <div key={c.feature} className="flex justify-between">
                <span className="truncate">{c.feature}</span>
                <span>{c.weight.toFixed(4)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ==================== 2. LOGISTIC REGRESSION (Textbook p.194) ==================== */
export const LogisticRegressionWidget: React.FC<WidgetProps> = ({ settings, onUpdateSettings }) => (
  <div className="p-3 space-y-2.5 text-[11.5px]">
    <div className="orange-groupbox">
      <div className="orange-groupbox-title">Name</div>
      <input
        className="orange-input w-full"
        value={settings.name || 'Logistic Regression'}
        onChange={(e) => onUpdateSettings({ name: e.target.value })}
      />
    </div>
    <div className="orange-groupbox space-y-2">
      <div className="orange-groupbox-title">Regularization</div>
      <div className="flex items-center gap-2">
        <span>Type:</span>
        <select
          className="orange-input flex-1"
          value={settings.regularization || 'l2'}
          onChange={(e) => onUpdateSettings({ regularization: e.target.value })}
        >
          <option value="l2">Ridge (L2)</option>
          <option value="l1">Lasso (L1)</option>
          <option value="none">None</option>
        </select>
      </div>
      <div className="space-y-1">
        <div className="flex justify-between">
          <span>Strength (C):</span>
          <span className="font-mono font-semibold">{Number(settings.C ?? 1).toFixed(2)}</span>
        </div>
        <input
          type="range"
          min={0.05}
          max={10}
          step={0.05}
          value={settings.C ?? 1}
          onChange={(e) => onUpdateSettings({ C: Number(e.target.value) })}
          className="w-full accent-[#F08824]"
        />
      </div>
    </div>
  </div>
);

/* ==================== 3. kNN (Textbook p.182) ==================== */
export const KNNWidget: React.FC<WidgetProps> = ({ settings, onUpdateSettings }) => (
  <div className="p-3 space-y-2.5 text-[11.5px]">
    <div className="orange-groupbox">
      <div className="orange-groupbox-title">Name</div>
      <input
        className="orange-input w-full"
        value={settings.name || 'kNN'}
        onChange={(e) => onUpdateSettings({ name: e.target.value })}
      />
    </div>
    <div className="orange-groupbox space-y-2">
      <div className="orange-groupbox-title">Neighbors</div>
      <div className="flex items-center justify-between gap-2">
        <span>Number of neighbors (k):</span>
        <input
          type="number"
          min={1}
          max={50}
          className="orange-input w-20"
          value={settings.k ?? 5}
          onChange={(e) => onUpdateSettings({ k: Math.max(1, Number(e.target.value)) })}
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span>Metric:</span>
        <select
          className="orange-input w-36"
          value={settings.metric || 'euclidean'}
          onChange={(e) => onUpdateSettings({ metric: e.target.value })}
        >
          <option value="euclidean">Euclidean</option>
          <option value="manhattan">Manhattan</option>
          <option value="cosine">Cosine</option>
        </select>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span>Weight:</span>
        <select
          className="orange-input w-36"
          value={settings.weight || 'uniform'}
          onChange={(e) => onUpdateSettings({ weight: e.target.value })}
        >
          <option value="uniform">Uniform</option>
          <option value="distance">Distance</option>
        </select>
      </div>
    </div>
  </div>
);

/* ==================== 4. TREE (Textbook p.183) ==================== */
export const TreeWidget: React.FC<WidgetProps> = ({ settings, onUpdateSettings }) => (
  <div className="p-3 space-y-2.5 text-[11.5px]">
    <div className="orange-groupbox">
      <div className="orange-groupbox-title">Name</div>
      <input
        className="orange-input w-full"
        value={settings.name || 'Tree'}
        onChange={(e) => onUpdateSettings({ name: e.target.value })}
      />
    </div>
    <div className="orange-groupbox space-y-2">
      <div className="orange-groupbox-title">Parameters</div>
      <div className="flex items-center justify-between">
        <span>Limit maximal tree depth:</span>
        <input
          type="number"
          min={1}
          max={15}
          className="orange-input w-20"
          value={settings.maxDepth ?? 5}
          onChange={(e) => onUpdateSettings({ maxDepth: Math.max(1, Number(e.target.value)) })}
        />
      </div>
      <div className="flex items-center justify-between">
        <span>Min. number of instances in leaves:</span>
        <input
          type="number"
          min={1}
          max={50}
          className="orange-input w-20"
          value={settings.minSamplesLeaf ?? 2}
          onChange={(e) => onUpdateSettings({ minSamplesLeaf: Math.max(1, Number(e.target.value)) })}
        />
      </div>
      <div className="flex items-center justify-between">
        <span>Do not split subsets smaller than:</span>
        <input
          type="number"
          min={2}
          max={100}
          className="orange-input w-20"
          value={settings.minSamplesSplit ?? 5}
          onChange={(e) => onUpdateSettings({ minSamplesSplit: Math.max(2, Number(e.target.value)) })}
        />
      </div>
    </div>
  </div>
);

/* ==================== 5. RANDOM FOREST (Textbook p.184) ==================== */
export const RandomForestWidget: React.FC<WidgetProps> = ({ settings, onUpdateSettings }) => (
  <div className="p-3 space-y-2.5 text-[11.5px]">
    <div className="orange-groupbox">
      <div className="orange-groupbox-title">Name</div>
      <input
        className="orange-input w-full"
        value={settings.name || 'Random Forest'}
        onChange={(e) => onUpdateSettings({ name: e.target.value })}
      />
    </div>
    <div className="orange-groupbox space-y-2">
      <div className="orange-groupbox-title">Basic Properties</div>
      <div className="flex items-center justify-between">
        <span>Number of trees:</span>
        <input
          type="number"
          min={1}
          max={50}
          className="orange-input w-20"
          value={settings.nTrees ?? 10}
          onChange={(e) => onUpdateSettings({ nTrees: Math.max(1, Math.min(50, Number(e.target.value))) })}
        />
      </div>
      <div className="flex items-center justify-between">
        <span>Limit depth of individual trees:</span>
        <input
          type="number"
          min={1}
          max={12}
          className="orange-input w-20"
          value={settings.maxDepth ?? 6}
          onChange={(e) => onUpdateSettings({ maxDepth: Math.max(1, Number(e.target.value)) })}
        />
      </div>
    </div>
  </div>
);

/* ==================== 6. NAIVE BAYES ==================== */
export const NaiveBayesWidget: React.FC<WidgetProps> = ({ settings, onUpdateSettings }) => (
  <div className="p-3 space-y-2.5 text-[11.5px]">
    <div className="orange-groupbox">
      <div className="orange-groupbox-title">Name</div>
      <input
        className="orange-input w-full"
        value={settings.name || 'Naive Bayes'}
        onChange={(e) => onUpdateSettings({ name: e.target.value })}
      />
    </div>
    <div className="text-[11px] text-[#666] px-1">
      Fast probabilistic classifier assuming conditional independence of features.
    </div>
  </div>
);
