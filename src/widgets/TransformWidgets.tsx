import React, { useState } from 'react';
import { ColumnRole, DataTable } from '../types/orange';
import { useOrangeStore } from '../store/useOrangeStore';
import {
  computeCutPoints,
  DiscretizeMethod,
  DiscretizeRule,
  FormulaVarDef,
  ImputeMethod,
  RowCondition,
  sanitizeFormulaName,
} from '../engine/dataOps';
import { t } from '../i18n/translations';
import { TypeBadge, WidgetProps } from './DataWidgets';
import { Plus, Trash2 } from 'lucide-react';

/* ==================== 1. DATA SAMPLER (Textbook p.192, 194, 202) ==================== */
export const DataSamplerWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;

  return (
    <div className="p-3 flex flex-col gap-2.5 h-full text-[11.5px]">
      <div className="orange-groupbox space-y-2.5">
        <div className="orange-groupbox-title">Sampling Type</div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            checked={(settings.mode || 'proportion') === 'proportion'}
            onChange={() => onUpdateSettings({ mode: 'proportion' })}
          />
          <span className="font-medium">Fixed proportion of data:</span>
        </label>
        <div className="pl-5 flex items-center gap-2">
          <input
            type="range"
            min={5}
            max={95}
            step={5}
            disabled={(settings.mode || 'proportion') !== 'proportion'}
            value={settings.proportion ?? 80}
            onChange={(e) => onUpdateSettings({ proportion: Number(e.target.value) })}
            className="flex-1 accent-[#F08824]"
          />
          <span className="w-10 text-right font-mono font-semibold">{settings.proportion ?? 80}%</span>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            checked={settings.mode === 'size'}
            onChange={() => onUpdateSettings({ mode: 'size' })}
          />
          <span className="font-medium">Fixed sample size:</span>
        </label>
        <div className="pl-5 flex items-center gap-2">
          <span>Instances:</span>
          <input
            type="number"
            min={1}
            disabled={settings.mode !== 'size'}
            value={settings.sampleSize ?? 100}
            onChange={(e) => onUpdateSettings({ sampleSize: Math.max(1, Number(e.target.value)) })}
            className="orange-input w-20"
          />
          <label className="flex items-center gap-1 text-[11px]">
            <input
              type="checkbox"
              disabled={settings.mode !== 'size'}
              checked={!!settings.withReplacement}
              onChange={(e) => onUpdateSettings({ withReplacement: e.target.checked })}
            />
            With replacement
          </label>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            checked={settings.mode === 'cv'}
            onChange={() => onUpdateSettings({ mode: 'cv' })}
          />
          <span className="font-medium">Cross validation</span>
        </label>
        {settings.mode === 'cv' && (
          <div className="pl-5 flex items-center gap-2">
            <span>Subsets:</span>
            <input
              type="number"
              min={2}
              max={20}
              value={settings.cvFolds ?? 10}
              onChange={(e) => onUpdateSettings({ cvFolds: Number(e.target.value) })}
              className="orange-input w-14"
            />
            <span>Unused:</span>
            <input
              type="number"
              min={1}
              max={settings.cvFolds ?? 10}
              value={settings.cvUnusedFold ?? 1}
              onChange={(e) => onUpdateSettings({ cvUnusedFold: Number(e.target.value) })}
              className="orange-input w-14"
            />
          </div>
        )}

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            checked={settings.mode === 'bootstrap'}
            onChange={() => onUpdateSettings({ mode: 'bootstrap' })}
          />
          <span className="font-medium">Bootstrap</span>
        </label>
      </div>

      <div className="orange-groupbox space-y-1.5">
        <div className="orange-groupbox-title">Options</div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.deterministic !== false}
            onChange={(e) => onUpdateSettings({ deterministic: e.target.checked })}
          />
          <span>Replicable (deterministic) sampling</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={!!settings.stratify}
            onChange={(e) => onUpdateSettings({ stratify: e.target.checked })}
          />
          <span>Stratify sample (when possible)</span>
        </label>
      </div>

      <button
        className="orange-btn orange-btn-primary mt-auto py-1.5"
        onClick={() => onUpdateSettings({ seed: settings.deterministic !== false ? 42 : Math.floor(Math.random() * 1e6) })}
      >
        Sample Data {table ? `(${table.rows.length} rows)` : ''}
      </button>
    </div>
  );
};

/* ==================== 2. SELECT COLUMNS (Textbook p.192, 197) ==================== */
export const SelectColumnsWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;
  const [selected, setSelected] = useState<string[]>([]);

  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const roleMap: Record<string, ColumnRole> = settings.roleMap || {};
  const getRole = (name: string, fallback: ColumnRole): ColumnRole => roleMap[name] || fallback;

  const buckets: Record<ColumnRole, typeof table.columns> = {
    skip: [],
    feature: [],
    target: [],
    meta: [],
  };
  for (const c of table.columns) {
    buckets[getRole(c.name, c.role)].push(c);
  }

  const moveSelectedTo = (role: ColumnRole) => {
    if (selected.length === 0) return;
    const next = { ...roleMap };
    if (role === 'target') {
      // Only 1 target in standard Orange3; demote existing target to feature
      for (const c of buckets.target) next[c.name] = 'feature';
      next[selected[0]] = 'target';
    } else {
      for (const name of selected) next[name] = role;
    }
    onUpdateSettings({ roleMap: next });
    setSelected([]);
  };

  const toggleSel = (name: string, multi: boolean) => {
    if (multi) {
      setSelected((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));
    } else {
      setSelected([name]);
    }
  };

  const renderBox = (title: string, role: ColumnRole, heightClass = 'flex-1') => (
    <div className={`orange-groupbox flex flex-col min-h-0 ${heightClass}`}>
      <div className="orange-groupbox-title flex items-center justify-between">
        <span>
          {title} ({buckets[role].length})
        </span>
        {selected.length > 0 && (
          <button
            className="text-[10px] px-1.5 py-0.5 bg-[#FFF0DB] hover:bg-[#FFE0B5] border border-[#E5B454] rounded text-[#9E4C00]"
            onClick={() => moveSelectedTo(role)}
          >
            Move here →
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto bg-white border border-[#CCCCCC] rounded-xs p-1 space-y-0.5">
        {buckets[role].map((c) => {
          const isSel = selected.includes(c.name);
          return (
            <div
              key={c.name}
              onClick={(e) => toggleSel(c.name, e.ctrlKey || e.metaKey || e.shiftKey)}
              className={`px-1.5 py-1 rounded-xs text-[11.5px] flex items-center gap-1.5 cursor-pointer ${
                isSel ? 'bg-[#DCEBFB] font-semibold' : 'hover:bg-[#F3F8FD]'
              }`}
            >
              <TypeBadge type={c.type} />
              <span className="truncate">{c.name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="p-2.5 flex flex-col gap-2 h-full">
      <div className="text-[11px] text-[#666]">
        {language === 'ko'
          ? '속성을 클릭(Ctrl로 다중 선택)한 뒤 원하는 역할 박스의 "Move here" 버튼으로 이동하세요.'
          : 'Select variables (Ctrl+Click for multiple), then click "Move here" on Ignored, Features, Target, or Metas.'}
      </div>
      <div className="flex-1 min-h-0 grid grid-cols-2 gap-2.5">
        {renderBox('Ignored', 'skip', 'h-full')}
        <div className="flex flex-col gap-2 min-h-0 h-full">
          {renderBox('Features (독립 변수)', 'feature', 'flex-[2]')}
          {renderBox('Target (종속 변수)', 'target', 'h-[92px] shrink-0')}
          {renderBox('Metas', 'meta', 'flex-1')}
        </div>
      </div>
      <div className="flex items-center justify-between pt-1">
        <button className="orange-btn" onClick={() => onUpdateSettings({ roleMap: {} })}>
          {t(language, 'reset')}
        </button>
        <span className="text-[11px] text-[#666]">Send Automatically ✓</span>
      </div>
    </div>
  );
};

/* ==================== 3. SELECT ROWS (Textbook p.73, 196-197) ==================== */
export const SelectRowsWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;

  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const conditions: RowCondition[] = settings.conditions || [];
  const cols = table.columns.filter((c) => c.role !== 'skip');

  const addCondition = () => {
    const first = cols[0];
    if (!first) return;
    const isCat = first.type === 'categorical';
    const next: RowCondition = {
      id: `cond_${Date.now()}_${Math.random()}`,
      column: first.name,
      operator: isCat ? 'is' : 'is_between',
      value1: isCat ? first.values?.[0] || '' : '0',
      value2: isCat ? '' : '100',
    };
    onUpdateSettings({ conditions: [...conditions, next] });
  };

  const updateCond = (id: string, patch: Partial<RowCondition>) => {
    onUpdateSettings({
      conditions: conditions.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const removeCond = (id: string) => {
    onUpdateSettings({ conditions: conditions.filter((c) => c.id !== id) });
  };

  return (
    <div className="p-2.5 flex flex-col gap-2.5 h-full">
      <div className="orange-groupbox flex-1 min-h-0 flex flex-col">
        <div className="orange-groupbox-title">Conditions</div>
        <div className="flex-1 overflow-y-auto space-y-1.5 bg-white border border-[#CCCCCC] rounded-xs p-2">
          {conditions.length === 0 ? (
            <div className="text-center text-[#888] py-8 text-[11.5px]">
              {language === 'ko'
                ? '조건이 없습니다. 아래 "Add Condition"을 눌러 조건을 추가하세요.'
                : 'No conditions yet. Click "Add Condition" to filter rows.'}
            </div>
          ) : (
            conditions.map((cond) => {
              const colDef = cols.find((c) => c.name === cond.column) || cols[0];
              const isCat = colDef?.type === 'categorical';
              const isRange = cond.operator === 'is_between' || cond.operator === 'is_outside';
              return (
                <div key={cond.id} className="flex items-center gap-1.5 bg-[#FAFAFA] p-1.5 rounded border border-[#E2E2E2]">
                  {colDef && <TypeBadge type={colDef.type} />}
                  <select
                    className="orange-input w-36"
                    value={cond.column}
                    onChange={(e) => {
                      const newCol = cols.find((c) => c.name === e.target.value);
                      updateCond(cond.id, {
                        column: e.target.value,
                        operator: newCol?.type === 'categorical' ? 'is' : 'is_between',
                        value1: newCol?.type === 'categorical' ? newCol.values?.[0] || '' : '0',
                      });
                    }}
                  >
                    {cols.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <select
                    className="orange-input w-28"
                    value={cond.operator}
                    onChange={(e) => updateCond(cond.id, { operator: e.target.value as any })}
                  >
                    {isCat ? (
                      <>
                        <option value="is">is</option>
                        <option value="is_not">is not</option>
                        <option value="is_defined">is defined</option>
                      </>
                    ) : (
                      <>
                        <option value="equals">equals</option>
                        <option value="not_equals">is not</option>
                        <option value="is_below">is below (&lt;)</option>
                        <option value="is_at_most">is at most (≤)</option>
                        <option value="is_greater">is greater (&gt;)</option>
                        <option value="is_at_least">is at least (≥)</option>
                        <option value="is_between">is between</option>
                        <option value="is_outside">is outside</option>
                        <option value="contains">contains</option>
                        <option value="is_defined">is defined</option>
                      </>
                    )}
                  </select>

                  {cond.operator !== 'is_defined' &&
                    (isCat && colDef?.values ? (
                      <select
                        className="orange-input flex-1"
                        value={cond.value1}
                        onChange={(e) => updateCond(cond.id, { value1: e.target.value })}
                      >
                        {colDef.values.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <>
                        <input
                          className="orange-input flex-1 min-w-[60px]"
                          value={cond.value1}
                          onChange={(e) => updateCond(cond.id, { value1: e.target.value })}
                        />
                        {isRange && (
                          <>
                            <span className="text-[11px] text-[#666]">and</span>
                            <input
                              className="orange-input flex-1 min-w-[60px]"
                              value={cond.value2 || ''}
                              onChange={(e) => updateCond(cond.id, { value2: e.target.value })}
                            />
                          </>
                        )}
                      </>
                    ))}

                  <button onClick={() => removeCond(cond.id)} className="text-[#999] hover:text-red-600 px-1">
                    ×
                  </button>
                </div>
              );
            })
          )}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <button className="orange-btn flex items-center gap-1" onClick={addCondition}>
            <Plus size={12} /> Add Condition
          </button>
          <button className="orange-btn" onClick={() => onUpdateSettings({ conditions: [] })}>
            Remove All
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11.5px]">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={!!settings.removeUnusedValues}
            onChange={(e) => onUpdateSettings({ removeUnusedValues: e.target.checked })}
          />
          <span>Remove unused values</span>
        </label>
        <span className="text-[#555]">Send Automatically ✓</span>
      </div>
    </div>
  );
};

/* ==================== 4. MERGE DATA (Textbook p.75, 192) ==================== */
export const MergeDataWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const inputs = getInputsForNode(nodeId);
  const left = inputs['Data']?.[0] as DataTable | undefined;
  const right = inputs['Extra Data']?.[0] as DataTable | undefined;

  if (!left) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const autoCommon = right ? left.columns.find((c) => right.columns.some((rc) => rc.name === c.name))?.name || '' : '';

  return (
    <div className="p-3 space-y-3 text-[11.5px]">
      <div className="orange-groupbox space-y-1.5">
        <div className="orange-groupbox-title">Merging Type</div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            checked={(settings.mergeType || 'left') === 'left'}
            onChange={() => onUpdateSettings({ mergeType: 'left' })}
          />
          <span>Append columns from Extra data (Left Join)</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            checked={settings.mergeType === 'inner'}
            onChange={() => onUpdateSettings({ mergeType: 'inner' })}
          />
          <span>Find matching pairs of rows (Inner Join)</span>
        </label>
      </div>

      <div className="orange-groupbox space-y-2">
        <div className="orange-groupbox-title">Row Matching Key</div>
        <div className="flex items-center gap-2">
          <span className="w-24 text-[#555]">Data ({left.rows.length}):</span>
          <select
            className="orange-input flex-1"
            value={settings.leftKey || autoCommon}
            onChange={(e) => onUpdateSettings({ leftKey: e.target.value })}
          >
            <option value="">(Row index)</option>
            {left.columns.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-24 text-[#555]">Extra Data ({right?.rows.length ?? 0}):</span>
          <select
            className="orange-input flex-1"
            disabled={!right}
            value={settings.rightKey || autoCommon}
            onChange={(e) => onUpdateSettings({ rightKey: e.target.value })}
          >
            <option value="">(Row index)</option>
            {right?.columns.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        {!right && (
          <div className="text-[11px] text-[#B36B00]">
            {language === 'ko'
              ? '두 번째 File 위젯을 연결하면 자동으로 Extra Data 채널에 연결됩니다.'
              : 'Connect a second data source to the Extra Data channel.'}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== 5. IMPUTE WIDGET (Textbook p.72, 202) ==================== */
export const ImputeWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;

  const methods: { id: ImputeMethod; label: string }[] = [
    { id: 'none', label: "Don't impute" },
    { id: 'average', label: 'Average/Most frequent' },
    { id: 'distinct', label: 'As a distinct value' },
    { id: 'fixed', label: 'Fixed values' },
    { id: 'model', label: 'Model-based imputer (simple tree)' },
    { id: 'random', label: 'Random values' },
    { id: 'remove', label: 'Remove instances with unknown values' },
  ];

  return (
    <div className="p-3 flex flex-col gap-2.5 h-full text-[11.5px]">
      <div className="orange-groupbox">
        <div className="orange-groupbox-title">Default Method</div>
        <div className="grid grid-cols-2 gap-1.5">
          {methods.map((m) => (
            <label key={m.id} className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                checked={(settings.defaultMethod || 'average') === m.id}
                onChange={() => onUpdateSettings({ defaultMethod: m.id })}
              />
              <span className={m.id === 'remove' ? 'font-semibold text-[#B84A00]' : ''}>{m.label}</span>
            </label>
          ))}
        </div>
        {settings.defaultMethod === 'fixed' && (
          <div className="mt-2 flex items-center gap-2">
            <span>Fixed numeric value:</span>
            <input
              type="number"
              className="orange-input w-24"
              value={settings.fixedValue ?? 0}
              onChange={(e) => onUpdateSettings({ fixedValue: Number(e.target.value) })}
            />
          </div>
        )}
      </div>

      <div className="orange-groupbox flex-1 min-h-0 flex flex-col">
        <div className="orange-groupbox-title">Individual Attribute Settings</div>
        <div className="flex-1 overflow-y-auto bg-white border border-[#CCCCCC] rounded-xs p-1.5 space-y-1">
          {!table ? (
            <div className="text-center text-[#888] py-6">{t(language, 'noData')}</div>
          ) : (
            table.columns
              .filter((c) => c.role !== 'skip')
              .map((c) => (
                <div key={c.name} className="flex items-center justify-between gap-2 px-1.5 py-0.5 hover:bg-[#F4F8FD]">
                  <div className="flex items-center gap-1.5 truncate">
                    <TypeBadge type={c.type} />
                    <span>{c.name}</span>
                  </div>
                  <select
                    className="orange-input text-[11px] w-48"
                    value={settings.perColumn?.[c.name] || ''}
                    onChange={(e) => {
                      const next = { ...(settings.perColumn || {}) };
                      if (!e.target.value) delete next[c.name];
                      else next[c.name] = e.target.value;
                      onUpdateSettings({ perColumn: next });
                    }}
                  >
                    <option value="">Default ({settings.defaultMethod || 'average'})</option>
                    {methods.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))
          )}
        </div>
        <div className="mt-2 flex justify-between items-center">
          <button className="orange-btn" onClick={() => onUpdateSettings({ perColumn: {} })}>
            Restore All to Default
          </button>
          <span className="text-[#666]">Apply Automatically ✓</span>
        </div>
      </div>
    </div>
  );
};

/* ==================== 6. FORMULA / FEATURE CONSTRUCTOR (Textbook p.73) ==================== */
export const FormulaWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;
  const formulas: FormulaVarDef[] = settings.formulas || [];
  const [activeId, setActiveId] = useState<string | null>(formulas[0]?.id || null);

  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const active = formulas.find((f) => f.id === activeId) || formulas[0] || null;

  const addFormula = (type: 'numeric' | 'categorical' | 'text') => {
    const nf: FormulaVarDef = {
      id: `f_${Date.now()}`,
      name: type === 'categorical' ? '이상치' : `var_${formulas.length + 1}`,
      type,
      expression: '',
      values: type === 'categorical' ? 'Y, N' : '',
      isMeta: false,
    };
    onUpdateSettings({ formulas: [...formulas, nf] });
    setActiveId(nf.id);
  };

  const updateActive = (patch: Partial<FormulaVarDef>) => {
    if (!active) return;
    onUpdateSettings({
      formulas: formulas.map((f) => (f.id === active.id ? { ...f, ...patch } : f)),
    });
  };

  const removeActive = () => {
    if (!active) return;
    const next = formulas.filter((f) => f.id !== active.id);
    onUpdateSettings({ formulas: next });
    setActiveId(next[0]?.id || null);
  };

  return (
    <div className="p-2.5 flex flex-col gap-2.5 h-full text-[11.5px]">
      <div className="orange-groupbox flex-1 min-h-0 flex flex-col gap-2">
        <div className="orange-groupbox-title">Variable Definitions</div>

        <div className="flex gap-2.5 flex-1 min-h-0">
          {/* Left: Variable List */}
          <div className="w-[175px] flex flex-col gap-1.5">
            <div className="flex gap-1">
              <button className="orange-btn flex-1 text-[10.5px]" onClick={() => addFormula('numeric')}>
                + Num
              </button>
              <button className="orange-btn flex-1 text-[10.5px]" onClick={() => addFormula('categorical')}>
                + Cat
              </button>
            </div>
            <div className="flex-1 overflow-y-auto bg-white border border-[#CCCCCC] rounded-xs p-1 space-y-0.5">
              {formulas.map((f) => (
                <div
                  key={f.id}
                  onClick={() => setActiveId(f.id)}
                  className={`px-1.5 py-1 rounded-xs cursor-pointer flex items-center gap-1.5 ${
                    active?.id === f.id ? 'bg-[#DCEBFB] font-semibold' : 'hover:bg-[#F5F8FD]'
                  }`}
                >
                  <TypeBadge type={f.type} />
                  <span className="truncate">{f.name}</span>
                </div>
              ))}
            </div>
            <button className="orange-btn flex items-center justify-center gap-1" disabled={!active} onClick={removeActive}>
              <Trash2 size={12} /> Remove
            </button>
          </div>

          {/* Right: Expression Editor */}
          <div className="flex-1 flex flex-col gap-2">
            {active ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="w-16 text-[#555]">Name:</span>
                  <input
                    className="orange-input flex-1"
                    value={active.name}
                    onChange={(e) => updateActive({ name: e.target.value })}
                  />
                  <label className="flex items-center gap-1 text-[11px]">
                    <input
                      type="checkbox"
                      checked={!!active.isMeta}
                      onChange={(e) => updateActive({ isMeta: e.target.checked })}
                    />
                    Meta
                  </label>
                </div>

                {active.type === 'categorical' && (
                  <div className="flex items-center gap-2">
                    <span className="w-16 text-[#555]">Values:</span>
                    <input
                      className="orange-input flex-1"
                      placeholder="Y, N"
                      value={active.values || ''}
                      onChange={(e) => updateActive({ values: e.target.value })}
                    />
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <select
                    className="orange-input flex-1"
                    value=""
                    onChange={(e) => {
                      if (!e.target.value) return;
                      updateActive({ expression: (active.expression ? active.expression + ' ' : '') + e.target.value });
                    }}
                  >
                    <option value="">Select Feature...</option>
                    {table.columns.map((c) => (
                      <option key={c.name} value={sanitizeFormulaName(c.name)}>
                        {c.name} → {sanitizeFormulaName(c.name)}
                      </option>
                    ))}
                  </select>
                  <select
                    className="orange-input w-36"
                    value=""
                    onChange={(e) => {
                      if (!e.target.value) return;
                      updateActive({ expression: (active.expression ? active.expression + ' ' : '') + e.target.value });
                    }}
                  >
                    <option value="">Select Function...</option>
                    <option value="0 if  > 150 else 1">0 if ... else 1</option>
                    <option value="abs()">abs()</option>
                    <option value="round()">round()</option>
                    <option value="sqrt()">sqrt()</option>
                    <option value="log()">log()</option>
                  </select>
                </div>

                <textarea
                  className="orange-input flex-1 font-mono text-[11.5px] p-2 resize-none"
                  placeholder="예: 0 if 습도 + 태양광_발전량_kW_ > 150 else 1"
                  value={active.expression}
                  onChange={(e) => updateActive({ expression: e.target.value })}
                />
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-[#888]">
                Click "+ Num" or "+ Cat" to create a new derived attribute.
              </div>
            )}
          </div>
        </div>
      </div>

      <button className="orange-btn orange-btn-primary py-1" onClick={() => onUpdateSettings({ formulas: [...formulas] })}>
        {t(language, 'send')}
      </button>
    </div>
  );
};

/* ==================== 7. DISCRETIZE WIDGET (Textbook p.75, 78) ==================== */
export const DiscretizeWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;
  const [selectedCol, setSelectedCol] = useState<string>('__default__');

  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const numCols = table.columns.filter((c) => c.type === 'numeric' && c.role !== 'skip');
  const defaultRule: DiscretizeRule = settings.defaultRule || { method: 'keep', bins: 3, customCuts: '' };
  const perColumn: Record<string, DiscretizeRule> = settings.perColumn || {};

  const activeRule: DiscretizeRule = selectedCol === '__default__' ? defaultRule : perColumn[selectedCol] || defaultRule;

  const updateRule = (patch: Partial<DiscretizeRule>) => {
    const merged = { ...activeRule, ...patch };
    if (selectedCol === '__default__') {
      onUpdateSettings({ defaultRule: merged });
    } else {
      onUpdateSettings({ perColumn: { ...perColumn, [selectedCol]: merged } });
    }
  };

  const previewCuts = (colName: string) => {
    const rule = perColumn[colName] || defaultRule;
    if (rule.method === 'keep') return 'keep numeric';
    if (rule.method === 'remove') return 'remove';
    const nums = table.rows.map((r) => r[colName]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const cuts = computeCutPoints(nums, rule);
    return cuts.join(', ');
  };

  return (
    <div className="p-2.5 flex gap-2.5 h-full text-[11.5px]">
      {/* Left list of numeric variables with live cut preview (exact Textbook p.75 look!) */}
      <div className="flex-1 flex flex-col bg-white border border-[#CCCCCC] rounded-xs overflow-y-auto p-1 space-y-0.5">
        <div
          onClick={() => setSelectedCol('__default__')}
          className={`px-2 py-1 rounded-xs cursor-pointer font-semibold ${
            selectedCol === '__default__' ? 'bg-[#DCEBFB]' : 'hover:bg-[#F3F8FD]'
          }`}
        >
          ★ Default setting: {defaultRule.method}
        </div>
        {numCols.map((c) => {
          const isSel = selectedCol === c.name;
          return (
            <div
              key={c.name}
              onClick={() => setSelectedCol(c.name)}
              className={`px-2 py-1 rounded-xs cursor-pointer flex items-center gap-1.5 ${
                isSel ? 'bg-[#DCEBFB] font-semibold' : 'hover:bg-[#F3F8FD]'
              }`}
            >
              <TypeBadge type="numeric" />
              <span className="truncate">
                {c.name}: <span className="text-[#555] font-normal">{previewCuts(c.name)}</span>
              </span>
            </div>
          );
        })}
      </div>

      {/* Right options */}
      <div className="w-[235px] orange-groupbox space-y-2 flex flex-col">
        <div className="orange-groupbox-title">
          {selectedCol === '__default__' ? 'Default Discretization' : selectedCol}
        </div>
        {(
          [
            ['keep', 'Keep numeric'],
            ['remove', 'Remove'],
            ['natural', 'Natural binning, desired bins:'],
            ['equal_freq', 'Equal frequency, intervals:'],
            ['equal_width', 'Equal width, intervals:'],
            ['custom', 'Custom cuts (comma):'],
          ] as [DiscretizeMethod, string][]
        ).map(([m, label]) => (
          <div key={m} className="space-y-1">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="radio" checked={activeRule.method === m} onChange={() => updateRule({ method: m })} />
              <span>{label}</span>
            </label>
            {activeRule.method === m && (m === 'natural' || m === 'equal_freq' || m === 'equal_width') && (
              <div className="pl-5">
                <input
                  type="number"
                  min={2}
                  max={15}
                  className="orange-input w-20"
                  value={activeRule.bins || 3}
                  onChange={(e) => updateRule({ bins: Math.max(2, Number(e.target.value)) })}
                />
              </div>
            )}
            {activeRule.method === m && m === 'custom' && (
              <div className="pl-5">
                <input
                  className="orange-input w-full"
                  placeholder="40, 60"
                  value={activeRule.customCuts || ''}
                  onChange={(e) => updateRule({ customCuts: e.target.value })}
                />
              </div>
            )}
          </div>
        ))}
        {selectedCol !== '__default__' && perColumn[selectedCol] && (
          <button
            className="orange-btn mt-auto"
            onClick={() => {
              const next = { ...perColumn };
              delete next[selectedCol];
              onUpdateSettings({ perColumn: next });
            }}
          >
            Use default setting
          </button>
        )}
      </div>
    </div>
  );
};

/* ==================== 8. PREPROCESS & CONCATENATE ==================== */
export const PreprocessWidget: React.FC<WidgetProps> = ({ settings, onUpdateSettings }) => (
  <div className="p-3 space-y-3 text-[11.5px]">
    <div className="orange-groupbox space-y-1.5">
      <div className="orange-groupbox-title">Normalize Features</div>
      {[
        ['none', 'No normalization'],
        ['minmax', 'Normalize to interval [0, 1] (정규화)'],
        ['standardize', 'Standardize to μ=0, σ²=1 (표준화)'],
      ].map(([id, label]) => (
        <label key={id} className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            checked={(settings.normalize || 'minmax') === id}
            onChange={() => onUpdateSettings({ normalize: id })}
          />
          <span>{label}</span>
        </label>
      ))}
    </div>
    <div className="orange-groupbox">
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={settings.impute !== false}
          onChange={(e) => onUpdateSettings({ impute: e.target.checked })}
        />
        <span>Impute missing values (Average / Most frequent)</span>
      </label>
    </div>
  </div>
);

export const ConcatenateWidget: React.FC<WidgetProps> = ({ nodeId }) => {
  const { getInputsForNode } = useOrangeStore();
  const inputs = getInputsForNode(nodeId);
  const primary = inputs['Primary Data']?.[0] as DataTable | undefined;
  const extras = (inputs['Additional Data'] || []) as DataTable[];
  return (
    <div className="p-4 text-[12px] space-y-2">
      <div className="orange-groupbox space-y-1">
        <div className="orange-groupbox-title">Connected Data Sources</div>
        <div>Primary Data: <strong>{primary ? `${primary.name} (${primary.rows.length} rows)` : 'Not connected'}</strong></div>
        <div>Additional Data: <strong>{extras.length} table(s)</strong></div>
      </div>
    </div>
  );
};
