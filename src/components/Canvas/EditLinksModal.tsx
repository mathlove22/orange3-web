import React, { useEffect, useState } from 'react';
import { useOrangeStore } from '../../store/useOrangeStore';
import { areSignalTypesCompatible, WIDGET_REGISTRY } from '../../engine/registry';
import { CATEGORY_LABELS, t } from '../../i18n/translations';
import { ChannelLink } from '../../types/orange';
import { WidgetGlyph } from '../WidgetIcons';

/**
 * Exact replica of Orange3's 'Edit Links' dialog (shown on Textbook p.193 & p.194!)
 */
export const EditLinksModal: React.FC = () => {
  const { editLinksEdgeId, openEditLinks, edges, nodes, updateEdgeLinks, language } = useOrangeStore();
  const edge = edges.find((e) => e.id === editLinksEdgeId);
  const srcNode = nodes.find((n) => n.id === edge?.source);
  const tgtNode = nodes.find((n) => n.id === edge?.target);

  const [draftLinks, setDraftLinks] = useState<ChannelLink[]>([]);
  const [selectedSource, setSelectedSource] = useState<string | null>(null);

  useEffect(() => {
    if (edge?.data?.links) {
      setDraftLinks([...edge.data.links]);
    } else {
      setDraftLinks([]);
    }
    setSelectedSource(null);
  }, [editLinksEdgeId, edge]);

  if (!editLinksEdgeId || !edge || !srcNode || !tgtNode) return null;

  const srcMeta = WIDGET_REGISTRY[srcNode.data.widgetType];
  const tgtMeta = WIDGET_REGISTRY[tgtNode.data.widgetType];
  if (!srcMeta || !tgtMeta) return null;

  const srcCat = CATEGORY_LABELS[srcMeta.category];
  const tgtCat = CATEGORY_LABELS[tgtMeta.category];

  const handleChannelClick = (side: 'source' | 'target', channelId: string) => {
    if (side === 'source') {
      setSelectedSource(selectedSource === channelId ? null : channelId);
      return;
    }
    if (!selectedSource) return;
    const outPort = srcMeta.outputs.find((p) => p.id === selectedSource);
    const inPort = tgtMeta.inputs.find((p) => p.id === channelId);
    if (!outPort || !inPort || !areSignalTypesCompatible(outPort.type, inPort.type)) return;

    const exists = draftLinks.some((l) => l.sourceChannel === selectedSource && l.targetChannel === channelId);
    if (exists) {
      setDraftLinks(draftLinks.filter((l) => !(l.sourceChannel === selectedSource && l.targetChannel === channelId)));
    } else {
      // Replace existing link to same non-multiple target channel
      const filtered = inPort.multiple
        ? draftLinks
        : draftLinks.filter((l) => l.targetChannel !== channelId);
      setDraftLinks([...filtered, { sourceChannel: selectedSource, targetChannel: channelId }]);
    }
    setSelectedSource(null);
  };

  const removeLink = (idx: number) => {
    setDraftLinks(draftLinks.filter((_, i) => i !== idx));
  };

  const rowH = 34;
  const maxRows = Math.max(srcMeta.outputs.length, tgtMeta.inputs.length, 1);
  const svgH = maxRows * rowH + 16;

  return (
    <div className="fixed inset-0 bg-black/30 z-[900] flex items-center justify-center" onClick={() => openEditLinks(null)}>
      <div
        className="bg-[#F4F4F4] border border-[#999] rounded shadow-2xl w-[460px] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Title Bar */}
        <div className="bg-gradient-to-b from-[#FFFFFF] to-[#E8E8E8] border-b border-[#C6C6C6] px-3 py-1.5 flex items-center justify-between">
          <span className="font-semibold text-[12px] text-[#222]">{t(language, 'editLinks')} - Orange</span>
          <button onClick={() => openEditLinks(null)} className="text-[#666] hover:text-[#111] text-[14px] leading-none px-1">
            ×
          </button>
        </div>

        {/* Instruction */}
        <div className="px-4 pt-2.5 text-[11px] text-[#555]">
          {language === 'ko'
            ? '왼쪽 출력 채널을 클릭한 뒤 오른쪽 입력 채널을 클릭하여 연결하세요. 연결선을 클릭하면 해제됩니다.'
            : 'Click an output channel on the left, then click a compatible input channel on the right. Click a wire to remove it.'}
        </div>

        {/* Visual Link Matrix */}
        <div className="p-4 flex items-start justify-between relative">
          {/* Source Widget */}
          <div className="flex flex-col items-center w-[155px]">
            <div className="flex items-center gap-2 w-full mb-2">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 border"
                style={{ backgroundColor: srcCat.color, borderColor: srcCat.border }}
              >
                <WidgetGlyph type={srcMeta.type} size={18} />
              </div>
              <span className="font-semibold text-[11.5px] truncate">{srcNode.data.label}</span>
            </div>
            <div className="w-full space-y-1.5">
              {srcMeta.outputs.map((p) => {
                const isSel = selectedSource === p.id;
                const isConn = draftLinks.some((l) => l.sourceChannel === p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => handleChannelClick('source', p.id)}
                    className={`w-full h-[28px] px-2 text-right text-[11.5px] rounded border flex items-center justify-end gap-1.5 transition-colors ${
                      isSel
                        ? 'bg-[#FFE6C4] border-[#F08824] font-semibold'
                        : isConn
                        ? 'bg-white border-[#8BB8E8]'
                        : 'bg-[#FAFAFA] border-[#CCCCCC] hover:bg-white'
                    }`}
                  >
                    <span className="truncate">{p.name}</span>
                    <span className={`w-2.5 h-2.5 rounded-xs border ${isConn ? 'bg-[#4A90E2] border-[#357ABD]' : 'bg-white border-[#999]'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center SVG Wires */}
          <svg width="110" height={svgH} className="mt-9 shrink-0 overflow-visible">
            {draftLinks.map((lnk, idx) => {
              const sIdx = srcMeta.outputs.findIndex((p) => p.id === lnk.sourceChannel);
              const tIdx = tgtMeta.inputs.findIndex((p) => p.id === lnk.targetChannel);
              if (sIdx < 0 || tIdx < 0) return null;
              const y1 = sIdx * rowH + 14;
              const y2 = tIdx * rowH + 14;
              return (
                <g key={idx} className="cursor-pointer group" onClick={() => removeLink(idx)}>
                  <path
                    d={`M 0 ${y1} C 45 ${y1}, 65 ${y2}, 110 ${y2}`}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={12}
                  />
                  <path
                    d={`M 0 ${y1} C 45 ${y1}, 65 ${y2}, 110 ${y2}`}
                    fill="none"
                    stroke="#4A6B8A"
                    strokeWidth={2.5}
                    className="group-hover:stroke-[#D9534F]"
                  />
                </g>
              );
            })}
          </svg>

          {/* Target Widget */}
          <div className="flex flex-col items-center w-[155px]">
            <div className="flex items-center gap-2 w-full mb-2 justify-end">
              <span className="font-semibold text-[11.5px] truncate">{tgtNode.data.label}</span>
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 border"
                style={{ backgroundColor: tgtCat.color, borderColor: tgtCat.border }}
              >
                <WidgetGlyph type={tgtMeta.type} size={18} />
              </div>
            </div>
            <div className="w-full space-y-1.5">
              {tgtMeta.inputs.map((p) => {
                const isConn = draftLinks.some((l) => l.targetChannel === p.id);
                const outPort = selectedSource ? srcMeta.outputs.find((o) => o.id === selectedSource) : null;
                const compatible = outPort ? areSignalTypesCompatible(outPort.type, p.type) : true;
                return (
                  <button
                    key={p.id}
                    disabled={!!selectedSource && !compatible}
                    onClick={() => handleChannelClick('target', p.id)}
                    className={`w-full h-[28px] px-2 text-left text-[11.5px] rounded border flex items-center gap-1.5 transition-colors ${
                      selectedSource && compatible
                        ? 'bg-[#E6F4FF] border-[#4A90E2] hover:bg-[#D0E9FF]'
                        : isConn
                        ? 'bg-white border-[#8BB8E8]'
                        : 'bg-[#FAFAFA] border-[#CCCCCC]'
                    } disabled:opacity-40`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-xs border ${isConn ? 'bg-[#4A90E2] border-[#357ABD]' : 'bg-white border-[#999]'}`} />
                    <span className="truncate">{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="px-4 py-2.5 bg-[#EAEAEA] border-t border-[#CCCCCC] flex items-center justify-between">
          <button className="orange-btn" onClick={() => setDraftLinks([])}>
            {t(language, 'clearAll')}
          </button>
          <div className="flex items-center gap-2">
            <button className="orange-btn orange-btn-primary" onClick={() => updateEdgeLinks(edge.id, draftLinks)}>
              {t(language, 'ok')}
            </button>
            <button className="orange-btn" onClick={() => openEditLinks(null)}>
              {t(language, 'cancel')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
