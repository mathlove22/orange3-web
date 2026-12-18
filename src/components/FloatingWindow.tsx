import React, { useRef, useState } from 'react';
import { FloatingWindowState } from '../types/orange';
import { useOrangeStore } from '../store/useOrangeStore';
import { WIDGET_REGISTRY } from '../engine/registry';
import { CATEGORY_LABELS, formatLabel } from '../i18n/translations';
import { WidgetGlyph } from './WidgetIcons';
import { AlertTriangle, HelpCircle, Maximize2, Minimize2, Minus, X } from 'lucide-react';

interface FloatingWindowProps {
  win: FloatingWindowState;
  children: React.ReactNode;
}

export const FloatingWindow: React.FC<FloatingWindowProps> = ({ win, children }) => {
  const { nodes, runtime, closeWidgetWindow, focusWidgetWindow, moveResizeWindow, language } = useOrangeStore();
  const node = nodes.find((n) => n.id === win.nodeId);
  const rt = runtime[win.nodeId];
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; origW: number; origH: number } | null>(null);
  const [maximized, setMaximized] = useState(false);
  const prevRectRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);

  if (!node || win.minimized) return null;
  const meta = WIDGET_REGISTRY[node.data.widgetType];
  const cat = meta ? CATEGORY_LABELS[meta.category] : CATEGORY_LABELS.data;

  const toggleMaximize = () => {
    focusWidgetWindow(win.nodeId);
    if (!maximized) {
      prevRectRef.current = { x: win.x, y: win.y, width: win.width, height: win.height };
      moveResizeWindow(win.nodeId, {
        x: 232,
        y: 34,
        width: Math.max(460, window.innerWidth - 242),
        height: Math.max(360, window.innerHeight - 62),
      });
      setMaximized(true);
    } else {
      if (prevRectRef.current) moveResizeWindow(win.nodeId, prevRectRef.current);
      setMaximized(false);
    }
  };

  const startDrag = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button') || maximized) return;
    focusWidgetWindow(win.nodeId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: win.x, origY: win.y };
    const onMove = (me: MouseEvent) => {
      if (!dragRef.current) return;
      const nx = Math.max(0, Math.min(window.innerWidth - 120, dragRef.current.origX + (me.clientX - dragRef.current.startX)));
      const ny = Math.max(32, Math.min(window.innerHeight - 60, dragRef.current.origY + (me.clientY - dragRef.current.startY)));
      moveResizeWindow(win.nodeId, { x: nx, y: ny });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startResize = (e: React.MouseEvent) => {
    e.stopPropagation();
    focusWidgetWindow(win.nodeId);
    setMaximized(false);
    resizeRef.current = { startX: e.clientX, startY: e.clientY, origW: win.width, origH: win.height };
    const onMove = (me: MouseEvent) => {
      if (!resizeRef.current) return;
      const nw = Math.max(340, resizeRef.current.origW + (me.clientX - resizeRef.current.startX));
      const nh = Math.max(240, resizeRef.current.origH + (me.clientY - resizeRef.current.startY));
      moveResizeWindow(win.nodeId, { width: nw, height: nh });
    };
    const onUp = () => {
      resizeRef.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const titleText =
    meta && node.data.label === meta.name
      ? formatLabel(language, meta.name, meta.nameKo)
      : node.data.label;

  return (
    <div
      className="fixed bg-[#F0F0F0] border border-[#969696] orange-widget-window flex flex-col overflow-hidden"
      style={{
        left: win.x,
        top: win.y,
        width: win.width,
        height: win.height,
        zIndex: win.zIndex,
      }}
      onMouseDown={() => focusWidgetWindow(win.nodeId)}
    >
      {/* Desktop Qt / Windows Orange3 Title Bar */}
      <div
        onMouseDown={startDrag}
        onDoubleClick={toggleMaximize}
        className="h-[29px] shrink-0 bg-gradient-to-b from-[#FFFFFF] to-[#EAEAEA] border-b border-[#C6C6C6] px-2 flex items-center justify-between cursor-move select-none"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <div
            className="w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0 border"
            style={{ backgroundColor: cat.color, borderColor: cat.border }}
          >
            <WidgetGlyph type={node.data.widgetType} size={11} />
          </div>
          <span className="text-[11.5px] font-semibold text-[#1F1F1F] truncate">
            {titleText} - Orange
          </span>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            onClick={() => moveResizeWindow(win.nodeId, { minimized: true })}
            className="w-6 h-5 flex items-center justify-center rounded-xs hover:bg-[#DCDCDC] text-[#444]"
            title="Minimize"
          >
            <Minus size={11} />
          </button>
          <button
            onClick={toggleMaximize}
            className="w-6 h-5 flex items-center justify-center rounded-xs hover:bg-[#DCDCDC] text-[#444]"
            title={maximized ? 'Restore' : 'Maximize'}
          >
            {maximized ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
          </button>
          <button
            onClick={() => closeWidgetWindow(win.nodeId)}
            className="w-6 h-5 flex items-center justify-center rounded-xs hover:bg-[#E81123] hover:text-white text-[#444]"
            title="Close"
          >
            <X size={12} />
          </button>
        </div>
      </div>

      {/* Widget Content Body */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col bg-[#F3F3F3]">{children}</div>

      {/* Authentic Orange3 Bottom Status Bar */}
      <div className="h-[23px] shrink-0 bg-[#ECECEC] border-t border-[#CCCCCC] px-2 flex items-center justify-between text-[10.5px] text-[#555] select-none relative">
        <div className="flex items-center gap-2 min-w-0">
          <span title={language === 'ko' ? meta?.descriptionKo : meta?.description} className="cursor-help flex items-center">
            <HelpCircle size={12} className="text-[#666]" />
          </span>
          <span className="text-[#BDBDBD]">|</span>
          {rt?.inputSummary && (
            <span className="font-mono text-[#333]" title="Input count">
              ⇥ {rt.inputSummary}
            </span>
          )}
          {rt?.outputSummary && (
            <span className="font-mono text-[#1E6BB8]" title="Output count">
              ↦ {rt.outputSummary}
            </span>
          )}
          {rt?.warning && (
            <span className="flex items-center gap-1 text-[#9E6000] truncate" title={rt.warning}>
              <AlertTriangle size={12} className="text-[#E09B00] shrink-0" />
              <span className="truncate">{rt.warning}</span>
            </span>
          )}
          {rt?.error && (
            <span className="text-[#C62828] font-medium truncate" title={rt.error}>
              ✕ {rt.error}
            </span>
          )}
        </div>

        {/* Bottom-Right Resize Grip */}
        <div
          onMouseDown={startResize}
          className="w-4 h-4 cursor-nwse-resize flex items-end justify-end opacity-65 hover:opacity-100"
          title="Drag to resize window"
        >
          <svg width="10" height="10" viewBox="0 0 10 10">
            <path d="M9 1L1 9M9 5L5 9M9 8L8 9" stroke="#666" strokeWidth="1.2" />
          </svg>
        </div>
      </div>
    </div>
  );
};
