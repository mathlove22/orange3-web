import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { DataRow, DataTable } from '../types/orange';
import { useOrangeStore } from '../store/useOrangeStore';
import { BUILTIN_DATASETS, parseUploadedFile } from '../datasets';
import { extractDocText, STOPWORD_COUNTS, StopwordLang, WordFreqItem } from '../engine/textOps';
import { detectImageColumn } from '../engine/imageOps';
import { t } from '../i18n/translations';
import { WidgetProps } from './DataWidgets';
import { FolderOpen, Pause, Play, SkipBack, SkipForward, StepBack, StepForward, Upload } from 'lucide-react';

const CARTO_API_KEY = (import.meta.env.VITE_CARTO_API_KEY as string | undefined)?.trim() || '';
const CARTO_KEY_QUERY = CARTO_API_KEY ? `?key=${encodeURIComponent(CARTO_API_KEY)}` : '';
const PALETTE = ['#1F77B4', '#D62728', '#2CA02C', '#FF7F0E', '#9467BD', '#8C564B', '#E377C2', '#17BECF', '#BCBD22', '#393B79', '#637939', '#8C6D31'];

/* ==================== 1. GEO MAP (Textbook p.79, 196-197 — CARTO API Key + Full ResizeObserver!) ==================== */
export const GeoMapWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;
  const mapWrapperRef = useRef<HTMLDivElement>(null);
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const fittedRef = useRef<string>('');

  const numCols = useMemo(
    () => (table ? table.columns.filter((c) => c.type === 'numeric' && c.role !== 'skip') : []),
    [table]
  );
  const allCols = useMemo(() => (table ? table.columns.filter((c) => c.role !== 'skip') : []), [table]);

  const autoLat = numCols.find((c) => /위도|lat/i.test(c.name))?.name || numCols[0]?.name || '';
  const autoLon = numCols.find((c) => /경도|lon|lng/i.test(c.name))?.name || numCols[1]?.name || '';
  const latCol = settings.latCol && numCols.some((c) => c.name === settings.latCol) ? settings.latCol : autoLat;
  const lonCol = settings.lonCol && numCols.some((c) => c.name === settings.lonCol) ? settings.lonCol : autoLon;
  const autoColor =
    allCols.find((c) => c.name === 'Cluster')?.name ||
    allCols.find((c) => c.type === 'categorical')?.name ||
    '(Same color)';
  const colorCol = settings.colorCol && allCols.some((c) => c.name === settings.colorCol) ? settings.colorCol : autoColor;

  const categories = useMemo(() => {
    if (!table || colorCol === '(Same color)') return [];
    return Array.from(new Set(table.rows.map((r) => String(r[colorCol] ?? '?')))).sort();
  }, [table, colorCol]);

  // Initialize Leaflet map once + attach ResizeObserver so map NEVER clips on open or resize!
  useEffect(() => {
    if (!mapDivRef.current || mapRef.current) return;
    const map = L.map(mapDivRef.current, {
      center: [36.3, 127.8],
      zoom: 6,
      zoomControl: true,
      preferCanvas: false,
    });
    mapRef.current = map;
    layerGroupRef.current = L.layerGroup().addTo(map);

    const refresh = () => {
      if (mapRef.current) mapRef.current.invalidateSize({ animate: false });
    };
    const raf = requestAnimationFrame(refresh);
    const t1 = window.setTimeout(refresh, 120);
    const t2 = window.setTimeout(refresh, 350);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && mapWrapperRef.current) {
      ro = new ResizeObserver(() => refresh());
      ro.observe(mapWrapperRef.current);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro?.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Switch CARTO / OSM basemap tiles with CARTO API key & required attributions
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    const style = settings.mapStyle || 'voyager';
    const url =
      style === 'osm'
        ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
        : style === 'dark'
        ? `https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png${CARTO_KEY_QUERY}`
        : style === 'positron'
        ? `https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png${CARTO_KEY_QUERY}`
        : `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png${CARTO_KEY_QUERY}`;

    tileLayerRef.current = L.tileLayer(url, {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank">CARTO</a>',
      maxZoom: 19,
    }).addTo(map);
  }, [settings.mapStyle]);

  // Plot data points
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;
    group.clearLayers();
    if (!table || !latCol || !lonCol) return;

    const bounds: [number, number][] = [];
    const radius = settings.symbolSize ?? 5;
    const opacity = (settings.opacity ?? 82) / 100;

    table.rows.forEach((row) => {
      const lat = Number(row[latCol]);
      const lon = Number(row[lonCol]);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
      bounds.push([lat, lon]);
      const catVal = colorCol === '(Same color)' ? null : String(row[colorCol] ?? '?');
      const color = catVal ? PALETTE[Math.max(0, categories.indexOf(catVal)) % PALETTE.length] : '#1F77B4';

      const tooltipLines = table.columns
        .slice(0, 6)
        .map((c) => `<b>${c.name}:</b> ${row[c.name] ?? '?'}`)
        .join('<br/>');

      L.circleMarker([lat, lon], {
        radius,
        fillColor: color,
        color: '#ffffff',
        weight: 0.8,
        fillOpacity: opacity,
      })
        .bindTooltip(tooltipLines, { direction: 'top' })
        .addTo(group);
    });

    const fitKey = `${table.name}_${latCol}_${lonCol}`;
    if (bounds.length > 0 && fittedRef.current !== fitKey) {
      fittedRef.current = fitKey;
      try {
        map.invalidateSize({ animate: false });
        map.fitBounds(L.latLngBounds(bounds), { padding: [28, 28], maxZoom: 11 });
      } catch {
        // ignore invalid bounds
      }
    }
  }, [table, latCol, lonCol, colorCol, categories, settings.symbolSize, settings.opacity]);

  return (
    <div className="flex h-full min-h-0 text-[11px]">
      <div className="w-[195px] shrink-0 p-2 border-r border-[#CCCCCC] bg-[#F2F2F2] space-y-2 overflow-y-auto">
        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Layout</div>
          <div className="flex items-center gap-1.5">
            <span className="w-12 text-[#555]">Map:</span>
            <select
              className="orange-input flex-1"
              value={settings.mapStyle || 'voyager'}
              onChange={(e) => onUpdateSettings({ mapStyle: e.target.value })}
            >
              <option value="voyager">CARTO Voyager (Print)</option>
              <option value="positron">CARTO Positron (Light)</option>
              <option value="dark">CARTO Dark Matter</option>
              <option value="osm">OpenStreetMap</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-12 text-[#555]">Latitude:</span>
            <select className="orange-input flex-1" value={latCol} onChange={(e) => onUpdateSettings({ latCol: e.target.value })}>
              {numCols.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-12 text-[#555]">Longitude:</span>
            <select className="orange-input flex-1" value={lonCol} onChange={(e) => onUpdateSettings({ lonCol: e.target.value })}>
              {numCols.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </div>
        </div>

        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Attributes</div>
          <div className="flex items-center gap-1.5">
            <span className="w-12 text-[#555]">Color:</span>
            <select className="orange-input flex-1" value={colorCol} onChange={(e) => onUpdateSettings({ colorCol: e.target.value })}>
              <option value="(Same color)">(Same color)</option>
              {allCols.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex items-center justify-between">
            <span>Symbol size:</span>
            <input
              type="range" min={2} max={12}
              value={settings.symbolSize ?? 5}
              onChange={(e) => onUpdateSettings({ symbolSize: Number(e.target.value) })}
              className="w-20 accent-[#F08824]"
            />
          </div>
          <div className="flex items-center justify-between">
            <span>Opacity:</span>
            <input
              type="range" min={20} max={100}
              value={settings.opacity ?? 82}
              onChange={(e) => onUpdateSettings({ opacity: Number(e.target.value) })}
              className="w-20 accent-[#F08824]"
            />
          </div>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={settings.showLegend !== false} onChange={(e) => onUpdateSettings({ showLegend: e.target.checked })} />
            <span>Show legend</span>
          </label>
        </div>
        {!table && <div className="text-[#888] px-1">{t(language, 'noData')}</div>}
      </div>

      {/* Absolute inset container guarantees Leaflet fills 100% of pane without clipping */}
      <div ref={mapWrapperRef} className="flex-1 relative min-w-0 min-h-0 overflow-hidden bg-[#DCE5EC]">
        <div ref={mapDivRef} className="absolute inset-0 w-full h-full" />
        {settings.showLegend !== false && categories.length > 0 && (
          <div className="absolute right-3 bottom-7 bg-white/95 border border-[#CCCCCC] rounded px-2.5 py-1.5 text-[10.5px] z-[400] max-h-44 overflow-y-auto shadow-sm">
            <div className="font-semibold border-b border-[#EAEAEA] pb-0.5 mb-1">{colorCol}</div>
            {categories.slice(0, 14).map((cat, idx) => (
              <div key={cat} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PALETTE[idx % PALETTE.length] }} />
                <span>{cat}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== 2. IMPORT IMAGES (Textbook p.80, 194) ==================== */
export const ImportImagesWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime, language } = useOrangeStore();
  const folderRef = useRef<HTMLInputElement>(null);
  const table = runtime[nodeId]?.outputs?.['Data'] as DataTable | undefined;

  const handleFolderPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;

    const categories = new Set<string>();
    const rows: DataRow[] = [];

    for (const file of files.slice(0, 200)) {
      const rel = (file as any).webkitRelativePath || file.name;
      const parts = rel.split('/');
      const cat = parts.length >= 2 ? parts[parts.length - 2] : 'default';
      categories.add(cat);
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
      rows.push({
        category: cat,
        'image name': file.name.replace(/\.[^.]+$/, ''),
        image: dataUrl,
        size: file.size,
      });
    }

    const customTable: DataTable = {
      name: `${files.length} images`,
      isImageTable: true,
      columns: [
        { name: 'category', type: 'categorical', role: 'target', values: Array.from(categories).sort() },
        { name: 'image name', type: 'text', role: 'meta' },
        { name: 'image', type: 'text', role: 'meta' },
        { name: 'size', type: 'numeric', role: 'meta' },
      ],
      rows,
    };

    onUpdateSettings({
      useSampleGalaxies: false,
      folderName: (files[0] as any).webkitRelativePath?.split('/')[0] || 'Uploaded Folder',
      customTable,
    });
    e.target.value = '';
  };

  const catCount = table?.columns.find((c) => c.name === 'category')?.values?.length || 0;

  return (
    <div className="p-3 space-y-3 text-[11.5px]">
      <input
        ref={folderRef}
        type="file"
        multiple
        {...({ webkitdirectory: '', directory: '' } as any)}
        className="hidden"
        onChange={handleFolderPick}
      />

      <div className="orange-groupbox space-y-2">
        <div className="orange-groupbox-title">Image Folder</div>
        <div className="flex items-center gap-1.5">
          <input className="orange-input flex-1" readOnly value={settings.folderName || '은하 이미지 (샘플)'} />
          <button className="orange-btn flex items-center gap-1" onClick={() => folderRef.current?.click()}>
            <FolderOpen size={13} /> {language === 'ko' ? '폴더 선택...' : 'Browse Folder...'}
          </button>
        </div>
        <button
          className="orange-btn w-full"
          onClick={() =>
            onUpdateSettings({
              useSampleGalaxies: true,
              folderName: '은하 이미지 (샘플 — 나선·불규칙·타원)',
              customTable: null,
            })
          }
        >
          {language === 'ko'
            ? '교과서 내장 샘플 사용: 은하 이미지 60장 (3개 범주)'
            : 'Use Built-in Textbook Sample: Galaxy Images (60 images / 3 categories)'}
        </button>
      </div>

      <div className="orange-groupbox space-y-1">
        <div className="orange-groupbox-title">Info</div>
        <div>
          <strong>{table?.rows.length || 0}</strong> images / <strong>{catCount}</strong> categories
        </div>
        <div className="text-[11px] text-[#666]">
          {language === 'ko'
            ? '하위 폴더 이름이 자동으로 category(타겟) 속성으로 지정됩니다.'
            : 'Subfolder names are automatically assigned as the target category.'}
        </div>
      </div>
    </div>
  );
};

/* ==================== 3. IMAGE VIEWER (Textbook p.80, 195) ==================== */
export const ImageViewerWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;

  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const autoImgCol = detectImageColumn(table);
  const autoTitleCol =
    table.columns.find((c) => /^category$/i.test(c.name))?.name ||
    table.columns.find((c) => /name|title|category/i.test(c.name))?.name ||
    table.columns[0]?.name ||
    '';

  const imageCol = settings.imageCol && table.columns.some((c) => c.name === settings.imageCol) ? settings.imageCol : autoImgCol;
  const titleCol = settings.titleCol && table.columns.some((c) => c.name === settings.titleCol) ? settings.titleCol : autoTitleCol;
  const imgSize = settings.imageSize ?? 110;
  const selectedSet = new Set<number>(settings.selectedRowIndices || []);

  const toggleImg = (idx: number, multi: boolean) => {
    const next = new Set(multi ? selectedSet : []);
    if (selectedSet.has(idx)) next.delete(idx);
    else next.add(idx);
    onUpdateSettings({ selectedRowIndices: Array.from(next).sort((a, b) => a - b) });
  };

  return (
    <div className="flex h-full min-h-0 text-[11px]">
      <div className="w-[185px] shrink-0 p-2 border-r border-[#CCCCCC] bg-[#F2F2F2] space-y-2.5">
        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Image Filename Attribute</div>
          <select className="orange-input w-full" value={imageCol} onChange={(e) => onUpdateSettings({ imageCol: e.target.value })}>
            {table.columns.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
          </select>
        </div>

        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Title Attribute</div>
          <select className="orange-input w-full" value={titleCol} onChange={(e) => onUpdateSettings({ titleCol: e.target.value })}>
            {table.columns.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
          </select>
        </div>

        <div className="orange-groupbox space-y-1">
          <div className="orange-groupbox-title">Image Size ({imgSize}px)</div>
          <input
            type="range" min={64} max={200}
            value={imgSize}
            onChange={(e) => onUpdateSettings({ imageSize: Number(e.target.value) })}
            className="w-full accent-[#F08824]"
          />
        </div>
      </div>

      <div className="flex-1 bg-white p-3 overflow-y-auto">
        {table.rows.length === 0 ? (
          <div className="text-center text-[#888] py-10">No images to display.</div>
        ) : (
          <div className="flex flex-wrap gap-3">
            {table.rows.slice(0, 120).map((row, idx) => {
              const src = String(row[imageCol] ?? '');
              const title = String(row[titleCol] ?? `#${idx + 1}`);
              const isSel = selectedSet.has(idx);
              return (
                <div
                  key={idx}
                  onClick={(e) => toggleImg(idx, e.ctrlKey || e.metaKey || e.shiftKey)}
                  style={{ width: imgSize + 12 }}
                  className={`p-1.5 rounded border cursor-pointer flex flex-col items-center transition-all ${
                    isSel ? 'border-[#F08824] bg-[#FFF4E5] ring-2 ring-[#F08824]/40' : 'border-[#E0E0E0] hover:border-[#8AB4E8]'
                  }`}
                >
                  <div
                    style={{ width: imgSize, height: imgSize }}
                    className="bg-[#111] rounded-xs overflow-hidden flex items-center justify-center"
                  >
                    {src ? (
                      <img src={src} alt={title} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-[#777] text-[10px]">No image</span>
                    )}
                  </div>
                  <div className="mt-1 text-[10.5px] text-center truncate w-full font-medium text-[#333]" title={title}>
                    {title}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== 4. IMAGE EMBEDDING (Textbook p.194) ==================== */
export const ImageEmbeddingWidget: React.FC<WidgetProps> = ({ nodeId }) => {
  const { runtime, language } = useOrangeStore();
  const out = runtime[nodeId]?.outputs?.['Embeddings'] as DataTable | undefined;

  return (
    <div className="p-3 space-y-2.5 text-[11.5px]">
      <div className="orange-groupbox space-y-1.5">
        <div className="orange-groupbox-title">Embedder</div>
        <select className="orange-input w-full" value="browser" onChange={() => {}}>
          <option value="browser">Browser Visual Embedder (Color · Radial · Symmetry · Texture, 24-dim)</option>
        </select>
        <div className="text-[11px] text-[#555]">
          {language === 'ko'
            ? '외부 서버 없이 브라우저에서 직접 이미지의 시각적 특징을 24차원 수치 벡터(n0~n23)로 변환합니다.'
            : 'Extracts 24-dimensional visual feature vectors (n0..n23) directly inside the browser without external servers.'}
        </div>
      </div>

      <div className="orange-groupbox">
        <div className="orange-groupbox-title">Status</div>
        {out ? (
          <div className="text-[#1D6B2A] font-medium">
            ✓ Embedded {out.rows.length} images into 24 numeric features (n0–n23).
          </div>
        ) : (
          <div className="text-[#777]">{t(language, 'noData')}</div>
        )}
      </div>
    </div>
  );
};

/* ==================== 5. CORPUS (Textbook p.81) ==================== */
export const CorpusWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime, language } = useOrangeStore();
  const table = runtime[nodeId]?.outputs?.['Corpus'] as DataTable | undefined;
  const fileRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = await parseUploadedFile(file);
    const textCols = parsed.columns.filter((c) => c.type === 'text' || c.type === 'categorical').map((c) => c.name);
    onUpdateSettings({
      sourceMode: 'upload',
      fileName: file.name,
      customTable: parsed,
      usedTextCols: textCols.slice(0, 1),
      titleCol: textCols[0] || '',
    });
    e.target.value = '';
  };

  const textDatasets = BUILTIN_DATASETS.filter((d) => d.group === 'text');
  const allCols = table?.columns || [];
  const usedCols: string[] = settings.usedTextCols || table?.textColumns || [];

  const toggleUsedCol = (name: string) => {
    const next = usedCols.includes(name) ? usedCols.filter((c) => c !== name) : [...usedCols, name];
    onUpdateSettings({ usedTextCols: next });
  };

  return (
    <div className="p-3 flex flex-col gap-2.5 h-full text-[11.5px]">
      <input ref={fileRef} type="file" accept=".csv,.tsv,.tab,.xlsx" className="hidden" onChange={handleUpload} />

      <div className="orange-groupbox space-y-2">
        <div className="orange-groupbox-title">Corpus File</div>
        <div className="flex items-center gap-1.5">
          <select
            className="orange-input flex-1"
            value={settings.sourceMode === 'builtin' ? settings.datasetId || 'korean-poems' : '__custom__'}
            onChange={(e) => {
              if (e.target.value !== '__custom__') {
                const ds = textDatasets.find((d) => d.id === e.target.value);
                const fallbackLoaded = ds && !ds.publicCorpusFile ? ds.load() : null;
                onUpdateSettings({
                  sourceMode: 'builtin',
                  datasetId: e.target.value,
                  fileName: ds?.name || e.target.value,
                  language: ds?.defaultLanguage || fallbackLoaded?.language || (e.target.value.startsWith('korean-') ? 'Korean' : 'English'),
                  customTable: null,
                  usedTextCols: ds?.defaultTextCols || fallbackLoaded?.textColumns || (e.target.value.startsWith('korean-') ? ['content'] : ['text']),
                  titleCol: ds?.defaultTitleCol ?? fallbackLoaded?.titleColumn ?? 'title',
                });
              }
            }}
          >
            {settings.sourceMode !== 'builtin' && <option value="__custom__">{settings.fileName}</option>}
            {textDatasets.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.titleKo})
              </option>
            ))}
          </select>
          <button className="orange-btn" onClick={() => fileRef.current?.click()}>Browse...</button>
        </div>
      </div>

      <div className="orange-groupbox space-y-2">
        <div className="orange-groupbox-title">Corpus Settings</div>
        <div className="flex items-center gap-2">
          <span className="w-24 text-[#555]">Title variable:</span>
          <select
            className="orange-input flex-1"
            value={settings.titleCol || ''}
            onChange={(e) => onUpdateSettings({ titleCol: e.target.value })}
          >
            <option value="">(No title)</option>
            {allCols.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-24 text-[#555]">Language:</span>
          <select
            className="orange-input flex-1"
            value={settings.language || 'Korean'}
            onChange={(e) => onUpdateSettings({ language: e.target.value })}
          >
            <option value="Korean">Korean (한국어)</option>
            <option value="English">English</option>
          </select>
        </div>
      </div>

      <div className="orange-groupbox flex-1 min-h-0 flex flex-col">
        <div className="orange-groupbox-title">Used Text Features</div>
        <div className="flex-1 overflow-y-auto bg-white border border-[#CCC] rounded-xs p-1.5 space-y-1">
          {allCols.map((c) => (
            <label key={c.name} className="flex items-center gap-2 cursor-pointer px-1 py-0.5 hover:bg-[#F3F8FD]">
              <input type="checkbox" checked={usedCols.includes(c.name)} onChange={() => toggleUsedCol(c.name)} />
              <span>{c.name}</span>
              <span className="text-[10px] text-[#888]">({c.type})</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ==================== 6. CORPUS VIEWER (Textbook p.81) ==================== */
export const CorpusViewerWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const corpus = getInputsForNode(nodeId)['Corpus']?.[0] as DataTable | undefined;

  if (!corpus) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const filter = (settings.regexpFilter || '').trim();
  const docs = corpus.rows.map((row, i) => ({
    idx: i,
    title: corpus.titleColumn && row[corpus.titleColumn] ? String(row[corpus.titleColumn]) : `Document ${i + 1}`,
    text: extractDocText(corpus, i),
    row,
  }));

  let rx: RegExp | null = null;
  if (filter) {
    try {
      rx = new RegExp(filter, 'i');
    } catch {
      rx = null;
    }
  }
  const matched = rx ? docs.filter((d) => rx!.test(d.text) || rx!.test(d.title)) : docs;
  const activeIdx = Math.min(settings.selectedDocIdx ?? 0, Math.max(0, matched.length - 1));
  const activeDoc = matched[activeIdx];

  return (
    <div className="flex h-full min-h-0 text-[11.5px]">
      {/* Left Info + Doc List */}
      <div className="w-[220px] shrink-0 p-2 border-r border-[#CCCCCC] bg-[#F2F2F2] flex flex-col gap-2">
        <div className="orange-groupbox text-[11px] space-y-0.5">
          <div className="orange-groupbox-title">Info</div>
          <div>Documents: <strong>{corpus.rows.length}</strong></div>
          <div>Matching documents: <strong>{matched.length}/{corpus.rows.length}</strong></div>
        </div>

        <div className="orange-groupbox">
          <div className="orange-groupbox-title">RegExp Filter</div>
          <input
            className="orange-input w-full"
            placeholder="Search keyword or regex..."
            value={settings.regexpFilter || ''}
            onChange={(e) => onUpdateSettings({ regexpFilter: e.target.value, selectedDocIdx: 0 })}
          />
        </div>

        <div className="flex-1 overflow-y-auto bg-white border border-[#CCC] rounded-xs p-1 space-y-0.5">
          {matched.map((d, i) => (
            <div
              key={d.idx}
              onClick={() => onUpdateSettings({ selectedDocIdx: i })}
              className={`px-2 py-1 rounded-xs cursor-pointer truncate ${
                i === activeIdx ? 'bg-[#DCEBFB] font-semibold' : 'hover:bg-[#F4F8FD]'
              }`}
            >
              {d.idx + 1}. {d.title}
            </div>
          ))}
        </div>
      </div>

      {/* Right Document Text Viewer */}
      <div className="flex-1 bg-white p-4 overflow-y-auto">
        {activeDoc ? (
          <div className="space-y-2.5">
            <div className="border-b border-[#E5E5E5] pb-1.5 flex items-baseline justify-between gap-2">
              <h3 className="text-[14px] font-bold text-[#222]">{activeDoc.title}</h3>
              <span className="text-[10.5px] text-[#777] font-mono shrink-0">
                {activeDoc.text.length.toLocaleString()} chars · {activeDoc.text.split(/\s+/).filter(Boolean).length.toLocaleString()} words
              </span>
            </div>
            <div className="text-[12.5px] leading-relaxed text-[#333] whitespace-pre-wrap">{activeDoc.text}</div>
          </div>
        ) : (
          <div className="text-center text-[#888] py-10">No matching documents.</div>
        )}
      </div>
    </div>
  );
};

/* ==================== 7. PREPROCESS TEXT (Full Orange3 Text Pipeline!) ==================== */
export const PreprocessTextWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime } = useOrangeStore();
  const stopFileRef = useRef<HTMLInputElement>(null);
  const lang = (settings.language || 'Korean') as StopwordLang;
  const uploadedCount = (settings.uploadedStopwords || []).length;
  const normMode = (settings.normalization || (settings.stripKoParticles ? 'korean' : 'none')) as 'none' | 'porter' | 'korean';
  const stats = runtime[nodeId]?.outputs?.['_textStats'] as
    | { docs: number; totalTokens: number; uniqueTypes: number; sampleTokens: string[] }
    | undefined;

  const handleStopwordsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const words = text
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('#'));
    onUpdateSettings({ uploadedStopwords: words, uploadedFileName: file.name });
    e.target.value = '';
  };

  // Build ordered active steps summary (mirrors real Orange3 right-side pipeline list)
  const activeSteps: string[] = [];
  if (settings.parseHtml) activeSteps.push('Parse HTML');
  if (settings.removeUrls !== false) activeSteps.push('Remove URLs');
  if (settings.removeAccents) activeSteps.push('Remove accents');
  if (settings.lowercase !== false) activeSteps.push('Lowercase');
  if (settings.removeNumbers !== false) activeSteps.push('Remove numbers');
  activeSteps.push(`Tokenize: ${settings.tokenizer || 'word'}`);
  if (normMode === 'porter') activeSteps.push('Normalize: Porter Stemmer');
  else if (normMode === 'korean') activeSteps.push('Normalize: 한국어 조사 제거');
  if (settings.removeStopwords !== false && lang !== 'None') activeSteps.push(`Stopwords: ${lang}`);
  if (uploadedCount > 0) activeSteps.push(`Stopwords file (${uploadedCount})`);
  if (settings.filterRegexp) activeSteps.push(`Filter Regexp`);
  if ((settings.ngramMax ?? 1) > 1) activeSteps.push(`N-grams: ${settings.ngramMin ?? 1}–${settings.ngramMax ?? 1}`);
  if ((settings.minDocFreq ?? 1) > 1 || (settings.maxDocFreqPct ?? 100) < 100) {
    activeSteps.push(`DF: ${settings.minDocFreq ?? 1} .. ${settings.maxDocFreqPct ?? 100}%`);
  }
  if ((settings.maxTokens ?? 200) > 0) activeSteps.push(`Top ${settings.maxTokens ?? 200} tokens`);

  return (
    <div className="flex h-full min-h-0 text-[11px]">
      <input ref={stopFileRef} type="file" accept=".txt,.csv" className="hidden" onChange={handleStopwordsFile} />

      {/* Left: Authentic Orange3 Preprocessor Categories */}
      <div className="w-[215px] shrink-0 p-2 border-r border-[#CCCCCC] bg-[#ECECEC] overflow-y-auto space-y-2">
        <div className="orange-groupbox">
          <div className="orange-groupbox-title">Applied Pipeline</div>
          <ol className="space-y-1 text-[10.5px] text-[#333] list-decimal list-inside">
            {activeSteps.map((st, i) => (
              <li key={i} className="truncate bg-white px-1.5 py-0.5 rounded-xs border border-[#DCDCDC]">
                {st}
              </li>
            ))}
          </ol>
        </div>

        <div className="orange-groupbox space-y-1 text-[10.5px]">
          <div className="orange-groupbox-title">Output Stats</div>
          {stats ? (
            <>
              <div className="flex justify-between"><span>Documents:</span><strong>{stats.docs.toLocaleString()}</strong></div>
              <div className="flex justify-between"><span>Tokens:</span><strong>{stats.totalTokens.toLocaleString()}</strong></div>
              <div className="flex justify-between"><span>Unique types:</span><strong>{stats.uniqueTypes.toLocaleString()}</strong></div>
              <div className="pt-1 border-t border-[#DCDCDC]">
                <div className="text-[#666] mb-1">Sample tokens (doc #1):</div>
                <div className="flex flex-wrap gap-1">
                  {stats.sampleTokens.map((tk, i) => (
                    <span key={i} className="px-1.5 py-0.5 bg-white border border-[#D4D4D4] rounded-xs text-[10px]">
                      {tk}
                    </span>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="text-[#777]">Connect Corpus widget</div>
          )}
        </div>
      </div>

      {/* Right: Detailed Orange3 Preprocessor Settings */}
      <div className="flex-1 p-2.5 overflow-y-auto space-y-2.5 bg-[#F4F4F4]">
        {/* 1. Transformation */}
        <div className="orange-groupbox">
          <div className="orange-groupbox-title">Transformation</div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={settings.lowercase !== false} onChange={(e) => onUpdateSettings({ lowercase: e.target.checked })} />
              <span>Lowercase</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={!!settings.removeAccents} onChange={(e) => onUpdateSettings({ removeAccents: e.target.checked })} />
              <span>Remove accents</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={!!settings.parseHtml} onChange={(e) => onUpdateSettings({ parseHtml: e.target.checked })} />
              <span>Parse html</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={settings.removeUrls !== false} onChange={(e) => onUpdateSettings({ removeUrls: e.target.checked })} />
              <span>Remove URLs</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={settings.removeNumbers !== false} onChange={(e) => onUpdateSettings({ removeNumbers: e.target.checked })} />
              <span>Remove numbers</span>
            </label>
          </div>
        </div>

        {/* 2. Tokenization */}
        <div className="orange-groupbox space-y-1">
          <div className="orange-groupbox-title">Tokenization</div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {[
              ['word', 'Regexp words'],
              ['word_punct', 'Word & Punctuation'],
              ['whitespace', 'Whitespace'],
              ['regexp', 'Custom Regexp'],
            ].map(([id, label]) => (
              <label key={id} className="flex items-center gap-1.5 cursor-pointer">
                <input type="radio" checked={(settings.tokenizer || 'word') === id} onChange={() => onUpdateSettings({ tokenizer: id })} />
                <span>{label}</span>
              </label>
            ))}
          </div>
          {settings.tokenizer === 'regexp' && (
            <input
              className="orange-input w-full font-mono mt-1"
              value={settings.regexpPattern || '[가-힣a-zA-Z]+'}
              onChange={(e) => onUpdateSettings({ regexpPattern: e.target.value })}
            />
          )}
        </div>

        {/* 3. Normalization & N-grams */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="orange-groupbox space-y-1">
            <div className="orange-groupbox-title">Normalization</div>
            {[
              ['none', 'None'],
              ['porter', 'Porter Stemmer (EN)'],
              ['korean', '한국어 조사 제거 (KO)'],
            ].map(([id, label]) => (
              <label key={id} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  checked={normMode === id}
                  onChange={() => onUpdateSettings({ normalization: id, stripKoParticles: id === 'korean' })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="orange-groupbox space-y-1.5">
            <div className="orange-groupbox-title">N-grams Range</div>
            <div className="flex items-center justify-between gap-1">
              <span>Range:</span>
              <select
                className="orange-input flex-1"
                value={`${settings.ngramMin ?? 1}-${settings.ngramMax ?? 1}`}
                onChange={(e) => {
                  const [mn, mx] = e.target.value.split('-').map(Number);
                  onUpdateSettings({ ngramMin: mn, ngramMax: mx });
                }}
              >
                <option value="1-1">1–1 (Unigrams)</option>
                <option value="1-2">1–2 (Uni + Bigrams)</option>
                <option value="2-2">2–2 (Bigrams only)</option>
                <option value="1-3">1–3 (Up to Trigrams)</option>
              </select>
            </div>
            <div className="text-[10px] text-[#666]">
              연속된 단어 묶음(구문)을 하나의 토큰으로 추출합니다.
            </div>
          </div>
        </div>

        {/* 4. Filtering */}
        <div className="orange-groupbox space-y-2">
          <div className="orange-groupbox-title">Filtering</div>
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={settings.removeStopwords !== false} onChange={(e) => onUpdateSettings({ removeStopwords: e.target.checked })} />
              <span>Stopwords:</span>
            </label>
            <select
              className="orange-input flex-1"
              value={lang}
              onChange={(e) => onUpdateSettings({ language: e.target.value })}
            >
              {(Object.keys(STOPWORD_COUNTS) as StopwordLang[]).map((k) => (
                <option key={k} value={k}>
                  {k} ({STOPWORD_COUNTS[k].toLocaleString()} words)
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10.5px] text-[#555] shrink-0">File (.txt):</span>
            <input
              className="orange-input flex-1 text-[10.5px]"
              readOnly
              placeholder="None (stopwords-ko.txt 등)"
              value={settings.uploadedFileName ? `${settings.uploadedFileName} (${uploadedCount})` : ''}
            />
            <button className="orange-btn flex items-center gap-1" onClick={() => stopFileRef.current?.click()}>
              <Upload size={11} /> Browse...
            </button>
            {uploadedCount > 0 && (
              <button
                className="orange-btn px-1.5"
                onClick={() => onUpdateSettings({ uploadedStopwords: [], uploadedFileName: '' })}
              >
                ×
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-[10.5px] text-[#555] mb-0.5">Custom stopwords:</div>
              <input
                className="orange-input w-full"
                placeholder="예: said, little, 오늘도"
                value={settings.customStopwords || ''}
                onChange={(e) => onUpdateSettings({ customStopwords: e.target.value })}
              />
            </div>
            <div>
              <div className="text-[10.5px] text-[#555] mb-0.5">Exclude Regexp:</div>
              <input
                className="orange-input w-full font-mono"
                placeholder="예: \.|\,|!|\?"
                value={settings.filterRegexp || ''}
                onChange={(e) => onUpdateSettings({ filterRegexp: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 pt-0.5">
            <div>
              <div className="text-[10px] text-[#555]">Min length</div>
              <input
                type="number" min={1} max={10}
                className="orange-input w-full"
                value={settings.minWordLength ?? 1}
                onChange={(e) => onUpdateSettings({ minWordLength: Math.max(1, Number(e.target.value)) })}
              />
            </div>
            <div>
              <div className="text-[10px] text-[#555]">Min DF (docs)</div>
              <input
                type="number" min={1} max={100}
                className="orange-input w-full"
                value={settings.minDocFreq ?? 1}
                onChange={(e) => onUpdateSettings({ minDocFreq: Math.max(1, Number(e.target.value)) })}
              />
            </div>
            <div>
              <div className="text-[10px] text-[#555]">Max DF (%)</div>
              <input
                type="number" min={10} max={100}
                className="orange-input w-full"
                value={settings.maxDocFreqPct ?? 100}
                onChange={(e) => onUpdateSettings({ maxDocFreqPct: Math.min(100, Math.max(10, Number(e.target.value))) })}
              />
            </div>
            <div>
              <div className="text-[10px] text-[#555]">Most freq. N</div>
              <input
                type="number" min={0} max={5000} step={50}
                className="orange-input w-full"
                value={settings.maxTokens ?? 200}
                onChange={(e) => onUpdateSettings({ maxTokens: Math.max(0, Number(e.target.value)) })}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== 7.5 BAG OF WORDS (TF / TF-IDF — Exact Orange3 Text Widget!) ==================== */
export const BagOfWordsWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime, language } = useOrangeStore();
  const terms = runtime[nodeId]?.outputs?.['_bowTerms'] as WordFreqItem[] | undefined;

  return (
    <div className="flex h-full min-h-0 text-[11.5px]">
      <div className="w-[225px] shrink-0 p-2.5 border-r border-[#CCCCCC] bg-[#F2F2F2] space-y-2.5 overflow-y-auto">
        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Term Frequency (TF)</div>
          {[
            ['count', 'Count (출현 횟수)'],
            ['binary', 'Binary (0 / 1)'],
            ['sublinear', 'Sublinear (1 + log TF)'],
          ].map(([id, label]) => (
            <label key={id} className="flex items-center gap-1.5 cursor-pointer">
              <input type="radio" checked={(settings.tfType || 'count') === id} onChange={() => onUpdateSettings({ tfType: id })} />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Document Frequency (IDF)</div>
          {[
            ['none', '(None) — TF only'],
            ['smooth', 'Smooth IDF (TF-IDF 기본)'],
            ['idf', 'Standard IDF (log N/df)'],
          ].map(([id, label]) => (
            <label key={id} className="flex items-center gap-1.5 cursor-pointer">
              <input type="radio" checked={(settings.dfType || 'smooth') === id} onChange={() => onUpdateSettings({ dfType: id })} />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Regularization</div>
          {[
            ['none', '(None)'],
            ['l1', 'L1 (Sum of elements)'],
            ['l2', 'L2 (Euclidean norm)'],
          ].map(([id, label]) => (
            <label key={id} className="flex items-center gap-1.5 cursor-pointer">
              <input type="radio" checked={(settings.regType || 'l2') === id} onChange={() => onUpdateSettings({ regType: id })} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Live TF-IDF Term Weight Preview */}
      <div className="flex-1 bg-white flex flex-col min-w-0">
        <div className="px-2.5 py-1.5 bg-[#EFEFEF] border-b border-[#CCC] text-[11px] font-semibold flex justify-between">
          <span>{settings.dfType === 'none' ? 'TF Term Weights' : 'TF-IDF Term Weights'}</span>
          <span className="text-[#555] font-normal">{terms ? `${terms.length} features` : ''}</span>
        </div>
        {!terms ? (
          <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-[11px] border-collapse">
              <thead className="sticky top-0 bg-[#F5F5F5] border-b border-[#CCC]">
                <tr>
                  <th className="py-1 px-2 text-left">Term</th>
                  <th className="py-1 px-2 text-right">Weight</th>
                  <th className="py-1 px-2 text-right">TF</th>
                  <th className="py-1 px-2 text-right">DF</th>
                  <th className="py-1 px-2 text-right">IDF</th>
                </tr>
              </thead>
              <tbody>
                {terms.slice(0, 120).map((tm) => (
                  <tr key={tm.word} className="border-b border-[#EFEFEF] hover:bg-[#F5F9FE]">
                    <td className="py-1 px-2 font-medium">{tm.word}</td>
                    <td className="py-1 px-2 text-right font-mono font-semibold text-[#1D5499]">{tm.weight.toFixed(3)}</td>
                    <td className="py-1 px-2 text-right font-mono text-[#555]">{tm.count}</td>
                    <td className="py-1 px-2 text-right font-mono text-[#555]">{tm.df}</td>
                    <td className="py-1 px-2 text-right font-mono text-[#555]">{tm.idf.toFixed(2)}</td>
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

/* ==================== 8. WORD CLOUD (Authentic Orange3 UI + Zero-Overlap Real MeasureText Layout!) ==================== */
export const WordCloudWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { runtime, language } = useOrangeStore();
  const freqs = runtime[nodeId]?.outputs?.['_wordFreqs'] as WordFreqItem[] | undefined;

  if (!freqs || freqs.length === 0) {
    return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;
  }

  const maxWords = settings.maxWords ?? 120;
  const shown = freqs.slice(0, maxWords);
  const maxW = Math.max(0.001, shown[0]?.weight || 1);
  const minW = Math.min(...shown.map((f) => f.weight));
  const isFloatWeight = shown.some((f) => !Number.isInteger(f.weight));

  // Real font measurement + dense Archimedean spiral collision packer (ZERO overlapping fallback!)
  const placed = useMemo(() => {
    const W = 600;
    const H = 440;
    const cx = W / 2;
    const cy = H / 2;
    const padX = 3;
    const padY = 2;

    const measureCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    const mCtx = measureCanvas?.getContext('2d') || null;
    const fontFamily = '"Segoe UI", "Malgun Gothic", -apple-system, BlinkMacSystemFont, sans-serif';

    const boxes: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const out: { item: WordFreqItem; x: number; y: number; fontSize: number; color: string; rotate: number }[] = [];

    const overlaps = (b: { x0: number; y0: number; x1: number; y1: number }) => {
      for (let i = 0; i < boxes.length; i++) {
        const o = boxes[i];
        if (b.x1 > o.x0 && b.x0 < o.x1 && b.y1 > o.y0 && b.y0 < o.y1) return true;
      }
      return false;
    };

    shown.forEach((item, idx) => {
      const ratio = maxW > minW ? (item.weight - minW) / (maxW - minW) : 1;
      const baseSize = Math.round(10 + Math.pow(ratio, 0.78) * 34);
      const rotate = settings.tiltWords && idx % 5 === 3 ? -90 : 0;

      // Try baseSize, and if canvas gets crowded shrink slightly once so more words pack cleanly!
      const sizesToTry = baseSize >= 13 ? [baseSize, Math.max(9, Math.round(baseSize * 0.78))] : [baseSize];
      for (const fontSize of sizesToTry) {
        const weight = fontSize >= 20 ? 700 : 500;
        if (mCtx) mCtx.font = `${weight} ${fontSize}px ${fontFamily}`;
        const rawW = mCtx ? mCtx.measureText(item.word).width : item.word.length * fontSize * 0.62;
        const rawH = fontSize * 0.88;
        const bw = (rotate === -90 ? rawH : rawW) + padX * 2;
        const bh = (rotate === -90 ? rawW : rawH) + padY * 2;

        let found = false;
        const startAngle = (idx * 2.39996) % (Math.PI * 2); // golden-angle jitter for natural cluster look
        for (let t = 0; t < 2200; t++) {
          const a = startAngle + t * 0.22;
          const r = 1.65 * Math.pow(t, 0.72);
          const mx = cx + Math.cos(a) * r * 1.32;
          const my = cy + Math.sin(a) * r * 0.96;
          const box = {
            x0: mx - bw / 2,
            y0: my - bh / 2,
            x1: mx + bw / 2,
            y1: my + bh / 2,
          };
          if (box.x0 < 6 || box.y0 < 6 || box.x1 > W - 6 || box.y1 > H - 6) continue;
          if (!overlaps(box)) {
            boxes.push(box);
            out.push({
              item,
              x: mx,
              y: my + (rotate === 0 ? fontSize * 0.32 : 0),
              fontSize,
              color: settings.colorWords !== false ? PALETTE[idx % PALETTE.length] : '#2F2F2F',
              rotate,
            });
            found = true;
            break;
          }
        }
        if (found) break;
      }
      // Note: if a word does not fit anywhere without overlap, we cleanly omit it rather than stacking at (cx, cy)!
    });

    return out;
  }, [shown, maxW, minW, settings.colorWords, settings.tiltWords]);

  return (
    <div className="flex h-full min-h-0 text-[11px]">
      {/* Authentic Orange3 Left Sidebar: Color words, Words tilt, Words & weights (NO TF-IDF selector!) */}
      <div className="w-[188px] shrink-0 p-2 border-r border-[#CCCCCC] bg-[#F2F2F2] flex flex-col gap-2">
        <div className="orange-groupbox space-y-1.5">
          <div className="orange-groupbox-title">Cloud preferences</div>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={settings.colorWords !== false} onChange={(e) => onUpdateSettings({ colorWords: e.target.checked })} />
            <span>Color words</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={!!settings.tiltWords} onChange={(e) => onUpdateSettings({ tiltWords: e.target.checked })} />
            <span>Words tilt</span>
          </label>
        </div>

        <div className="orange-groupbox flex-1 min-h-0 flex flex-col">
          <div className="orange-groupbox-title">Words & weights</div>
          <div className="flex-1 overflow-y-auto bg-white border border-[#CCC] rounded-xs">
            <table className="w-full text-[11px] border-collapse">
              <thead className="sticky top-0 bg-[#EFEFEF] border-b border-[#CCC]">
                <tr>
                  <th className="py-1 px-1.5 text-right w-14">Weight</th>
                  <th className="py-1 px-1.5 text-left">Word</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((f) => {
                  const isSel = settings.selectedWord === f.word;
                  return (
                    <tr
                      key={f.word}
                      onClick={() => onUpdateSettings({ selectedWord: isSel ? null : f.word })}
                      className={`border-b border-[#EFEFEF] cursor-pointer ${
                        isSel ? 'bg-[#DCEBFB] font-bold' : 'hover:bg-[#F5F9FE]'
                      }`}
                    >
                      <td className="py-0.5 px-1.5 text-right font-mono text-[#555]">
                        {isFloatWeight ? f.weight.toFixed(2) : f.weight}
                      </td>
                      <td className="py-0.5 px-1.5">{f.word}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Right Word Cloud Canvas */}
      <div className="flex-1 bg-white p-2 flex items-center justify-center overflow-hidden">
        <svg viewBox="0 0 600 440" className="w-full h-full select-none">
          {placed.map((p) => {
            const isSel = settings.selectedWord === p.item.word;
            return (
              <text
                key={p.item.word}
                x={p.x}
                y={p.y}
                textAnchor="middle"
                dominantBaseline={p.rotate === 0 ? 'auto' : 'middle'}
                fontSize={p.fontSize}
                fontWeight={p.fontSize >= 20 ? 700 : 500}
                fill={isSel ? '#E05A00' : p.color}
                transform={p.rotate ? `rotate(${p.rotate}, ${p.x}, ${p.y})` : undefined}
                className="cursor-pointer hover:opacity-75 transition-opacity"
                onClick={() => onUpdateSettings({ selectedWord: isSel ? null : p.item.word })}
              >
                {p.item.word}
                <title>{`${p.item.word}: weight=${p.item.weight} (TF=${p.item.count}, DF=${p.item.df})`}</title>
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

/* ==================== 9. TIME SLICE (Textbook p.79!) ==================== */
export const TimeSliceWidget: React.FC<WidgetProps> = ({ nodeId, settings, onUpdateSettings }) => {
  const { getInputsForNode, language } = useOrangeStore();
  const table = getInputsForNode(nodeId)['Data']?.[0] as DataTable | undefined;
  const [playing, setPlaying] = useState(false);

  const dateCol = useMemo(() => {
    if (!table) return '';
    if (settings.dateCol && table.columns.some((c) => c.name === settings.dateCol)) return settings.dateCol;
    return (
      table.columns.find((c) => c.type === 'datetime')?.name ||
      table.columns.find((c) => /날짜|일자|연도|date|year/i.test(c.name))?.name ||
      ''
    );
  }, [table, settings.dateCol]);

  const yearStats = useMemo(() => {
    if (!table || !dateCol) return { minY: 1940, maxY: 2022, counts: new Map<number, number>() };
    const counts = new Map<number, number>();
    let minY = Infinity, maxY = -Infinity;
    for (const r of table.rows) {
      const raw = r[dateCol];
      if (raw === null || raw === undefined) continue;
      const m = String(raw).match(/(\d{4})/);
      const yr = m ? Number(m[1]) : Number(raw);
      if (Number.isFinite(yr)) {
        counts.set(yr, (counts.get(yr) || 0) + 1);
        if (yr < minY) minY = yr;
        if (yr > maxY) maxY = yr;
      }
    }
    if (!Number.isFinite(minY)) return { minY: 1940, maxY: 2022, counts };
    return { minY, maxY, counts };
  }, [table, dateCol]);

  const currentY = settings.currentStartYear ?? 1946;
  const winY = Math.max(1, settings.windowYears ?? 1);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      const next = currentY + winY;
      if (next > yearStats.maxY) {
        if (settings.loopPlayback !== false) onUpdateSettings({ currentStartYear: yearStats.minY });
        else setPlaying(false);
      } else {
        onUpdateSettings({ currentStartYear: next });
      }
    }, settings.delayMs ?? 700);
    return () => window.clearInterval(timer);
  }, [playing, currentY, winY, yearStats.minY, yearStats.maxY, settings.loopPlayback, settings.delayMs, onUpdateSettings]);

  if (!table) return <div className="p-6 text-center text-[#777]">{t(language, 'noData')}</div>;

  const span = Math.max(1, yearStats.maxY - yearStats.minY + 1);
  const years = Array.from({ length: span }, (_, i) => yearStats.minY + i);
  const maxCnt = Math.max(1, ...Array.from(yearStats.counts.values()));
  const curCount = years
    .filter((y) => y >= currentY && y < currentY + winY)
    .reduce((s, y) => s + (yearStats.counts.get(y) || 0), 0);

  return (
    <div className="p-3 flex flex-col gap-2.5 h-full text-[11.5px]">
      <div className="orange-groupbox flex-1 flex flex-col">
        <div className="orange-groupbox-title flex items-center justify-between">
          <span>Select a Time Range ({dateCol || 'None'})</span>
          <span className="font-mono text-[#1D5499] font-bold">
            {currentY} ~ {currentY + winY - 1} ({curCount} rows)
          </span>
        </div>

        {/* Yearly Sparkline Bar Chart (shows 1946 spike!) */}
        <div className="flex-1 bg-white border border-[#CCCCCC] rounded p-2 flex flex-col justify-center">
          <svg viewBox="0 0 460 110" className="w-full h-28">
            {years.map((yr, i) => {
              const cnt = yearStats.counts.get(yr) || 0;
              const bw = 440 / span;
              const h = (cnt / maxCnt) * 85;
              const inWin = yr >= currentY && yr < currentY + winY;
              return (
                <rect
                  key={yr}
                  x={10 + i * bw}
                  y={95 - h}
                  width={Math.max(1.5, bw - 0.5)}
                  height={h}
                  fill={inWin ? '#E87A1E' : '#8BA4BD'}
                  className="cursor-pointer"
                  onClick={() => onUpdateSettings({ currentStartYear: yr })}
                >
                  <title>{`${yr}: ${cnt} items`}</title>
                </rect>
              );
            })}
            <text x={10} y={108} fontSize="9.5" fill="#555">{yearStats.minY}</text>
            <text x={450} y={108} textAnchor="end" fontSize="9.5" fill="#555">{yearStats.maxY}</text>
          </svg>

          <input
            type="range"
            min={yearStats.minY}
            max={yearStats.maxY}
            value={currentY}
            onChange={(e) => onUpdateSettings({ currentStartYear: Number(e.target.value) })}
            className="w-full accent-[#F08824] mt-1"
          />
        </div>
      </div>

      {/* Playback Controls (exact Textbook p.79!) */}
      <div className="orange-groupbox space-y-2">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.loopPlayback !== false}
              onChange={(e) => onUpdateSettings({ loopPlayback: e.target.checked })}
            />
            <span>Loop playback</span>
          </label>
          <div className="flex items-center gap-1.5">
            <span>Custom step size:</span>
            <select
              className="orange-input"
              value={winY}
              onChange={(e) => onUpdateSettings({ windowYears: Number(e.target.value) })}
            >
              <option value={1}>1 year</option>
              <option value={2}>2 years</option>
              <option value={5}>5 years</option>
              <option value={10}>10 years</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 pt-1">
          <button className="orange-btn px-2.5 py-1" onClick={() => onUpdateSettings({ currentStartYear: yearStats.minY })} title="Start">
            <SkipBack size={13} />
          </button>
          <button
            className="orange-btn px-2.5 py-1"
            onClick={() => onUpdateSettings({ currentStartYear: Math.max(yearStats.minY, currentY - winY) })}
            title="Step Back"
          >
            <StepBack size={13} />
          </button>
          <button
            className={`orange-btn px-4 py-1 flex items-center gap-1 ${playing ? 'orange-btn-primary' : ''}`}
            onClick={() => setPlaying(!playing)}
          >
            {playing ? <Pause size={13} /> : <Play size={13} />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>
          <button
            className="orange-btn px-2.5 py-1"
            onClick={() => onUpdateSettings({ currentStartYear: Math.min(yearStats.maxY, currentY + winY) })}
            title="Step Forward"
          >
            <StepForward size={13} />
          </button>
          <button className="orange-btn px-2.5 py-1" onClick={() => onUpdateSettings({ currentStartYear: yearStats.maxY })} title="End">
            <SkipForward size={13} />
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px]">
          <span>Delay:</span>
          <select
            className="orange-input"
            value={settings.delayMs ?? 700}
            onChange={(e) => onUpdateSettings({ delayMs: Number(e.target.value) })}
          >
            <option value={350}>0.35 sec</option>
            <option value={700}>0.7 sec</option>
            <option value={1200}>1.2 sec</option>
          </select>
        </div>
      </div>
    </div>
  );
};
