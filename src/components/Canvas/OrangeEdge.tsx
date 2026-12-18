import React from 'react';
import { BaseEdge, EdgeLabelRenderer, EdgeProps, getBezierPath } from '@xyflow/react';
import { OrangeEdgeData } from '../../types/orange';
import { useOrangeStore } from '../../store/useOrangeStore';

export const OrangeEdge: React.FC<EdgeProps> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
}) => {
  const openEditLinks = useOrangeStore((s) => s.openEditLinks);
  const edgeData = data as OrangeEdgeData | undefined;
  const links = edgeData?.links || [];

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.32,
  });

  const labelText = links
    .map((l) => (l.sourceChannel === l.targetChannel ? l.sourceChannel : `${l.sourceChannel} → ${l.targetChannel}`))
    .join(', ');

  return (
    <>
      {/* Wide invisible hit target for easy double-click */}
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={18}
        className="cursor-pointer"
        onDoubleClick={(e) => {
          e.stopPropagation();
          openEditLinks(id);
        }}
      />
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: selected ? '#4A90E2' : '#9DB5C9',
          strokeWidth: selected ? 3.2 : 2.5,
          strokeDasharray: links.length === 0 ? '6 4' : undefined,
        }}
      />
      {labelText && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY - 10}px)`,
              pointerEvents: 'all',
              textShadow: '0 0 4px #fff, 0 0 4px #fff, 0 0 4px #fff',
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              openEditLinks(id);
            }}
            title="Double-click to Edit Links"
            className={`px-1 text-[10px] font-medium cursor-pointer transition-colors select-none whitespace-nowrap ${
              selected ? 'text-[#1B5EA8] font-semibold' : 'text-[#617080] hover:text-[#1B5EA8]'
            }`}
          >
            {labelText}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
};
