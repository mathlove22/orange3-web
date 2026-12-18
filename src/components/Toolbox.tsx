import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search, Sliders } from 'lucide-react';
import { useOrangeStore } from '../store/useOrangeStore';
import { areSignalTypesCompatible, CATEGORY_ORDER, WIDGET_REGISTRY } from '../engine/registry';
import { CATEGORY_LABELS, formatLabel, t } from '../i18n/translations';
import { CategoryId } from '../types/orange';
import { WidgetGlyph } from './WidgetIcons';

export const Toolbox: React.FC = () => {
  const { language, enabledAddons, addWidgetNode, nodes, selectedNodeId, setAddonsModalOpen } = useOrangeStore();
  const [filter, setFilter] = useState('');
  const [openCategories, setOpenCategories] = useState<Record<CategoryId, boolean>>({
    data: true,
    transform: true,
    visualize: true,
    model: false,
    evaluate: false,
    unsupervised: false,
    geo: false,
    image: false,
    text: false,
    timeseries: false,
  });

  const toggleCategory = (cat: CategoryId) => {
    setOpenCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const categorizedWidgets = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const result: { category: CategoryId; widgets: typeof WIDGET_REGISTRY[string][] }[] = [];

    for (const cat of CATEGORY_ORDER) {
      const list = Object.values(WIDGET_REGISTRY).filter((w) => {
        if (w.category !== cat) return false;
        if (w.addon && !enabledAddons[w.addon]) return false;
        if (!q) return true;
        return (
          w.name.toLowerCase().includes(q) ||
          w.nameKo.toLowerCase().includes(q) ||
          w.description.toLowerCase().includes(q) ||
          w.descriptionKo.toLowerCase().includes(q)
        );
      });
      if (list.length > 0) result.push({ category: cat, widgets: list });
    }
    return result;
  }, [filter, enabledAddons]);

  const handleDragStart = (e: React.DragEvent, widgetType: string) => {
    e.dataTransfer.setData('application/orange-widget', widgetType);
    e.dataTransfer.effectAllowed = 'copy';
  };

  /**
   * Authentic desktop Orange3 click-to-add behavior:
   * If a compatible widget is selected on canvas, place the new widget neatly to its right AND auto-connect!
   */
  const handleQuickAdd = (widgetType: string) => {
    const selNode = selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) : undefined;
    if (selNode) {
      const srcMeta = WIDGET_REGISTRY[selNode.data.widgetType];
      const tgtMeta = WIDGET_REGISTRY[widgetType];
      const compatible =
        srcMeta &&
        tgtMeta &&
        srcMeta.outputs.some((o) => tgtMeta.inputs.some((i) => areSignalTypesCompatible(o.type, i.type)));
      if (compatible) {
        addWidgetNode(widgetType, selNode.position.x + 175, selNode.position.y, selNode.id);
        return;
      }
    }
    const baseX = 90 + (nodes.length % 5) * 165;
    const baseY = 95 + Math.floor(nodes.length / 5) * 135;
    addWidgetNode(widgetType, baseX, baseY);
  };

  return (
    <aside className="w-[228px] shrink-0 bg-[#EFEFEF] border-r border-[#C4C4C4] flex flex-col h-full select-none z-10">
      {/* Top Filter Input (Desktop Orange3 exact look) */}
      <div className="p-1.5 border-b border-[#CCCCCC] bg-[#EAEAEA]">
        <div className="relative flex items-center">
          <Search size={12} className="absolute left-2 text-[#7A7A7A]" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t(language, 'filterPlaceholder')}
            className="w-full pl-6 pr-5 py-0.5 text-[11px] bg-white border border-[#BEBEBE] rounded-xs outline-none focus:border-[#4A90E2]"
          />
          {filter && (
            <button
              onClick={() => setFilter('')}
              className="absolute right-1.5 text-[#888] hover:text-[#222] text-[12px]"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Category Accordions — authentic Qt Orange3 look */}
      <div className="flex-1 overflow-y-auto">
        {categorizedWidgets.map(({ category, widgets }) => {
          const catInfo = CATEGORY_LABELS[category];
          const isOpen = filter.trim().length > 0 || openCategories[category];

          return (
            <div key={category} className="border-b border-[#D0D0D0]">
              <button
                onClick={() => toggleCategory(category)}
                className="w-full flex items-center gap-1.5 px-2 py-1 text-left font-medium text-[11.5px] text-[#222] hover:brightness-97 transition-all"
                style={{
                  background: `linear-gradient(180deg, ${catInfo.headerBg} 0%, ${catInfo.headerBg}dd 100%)`,
                  borderLeft: `4px solid ${catInfo.border}`,
                }}
              >
                <span className="text-[#555]">
                  {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                </span>
                <span
                  className="w-3 h-3 rounded-xs shrink-0 border"
                  style={{ backgroundColor: catInfo.color, borderColor: catInfo.border }}
                />
                <span className="truncate">{formatLabel(language, catInfo.en, catInfo.ko)}</span>
              </button>

              {isOpen && (
                <div className="grid grid-cols-3 gap-y-2 gap-x-0.5 px-1.5 py-2 bg-white">
                  {widgets.map((w) => (
                    <div
                      key={w.type}
                      draggable
                      onDragStart={(e) => handleDragStart(e, w.type)}
                      onClick={() => handleQuickAdd(w.type)}
                      title={`${formatLabel(language, w.name, w.nameKo)}\n${language === 'ko' ? w.descriptionKo : w.description}`}
                      className="flex flex-col items-center px-0.5 py-1 rounded-xs hover:bg-[#EAF3FC] cursor-grab active:cursor-grabbing transition-colors group"
                    >
                      <div
                        className="w-[38px] h-[38px] rounded-full flex items-center justify-center border transition-transform group-hover:scale-105"
                        style={{
                          background: `radial-gradient(circle at 35% 28%, #ffffff55 0%, ${catInfo.color} 55%, ${catInfo.color} 100%)`,
                          borderColor: catInfo.border,
                          boxShadow: '0 1px 2px rgba(0,0,0,0.12)',
                        }}
                      >
                        <WidgetGlyph type={w.type} size={20} />
                      </div>
                      <span className="mt-1 text-[10px] leading-[1.15] text-center text-[#2B2B2B] line-clamp-2 break-words w-full">
                        {language === 'ko' ? w.nameKo : w.name}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Toolbox Action Strip */}
      <div className="h-6 bg-[#EAEAEA] border-t border-[#CCCCCC] px-2 flex items-center justify-between text-[10.5px] text-[#555]">
        <span>{Object.values(WIDGET_REGISTRY).length} widgets</span>
        <button
          onClick={() => setAddonsModalOpen(true)}
          className="flex items-center gap-1 hover:text-[#111] px-1 rounded hover:bg-[#DCDCDC]"
          title="Options → Add-ons..."
        >
          <Sliders size={11} />
          <span>Add-ons</span>
        </button>
      </div>
    </aside>
  );
};
