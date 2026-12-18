import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useOrangeStore } from '../../store/useOrangeStore';
import { areSignalTypesCompatible, WIDGET_REGISTRY } from '../../engine/registry';
import { CATEGORY_LABELS, formatLabel, t } from '../../i18n/translations';
import { WidgetGlyph } from '../WidgetIcons';

/** Orange3 Signature Canvas Quick Menu (Right-click / Space / Drag wire onto blank canvas) */
export const QuickMenu: React.FC = () => {
  const { quickMenu, closeQuickMenu, addWidgetNode, enabledAddons, nodes, language } = useOrangeStore();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (quickMenu.open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [quickMenu.open]);

  const sourceNode = quickMenu.sourceNodeId ? nodes.find((n) => n.id === quickMenu.sourceNodeId) : undefined;
  const sourceMeta = sourceNode ? WIDGET_REGISTRY[sourceNode.data.widgetType] : undefined;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(WIDGET_REGISTRY).filter((w) => {
      if (w.addon && !enabledAddons[w.addon]) return false;
      if (sourceMeta) {
        const compatible = sourceMeta.outputs.some((outP) =>
          w.inputs.some((inP) => areSignalTypesCompatible(outP.type, inP.type))
        );
        if (!compatible) return false;
      }
      if (!q) return true;
      return w.name.toLowerCase().includes(q) || w.nameKo.toLowerCase().includes(q);
    });
  }, [query, enabledAddons, sourceMeta]);

  if (!quickMenu.open) return null;

  const pick = (widgetType: string) => {
    addWidgetNode(widgetType, quickMenu.flowX, quickMenu.flowY, quickMenu.sourceNodeId);
    closeQuickMenu();
  };

  const left = Math.min(window.innerWidth - 260, Math.max(10, quickMenu.screenX));
  const top = Math.min(window.innerHeight - 320, Math.max(40, quickMenu.screenY));

  return (
    <div className="fixed inset-0 z-[850]" onClick={closeQuickMenu}>
      <div
        className="absolute w-[250px] bg-white border border-[#B0B0B0] rounded shadow-xl overflow-hidden flex flex-col"
        style={{ left, top, maxHeight: 310 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-1.5 bg-[#F2F2F2] border-b border-[#D8D8D8]">
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && filtered[activeIdx]) {
                e.preventDefault();
                pick(filtered[activeIdx].type);
              } else if (e.key === 'Escape') {
                closeQuickMenu();
              }
            }}
            placeholder={t(language, 'quickMenuPlaceholder')}
            className="w-full px-2 py-1 text-[12px] bg-white border border-[#C2C2C2] rounded-sm outline-none focus:border-[#F08824]"
          />
        </div>
        <div className="overflow-y-auto flex-1 py-1">
          {filtered.length === 0 ? (
            <div className="px-3 py-4 text-center text-[11.5px] text-[#888]">No matching widgets</div>
          ) : (
            filtered.slice(0, 30).map((w, idx) => {
              const cat = CATEGORY_LABELS[w.category];
              return (
                <button
                  key={w.type}
                  onClick={() => pick(w.type)}
                  onMouseEnter={() => setActiveIdx(idx)}
                  className={`w-full px-2.5 py-1.5 flex items-center gap-2 text-left text-[12px] ${
                    idx === activeIdx ? 'bg-[#E6F1FC]' : 'hover:bg-[#F5F8FC]'
                  }`}
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 border"
                    style={{ backgroundColor: cat.color, borderColor: cat.border }}
                  >
                    <WidgetGlyph type={w.type} size={14} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-[#222]">{formatLabel(language, w.name, w.nameKo)}</div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
