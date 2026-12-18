import React, { useEffect, useRef, useState } from 'react';
import { Handle, NodeProps, Position } from '@xyflow/react';
import { OrangeNodeData } from '../../types/orange';
import { WIDGET_REGISTRY } from '../../engine/registry';
import { CATEGORY_LABELS } from '../../i18n/translations';
import { useOrangeStore } from '../../store/useOrangeStore';
import { WidgetGlyph } from '../WidgetIcons';

export const OrangeNode: React.FC<NodeProps> = ({ id, data, selected }) => {
  const nodeData = data as OrangeNodeData;
  const meta = WIDGET_REGISTRY[nodeData.widgetType];
  const catInfo = meta ? CATEGORY_LABELS[meta.category] : CATEGORY_LABELS.data;

  const runtime = useOrangeStore((s) => s.runtime[id]);
  const openWidgetWindow = useOrangeStore((s) => s.openWidgetWindow);
  const renamingNodeId = useOrangeStore((s) => s.renamingNodeId);
  const renameNode = useOrangeStore((s) => s.renameNode);
  const setRenamingNodeId = useOrangeStore((s) => s.setRenamingNodeId);
  const language = useOrangeStore((s) => s.language);

  const isRenaming = renamingNodeId === id;
  const [draftName, setDraftName] = useState(nodeData.label);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftName(nodeData.label);
  }, [nodeData.label]);

  useEffect(() => {
    if (isRenaming) {
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 10);
    }
  }, [isRenaming]);

  const hasInputs = (meta?.inputs.length || 0) > 0;
  const hasOutputs = (meta?.outputs.length || 0) > 0;

  const displayLabel =
    meta && nodeData.label === meta.name && language === 'ko'
      ? meta.nameKo
      : nodeData.label;

  const tooltipLines = [
    displayLabel,
    runtime?.inputSummary ? `In: ${runtime.inputSummary}` : '',
    runtime?.outputSummary ? `Out: ${runtime.outputSummary}` : '',
    runtime?.warning ? `⚠ ${runtime.warning}` : '',
    runtime?.error ? `✕ ${runtime.error}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div
      className="flex flex-col items-center relative group"
      style={{ width: 92 }}
      title={tooltipLines}
      onDoubleClick={(e) => {
        e.stopPropagation();
        openWidgetWindow(id);
      }}
    >
      {/* Main Circular Node + Tight Orange3 Crescent Arcs */}
      <div className="relative flex items-center justify-center" style={{ width: 72, height: 60 }}>
        {/* Soft desktop selection halo */}
        {selected && (
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              width: 62,
              height: 62,
              left: 5,
              top: -1,
              background: 'rgba(116, 174, 236, 0.22)',
              border: '1.5px solid rgba(90, 154, 224, 0.55)',
            }}
          />
        )}

        {/* Left Crescent Input Arc */}
        {hasInputs && (
          <div className="absolute left-0 top-1/2 -translate-y-1/2 z-10">
            <svg width="13" height="36" viewBox="0 0 13 36" className="pointer-events-none">
              <path
                d="M 11 4 A 16 16 0 0 0 11 32"
                fill="none"
                stroke={selected ? '#79AEE3' : '#C6CFD8'}
                strokeWidth="4.2"
                strokeLinecap="round"
                className="orange-node-arc group-hover:stroke-[#79AEE3]"
              />
            </svg>
            <Handle
              type="target"
              position={Position.Left}
              style={{
                width: 16,
                height: 36,
                left: 0,
                top: '50%',
                transform: 'translateY(-50%)',
                borderRadius: 8,
              }}
            />
          </div>
        )}

        {/* Circular Matte-Gradient Orange3 Icon */}
        <div
          className="w-[50px] h-[50px] rounded-full flex items-center justify-center relative transition-transform group-hover:scale-[1.03]"
          style={{
            background: `radial-gradient(circle at 35% 28%, #ffffff5e 0%, ${catInfo.color} 52%, ${catInfo.color} 100%)`,
            border: `1.5px solid ${catInfo.border}`,
            boxShadow: selected
              ? '0 3px 10px rgba(74, 144, 226, 0.35)'
              : '0 2px 5px rgba(0, 0, 0, 0.14)',
          }}
        >
          <WidgetGlyph type={nodeData.widgetType} size={26} />

          {/* Warning Triangle Badge (!) — exact Orange3 look (Textbook p.196, 203) */}
          {runtime?.warning && !runtime?.error && (
            <div
              title={runtime.warning}
              className="absolute -top-1.5 -right-1.5 w-[18px] h-[18px] bg-[#F7C331] border border-[#9E6E00] flex items-center justify-center text-[10px] font-black text-[#222]"
              style={{ clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }}
            >
              <span className="mt-1">!</span>
            </div>
          )}

          {/* Error Badge (✕) */}
          {runtime?.error && (
            <div
              title={runtime.error}
              className="absolute -top-1 -right-1 w-[18px] h-[18px] rounded-full bg-[#E53935] border border-white flex items-center justify-center text-[10px] font-bold text-white shadow-xs"
            >
              ✕
            </div>
          )}
        </div>

        {/* Right Crescent Output Arc */}
        {hasOutputs && (
          <div className="absolute right-0 top-1/2 -translate-y-1/2 z-10">
            <svg width="13" height="36" viewBox="0 0 13 36" className="pointer-events-none">
              <path
                d="M 2 4 A 16 16 0 0 1 2 32"
                fill="none"
                stroke={selected ? '#79AEE3' : '#C6CFD8'}
                strokeWidth="4.2"
                strokeLinecap="round"
                className="orange-node-arc group-hover:stroke-[#79AEE3]"
              />
            </svg>
            <Handle
              type="source"
              position={Position.Right}
              style={{
                width: 16,
                height: 36,
                right: 0,
                top: '50%',
                transform: 'translateY(-50%)',
                borderRadius: 8,
              }}
            />
          </div>
        )}
      </div>

      {/* Caption Underneath (F2 inline rename) */}
      {isRenaming ? (
        <input
          ref={inputRef}
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          onBlur={() => renameNode(id, draftName)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') renameNode(id, draftName);
            if (e.key === 'Escape') setRenamingNodeId(null);
            e.stopPropagation();
          }}
          className="mt-0.5 w-[112px] text-center text-[11px] bg-white border border-[#4A90E2] rounded-xs px-1 py-0.5 outline-none shadow-xs"
        />
      ) : (
        <div
          className={`mt-0.5 text-[11px] leading-[1.2] text-center max-w-[112px] break-words px-1.5 py-0.5 rounded-xs ${
            selected ? 'bg-[#D6E8FA] text-[#111] font-medium' : 'text-[#2B2B2B]'
          }`}
        >
          {displayLabel}
        </div>
      )}
    </div>
  );
};
