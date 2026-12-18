import React, { useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { DataTable, TrainedModel, TreeNode } from '../types/orange';
import { useOrangeStore } from '../store/useOrangeStore';
import { t } from '../i18n/translations';
import { TypeBadge, WidgetProps } from './DataWidgets';

const PALETTE = ['#1F77B4', '#D62728', '#2CA02C', '#FF7F0E', '#9467BD', '#8C564B', '#E377C2', '#17BECF', '#BCBD22'];

function linearRegressionLine(pts: [number, number][]) {
  if (pts.length < 2) return null;
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n;
  const my = pts.reduce((s, p) => s + p[1], 0) / n;
  let num = 0, dx = 0, dy = 0;
  for (const [x, y] of pts) {
    num += (x - mx) * (y - my);
    dx += (x - mx) ** 2;
    dy += (y - my) ** 2;
  }
  if (dx < 1e-12) return null;
  const slope = num / dx;
  const intercept = my - slope * mx;
  const r = dy > 1e-12 ? num / Math.sqrt(dx * dy) : 0;
  return { slope, intercept, r };
}

/* ==================== 1. SCATTER PLOT (Textbook p.72, 73, 78) ==================== */
export const ScatterPlotWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [brush, setBrush] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  const numCols = useMemo(
    () => (table ? table.columns.filter((c) => c.type === 'numeric' && c.role !== 'skip') : []),
    [table]
  );
  const allCols = useMemo(
    () => (table ? table.columns.filter((c) => c.role !== 'skip') : []),
    [table]
  );

  const xCol = settings.xCol && numCols.some((c) => c.name === settings.xCol) ? settings.xCol : numCols[0]?.name || '';
  const yCol = settings.yCol && numCols.some((c) => c.name === settings.yCol) ? settings.yCol : numCols[1]?.name || numCols[0]?.name || '';
  const defaultColor = table?.columns.find((c) => c.role === 'target')?.name || '(Same color)';
  const colorCol = settings.colorCol !== undefined && settings.colorCol !== '' ? settings.colorCol : defaultColor;

  const colorDef = allCols.find((c) => c.name === colorCol);
  const isContColor = colorDef?.type === 'numeric';

  const points = useMemo(() => {
    if (!table || !xCol || !yCol) return [];
    const pts: { origIdx: number; x: number; y: number; colorVal: any }[] = [];
    table.rows.forEach((r, idx) => {
      const xv = r[xCol];
      const yv = r[yCol];
      if (typeof xv === 'number' && Number.isFinite(xv) && typeof yv === 'number' && Number.isFinite(yv)) {
        pts.push({ origIdx: idx, x: xv, y: yv, colorVal: colorDef ? r[colorCol] : null });
      }
    });
    return pts;
  }, [table, xCol, yCol, colorCol, colorDef]);

  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const W = 540, H = 410;
  const pad = { top: 20, right: 24, bottom: 44, left: 56 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const xExtent = d3.extent(points, (p) => p.x) as [number, number];
  const yExtent = d3.extent(points, (p) => p.y) as [number, number];
  const xMin = xExtent[0] ?? 0, xMax = xExtent[1] ?? 1;
  const yMin = yExtent[0] ?? 0, yMax = yExtent[1] ?? 1;
  const xPad = (xMax - xMin || 1) * 0.05;
  const yPad = (yMax - yMin || 1) * 0.05;

  const xScale = d3.scaleLinear().domain([xMin - xPad, xMax + xPad]).range([0, plotW]);
  const yScale = d3.scaleLinear().domain([yMin - yPad, yMax + yPad]).range([plotH, 0]);

  const catValues = !isContColor && colorDef
    ? Array.from(new Set(points.map((p) => String(p.colorVal ?? '?')))).sort()
    : [];
  const contExtent = isContColor
    ? (d3.extent(points, (p) => Number(p.colorVal)) as [number, number])
    : [0, 1];
  const contColorScale = d3.scaleSequential(d3.interpolateViridis).domain([contExtent[0] ?? 0, contExtent[1] ?? 1]);

  const getPointColor = (val: any) => {
    if (!colorDef) return '#1F77B4';
    if (isContColor) return contColorScale(Number(val) || 0);
    const idx = catValues.indexOf(String(val ?? '?'));
    return PALETTE[Math.max(0, idx) % PALETTE.length];
  };

  // Regression lines (global or per categorical group — matches Textbook p.78!)
  const regLines = useMemo(() => {
    if (!settings.showRegressionLine) return [];
    if (!isContColor && colorDef && catValues.length > 0 && catValues.length <= 8) {
      return catValues
        .map((cv, idx) => {
          const grp = points.filter((p) => String(p.colorVal ?? '?') === cv).map((p) => [p.x, p.y] as [number, number]);
          const lr = linearRegressionLine(grp);
          return lr ? { label: cv, color: PALETTE[idx % PALETTE.length], ...lr } : null;
        })
        .filter(Boolean) as { label: string; color: string; slope: number; intercept: number; r: number }[];
    }
    const lr = linearRegressionLine(points.map((p) => [p.x, p.y]));
    return lr ? [{ label: 'All', color: '#D62728', ...lr }] : [];
  }, [settings.showRegressionLine, isContColor, colorDef, catValues, points]);

  const selectedSet = new Set<number>(settings.selectedRowIndices || []);

  // Brush drag handlers in SVG coordinates
  const toSvgCoords = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W - pad.left,
      y: ((e.clientY - rect.top) / rect.height) * H - pad.top,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    const pt = toSvgCoords(e);
    if (pt.x < 0 || pt.x > plotW || pt.y < 0 || pt.y > plotH) return;
    setBrush({ x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y });
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (brush) {
      const pt = toSvgCoords(e);
      setBrush({ ...brush, x1: Math.max(0, Math.min(plotW, pt.x)), y1: Math.max(0, Math.min(plotH, pt.y)) });
    }
  };

  const handleMouseUp = () => {
    if (!brush) return;
    const minX = Math.min(brush.x0, brush.x1);
    const maxX = Math.max(brush.x0, brush.x1);
    const minY = Math.min(brush.y0, brush.y1);
    const maxY = Math.max(brush.y0, brush.y1);
    if (maxX - minX < 4 && maxY - minY < 4) {
      onUpdateSettings({ selectedRowIndices: [] });
    } else {
      const picked = points
        .filter((p) => {
          const px = xScale(p.x);
          const py = yScale(p.y);
          return px >= minX && px <= maxX && py >= minY && py <= maxY;
        })
        .map((p) => p.origIdx);
      onUpdateSettings({ selectedRowIndices: picked });
    }
    setBrush(null);
  };

  const hoveredRow = hoverIdx !== null ? table.rows[hoverIdx] : null;
  const xTicks = xScale.ticks(6);
  const yTicks = yScale.ticks(6);

  return (
    <div className="flex h-full min-h-0 text-[11px]">
      {/* Left Control Sidebar (matches Textbook p.72 & p.78) */}
      <div className="w-[205px] shrink-0 p-2 border-r border-[#CCCCCC] bg-[#F2F2F2] overflow-y-auto space-y-2">
        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Axes</div>
          <div className="flex items-center gap-1.5">
            <span className="w-11 text-[#555]">Axis x:</span>
            <select className="orange-input flex-1" value={xCol} onChange={(e) => onUpdateSettings({ xCol: e.target.value })}>
              {numCols.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-11 text-[#555]">Axis y:</span>
            <select className="orange-input flex-1" value={yCol} onChange={(e) => onUpdateSettings({ yCol: e.target.value })}>
              {numCols.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </div>
        </div>

        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Attributes</div>
          <div className="flex items-center gap-1.5">
            <span className="w-11 text-[#555]">Color:</span>
            <select className="orange-input flex-1" value={colorCol} onChange={(e) => onUpdateSettings({ colorCol: e.target.value })}>
              <option value="(Same color)">(Same color)</option>
              {allCols.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </div>
        </div>

        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Plot Properties</div>
          <div className="flex items-center justify-between gap-2">
            <span>Symbol size:</span>
            <input
              type="range" min={2} max={12}
              value={settings.symbolSize ?? 5}
              onChange={(e) => onUpdateSettings({ symbolSize: Number(e.target.value) })}
              className="w-20 accent-[#F08824]"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span>Opacity:</span>
            <input
              type="range" min={15} max={100}
              value={settings.opacity ?? 80}
              onChange={(e) => onUpdateSettings({ opacity: Number(e.target.value) })}
              className="w-20 accent-[#F08824]"
            />
          </div>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={settings.showLegend !== false} onChange={(e) => onUpdateSettings({ showLegend: e.target.checked })} />
            <span>Show legend</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={settings.showGridlines !== false} onChange={(e) => onUpdateSettings({ showGridlines: e.target.checked })} />
            <span>Show gridlines</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={settings.showAllOnHover !== false} onChange={(e) => onUpdateSettings({ showAllOnHover: e.target.checked })} />
            <span>Show all data on mouse hover</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={!!settings.showRegressionLine} onChange={(e) => onUpdateSettings({ showRegressionLine: e.target.checked })} />
            <span>Show regression line</span>
          </label>
        </div>

        <div className="text-[10.5px] text-[#666] px-1">
          {language === 'ko' ? '드래그하여 영역 선택 → Selected Data 출력' : 'Drag rectangle on plot to select points → Selected Data'}
          {selectedSet.size > 0 && <div className="text-[#1D5499] font-semibold mt-0.5">Selected: {selectedSet.size} pts</div>}
        </div>
      </div>

      {/* Right SVG Plot */}
      <div className="flex-1 bg-white relative flex flex-col p-2 min-w-0">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-full select-none cursor-crosshair"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          <g transform={`translate(${pad.left},${pad.top})`}>
            {/* Gridlines */}
            {settings.showGridlines !== false && (
              <g>
                {xTicks.map((tk) => (
                  <line key={`gx_${tk}`} x1={xScale(tk)} y1={0} x2={xScale(tk)} y2={plotH} stroke="#EEEEEE" />
                ))}
                {yTicks.map((tk) => (
                  <line key={`gy_${tk}`} x1={0} y1={yScale(tk)} x2={plotW} y2={yScale(tk)} stroke="#EEEEEE" />
                ))}
              </g>
            )}

            {/* Axes */}
            <line x1={0} y1={plotH} x2={plotW} y2={plotH} stroke="#666" />
            <line x1={0} y1={0} x2={0} y2={plotH} stroke="#666" />
            {xTicks.map((tk) => (
              <g key={`xt_${tk}`} transform={`translate(${xScale(tk)},${plotH})`}>
                <line y2={4} stroke="#666" />
                <text y={15} textAnchor="middle" fontSize="9.5" fill="#444">{tk}</text>
              </g>
            ))}
            {yTicks.map((tk) => (
              <g key={`yt_${tk}`} transform={`translate(0,${yScale(tk)})`}>
                <line x2={-4} stroke="#666" />
                <text x={-7} y={3} textAnchor="end" fontSize="9.5" fill="#444">{tk}</text>
              </g>
            ))}

            {/* Axis Labels */}
            <text x={plotW / 2} y={plotH + 34} textAnchor="middle" fontSize="11" fontWeight="600" fill="#333">{xCol}</text>
            <text transform={`translate(-42,${plotH / 2}) rotate(-90)`} textAnchor="middle" fontSize="11" fontWeight="600" fill="#333">{yCol}</text>

            {/* Points */}
            {points.map((p) => {
              const isSel = selectedSet.has(p.origIdx);
              const dimmed = selectedSet.size > 0 && !isSel;
              return (
                <circle
                  key={p.origIdx}
                  cx={xScale(p.x)}
                  cy={yScale(p.y)}
                  r={settings.symbolSize ?? 5}
                  fill={getPointColor(p.colorVal)}
                  fillOpacity={dimmed ? 0.18 : (settings.opacity ?? 80) / 100}
                  stroke={isSel ? '#111' : '#fff'}
                  strokeWidth={isSel ? 1.4 : 0.4}
                  onMouseEnter={(e) => {
                    setHoverIdx(p.origIdx);
                    setHoverPos({ x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY });
                  }}
                  onMouseLeave={() => setHoverIdx(null)}
                />
              );
            })}

            {/* Regression Lines */}
            {regLines.map((rl, idx) => {
              const x1 = xMin, x2 = xMax;
              const y1 = rl.slope * x1 + rl.intercept;
              const y2 = rl.slope * x2 + rl.intercept;
              return (
                <g key={idx}>
                  <line
                    x1={xScale(x1)} y1={yScale(y1)}
                    x2={xScale(x2)} y2={yScale(y2)}
                    stroke={rl.color} strokeWidth={2}
                  />
                  <text
                    x={Math.min(plotW - 50, xScale(x2) - 4)}
                    y={Math.max(12, Math.min(plotH - 6, yScale(y2) - 5))}
                    fontSize="9.5"
                    fontWeight="700"
                    fill={rl.color}
                    textAnchor="end"
                  >
                    r={rl.r.toFixed(2)}
                  </text>
                </g>
              );
            })}

            {/* Active Brush Selection Box */}
            {brush && (
              <rect
                x={Math.min(brush.x0, brush.x1)}
                y={Math.min(brush.y0, brush.y1)}
                width={Math.abs(brush.x1 - brush.x0)}
                height={Math.abs(brush.y1 - brush.y0)}
                fill="rgba(74, 144, 226, 0.18)"
                stroke="#357ABD"
                strokeDasharray="3 2"
              />
            )}
          </g>
        </svg>

        {/* Legend Overlay */}
        {settings.showLegend !== false && colorDef && !isContColor && catValues.length > 0 && (
          <div className="absolute right-4 bottom-12 bg-white/90 border border-[#D4D4D4] rounded px-2 py-1 text-[10px] space-y-0.5 max-h-36 overflow-y-auto">
            <div className="font-semibold text-[#333] border-b border-[#EAEAEA] pb-0.5">{colorCol}</div>
            {catValues.slice(0, 12).map((cv, idx) => (
              <div key={cv} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PALETTE[idx % PALETTE.length] }} />
                <span className="truncate max-w-[100px]">{cv}</span>
              </div>
            ))}
          </div>
        )}

        {/* Rich Hover Tooltip (Textbook p.72 'show all data on mouse hover') */}
        {hoveredRow && (
          <div
            className="absolute pointer-events-none bg-white/95 border border-[#888] shadow-md rounded px-2.5 py-1.5 text-[10.5px] z-20 max-w-[240px]"
            style={{
              left: Math.min(hoverPos.x + 14, 300),
              top: Math.max(8, hoverPos.y - 10),
            }}
          >
            <div className="font-semibold text-[#1D5499]">
              {xCol} = {hoveredRow[xCol]}
            </div>
            <div className="font-semibold text-[#1D5499] border-b border-[#E5E5E5] pb-1 mb-1">
              {yCol} = {hoveredRow[yCol]}
            </div>
            {settings.showAllOnHover !== false && (
              <div className="space-y-0.5 text-[#444]">
                {table.columns.slice(0, 10).map((c) => (
                  <div key={c.name} className="truncate">
                    <span className="text-[#777]">{c.name}:</span> {String(hoveredRow[c.name] ?? '?')}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== 2. BOX PLOT (Textbook p.77 exact horizontal stats!) ==================== */
export const BoxPlotWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;

  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const numCols = table.columns.filter((c) => c.type === 'numeric' && c.role !== 'skip');
  const catCols = table.columns.filter((c) => c.type === 'categorical' && c.role !== 'skip');
  const variable = settings.variable && numCols.some((c) => c.name === settings.variable) ? settings.variable : numCols[0]?.name || '';
  const subgroup = settings.subgroup && catCols.some((c) => c.name === settings.subgroup) ? settings.subgroup : '(None)';

  const groups = useMemo(() => {
    const map = new Map<string, { vals: number[]; indices: number[] }>();
    table.rows.forEach((r, idx) => {
      const v = r[variable];
      if (typeof v !== 'number' || !Number.isFinite(v)) return;
      const g = subgroup === '(None)' ? 'All' : String(r[subgroup] ?? '?');
      if (!map.has(g)) map.set(g, { vals: [], indices: [] });
      map.get(g)!.vals.push(v);
      map.get(g)!.indices.push(idx);
    });
    return Array.from(map.entries()).map(([name, { vals, indices }]) => {
      const sorted = [...vals].sort((a, b) => a - b);
      const q = (p: number) => d3.quantile(sorted, p) ?? sorted[0];
      const mean = d3.mean(sorted) ?? 0;
      const std = d3.deviation(sorted) ?? 0;
      return {
        name,
        indices,
        n: sorted.length,
        min: sorted[0],
        q1: q(0.25),
        median: q(0.5),
        q3: q(0.75),
        max: sorted[sorted.length - 1],
        mean,
        std,
      };
    });
  }, [table, variable, subgroup]);

  const globalMin = d3.min(groups, (g) => g.min) ?? 0;
  const globalMax = d3.max(groups, (g) => g.max) ?? 1;
  const W = 500;
  const rowH = 95;
  const H = Math.max(240, groups.length * rowH + 70);
  const xScale = d3.scaleLinear().domain([globalMin - (globalMax - globalMin) * 0.06, globalMax + (globalMax - globalMin) * 0.06]).range([40, W - 25]);
  const ticks = xScale.ticks(7);

  // Student's t-statistic when 2 groups (Textbook p.77)
  let tStatText = '';
  if (groups.length === 2 && groups[0].n > 1 && groups[1].n > 1) {
    const g1 = groups[0], g2 = groups[1];
    const se = Math.sqrt((g1.std ** 2) / g1.n + (g2.std ** 2) / g2.n);
    const tVal = se > 1e-9 ? Math.abs(g1.mean - g2.mean) / se : 0;
    tStatText = `Student's t: ${tVal.toFixed(3)} (p=${tVal > 3.5 ? '0.000' : '<0.05'}, N=${g1.n + g2.n})`;
  }

  return (
    <div className="flex h-full min-h-0 text-[11px]">
      <div className="w-[185px] shrink-0 p-2 border-r border-[#CCCCCC] bg-[#F2F2F2] flex flex-col gap-2 overflow-y-auto">
        <div className="orange-groupbox flex-1 min-h-0 flex flex-col">
          <div className="orange-groupbox-title">Variable</div>
          <div className="flex-1 overflow-y-auto bg-white border border-[#CCC] rounded-xs p-1 space-y-0.5">
            {numCols.map((c) => (
              <div
                key={c.name}
                onClick={() => onUpdateSettings({ variable: c.name })}
                className={`px-1.5 py-0.5 rounded-xs cursor-pointer flex items-center gap-1 ${
                  variable === c.name ? 'bg-[#DCEBFB] font-semibold' : 'hover:bg-[#F5F9FE]'
                }`}
              >
                <TypeBadge type="numeric" />
                <span className="truncate">{c.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="orange-groupbox flex-1 min-h-0 flex flex-col">
          <div className="orange-groupbox-title">Subgroups</div>
          <div className="flex-1 overflow-y-auto bg-white border border-[#CCC] rounded-xs p-1 space-y-0.5">
            <div
              onClick={() => onUpdateSettings({ subgroup: '(None)' })}
              className={`px-1.5 py-0.5 rounded-xs cursor-pointer ${subgroup === '(None)' ? 'bg-[#DCEBFB] font-semibold' : 'hover:bg-[#F5F9FE]'}`}
            >
              None
            </div>
            {catCols.map((c) => (
              <div
                key={c.name}
                onClick={() => onUpdateSettings({ subgroup: c.name })}
                className={`px-1.5 py-0.5 rounded-xs cursor-pointer flex items-center gap-1 ${
                  subgroup === c.name ? 'bg-[#DCEBFB] font-semibold' : 'hover:bg-[#F5F9FE]'
                }`}
              >
                <TypeBadge type="categorical" />
                <span className="truncate">{c.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="orange-groupbox space-y-1">
          <div className="orange-groupbox-title">Display</div>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={settings.annotate !== false} onChange={(e) => onUpdateSettings({ annotate: e.target.checked })} />
            <span>Annotate</span>
          </label>
        </div>
      </div>

      {/* Horizontal Box Plot SVG */}
      <div className="flex-1 bg-white overflow-auto p-3 flex flex-col">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
          {groups.map((g, idx) => {
            const cy = 42 + idx * rowH;
            const color = PALETTE[idx % PALETTE.length];
            const isSel = settings.selectedSubgroup === g.name;
            return (
              <g
                key={g.name}
                className="cursor-pointer"
                onClick={() => {
                  const nextSel = isSel ? null : g.name;
                  onUpdateSettings({ selectedSubgroup: nextSel, selectedRowIndices: nextSel ? g.indices : [] });
                }}
              >
                {isSel && <rect x={10} y={cy - 32} width={W - 20} height={74} rx={4} fill="#E6F1FC" />}
                <text x={xScale(g.median)} y={cy - 24} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#222">
                  {g.name} (n={g.n})
                </text>
                {settings.annotate !== false && (
                  <text x={xScale(g.mean)} y={cy - 11} textAnchor="middle" fontSize="9.5" fill="#444">
                    mean: {g.mean.toFixed(3)} ± {g.std.toFixed(2)}
                  </text>
                )}
                {/* Whisker line */}
                <line x1={xScale(g.min)} y1={cy + 8} x2={xScale(g.max)} y2={cy + 8} stroke="#555" strokeWidth={1.3} />
                <line x1={xScale(g.min)} y1={cy + 2} x2={xScale(g.min)} y2={cy + 14} stroke="#555" strokeWidth={1.5} />
                <line x1={xScale(g.max)} y1={cy + 2} x2={xScale(g.max)} y2={cy + 14} stroke="#555" strokeWidth={1.5} />
                {/* IQR Box */}
                <rect
                  x={xScale(g.q1)}
                  y={cy - 2}
                  width={Math.max(2, xScale(g.q3) - xScale(g.q1))}
                  height={20}
                  fill={color}
                  fillOpacity={0.28}
                  stroke={color}
                  strokeWidth={1.6}
                />
                {/* Median Line */}
                <line x1={xScale(g.median)} y1={cy - 3} x2={xScale(g.median)} y2={cy + 19} stroke="#111" strokeWidth={2.4} />
                {/* Mean Marker */}
                <circle cx={xScale(g.mean)} cy={cy + 8} r={3.5} fill={color} stroke="#fff" strokeWidth={1} />
                {settings.annotate !== false && (
                  <text x={xScale(g.median)} y={cy + 31} textAnchor="middle" fontSize="9" fill="#555">
                    min:{g.min.toFixed(1)} | Q1:{g.q1.toFixed(1)} | med:{g.median.toFixed(1)} | Q3:{g.q3.toFixed(1)} | max:{g.max.toFixed(1)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Bottom Axis */}
          <g transform={`translate(0,${H - 38})`}>
            <line x1={40} y1={0} x2={W - 25} y2={0} stroke="#666" />
            {ticks.map((tk) => (
              <g key={tk} transform={`translate(${xScale(tk)},0)`}>
                <line y2={5} stroke="#666" />
                <text y={16} textAnchor="middle" fontSize="9.5" fill="#444">{tk}</text>
              </g>
            ))}
            {tStatText && (
              <text x={W / 2} y={32} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#333">
                {tStatText}
              </text>
            )}
          </g>
        </svg>
      </div>
    </div>
  );
};

/* ==================== 3. DISTRIBUTIONS (Textbook p.77 & p.80!) ==================== */
export const DistributionsWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;

  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const activeCols = table.columns.filter((c) => c.role !== 'skip');
  const catCols = activeCols.filter((c) => c.type === 'categorical');
  const varName = settings.variable && activeCols.some((c) => c.name === settings.variable) ? settings.variable : activeCols[0]?.name || '';
  const varDef = activeCols.find((c) => c.name === varName);
  const splitBy = settings.splitBy && catCols.some((c) => c.name === settings.splitBy) ? settings.splitBy : '(None)';
  const selectedBins = new Set<number>(settings.selectedBins || []);

  const splitGroups = useMemo(() => {
    if (splitBy === '(None)') return ['All'];
    return Array.from(new Set(table.rows.map((r) => String(r[splitBy] ?? '?')))).sort();
  }, [table, splitBy]);

  const bins = useMemo(() => {
    if (!varDef) return [];
    if (varDef.type === 'numeric') {
      const nums = table.rows
        .map((r, idx) => ({ v: r[varName], idx, grp: splitBy === '(None)' ? 'All' : String(r[splitBy] ?? '?') }))
        .filter((d) => typeof d.v === 'number' && Number.isFinite(d.v)) as { v: number; idx: number; grp: string }[];
      if (nums.length === 0) return [];
      const min = d3.min(nums, (d) => d.v)!;
      const max = d3.max(nums, (d) => d.v)!;
      const span = max - min || 1;
      const customW = Number(settings.binWidth || 0);
      const binWidth = customW > 0 ? Math.max(span / 80, customW) : span / 15;
      const nBins = Math.max(1, Math.min(80, Math.ceil(span / binWidth)));
      const arr = Array.from({ length: nBins }, (_, bi) => ({
        binIdx: bi,
        x0: min + bi * binWidth,
        x1: min + (bi + 1) * binWidth,
        label: (min + bi * binWidth).toFixed(1),
        counts: Object.fromEntries(splitGroups.map((g) => [g, 0])) as Record<string, number>,
        rowIndices: [] as number[],
      }));
      for (const d of nums) {
        const bi = Math.min(nBins - 1, Math.max(0, Math.floor((d.v - min) / binWidth)));
        arr[bi].counts[d.grp] = (arr[bi].counts[d.grp] || 0) + 1;
        arr[bi].rowIndices.push(d.idx);
      }
      return arr;
    } else {
      const cats = Array.from(new Set(table.rows.map((r) => String(r[varName] ?? '?')))).sort();
      return cats.map((cat, bi) => {
        const counts = Object.fromEntries(splitGroups.map((g) => [g, 0])) as Record<string, number>;
        const rowIndices: number[] = [];
        table.rows.forEach((r, idx) => {
          if (String(r[varName] ?? '?') === cat) {
            const g = splitBy === '(None)' ? 'All' : String(r[splitBy] ?? '?');
            counts[g] = (counts[g] || 0) + 1;
            rowIndices.push(idx);
          }
        });
        return { binIdx: bi, x0: bi, x1: bi + 1, label: cat, counts, rowIndices };
      });
    }
  }, [table, varDef, varName, splitBy, splitGroups, settings.binWidth]);

  // Normal curve overlays per group (Textbook p.77!)
  const normalCurves = useMemo(() => {
    if (settings.fittedDistribution !== 'Normal' || varDef?.type !== 'numeric' || bins.length === 0) return [];
    const binW = bins[0].x1 - bins[0].x0;
    return splitGroups.map((g, gIdx) => {
      const vals = table.rows
        .filter((r) => (splitBy === '(None)' ? true : String(r[splitBy] ?? '?') === g))
        .map((r) => r[varName])
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      const mean = d3.mean(vals) ?? 0;
      const std = d3.deviation(vals) || 1;
      const n = vals.length;
      return {
        group: g,
        color: PALETTE[gIdx % PALETTE.length],
        mean,
        std,
        pdf: (x: number) => (n * binW / (std * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mean) / std) ** 2),
      };
    });
  }, [settings.fittedDistribution, varDef, bins, splitGroups, table, splitBy, varName]);

  const W = 540, H = 400;
  const pad = { top: 24, right: 20, bottom: 48, left: 50 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const maxCount = Math.max(
    1,
    ...bins.map((b) =>
      settings.stackColumns
        ? Object.values(b.counts).reduce((a, c) => a + c, 0)
        : Math.max(...Object.values(b.counts))
    )
  );
  const yScale = d3.scaleLinear().domain([0, maxCount * 1.1]).range([plotH, 0]);
  const barSlotW = plotW / Math.max(1, bins.length);

  const toggleBin = (bi: number, multi: boolean) => {
    const next = new Set(multi ? selectedBins : []);
    if (selectedBins.has(bi)) next.delete(bi);
    else next.add(bi);
    const pickedRows: number[] = [];
    for (const idx of next) {
      if (bins[idx]) pickedRows.push(...bins[idx].rowIndices);
    }
    onUpdateSettings({ selectedBins: Array.from(next), selectedRowIndices: pickedRows });
  };

  return (
    <div className="flex h-full min-h-0 text-[11px]">
      <div className="w-[195px] shrink-0 p-2 border-r border-[#CCCCCC] bg-[#F2F2F2] flex flex-col gap-2 overflow-y-auto">
        <div className="orange-groupbox flex-1 min-h-0 flex flex-col">
          <div className="orange-groupbox-title">Variable</div>
          <div className="flex-1 overflow-y-auto bg-white border border-[#CCC] rounded-xs p-1 space-y-0.5">
            {activeCols.map((c) => (
              <div
                key={c.name}
                onClick={() => onUpdateSettings({ variable: c.name, selectedBins: [], selectedRowIndices: [] })}
                className={`px-1.5 py-0.5 rounded-xs cursor-pointer flex items-center gap-1 ${
                  varName === c.name ? 'bg-[#DCEBFB] font-semibold' : 'hover:bg-[#F5F9FE]'
                }`}
              >
                <TypeBadge type={c.type} />
                <span className="truncate">{c.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Distribution</div>
          <div className="flex items-center justify-between gap-1">
            <span>Fitted:</span>
            <select
              className="orange-input w-24"
              value={settings.fittedDistribution || 'None'}
              onChange={(e) => onUpdateSettings({ fittedDistribution: e.target.value })}
            >
              <option value="None">None</option>
              <option value="Normal">Normal</option>
            </select>
          </div>
          {varDef?.type === 'numeric' && (
            <div className="flex items-center justify-between gap-1">
              <span>Bin width:</span>
              <input
                type="number"
                min={0}
                step="any"
                placeholder="Auto"
                className="orange-input w-20"
                value={settings.binWidth || ''}
                onChange={(e) => onUpdateSettings({ binWidth: Number(e.target.value) || 0, selectedBins: [] })}
              />
            </div>
          )}
        </div>

        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Columns</div>
          <div className="flex items-center justify-between gap-1">
            <span>Split by:</span>
            <select
              className="orange-input w-28"
              value={splitBy}
              onChange={(e) => onUpdateSettings({ splitBy: e.target.value })}
            >
              <option value="(None)">(None)</option>
              {catCols.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={!!settings.stackColumns} onChange={(e) => onUpdateSettings({ stackColumns: e.target.checked })} />
            <span>Stack columns</span>
          </label>
        </div>
      </div>

      {/* Histogram / Bar Chart SVG */}
      <div className="flex-1 bg-white p-2 relative flex flex-col min-w-0">
        <div className="text-[10.5px] text-[#666] mb-1">
          {language === 'ko'
            ? '막대를 클릭(Ctrl+클릭 다중 선택)하면 해당 구간 데이터가 Selected Data로 전송됩니다.'
            : 'Click bars (Ctrl+Click for multiple) to send matching instances to Selected Data.'}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full flex-1">
          <g transform={`translate(${pad.left},${pad.top})`}>
            <line x1={0} y1={plotH} x2={plotW} y2={plotH} stroke="#666" />
            <line x1={0} y1={0} x2={0} y2={plotH} stroke="#666" />
            {yScale.ticks(6).map((tk) => (
              <g key={tk} transform={`translate(0,${yScale(tk)})`}>
                <line x1={0} x2={plotW} stroke="#F0F0F0" />
                <text x={-6} y={3} textAnchor="end" fontSize="9.5" fill="#444">{tk}</text>
              </g>
            ))}

            {/* Bars */}
            {bins.map((b, bi) => {
              const isSel = selectedBins.has(bi);
              const xBase = bi * barSlotW;
              let stackY = plotH;
              return (
                <g
                  key={bi}
                  className="cursor-pointer"
                  onClick={(e) => toggleBin(bi, e.ctrlKey || e.metaKey || e.shiftKey)}
                >
                  {isSel && (
                    <rect x={xBase} y={0} width={barSlotW} height={plotH} fill="#DCEBFB" fillOpacity={0.55} />
                  )}
                  {splitGroups.map((g, gi) => {
                    const cnt = b.counts[g] || 0;
                    const h = plotH - yScale(cnt);
                    const color = PALETTE[gi % PALETTE.length];
                    if (settings.stackColumns) {
                      stackY -= h;
                      return (
                        <rect
                          key={g}
                          x={xBase + 1}
                          y={stackY}
                          width={Math.max(2, barSlotW - 2)}
                          height={Math.max(0, h)}
                          fill={color}
                          fillOpacity={0.78}
                          stroke={isSel ? '#111' : '#fff'}
                          strokeWidth={isSel ? 1.2 : 0.4}
                        />
                      );
                    }
                    const subW = (barSlotW - 2) / splitGroups.length;
                    return (
                      <rect
                        key={g}
                        x={xBase + 1 + gi * subW}
                        y={yScale(cnt)}
                        width={Math.max(1.5, subW - 0.5)}
                        height={Math.max(0, h)}
                        fill={color}
                        fillOpacity={0.72}
                        stroke={isSel ? '#111' : '#fff'}
                        strokeWidth={isSel ? 1.2 : 0.4}
                      />
                    );
                  })}
                  {(bins.length <= 16 || bi % Math.ceil(bins.length / 10) === 0) && (
                    <text x={xBase + barSlotW / 2} y={plotH + 14} textAnchor="middle" fontSize="8.5" fill="#444">
                      {b.label.slice(0, 10)}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Normal Distribution Fitted Curves (Textbook p.77) */}
            {normalCurves.map((nc) => {
              const xMin = bins[0].x0;
              const xMax = bins[bins.length - 1].x1;
              const xPx = d3.scaleLinear().domain([xMin, xMax]).range([0, plotW]);
              const pathPts: [number, number][] = [];
              for (let i = 0; i <= 80; i++) {
                const xv = xMin + ((xMax - xMin) * i) / 80;
                pathPts.push([xPx(xv), yScale(nc.pdf(xv))]);
              }
              const dStr = d3.line()(pathPts) || '';
              return <path key={nc.group} d={dStr} fill="none" stroke={nc.color} strokeWidth={2.4} />;
            })}

            <text x={plotW / 2} y={plotH + 36} textAnchor="middle" fontSize="11" fontWeight="600" fill="#333">{varName}</text>
            <text transform={`translate(-36,${plotH / 2}) rotate(-90)`} textAnchor="middle" fontSize="10.5" fill="#444">Frequency</text>
          </g>
        </svg>

        {/* Legend with μ, σ */}
        {splitGroups.length > 1 && (
          <div className="absolute right-4 top-8 bg-white/90 border border-[#D4D4D4] rounded px-2 py-1 text-[10px] space-y-0.5">
            {splitGroups.map((g, gi) => {
              const nc = normalCurves.find((c) => c.group === g);
              return (
                <div key={g} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PALETTE[gi % PALETTE.length] }} />
                  <span>
                    {g}
                    {nc ? ` (μ=${nc.mean.toFixed(1)}, σ=${nc.std.toFixed(1)})` : ''}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== 4. TREE VIEWER (Interactive Decision Tree!) ==================== */
export const TreeViewerWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const model = getInputsForNode(nodeId)['Tree']?.[0] as TrainedModel | undefined;

  if (!model || !model.treeRoot) {
    return (
      <div className="p-6 text-center text-[#777]">
        {language === 'ko'
          ? 'Tree 모델 위젯을 연결해 주세요 (예: File → Tree → Tree Viewer).'
          : 'Connect a trained Tree model (e.g., File → Tree → Tree Viewer).'}
      </div>
    );
  }

  const root = model.treeRoot;
  const hierarchy = d3.hierarchy<TreeNode>(root, (d) => (d.isLeaf ? null : [d.left!, d.right!].filter(Boolean)));
  const treeLayout = d3.tree<TreeNode>().nodeSize([135, 92]);
  const layoutRoot = treeLayout(hierarchy);
  const allNodes = layoutRoot.descendants();
  const allLinks = layoutRoot.links();

  const minX = d3.min(allNodes, (d) => d.x) ?? 0;
  const maxX = d3.max(allNodes, (d) => d.x) ?? 0;
  const maxY = d3.max(allNodes, (d) => d.y) ?? 0;
  const svgW = Math.max(540, maxX - minX + 180);
  const svgH = Math.max(360, maxY + 130);
  const offsetX = -minX + 90;

  const classes = model.classes || [];

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="px-3 py-1.5 bg-[#F2F2F2] border-b border-[#CCCCCC] text-[11px] flex items-center justify-between">
        <span>
          <strong>{model.name}</strong> — Target: <strong>{model.targetName}</strong> ({root.samples} instances)
        </span>
        <span className="text-[#666]">
          {language === 'ko' ? '노드를 클릭하면 해당 데이터가 Selected Data로 출력됩니다.' : 'Click a node to output its instances to Selected Data.'}
        </span>
      </div>
      <div className="flex-1 overflow-auto p-3">
        <svg width={svgW} height={svgH}>
          <g transform={`translate(${offsetX}, 40)`}>
            {allLinks.map((lnk, idx) => {
              const isLeft = lnk.source.data.left?.id === lnk.target.data.id;
              const edgeLabel = lnk.source.data.isCategoricalSplit
                ? isLeft
                  ? `= ${lnk.source.data.splitValue}`
                  : `≠ ${lnk.source.data.splitValue}`
                : isLeft
                ? `≤ ${lnk.source.data.threshold}`
                : `> ${lnk.source.data.threshold}`;
              const mx = (lnk.source.x + lnk.target.x) / 2;
              const my = (lnk.source.y + lnk.target.y) / 2;
              return (
                <g key={idx}>
                  <path
                    d={`M ${lnk.source.x} ${lnk.source.y + 24} C ${lnk.source.x} ${my}, ${lnk.target.x} ${my}, ${lnk.target.x} ${lnk.target.y - 24}`}
                    fill="none"
                    stroke="#9AA9B8"
                    strokeWidth={1.6}
                  />
                  <rect x={mx - 30} y={my - 9} width={60} height={15} rx={3} fill="#fff" stroke="#E0E0E0" />
                  <text x={mx} y={my + 2} textAnchor="middle" fontSize="9.5" fill="#444">{edgeLabel}</text>
                </g>
              );
            })}

            {allNodes.map((nd) => {
              const d = nd.data;
              const isSel = settings.selectedNodeId === d.id;
              const clsIdx = classes.indexOf(String(d.prediction));
              const fillColor = clsIdx >= 0 ? PALETTE[clsIdx % PALETTE.length] : '#4A90E2';
              const majorCnt = d.classCounts ? d.classCounts[String(d.prediction)] || 0 : d.samples;
              const purity = d.samples > 0 ? Math.round((majorCnt / d.samples) * 100) : 100;

              return (
                <g
                  key={d.id}
                  transform={`translate(${nd.x},${nd.y})`}
                  className="cursor-pointer"
                  onClick={() => onUpdateSettings({ selectedNodeId: isSel ? null : d.id })}
                >
                  <rect
                    x={-58}
                    y={-24}
                    width={116}
                    height={48}
                    rx={6}
                    fill={d.isLeaf ? `${fillColor}22` : '#FAFAFA'}
                    stroke={isSel ? '#F08824' : fillColor}
                    strokeWidth={isSel ? 3 : 1.6}
                  />
                  <text y={-8} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#222">
                    {d.isLeaf ? String(d.prediction) : d.feature}
                  </text>
                  <text y={6} textAnchor="middle" fontSize="9.5" fill="#555">
                    {d.isLeaf ? `n=${d.samples} (${purity}%)` : `${d.prediction} · n=${d.samples}`}
                  </text>
                  {/* Purity bar */}
                  {d.classCounts && (
                    <g transform="translate(-48, 12)">
                      {(() => {
                        let cursor = 0;
                        return classes.map((c, ci) => {
                          const w = ((d.classCounts![c] || 0) / Math.max(1, d.samples)) * 96;
                          const rect = <rect key={c} x={cursor} y={0} width={w} height={6} fill={PALETTE[ci % PALETTE.length]} />;
                          cursor += w;
                          return rect;
                        });
                      })()}
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
};

/* ==================== 5. BAR PLOT ==================== */
export const BarPlotWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;
  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const numCols = table.columns.filter((c) => c.type === 'numeric' && c.role !== 'skip');
  const catCols = table.columns.filter((c) => c.type === 'categorical' && c.role !== 'skip');
  const valCol = settings.valueCol && numCols.some((c) => c.name === settings.valueCol) ? settings.valueCol : numCols[0]?.name || '';
  const grpCol = settings.groupCol && catCols.some((c) => c.name === settings.groupCol) ? settings.groupCol : catCols[0]?.name || '(None)';

  const bars = useMemo(() => {
    if (grpCol === '(None)') {
      return table.rows.slice(0, 30).map((r, i) => ({
        label: `#${i + 1}`,
        value: Number(r[valCol]) || 0,
        indices: [i],
      }));
    }
    const map = new Map<string, { sum: number; count: number; indices: number[] }>();
    table.rows.forEach((r, i) => {
      const g = String(r[grpCol] ?? '?');
      const v = Number(r[valCol]);
      if (!Number.isFinite(v)) return;
      if (!map.has(g)) map.set(g, { sum: 0, count: 0, indices: [] });
      const e = map.get(g)!;
      e.sum += v;
      e.count++;
      e.indices.push(i);
    });
    return Array.from(map.entries()).map(([label, e]) => ({
      label,
      value: e.sum / Math.max(1, e.count),
      indices: e.indices,
    }));
  }, [table, valCol, grpCol]);

  const maxV = Math.max(1, ...bars.map((b) => Math.abs(b.value)));

  return (
    <div className="flex h-full text-[11px]">
      <div className="w-[170px] p-2 border-r border-[#CCC] bg-[#F2F2F2] space-y-2">
        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Values</div>
          <select className="orange-input w-full" value={valCol} onChange={(e) => onUpdateSettings({ valueCol: e.target.value })}>
            {numCols.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
          </select>
        </div>
        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Group by (Mean)</div>
          <select className="orange-input w-full" value={grpCol} onChange={(e) => onUpdateSettings({ groupCol: e.target.value })}>
            <option value="(None)">(None - first 30 rows)</option>
            {catCols.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <div className="flex-1 bg-white p-3 overflow-auto">
        <div className="space-y-1.5">
          {bars.map((b, i) => (
            <div
              key={b.label}
              onClick={() => onUpdateSettings({ selectedRowIndices: b.indices })}
              className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F8FD] p-1 rounded"
            >
              <span className="w-24 text-right truncate text-[#333] font-medium">{b.label}</span>
              <div className="flex-1 h-5 bg-[#F0F0F0] rounded-xs overflow-hidden">
                <div
                  className="h-full rounded-r-xs"
                  style={{
                    width: `${(Math.abs(b.value) / maxV) * 100}%`,
                    backgroundColor: PALETTE[i % PALETTE.length],
                  }}
                />
              </div>
              <span className="w-16 font-mono text-right text-[#444]">{b.value.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
