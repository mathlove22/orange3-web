import React, { useMemo, useRef, useState } from 'react';
import { ColumnRole, ColumnType, DataTable } from '../types/orange';
import { useOrangeStore } from '../store/useOrangeStore';
import { BUILTIN_DATASETS, exportDataTable, parseTextTable, parseUploadedFile } from '../datasets';
import { computeColumnStats, getTableSummary } from '../engine/dataOps';
import { t } from '../i18n/translations';
import { Download, FolderOpen, RefreshCw, Trash2 } from 'lucide-react';

export interface WidgetProps {
  nodeId: string;
  settings: Record<string, any>;
  onUpdateSettings: (partial: Record<string, any>) => void;
}

const CLASS_COLORS = ['#1F77B4', '#FF7F0E', '#2CA02C', '#D62728', '#9467BD', '#8C564B', '#E377C2', '#17BECF'];

export function TypeBadge({ type }: { type: ColumnType }) {
  const map: Record<ColumnType, { label: string; bg: string }> = {
    numeric: { label: 'N', bg: '#4CAF50' },
    categorical: { label: 'C', bg: '#E55353' },
    text: { label: 'S', bg: '#888888' },
    datetime: { label: 'T', bg: '#3B82F6' },
  };
  const info = map[type] || map.text;
  return (
    <span
      className="inline-flex items-center justify-center w-4 h-4 rounded-xs text-[10px] font-bold text-white shrink-0"
      style={{ backgroundColor: info.bg }}
    >
      {info.label}
    </span>
  );
}

/* ==================== 1. FILE / CSV FILE IMPORT WIDGET ==================== */
export const FileWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime, language } = useOrangeStore();
  const table = runtime[nodeId]?.outputs?.['Data'] as DataTable | undefined;
  const fileRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState(settings.url || '');
  const [urlLoading, setUrlLoading] = useState(false);
  const [urlError, setUrlError] = useState('');

  const summary = useMemo(() => (table ? getTableSummary(table) : null), [table]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseUploadedFile(file);
      onUpdateSettings({
        sourceMode: 'upload',
        fileName: file.name,
        customTable: parsed,
        columnOverrides: {},
      });
    } catch (err: any) {
      alert(`Failed to parse file: ${err?.message || err}`);
    }
    e.target.value = '';
  };

  const handleLoadUrl = async () => {
    const u = urlInput.trim();
    if (!u) return;
    setUrlLoading(true);
    setUrlError('');
    try {
      // Support Google Sheets public share link -> auto CSV export URL!
      let fetchUrl = u;
      const gsMatch = u.match(/docs\.google\.com\/spreadsheets\/d\/([^/]+)/);
      if (gsMatch) {
        fetchUrl = `https://docs.google.com/spreadsheets/d/${gsMatch[1]}/export?format=csv`;
      }
      const resp = await fetch(fetchUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const text = await resp.text();
      const parsed = parseTextTable(text, u.split('/').pop() || 'url-data.csv');
      onUpdateSettings({
        sourceMode: 'url',
        url: u,
        fileName: parsed.name,
        customTable: parsed,
        columnOverrides: {},
      });
    } catch (err: any) {
      setUrlError(
        language === 'ko'
          ? `URL 불러오기 실패 (CORS 제한이거나 잘못된 주소): ${err?.message}`
          : `Failed to fetch URL (CORS or invalid URL): ${err?.message}`
      );
    } finally {
      setUrlLoading(false);
    }
  };

  const updateColOverride = (colName: string, field: 'type' | 'role', value: string) => {
    const overrides = { ...(settings.columnOverrides || {}) };
    overrides[colName] = { ...(overrides[colName] || {}), [field]: value };
    onUpdateSettings({ columnOverrides: overrides });
  };

  return (
    <div className="p-2.5 flex flex-col gap-2.5 h-full overflow-hidden">
      <input ref={fileRef} type="file" accept=".csv,.tsv,.tab,.xlsx,.xls" className="hidden" onChange={handleUpload} />

      {/* Source GroupBox */}
      <div className="orange-groupbox space-y-2">
        <div className="orange-groupbox-title">Source</div>
        <div className="flex items-center gap-1.5">
          <span className="w-10 text-[11px] font-medium text-[#444]">File:</span>
          <select
            className="orange-input flex-1"
            value={settings.sourceMode === 'builtin' ? settings.datasetId || 'iris' : '__custom__'}
            onChange={(e) => {
              if (e.target.value !== '__custom__') {
                const ds = BUILTIN_DATASETS.find((d) => d.id === e.target.value);
                onUpdateSettings({
                  sourceMode: 'builtin',
                  datasetId: e.target.value,
                  fileName: ds?.name || e.target.value,
                  customTable: null,
                  columnOverrides: {},
                });
              }
            }}
          >
            {settings.sourceMode !== 'builtin' && <option value="__custom__">{settings.fileName}</option>}
            <optgroup label="Orange3 Default Datasets (기본 내장)">
              {BUILTIN_DATASETS.filter((d) => d.group === 'documentation').map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.titleKo})
                </option>
              ))}
            </optgroup>
            <optgroup label="Textbook Labs (교과서 실습 데이터)">
              {BUILTIN_DATASETS.filter((d) => d.group === 'textbook' && d.id !== 'galaxy-images').map((d) => (
                <option key={d.id} value={d.id}>
                  {d.titleKo}
                </option>
              ))}
            </optgroup>
            <optgroup label="Text Corpora (텍스트 코퍼스)">
              {BUILTIN_DATASETS.filter((d) => d.group === 'text').map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.titleKo})
                </option>
              ))}
            </optgroup>
          </select>
          <button
            className="orange-btn flex items-center gap-1"
            onClick={() => fileRef.current?.click()}
            title="Upload local CSV, Excel (.xlsx), or Orange (.tab) file"
          >
            <FolderOpen size={13} /> ...
          </button>
        </div>

        {/* URL input (Textbook p.193 Google Form/Sheet URL) */}
        <div className="flex items-center gap-1.5">
          <span className="w-10 text-[11px] font-medium text-[#444]">URL:</span>
          <input
            className="orange-input flex-1"
            placeholder="https://... (CSV or Google Sheets link)"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLoadUrl()}
          />
          <button className="orange-btn flex items-center gap-1" onClick={handleLoadUrl} disabled={urlLoading}>
            <RefreshCw size={12} className={urlLoading ? 'animate-spin' : ''} />
            {urlLoading ? '...' : 'Reload'}
          </button>
        </div>
        {urlError && <div className="text-[10.5px] text-red-600">{urlError}</div>}
      </div>

      {/* Info Box */}
      {summary && (
        <div className="orange-groupbox text-[11px] leading-relaxed">
          <div className="orange-groupbox-title">Info</div>
          <div>
            <strong>{summary.instances.toLocaleString()}</strong> {t(language, 'instances')}
          </div>
          <div>
            <strong>{summary.features}</strong> {t(language, 'features')} ({summary.missingPct.toFixed(1)}% {t(language, 'missingValues')})
          </div>
          <div>
            {summary.targetName ? `Target: ${summary.targetName} (${summary.targetType})` : 'Data has no target variable.'}
          </div>
          <div>
            <strong>{summary.metas}</strong> meta attributes
          </div>
        </div>
      )}

      {/* Columns Editor (Exact Orange3 File columns table — p.71, p.74, p.202) */}
      <div className="orange-groupbox flex-1 min-h-0 flex flex-col">
        <div className="orange-groupbox-title">Columns (Click Type / Role to edit)</div>
        <div className="flex-1 overflow-y-auto bg-white border border-[#CCCCCC] rounded-xs">
          <table className="w-full text-[11px] border-collapse">
            <thead className="sticky top-0 bg-[#EFEFEF] border-b border-[#CCCCCC]">
              <tr className="text-left">
                <th className="py-1 px-1.5 w-7">#</th>
                <th className="py-1 px-1.5">Name</th>
                <th className="py-1 px-1.5 w-28">Type</th>
                <th className="py-1 px-1.5 w-24">Role</th>
                <th className="py-1 px-1.5">Values</th>
              </tr>
            </thead>
            <tbody>
              {table?.columns.map((col, idx) => (
                <tr key={col.name} className="border-b border-[#EFEFEF] hover:bg-[#F3F8FD]">
                  <td className="py-1 px-1.5 text-[#888]">{idx + 1}</td>
                  <td className="py-1 px-1.5 font-medium truncate max-w-[140px]" title={col.name}>
                    {col.name}
                  </td>
                  <td className="py-1 px-1.5">
                    <div className="flex items-center gap-1">
                      <TypeBadge type={col.type} />
                      <select
                        className="text-[11px] bg-transparent outline-none cursor-pointer"
                        value={col.type}
                        onChange={(e) => updateColOverride(col.name, 'type', e.target.value)}
                      >
                        <option value="numeric">numeric</option>
                        <option value="categorical">categorical</option>
                        <option value="text">text</option>
                        <option value="datetime">datetime</option>
                      </select>
                    </div>
                  </td>
                  <td className="py-1 px-1.5">
                    <select
                      className={`text-[11px] rounded px-1 py-0.5 cursor-pointer outline-none ${
                        col.role === 'target'
                          ? 'bg-[#FFE5CC] font-semibold text-[#A04B00]'
                          : col.role === 'skip'
                          ? 'bg-[#EEEEEE] text-[#888] line-through'
                          : col.role === 'meta'
                          ? 'bg-[#E5F0FF] text-[#1D5499]'
                          : 'bg-transparent'
                      }`}
                      value={col.role}
                      onChange={(e) => updateColOverride(col.name, 'role', e.target.value)}
                    >
                      <option value="feature">feature</option>
                      <option value="target">target</option>
                      <option value="meta">meta</option>
                      <option value="skip">skip</option>
                    </select>
                  </td>
                  <td className="py-1 px-1.5 text-[#777] truncate max-w-[120px]">
                    {col.values ? col.values.slice(0, 4).join(', ') + (col.values.length > 4 ? '…' : '') : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <button className="orange-btn" onClick={() => onUpdateSettings({ columnOverrides: {} })}>
            {t(language, 'reset')}
          </button>
          <span className="text-[10.5px] text-[#777]">
            {language === 'ko' ? '변경사항 자동 적용됨' : 'Changes applied automatically'}
          </span>
        </div>
      </div>
    </div>
  );
};

/* ==================== 2. DATASETS WIDGET ==================== */
export const DatasetsWidget: React.FC<WidgetProps> = ({ settings, onUpdateSettings }) => {
  const { language } = useOrangeStore();
  const [filter, setFilter] = useState('');
  const [tab, setTab] = useState<'all' | 'documentation' | 'text' | 'textbook'>('all');

  const list = BUILTIN_DATASETS.filter((d) => {
    if (tab !== 'all' && d.group !== tab) return false;
    if (!filter.trim()) return true;
    const q = filter.toLowerCase();
    return d.name.toLowerCase().includes(q) || d.titleKo.toLowerCase().includes(q) || d.descriptionKo.toLowerCase().includes(q);
  });

  const active = BUILTIN_DATASETS.find((d) => d.id === (settings.datasetId || 'iris'));

  return (
    <div className="p-2.5 flex flex-col gap-2 h-full">
      <div className="flex items-center gap-2">
        <input
          className="orange-input flex-1"
          placeholder={language === 'ko' ? '데이터셋 이름 검색...' : 'Filter datasets...'}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <div className="flex bg-[#E4E4E4] rounded p-0.5 text-[11px]">
          {[
            ['all', 'All'],
            ['documentation', 'Orange 기본'],
            ['text', '텍스트'],
            ['textbook', '교과서'],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id as any)}
              className={`px-2 py-0.5 rounded-sm ${tab === id ? 'bg-white font-semibold text-[#C86000]' : 'text-[#555]'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-white border border-[#CCCCCC] rounded-xs">
        <table className="w-full text-[11.5px] border-collapse">
          <thead className="sticky top-0 bg-[#EFEFEF] border-b border-[#CCCCCC]">
            <tr className="text-left">
              <th className="py-1.5 px-2">Title</th>
              <th className="py-1.5 px-2 w-16 text-right">Instances</th>
              <th className="py-1.5 px-2 w-16 text-right">Vars</th>
              <th className="py-1.5 px-2 w-36">Target</th>
            </tr>
          </thead>
          <tbody>
            {list.map((d) => {
              const sel = d.id === (settings.datasetId || 'iris');
              return (
                <tr
                  key={d.id}
                  onClick={() => onUpdateSettings({ datasetId: d.id })}
                  className={`border-b border-[#EFEFEF] cursor-pointer ${
                    sel ? 'bg-[#DCEBFB] font-semibold' : 'hover:bg-[#F5F9FE]'
                  }`}
                >
                  <td className="py-1.5 px-2">
                    <div>{language === 'en' ? d.name : d.titleKo}</div>
                  </td>
                  <td className="py-1.5 px-2 text-right font-mono">{d.instances}</td>
                  <td className="py-1.5 px-2 text-right font-mono">{d.variables}</td>
                  <td className="py-1.5 px-2 text-[#555] truncate">{d.target}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {active && (
        <div className="orange-groupbox text-[11px] bg-white">
          <div className="font-semibold text-[#222]">
            {active.name} — {active.titleKo}
          </div>
          <div className="text-[#555] mt-0.5">{language === 'ko' ? active.descriptionKo : active.description}</div>
        </div>
      )}
    </div>
  );
};

/* ==================== 3. DATA TABLE WIDGET ==================== */
export const DataTableWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(0);
  const pageSize = 150;

  const activeCols = useMemo(() => {
    if (!table) return [];
    const visible = table.columns.filter((c) => c.role !== 'skip');
    // Orange3 orders Target -> Metas -> Features
    const targets = visible.filter((c) => c.role === 'target');
    const metas = visible.filter((c) => c.role === 'meta');
    const feats = visible.filter((c) => c.role === 'feature');
    return [...targets, ...metas, ...feats];
  }, [table]);

  const numericRanges = useMemo(() => {
    const map: Record<string, { min: number; max: number }> = {};
    if (!table) return map;
    for (const c of activeCols) {
      if (c.type !== 'numeric') continue;
      let min = Infinity,
        max = -Infinity;
      for (const r of table.rows) {
        const v = r[c.name];
        if (typeof v === 'number' && Number.isFinite(v)) {
          if (v < min) min = v;
          if (v > max) max = v;
        }
      }
      if (Number.isFinite(min)) map[c.name] = { min, max };
    }
    return map;
  }, [table, activeCols]);

  const indexedRows = useMemo(() => {
    if (!table) return [];
    const arr = table.rows.map((row, origIdx) => ({ row, origIdx }));
    if (sortCol) {
      arr.sort((a, b) => {
        const va = a.row[sortCol];
        const vb = b.row[sortCol];
        if (va === null || va === undefined) return 1;
        if (vb === null || vb === undefined) return -1;
        if (typeof va === 'number' && typeof vb === 'number') return sortAsc ? va - vb : vb - va;
        return sortAsc ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
      });
    }
    return arr;
  }, [table, sortCol, sortAsc]);

  if (!table) {
    return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;
  }

  const summary = getTableSummary(table);
  const selectedSet = new Set<number>(settings.selectedRowIndices || []);
  const targetCol = table.columns.find((c) => c.role === 'target' && c.type === 'categorical');
  const classColorMap = new Map<string, string>();
  targetCol?.values?.forEach((v, i) => classColorMap.set(v, CLASS_COLORS[i % CLASS_COLORS.length]));

  const toggleRow = (origIdx: number, multi: boolean) => {
    const next = new Set(multi ? selectedSet : []);
    if (selectedSet.has(origIdx)) next.delete(origIdx);
    else next.add(origIdx);
    onUpdateSettings({ selectedRowIndices: Array.from(next).sort((a, b) => a - b) });
  };

  const pageRows = indexedRows.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.max(1, Math.ceil(indexedRows.length / pageSize));

  return (
    <div className="flex h-full min-h-0">
      {/* Left Sidebar (exact Orange3 Data Table sidebar) */}
      <div className="w-[185px] shrink-0 p-2 border-r border-[#CCCCCC] bg-[#F2F2F2] flex flex-col gap-2 overflow-y-auto">
        <div className="orange-groupbox text-[11px] space-y-0.5">
          <div className="orange-groupbox-title">Info</div>
          <div>{summary.instances.toLocaleString()} instances</div>
          <div>{summary.features} features</div>
          <div>{summary.targetName ? `Target: ${summary.targetName}` : 'No target variable'}</div>
          <div>{summary.metas} meta attributes</div>
          {selectedSet.size > 0 && (
            <div className="text-[#1D5499] font-semibold pt-1">Selected: {selectedSet.size} rows</div>
          )}
        </div>

        <div className="orange-groupbox text-[11px] space-y-1.5">
          <div className="orange-groupbox-title">Variables</div>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.visualizeNumeric !== false}
              onChange={(e) => onUpdateSettings({ visualizeNumeric: e.target.checked })}
            />
            <span>Visualize numeric values</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.colorByClass !== false}
              onChange={(e) => onUpdateSettings({ colorByClass: e.target.checked })}
            />
            <span>Color by instance classes</span>
          </label>
        </div>

        <div className="mt-auto space-y-1.5">
          <button
            className="orange-btn w-full"
            onClick={() => {
              setSortCol(null);
              setPage(0);
            }}
          >
            Restore Original Order
          </button>
          {selectedSet.size > 0 && (
            <button className="orange-btn w-full" onClick={() => onUpdateSettings({ selectedRowIndices: [] })}>
              Clear Selection
            </button>
          )}
        </div>
      </div>

      {/* Right Spreadsheet */}
      <div className="flex-1 min-w-0 flex flex-col bg-white">
        <div className="flex-1 overflow-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead className="sticky top-0 z-10 bg-[#EFEFEF] border-b border-[#C6C6C6]">
              <tr>
                <th className="py-1 px-2 border-r border-[#DCDCDC] w-10 text-right text-[#777]">#</th>
                {activeCols.map((c) => (
                  <th
                    key={c.name}
                    onClick={() => {
                      if (sortCol === c.name) setSortAsc(!sortAsc);
                      else {
                        setSortCol(c.name);
                        setSortAsc(true);
                      }
                    }}
                    className={`py-1 px-2 border-r border-[#DCDCDC] text-left cursor-pointer hover:bg-[#E2ECF7] whitespace-nowrap ${
                      c.role === 'target' ? 'bg-[#E5E5E5] font-bold' : c.role === 'meta' ? 'bg-[#F7F3E3]' : ''
                    }`}
                  >
                    {c.name} {sortCol === c.name ? (sortAsc ? '▲' : '▼') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.map(({ row, origIdx }) => {
                const isSel = selectedSet.has(origIdx);
                const clsColor =
                  settings.colorByClass !== false && targetCol
                    ? classColorMap.get(String(row[targetCol.name] ?? '')) || '#4A90E2'
                    : '#4A90E2';

                return (
                  <tr
                    key={origIdx}
                    onClick={(e) => toggleRow(origIdx, e.ctrlKey || e.metaKey || e.shiftKey)}
                    className={`border-b border-[#EFEFEF] cursor-pointer ${
                      isSel ? 'bg-[#C9E2FB]' : 'hover:bg-[#F5F9FE]'
                    }`}
                  >
                    <td className="py-0.5 px-2 border-r border-[#EFEFEF] text-right text-[#888] font-mono">
                      {origIdx + 1}
                    </td>
                    {activeCols.map((c) => {
                      const val = row[c.name];
                      const missing = val === null || val === undefined || val === '';
                      const rng = numericRanges[c.name];
                      const pct =
                        !missing && c.type === 'numeric' && rng && rng.max > rng.min
                          ? ((Number(val) - rng.min) / (rng.max - rng.min)) * 100
                          : 0;
                      const isDataUrl = typeof val === 'string' && val.startsWith('data:image');
                      return (
                        <td
                          key={c.name}
                          className={`py-0.5 px-2 border-r border-[#EFEFEF] relative whitespace-nowrap max-w-[200px] truncate ${
                            c.role === 'target' ? 'bg-[#ECECEC]/70 font-medium' : ''
                          } ${c.type === 'numeric' ? 'text-right font-mono' : ''}`}
                        >
                          {settings.visualizeNumeric !== false && c.type === 'numeric' && !missing && (
                            <div
                              className="absolute left-0 top-0.5 bottom-0.5 opacity-25 pointer-events-none rounded-r-xs"
                              style={{ width: `${Math.max(2, pct)}%`, backgroundColor: clsColor }}
                            />
                          )}
                          <span className="relative z-1">
                            {missing ? (
                              <span className="text-[#BBB]">?</span>
                            ) : isDataUrl ? (
                              <img src={val as string} alt="" className="h-5 w-5 object-cover inline rounded-xs" />
                            ) : (
                              String(val)
                            )}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination for large tables */}
        {totalPages > 1 && (
          <div className="px-2 py-1 bg-[#F5F5F5] border-t border-[#DCDCDC] flex items-center justify-between text-[11px]">
            <span>
              Rows {page * pageSize + 1}–{Math.min(indexedRows.length, (page + 1) * pageSize)} of {indexedRows.length}
            </span>
            <div className="flex gap-1">
              <button className="orange-btn py-0" disabled={page === 0} onClick={() => setPage(page - 1)}>
                Prev
              </button>
              <button className="orange-btn py-0" disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)}>
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== 4. FEATURE STATISTICS WIDGET (Textbook p.71-72) ==================== */
export const FeatureStatisticsWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;

  const statsList = useMemo(() => {
    if (!table) return [];
    return table.columns.filter((c) => c.role !== 'skip').map((c) => computeColumnStats(table, c));
  }, [table]);

  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const colorCol = settings.colorBy || '(None)';
  const selectedCols = new Set<string>(settings.selectedColumns || []);

  const toggleCol = (name: string) => {
    const next = new Set(selectedCols);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    onUpdateSettings({ selectedColumns: Array.from(next) });
  };

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="flex-1 overflow-auto">
        <table className="w-full text-[11px] border-collapse">
          <thead className="sticky top-0 bg-[#EFEFEF] border-b border-[#C6C6C6]">
            <tr className="text-left">
              <th className="py-1.5 px-2">Name</th>
              <th className="py-1.5 px-2 w-[150px]">Distribution</th>
              <th className="py-1.5 px-2 text-right">Center</th>
              <th className="py-1.5 px-2 text-right">Dispersion</th>
              <th className="py-1.5 px-2 text-right">Min</th>
              <th className="py-1.5 px-2 text-right">Max</th>
              <th className="py-1.5 px-2 text-right">Missing</th>
            </tr>
          </thead>
          <tbody>
            {statsList.map((st) => {
              const maxBin = Math.max(1, ...(st.histogram?.map((h) => h.count) || [1]));
              const isSel = selectedCols.has(st.name);
              return (
                <tr
                  key={st.name}
                  onClick={() => toggleCol(st.name)}
                  className={`border-b border-[#EAEAEA] cursor-pointer ${
                    isSel ? 'bg-[#DCEBFB]' : 'hover:bg-[#F5F9FE]'
                  }`}
                >
                  <td className="py-1.5 px-2 font-medium">
                    <div className="flex items-center gap-1.5">
                      <TypeBadge type={st.type} />
                      <span>{st.name}</span>
                    </div>
                  </td>
                  <td className="py-1 px-2">
                    <svg width="136" height="32" className="block">
                      {st.histogram?.map((bin, i) => {
                        const w = 136 / Math.max(1, st.histogram!.length);
                        const h = (bin.count / maxBin) * 28;
                        return (
                          <rect
                            key={i}
                            x={i * w + 0.5}
                            y={30 - h}
                            width={Math.max(2, w - 1.5)}
                            height={h}
                            fill={colorCol !== '(None)' ? '#3B7DDD' : '#6A9BD1'}
                          />
                        );
                      })}
                    </svg>
                  </td>
                  <td className="py-1.5 px-2 text-right font-mono">
                    {st.mean !== undefined ? st.mean.toFixed(2) : st.mode ?? '-'}
                  </td>
                  <td className="py-1.5 px-2 text-right font-mono">
                    {st.dispersion !== undefined ? st.dispersion.toFixed(2) : '-'}
                  </td>
                  <td className="py-1.5 px-2 text-right font-mono">{st.min !== undefined ? st.min.toFixed(2) : '-'}</td>
                  <td className="py-1.5 px-2 text-right font-mono">{st.max !== undefined ? st.max.toFixed(2) : '-'}</td>
                  <td
                    className={`py-1.5 px-2 text-right font-mono ${
                      st.missing > 0 ? 'text-[#C62828] font-bold bg-[#FFF0F0]' : 'text-[#555]'
                    }`}
                  >
                    {st.missing} ({st.missingPct.toFixed(1)}%)
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Bottom Color selector (matches textbook p.71 bottom bar) */}
      <div className="px-3 py-1.5 bg-[#F2F2F2] border-t border-[#CCCCCC] flex items-center gap-2 text-[11.5px]">
        <span className="font-medium text-[#444]">Color:</span>
        <select
          className="orange-input w-56"
          value={colorCol}
          onChange={(e) => onUpdateSettings({ colorBy: e.target.value })}
        >
          <option value="(None)">(None)</option>
          {table.columns
            .filter((c) => c.role !== 'skip')
            .map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
        </select>
      </div>
    </div>
  );
};

/* ==================== 5. DATA INFO WIDGET ==================== */
export const DataInfoWidget: React.FC<WidgetProps> = ({ nodeId }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;
  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;
  const s = getTableSummary(table);
  return (
    <div className="p-3 space-y-2.5 text-[12px]">
      <div className="orange-groupbox space-y-1">
        <div className="orange-groupbox-title">Data Set Size</div>
        <div>Name: <strong>{table.name}</strong></div>
        <div>Rows (Instances): <strong>{s.instances.toLocaleString()}</strong></div>
        <div>Columns: <strong>{table.columns.length}</strong></div>
        <div>Missing values: <strong>{s.missingCells}</strong> ({s.missingPct.toFixed(2)}%)</div>
      </div>
      <div className="orange-groupbox space-y-1">
        <div className="orange-groupbox-title">Variables</div>
        <div>Features: <strong>{s.features}</strong></div>
        <div>Target: <strong>{s.targetName || 'None'}</strong></div>
        <div>Metas: <strong>{s.metas}</strong></div>
      </div>
    </div>
  );
};

/* ==================== 6. PAINT DATA WIDGET ==================== */
export const PaintDataWidget: React.FC<WidgetProps> = ({ settings, onUpdateSettings }) => {
  const points: { x: number; y: number; c: string }[] = settings.points || [];
  const activeClass: string = settings.activeClass || 'C1';
  const classes = ['C1', 'C2', 'C3', 'C4'];
  const svgRef = useRef<SVGSVGElement>(null);

  const addPointAt = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, (1 - (e.clientY - rect.top) / rect.height) * 100));
    if (settings.tool === 'brush') {
      const burst = Array.from({ length: 4 }, () => ({
        x: Math.max(0, Math.min(100, x + (Math.random() - 0.5) * 6)),
        y: Math.max(0, Math.min(100, y + (Math.random() - 0.5) * 6)),
        c: activeClass,
      }));
      onUpdateSettings({ points: [...points, ...burst] });
    } else {
      onUpdateSettings({ points: [...points, { x, y, c: activeClass }] });
    }
  };

  return (
    <div className="flex h-full">
      <div className="w-[155px] p-2.5 border-r border-[#CCCCCC] bg-[#F2F2F2] flex flex-col gap-2.5">
        <div className="orange-groupbox space-y-1">
          <div className="orange-groupbox-title">Class</div>
          {classes.map((c, idx) => (
            <button
              key={c}
              onClick={() => onUpdateSettings({ activeClass: c })}
              className={`w-full px-2 py-1 rounded text-left text-[11.5px] flex items-center gap-2 ${
                activeClass === c ? 'bg-[#DCEBFB] font-semibold' : 'hover:bg-[#E8E8E8]'
              }`}
            >
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: CLASS_COLORS[idx] }} />
              <span>{c}</span>
            </button>
          ))}
        </div>

        <div className="orange-groupbox space-y-1">
          <div className="orange-groupbox-title">Tool</div>
          <label className="flex items-center gap-1.5 text-[11.5px] cursor-pointer">
            <input
              type="radio"
              checked={settings.tool === 'brush'}
              onChange={() => onUpdateSettings({ tool: 'brush' })}
            />
            Brush (4 pts)
          </label>
          <label className="flex items-center gap-1.5 text-[11.5px] cursor-pointer">
            <input
              type="radio"
              checked={settings.tool === 'put'}
              onChange={() => onUpdateSettings({ tool: 'put' })}
            />
            Put (1 pt)
          </label>
        </div>

        <button className="orange-btn mt-auto flex items-center justify-center gap-1" onClick={() => onUpdateSettings({ points: [] })}>
          <Trash2 size={12} /> Clear ({points.length})
        </button>
      </div>

      <div className="flex-1 p-3 bg-white flex flex-col">
        <div className="text-[11px] text-[#666] mb-1">Click anywhere on the canvas to paint points (x, y)</div>
        <svg
          ref={svgRef}
          onClick={addPointAt}
          className="flex-1 w-full border border-[#CCCCCC] rounded bg-[#FAFAFA] cursor-crosshair"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {[20, 40, 60, 80].map((v) => (
            <g key={v}>
              <line x1={v} y1={0} x2={v} y2={100} stroke="#ECECEC" strokeWidth={0.4} />
              <line x1={0} y1={v} x2={100} y2={v} stroke="#ECECEC" strokeWidth={0.4} />
            </g>
          ))}
          {points.map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={100 - p.y}
              r={1.6}
              fill={CLASS_COLORS[classes.indexOf(p.c) % CLASS_COLORS.length]}
              fillOpacity={0.85}
            />
          ))}
        </svg>
      </div>
    </div>
  );
};

/* ==================== 7. RANK WIDGET ==================== */
export const RankWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime, language } = useOrangeStore();
  const ranks = runtime[nodeId]?.outputs?.['_ranks'] as { feature: string; score: number; metric: string }[] | undefined;
  if (!ranks) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;
  const maxScore = Math.max(0.001, ...ranks.map((r) => r.score));
  return (
    <div className="p-3 flex flex-col gap-2.5 h-full">
      <div className="flex items-center gap-2 text-[11.5px]">
        <span>Select top N attributes:</span>
        <input
          type="number"
          min={1}
          max={ranks.length}
          className="orange-input w-16"
          value={settings.selectTopN ?? 5}
          onChange={(e) => onUpdateSettings({ selectTopN: Math.max(1, Number(e.target.value)) })}
        />
      </div>
      <div className="flex-1 overflow-auto bg-white border border-[#CCCCCC] rounded-xs">
        <table className="w-full text-[11.5px] border-collapse">
          <thead className="bg-[#EFEFEF] border-b border-[#CCCCCC]">
            <tr className="text-left">
              <th className="py-1.5 px-2">#</th>
              <th className="py-1.5 px-2">Feature</th>
              <th className="py-1.5 px-2 w-48">{ranks[0]?.metric || 'Score'}</th>
            </tr>
          </thead>
          <tbody>
            {ranks.map((r, i) => (
              <tr key={r.feature} className={`border-b border-[#EFEFEF] ${i < (settings.selectTopN ?? 5) ? 'bg-[#F0F7FF]' : ''}`}>
                <td className="py-1 px-2 text-[#777]">{i + 1}</td>
                <td className="py-1 px-2 font-medium">{r.feature}</td>
                <td className="py-1 px-2">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-3 bg-[#EFEFEF] rounded-xs overflow-hidden">
                      <div className="h-full bg-[#4A90E2]" style={{ width: `${(r.score / maxScore) * 100}%` }} />
                    </div>
                    <span className="font-mono w-12 text-right">{r.score.toFixed(3)}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ==================== 8. SAVE DATA WIDGET ==================== */
export const SaveDataWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;

  const handleDownload = () => {
    if (!table) return;
    const fmt = (settings.format || 'csv') as 'csv' | 'xlsx' | 'tab';
    const blob = exportDataTable(table, fmt);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${settings.filename || 'orange-data'}.${fmt}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  return (
    <div className="p-4 space-y-3">
      <div className="orange-groupbox space-y-2">
        <div className="orange-groupbox-title">Export Settings</div>
        <div className="flex items-center gap-2">
          <span className="w-20 text-[11.5px]">File name:</span>
          <input
            className="orange-input flex-1"
            value={settings.filename || 'orange-data'}
            onChange={(e) => onUpdateSettings({ filename: e.target.value })}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="w-20 text-[11.5px]">Format:</span>
          <select
            className="orange-input flex-1"
            value={settings.format || 'csv'}
            onChange={(e) => onUpdateSettings({ format: e.target.value })}
          >
            <option value="csv">Comma-separated values (.csv)</option>
            <option value="xlsx">Microsoft Excel (.xlsx)</option>
            <option value="tab">Orange Tab-delimited (.tab)</option>
          </select>
        </div>
      </div>
      <button className="orange-btn orange-btn-primary w-full py-1.5 flex items-center justify-center gap-1.5" onClick={handleDownload}>
        <Download size={14} /> Save ({table.rows.length} rows)
      </button>
    </div>
  );
};
